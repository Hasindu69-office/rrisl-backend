'use strict';

const { compileStrapi, createStrapi } = require('@strapi/strapi');

const CONTENT_TYPE_UID =
  'api::soils-and-plant-nutrition-department.soils-and-plant-nutrition-department';
const LOCALE = 'en';
const DEPARTMENT_LABEL = 'Soils & Plant Nutrition';

const CONTACT =
  'Mr. L.A.T.S. Liyanaarachchi, sangeethl@rrisl.gov.lk, +94 778197733';
const DEPARTMENT_NAME = 'Soils & Plant Nutrition Department';

function serviceDetails(serviceName, cost, unitNote) {
  const details = [
    { label: 'Service', value: serviceName, sortorder: 1 },
    { label: 'Department', value: DEPARTMENT_NAME, sortorder: 2 },
    { label: 'Cost (Rs.)', value: cost, sortorder: 3 },
    { label: 'Contact details', value: CONTACT, sortorder: 4 },
  ];

  if (unitNote) {
    details.push({ label: 'Unit', value: unitNote, sortorder: 5 });
  }

  return details;
}

function labDetails(testName, cost) {
  return [
    { label: 'Test', value: testName, sortorder: 1 },
    { label: 'Department', value: DEPARTMENT_NAME, sortorder: 2 },
    { label: 'Cost (Rs.)', value: cost, sortorder: 3 },
    { label: 'Contact details', value: CONTACT, sortorder: 4 },
  ];
}

const SERVICE_GROUPS = [
  {
    servicekey: 'site-specific-fertilizer-recommendation',
    title: 'Site-Specific Fertilizer Recommendation',
    description:
      'Site-Specific Fertilizer Recommendation (SSFR) services based on soil and/or plant nutrient information to support efficient and economical fertilizer application in rubber cultivation.',
    sortorder: 1,
    items: [
      {
        servicekey: 'ssfr',
        title: 'Site-Specific Fertilizer Recommendation (SSFR)',
        description:
          'SSFR based on soil and/or plant nutrient information for efficient and economical fertilizer application in rubber cultivation.',
        sortorder: 1,
        details: serviceDetails(
          'Site-Specific Fertilizer Recommendation (SSFR)',
          'Rs. 700.00',
          'Per hectare'
        ),
      },
    ],
  },
  {
    servicekey: 'land-suitability-assessment',
    title: 'Land Suitability Assessment',
    description:
      'Land suitability assessment services to evaluate the suitability of land for rubber cultivation and to identify appropriate management and corrective measures.',
    sortorder: 2,
    items: [
      {
        servicekey: 'land-suitability',
        title: 'Land suitability assessment for rubber cultivation',
        description:
          'Evaluation of land suitability for rubber cultivation with guidance on management and corrective measures.',
        sortorder: 1,
        details: serviceDetails(
          'Land suitability assessment for rubber cultivation',
          'Rs. 5,600.00',
          'Per hectare'
        ),
      },
    ],
  },
  {
    servicekey: 'laboratory-testing',
    title: 'Laboratory Testing',
    description:
      'Analytical services for soil, plant/leaf, fertilizer and compost samples supporting nutrient management and soil assessment.',
    sortorder: 3,
    items: [
      {
        servicekey: 'npk-mg-package',
        title: 'N, P, K and Mg package (Fertilizer / Leaf / Compost)',
        description: 'N, P, K and Mg package analysis (total digestion) for fertilizer, leaf or compost samples.',
        sortorder: 1,
        details: labDetails('N, P, K and Mg package (total digestion)', 'Rs. 6,800.00'),
      },
      {
        servicekey: 'total-nitrogen',
        title: 'Total Nitrogen',
        description: 'Soil analysis for total nitrogen.',
        sortorder: 2,
        details: labDetails('Total Nitrogen', 'Rs. 5,900.00'),
      },
      {
        servicekey: 'available-phosphorus',
        title: 'Available Phosphorus',
        description: 'Soil analysis for available phosphorus.',
        sortorder: 3,
        details: labDetails('Available Phosphorus', 'Rs. 4,750.00'),
      },
      {
        servicekey: 'extractable-potassium',
        title: 'Extractable Potassium',
        description: 'Soil analysis for extractable potassium.',
        sortorder: 4,
        details: labDetails('Extractable Potassium', 'Rs. 3,600.00'),
      },
      {
        servicekey: 'extractable-calcium',
        title: 'Extractable Calcium',
        description: 'Soil analysis for extractable calcium.',
        sortorder: 5,
        details: labDetails('Extractable Calcium', 'Rs. 3,600.00'),
      },
      {
        servicekey: 'extractable-magnesium',
        title: 'Extractable Magnesium',
        description: 'Soil analysis for extractable magnesium.',
        sortorder: 6,
        details: labDetails('Extractable Magnesium', 'Rs. 3,600.00'),
      },
      {
        servicekey: 'micronutrients-fe-mn-cu',
        title: 'Micronutrients – Fe, Mn, Cu',
        description: 'Soil micronutrient analysis for iron, manganese and copper.',
        sortorder: 7,
        details: labDetails('Micronutrients – Fe, Mn, Cu', 'Rs. 4,900.00'),
      },
      {
        servicekey: 'soil-ph',
        title: 'Soil pH',
        description: 'Soil pH determination.',
        sortorder: 8,
        details: labDetails('Soil pH', 'Rs. 200.00'),
      },
      {
        servicekey: 'organic-carbon',
        title: 'Organic Carbon',
        description: 'Soil organic carbon analysis.',
        sortorder: 9,
        details: labDetails('Organic Carbon', 'Rs. 600.00'),
      },
      {
        servicekey: 'soil-moisture',
        title: 'Soil Moisture',
        description: 'Soil moisture determination.',
        sortorder: 10,
        details: labDetails('Soil Moisture', 'Rs. 600.00'),
      },
      {
        servicekey: 'particle-size',
        title: 'Particle Size',
        description: 'Soil particle size analysis.',
        sortorder: 11,
        details: labDetails('Particle Size', 'Rs. 300.00'),
      },
      {
        servicekey: 'cec',
        title: 'Cation Exchange Capacity (CEC)',
        description: 'Soil cation exchange capacity analysis.',
        sortorder: 12,
        details: labDetails('Cation Exchange Capacity (CEC)', 'Rs. 5,200.00'),
      },
      {
        servicekey: 'soil-texture',
        title: 'Soil Texture',
        description: 'Soil texture analysis.',
        sortorder: 13,
        details: labDetails('Soil Texture', 'Rs. 2,400.00'),
      },
      {
        servicekey: 'gravel',
        title: 'Gravel',
        description: 'Soil gravel content analysis.',
        sortorder: 14,
        details: labDetails('Gravel', 'Rs. 300.00'),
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
