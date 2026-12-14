'use strict';

const { compileStrapi, createStrapi } = require('@strapi/strapi');

const CONTENT_TYPE_UID = 'api::polymer-chemistry-department.polymer-chemistry-department';
const LOCALE = 'en';
const DEPARTMENT_LABEL = 'Polymer Chemistry';

const CONTACT = 'Polymer Chemistry Department, Rubber Research Institute of Sri Lanka';
const DEPARTMENT_NAME = 'Polymer Chemistry Department';

function labDetails(testName, method, cost) {
  return [
    { label: 'Test', value: testName, sortorder: 1 },
    { label: 'Department', value: DEPARTMENT_NAME, sortorder: 2 },
    { label: 'Method', value: method, sortorder: 3 },
    { label: 'Cost (Rs.)', value: cost, sortorder: 4 },
    { label: 'Contact details', value: CONTACT, sortorder: 5 },
  ];
}

function supportDetails(label, value) {
  return [
    { label: 'Service', value: label, sortorder: 1 },
    { label: 'Department', value: DEPARTMENT_NAME, sortorder: 2 },
    { label: 'Details', value, sortorder: 3 },
    { label: 'Contact details', value: CONTACT, sortorder: 4 },
  ];
}

const SERVICE_GROUPS = [
  {
    servicekey: 'laboratory-testing',
    title: 'Laboratory Testing',
    description:
      'Testing and analysis of polymeric materials and products using advanced analytical instruments.',
    sortorder: 1,
    items: [
      {
        servicekey: 'ftir-analysis',
        title: 'FTIR analysis per sample',
        description: 'FTIR analysis of polymeric materials and products.',
        sortorder: 1,
        details: labDetails('FTIR analysis per sample', 'In-house', 'Rs. 3,000.00'),
      },
      {
        servicekey: 'silicone-oil-ftir',
        title: 'Silicone oil analysis on glove and yarn samples using FTIR',
        description: 'Silicone oil analysis on glove and yarn samples using FTIR.',
        sortorder: 2,
        details: labDetails(
          'Silicone oil analysis on glove and yarn samples using FTIR',
          'In-house',
          'Rs. 4,200.00'
        ),
      },
      {
        servicekey: 'bloom-substance-ftir',
        title: 'Bloom substance analysis on rubber products using FTIR',
        description: 'Bloom substance analysis on rubber products using FTIR.',
        sortorder: 3,
        details: labDetails(
          'Bloom substance analysis on rubber products using FTIR',
          'In-house',
          'Rs. 3,300.00'
        ),
      },
      {
        servicekey: 'tga-analysis',
        title: 'TGA analysis per sample',
        description: 'Thermogravimetric analysis (TGA) per sample.',
        sortorder: 4,
        details: labDetails('TGA analysis per sample', 'In-house', 'Rs. 5,700.00'),
      },
      {
        servicekey: 'icpoes-first-metal',
        title: 'ICP-OES (First Metal Ion)',
        description: 'ICP-OES analysis for the first metal ion.',
        sortorder: 5,
        details: labDetails('ICP-OES (First Metal Ion)', 'In-house', 'Rs. 4,600.00'),
      },
      {
        servicekey: 'icpoes-additional-metal',
        title: 'ICP-OES (Any other metal ion)',
        description: 'ICP-OES analysis for any additional metal ion.',
        sortorder: 6,
        details: labDetails('ICP-OES (Any other metal ion)', 'In-house', 'Rs. 1,900.00'),
      },
    ],
  },
  {
    servicekey: 'training',
    title: 'Training',
    description:
      'Hands-on training programmes on advanced polymer analytical instruments for stakeholders.',
    sortorder: 2,
    items: [
      {
        servicekey: 'ftir-tga-training',
        title: 'Hands-on Training on FTIR and TGA',
        description:
          'Hands-on Training on FTIR and TGA: Instrument Operation, Sample Preparation and Analysis.',
        sortorder: 1,
        details: supportDetails(
          'Hands-on Training on FTIR and TGA',
          'Instrument Operation, Sample Preparation and Analysis'
        ),
      },
    ],
  },
  {
    servicekey: 'developments',
    title: 'Developments',
    description:
      'Product formulation development and academic research supervision supporting industry and universities.',
    sortorder: 3,
    items: [
      {
        servicekey: 'product-formulations',
        title: 'Development of new formulations for adhesives, paints and related products',
        description:
          'Develops new formulations for various products, such as adhesives and paints, at the request of clients/industries.',
        sortorder: 1,
        details: supportDetails(
          'Development of new formulations for adhesives, paints and related products',
          'At the request of clients/industries'
        ),
      },
      {
        servicekey: 'research-supervision',
        title: 'Supervision of undergraduate and postgraduate research projects',
        description:
          'Supervision of undergraduate and postgraduate research projects on request from state universities.',
        sortorder: 2,
        details: supportDetails(
          'Supervision of undergraduate and postgraduate research projects',
          'On request from state universities'
        ),
      },
    ],
  },
];

function getPopulate() {
  return {
    servicesection: {
      populate: {
        sectionheader: true,
        servicecards: {
          populate: {
            icon: true,
            image: true,
          },
        },
        servicegroups: {
          populate: {
            images: true,
            items: {
              populate: {
                images: true,
                details: true,
              },
            },
          },
        },
      },
    },
  };
}

async function findDepartment(repository) {
  return (
    (await repository.findFirst({ locale: LOCALE, status: 'published', populate: getPopulate() })) ||
    repository.findFirst({ locale: LOCALE, status: 'draft', populate: getPopulate() })
  );
}

