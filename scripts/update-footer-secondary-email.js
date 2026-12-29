'use strict';

/**
 * Fills the footer's optional SecondaryEmailAddress for every existing locale.
 *
 * Only that column is written, on both the draft and published rows, so
 * unrelated draft edits are kept and stay unpublished. Values that are
 * already set are left alone, which makes the script safe to rerun.
 *
 * Usage (from rrisl-backend):
 *   npm run update-footer-secondary-email
 *
 * Prerequisites:
 *   Deploy the updated footer.contact-info schema and restart Strapi once.
 */

const path = require('path');
const { compileStrapi, createStrapi } = require('@strapi/strapi');

const CONTENT_TYPE_UID = 'api::footer.footer';
const COMPONENT_UID = 'footer.contact-info';
const FIELD = 'SecondaryEmailAddress';
const SECONDARY_EMAIL = 'info@rrisl.gov.lk';

function describeRow(row) {
  return `${row.locale || 'default'} (${row.publishedAt ? 'published' : 'draft'})`;
}

async function main() {
  const appContext = await compileStrapi({ appDir: path.resolve(__dirname, '..') });
  const app = createStrapi(appContext);

  try {
    await app.load();

    if (!app.components[COMPONENT_UID]?.attributes?.[FIELD]) {
      throw new Error(`${FIELD} is missing from ${COMPONENT_UID}. Rebuild the backend first.`);
    }

    // The query engine returns every locale and both draft and published rows.
    const rows = await app.db.query(CONTENT_TYPE_UID).findMany({
      select: ['id', 'locale', 'publishedAt'],
      populate: { ContactInfo: true },
      orderBy: [{ locale: 'asc' }, { id: 'asc' }],
    });

    if (!rows.length) {
      throw new Error('No footer entry found. Create the footer in Strapi first.');
    }

    const messages = [];

    await app.db.transaction(async () => {
      for (const row of rows) {
        const contactInfo = row.ContactInfo;

        if (!contactInfo) {
          messages.push(`Skipped ${describeRow(row)}: no ContactInfo.`);
          continue;
        }

        const existing = contactInfo[FIELD]?.trim();
        if (existing) {
          messages.push(`Skipped ${describeRow(row)}: already set to ${existing}.`);
          continue;
        }

        const updated = await app.db.query(COMPONENT_UID).update({
          where: { id: contactInfo.id },
          data: { [FIELD]: SECONDARY_EMAIL },
        });

        if (updated?.[FIELD] !== SECONDARY_EMAIL) {
          throw new Error(`Verification failed for ${describeRow(row)}.`);
        }

        messages.push(
          `Updated ${describeRow(row)}: ${[contactInfo.EmailAddress, SECONDARY_EMAIL].filter(Boolean).join(', ')}`
        );
      }
    });

    messages.forEach((message) => console.log(message));
  } finally {
    if (app.isLoaded) {
      await app.destroy();
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Failed to update the footer secondary email.');
    console.error(error);
    process.exit(1);
  });
