'use strict';

/**
 * One-time import of the staff directory CSV into Strapi.
 *
 *   npm run import-staff-directory              first import; stops if staff already exist
 *   npm run import-staff-directory -- --reset   deletes ALL staff and units, then imports again
 */

const fs = require('node:fs');
const path = require('node:path');
const { compileStrapi, createStrapi } = require('@strapi/strapi');

const CSV_PATH = path.join(__dirname, 'RRISL_Staff_Directory_2026.csv');
const LOCALE = 'en';
const UNIT_UID = 'api::staff-unit.staff-unit';
const MEMBER_UID = 'api::staff-member.staff-member';
const PAGE_UID = 'api::staff-directory-page.staff-directory-page';
const PUBLIC_ACTIONS = [`${UNIT_UID}.find`, `${MEMBER_UID}.find`, `${PAGE_UID}.find`];
const EXPECTED_HEADERS = [
  'No.',
  'Department / Unit',
  'Location',
  'Designation',
  'Staff Name',
  'Qualifications',
  'Contact Number',
  'Position Status',
  'Notes',
];

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];

    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (char !== '\r') {
      field += char;
    }
  }

  if (field || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((cells) => cells.some((cell) => cell.trim()));
}

/** Reads and validates the whole file, so nothing is written if any row is wrong. */
function readDirectory() {
  const [headers, ...rows] = parseCsv(fs.readFileSync(CSV_PATH, 'utf8').replace(/^\uFEFF/, ''));

  if (JSON.stringify(headers) !== JSON.stringify(EXPECTED_HEADERS)) {
    throw new Error(`Unexpected CSV headers: ${headers.join(', ')}`);
  }

  const errors = [];
  const units = new Map();
  const members = rows.map((cells, index) => {
    const [number, unit, location, designation, name, qualifications, phone, status, notes] =
      cells.map((cell) => cell.trim());
    const fail = (message) => errors.push(`Row ${number || index + 1}: ${message}`);

    if (cells.length !== EXPECTED_HEADERS.length) fail(`has ${cells.length} columns`);
    if (!unit) fail('department is missing');
    if (!designation) fail('designation is missing');
    if (!['Listed', 'Vacant'].includes(status)) fail(`unknown status "${status}"`);
    if (status === 'Listed' && !name) fail('name is missing');
    if (phone && !/^0\d{9}$/.test(phone)) fail(`invalid phone "${phone}"`);

    if (!units.has(unit)) {
      units.set(unit, { name: unit, location: location || null, sortorder: units.size + 1 });
    } else if (units.get(unit).location !== (location || null)) {
      fail(`location differs from other rows of "${unit}"`);
    }

    return {
      unit,
      data: {
        name: name.replace(/\*+$/, '').trim() || null,
        designation,
        qualifications: qualifications || null,
        contactnumber: phone || null,
        positionstatus: status === 'Vacant' ? 'vacant' : 'filled',
        sortorder: index + 1,
        internalnotes: notes || null,
      },
    };
  });

  if (errors.length > 0) {
    throw new Error(`The CSV has problems, nothing was imported:\n${errors.join('\n')}`);
  }

  return { units: [...units.values()], members };
}

async function deleteAll(app, uid) {
  const entries = await app.db.query(uid).findMany({ select: ['documentId'] });

  for (const documentId of new Set(entries.map((entry) => entry.documentId))) {
    await app.documents(uid).delete({ documentId, locale: '*' });
  }
}

async function ensurePage(app) {
  if (await app.documents(PAGE_UID).findFirst({ locale: LOCALE })) {
    return;
  }

  await app.documents(PAGE_UID).create({
    locale: LOCALE,
    status: 'published',
    data: {
      pagehero: {
        PageTitle: 'Staff Directory',
        Breadcrumb: [{ label: 'Home', href: '/' }, { label: 'Staff Directory' }],
        backgroundImageAlt: 'Staff directory background',
      },
      emptymessage: {
        Title: 'The staff directory is not available right now',
        Description: 'Please check back later or contact the institute directly.',
      },
    },
  });
}

async function grantPublicRead(app) {
  const role = await app.db
    .query('plugin::users-permissions.role')
    .findOne({ where: { type: 'public' } });

  if (!role) {
    throw new Error('The Public role was not found.');
  }

  const permissions = app.db.query('plugin::users-permissions.permission');

  for (const action of PUBLIC_ACTIONS) {
    if (!(await permissions.findOne({ where: { action, role: role.id } }))) {
      await permissions.create({ data: { action, role: role.id } });
    }
  }
}

async function verify(app, units, members) {
  const count = (uid, filters) =>
    app.documents(uid).count({ locale: LOCALE, status: 'published', filters });
  const vacant = members.filter(({ data }) => data.positionstatus === 'vacant').length;
  const checks = [
    ['units', await count(UNIT_UID), units.length],
    [
      'filled positions linked to a unit',
      await count(MEMBER_UID, { positionstatus: 'filled', staffunit: { name: { $notNull: true } } }),
      members.length - vacant,
    ],
    ['vacant positions', await count(MEMBER_UID, { positionstatus: 'vacant' }), vacant],
  ];

  for (const [label, actual, expected] of checks) {
    if (actual !== expected) {
      throw new Error(`Verification failed: expected ${expected} ${label}, found ${actual}.`);
    }
    console.log(`Verified ${actual} ${label}.`);
  }
}

/** Strapi queues background queries after writes; closing the pool under them crashes the process. */
async function waitForIdleDatabase(app, timeoutMs = 15000) {
  const { pool } = app.db.connection.client;
  const deadline = Date.now() + timeoutMs;

  while (pool.numUsed() + pool.numPendingAcquires() > 0 && Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}

async function main() {
  const reset = process.argv.includes('--reset');
  const { units, members } = readDirectory();
  const app = createStrapi(await compileStrapi({ appDir: process.cwd() }));

  try {
    await app.load();

    const existing =
      (await app.db.query(MEMBER_UID).count()) + (await app.db.query(UNIT_UID).count());

    if (existing > 0 && !reset) {
      throw new Error(
        'Staff or units already exist, nothing was changed. Edit them in Strapi Admin, or run with "-- --reset" to delete them all and import the CSV again.'
      );
    }

    // All or nothing: a failure part-way leaves the database as it was.
    await app.db.transaction(async () => {
      if (reset) {
        await deleteAll(app, MEMBER_UID);
        await deleteAll(app, UNIT_UID);
      }

      const unitIds = new Map();

      for (const unit of units) {
        const created = await app
          .documents(UNIT_UID)
          .create({ locale: LOCALE, status: 'published', data: unit });
        unitIds.set(unit.name, created.documentId);
      }

      for (const { unit, data } of members) {
        await app.documents(MEMBER_UID).create({
          locale: LOCALE,
          status: 'published',
          data: { ...data, staffunit: unitIds.get(unit) },
        });
      }

      await ensurePage(app);
      await grantPublicRead(app);
      await verify(app, units, members);
    });

    console.log('Staff directory imported and published.');
  } finally {
    if (app.isLoaded) {
      await waitForIdleDatabase(app);
      await app.destroy();
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Failed to import the staff directory.');
    if (error?.details?.errors) {
      console.error(JSON.stringify(error.details.errors, null, 2));
    }
    console.error(error);
    process.exit(1);
  });