function toMediaId(value) {
  const id = value?.id ?? value;

  if (Number.isInteger(id)) {
    return id;
  }

  if (typeof id === 'string' && /^\d+$/.test(id)) {
    return Number(id);
  }

  return null;
}

function mediaIds(media) {
  return (media || [])
    .map(toMediaId)
    .filter((id) => id != null)
    .sort((left, right) => left - right);
}

function imageSnapshot(groups) {
  return Object.fromEntries(
    (groups || []).map((group) => [
      group.servicekey,
      {
        images: mediaIds(group.images),
        items: Object.fromEntries(
          (group.items || []).map((item) => [item.servicekey, mediaIds(item.images)])
        ),
      },
    ])
  );
}

function findExistingGroup(existingGroups, servicekey) {
  return (existingGroups || []).find((candidate) => candidate?.servicekey === servicekey) || null;
}

function findExistingItem(existingGroups, item) {
  for (const group of existingGroups || []) {
    const match = (group.items || []).find((candidate) => candidate?.servicekey === item.servicekey);
    if (match) return match;
  }

  return null;
}

function buildServiceGroups(existingGroups) {
  const groups = [];

  for (const group of SERVICE_GROUPS) {
    const existingGroup = findExistingGroup(existingGroups, group.servicekey);
    const groupImages = mediaIds(existingGroup?.images);
    const items = [];

    for (const item of group.items || []) {
      const existingItem = findExistingItem(existingGroups, item);
      const itemImages = mediaIds(existingItem?.images);
      const payload = {
        servicekey: item.servicekey,
        title: item.title,
        sortorder: item.sortorder,
        details: item.details || [],
      };

      if (item.description) {
        payload.description = item.description;
      }

      if (itemImages.length > 0) {
        payload.images = itemImages;
      }

      items.push(payload);
    }

    const groupPayload = {
      servicekey: group.servicekey,
      title: group.title,
      sortorder: group.sortorder,
      items,
    };

    if (group.description) {
      groupPayload.description = group.description;
    }

    if (groupImages.length > 0) {
      groupPayload.images = groupImages;
    }

    groups.push(groupPayload);
  }

  return groups;
}

function assertPublishedResult(department, expectedImages) {
  const section = department?.servicesection;
  const groups = section?.servicegroups || [];

  if (department?.servicesectionpresent !== true) {
    throw new Error('Services verification failed: the visibility flag is not enabled.');
  }

  if (groups.length !== SERVICE_GROUPS.length) {
    throw new Error(
      `Services verification failed: expected ${SERVICE_GROUPS.length} groups, found ${groups.length}.`
    );
  }

  for (const expected of SERVICE_GROUPS) {
    const actual = groups.find((group) => group?.servicekey === expected.servicekey);

    if (!actual) {
      throw new Error(`Services verification failed: missing group "${expected.servicekey}".`);
    }

    if (actual.title?.trim() !== expected.title) {
      throw new Error(`Services verification failed: unexpected title for "${expected.servicekey}".`);
    }

    if ((actual.items || []).length !== (expected.items || []).length) {
      throw new Error(
        `Services verification failed: unexpected item count for "${expected.servicekey}".`
      );
    }
  }

  const emptyDetail = groups
    .flatMap((group) => group?.items || [])
    .flatMap((item) => item?.details || [])
    .find((detail) => !detail?.label?.trim() || !detail?.value?.trim());

  if (emptyDetail) {
    throw new Error('Services verification failed: an empty service detail was written.');
  }

  if (JSON.stringify(imageSnapshot(groups)) !== JSON.stringify(expectedImages)) {
    throw new Error('Services verification failed: one or more image relationships changed.');
  }
}

async function main() {
  const appContext = await compileStrapi({ appDir: process.cwd() });
  const app = createStrapi(appContext);

  try {
    await app.load();
    const repository = app.documents(CONTENT_TYPE_UID);
    const department = await findDepartment(repository);

    if (!department?.documentId) {
      throw new Error(
        `English ${DEPARTMENT_LABEL} Department document was not found (${CONTENT_TYPE_UID}). Create the EN single type in Strapi Admin first.`
      );
    }

    const serviceGroups = buildServiceGroups(department.servicesection?.servicegroups || []);
    const expectedImages = imageSnapshot(serviceGroups);
    const preservedCount = serviceGroups.filter(
      (group) =>
        (group.images && group.images.length > 0) ||
        group.items.some((item) => item.images && item.images.length > 0)
    ).length;

    await repository.update({
      documentId: department.documentId,
      locale: LOCALE,
      data: {
        servicesectionpresent: true,
        servicesection: {
          sectionheader: {
            eyebrow: 'Services',
            title: 'Main Categories of ',
            hightlightedtext: 'Services',
            alignment: 'center',
          },
          servicecards: [],
          servicegroups: serviceGroups,
        },
      },
    });

    await repository.publish({ documentId: department.documentId, locale: LOCALE });

    const updatedDepartment = await repository.findOne({
      documentId: department.documentId,
      locale: LOCALE,
      status: 'published',
      populate: getPopulate(),
    });

    assertPublishedResult(updatedDepartment, expectedImages);

    const itemCount = SERVICE_GROUPS.reduce((sum, group) => sum + (group.items || []).length, 0);

    console.log(
      `Updated and published the ${LOCALE} ${DEPARTMENT_LABEL} services section with ${SERVICE_GROUPS.length} groups and ${itemCount} items (media linked on ${preservedCount} topics/items; upload remaining in CMS).`
    );
  } finally {
    if (app.isLoaded) await app.destroy();
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(`Failed to update the ${DEPARTMENT_LABEL} services section.`);
    if (error?.details?.errors) {
      console.error(JSON.stringify(error.details.errors, null, 2));
    }
    console.error(error);
    process.exit(1);
  });
