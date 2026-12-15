'use strict';

const { compileStrapi, createStrapi } = require('@strapi/strapi');

const CONTENT_TYPE_UID = 'api::advisory-services-department.advisory-services-department';
const LOCALE = 'en';
const DEPARTMENT_LABEL = 'Advisory Services';

const CONTACT =
  'Dr P.K.K.S. Gunarathna, kapila.s.gunarathne@gmail.com, 0112635851/2';
const DEPARTMENT_NAME = 'Advisory Services Department';

function advisoryDetails(serviceName) {
  return [
    { label: 'Service', value: serviceName, sortorder: 1 },
    { label: 'Department', value: DEPARTMENT_NAME, sortorder: 2 },
    { label: 'Contact details', value: CONTACT, sortorder: 3 },
  ];
}

const SERVICE_GROUPS = [
  {
    servicekey: 'technical-advisory-rubber-farming',
    title: 'Technical Advisory Services on rubber farming',
    description:
      'Technical advisory support on rubber up-keeping and processing to improve adoption of recommended practices across the sector.',
    sortorder: 1,
    items: [
      {
        servicekey: 'advisory-upkeeping',
        title: 'Technical Advisory Services on rubber up-keeping',
        description:
          'Land evaluation; land preparation; contour lining; planting / plant establishment; cover crop management; inter-cropping; bee-keeping with rubber farming; poultry farming with rubber farming; introduction of branching and shoot removing; manuring; management of nutrient deficiencies; pest and disease management; identification of rubber clones; introduction of tapping systems; tapping panel marking; tapping corrections.',
        sortorder: 1,
        details: advisoryDetails('Technical Advisory Services on rubber up-keeping'),
      },
      {
        servicekey: 'advisory-processing',
        title: 'Technical Advisory Services on rubber processing',
        description:
          'Latex production; DRC measuring; construction of one-day drying systems; modification of traditional drying systems; maintenance of rubber rollers; production of low-cost, high-quality RSSs; modification of traditional smoke houses.',
        sortorder: 2,
        details: advisoryDetails('Technical Advisory Services on rubber processing'),
      },
    ],
  },
  {
    servicekey: 'human-resource-development',
    title: 'Human resource development of stakeholders',
    description:
      'Capacity-building programmes for RPCs, medium estates, smallholders, para-extension staff, entrepreneurs, extension staff and development project staff.',
    sortorder: 2,
    items: [
      {
        servicekey: 'hrd-rpc',
        title: 'Programmes for management staff of RPCs',
        description:
          'Technical workshops on rubber farming practices for senior staff and rubber harvesting assistants; mobile tapping training schools for rubber harvesting assistants.',
        sortorder: 1,
        details: advisoryDetails('Programmes for management staff of RPCs'),
      },
      {
        servicekey: 'hrd-medium-estates',
        title: 'Programmes for management staff of medium estates',
        description:
          'Technical workshops on rubber farming practices and rubber processing for senior staff and harvesting assistants; mobile tapping training schools.',
        sortorder: 2,
        details: advisoryDetails('Programmes for management staff of medium estates'),
      },
      {
        servicekey: 'hrd-smallholders',
        title: 'Programmes for smallholders',
        description:
          'Technical workshops on rubber farming practices for smallholders and harvesting assistants; mobile tapping training schools; practical workshops on contour lining, planting, immature and mature up-keeping, intercropping, soil fertility, tapping, rain guarding, disease management and RSS production.',
        sortorder: 3,
        details: advisoryDetails('Programmes for smallholders'),
      },
      {
        servicekey: 'hrd-para-extension',
        title: 'Programmes for para-extension and entrepreneurs',
        description:
          'Technical workshops for para-extension services; beginner entrepreneur workshops; vocational training for introducing entrepreneurs of the rubber sector.',
        sortorder: 4,
        details: advisoryDetails('Programmes for para-extension and entrepreneurs'),
      },
      {
        servicekey: 'hrd-extension-staff',
        title: 'Programmes for extension and development staff',
        description:
          'Technical workshops for Rubber Development Department and private extension staff, and for development staff of rubber-related institutes and projects.',
        sortorder: 5,
        details: advisoryDetails('Programmes for extension and development staff'),
      },
    ],
  },
  {
    servicekey: 'mass-media-management',
    title: 'Management of mass media',
    description:
      'Mass media and exhibition channels used to strengthen technical advisory reach and technology transfer.',
    sortorder: 3,
    items: [
      {
        servicekey: 'social-media',
        title: 'Social media management',
        description: 'Manage social media channels to improve the technical advisory service.',
        sortorder: 1,
        details: advisoryDetails('Social media management'),
      },
      {
        servicekey: 'm-advisory',
        title: 'm-Advisory service',
        description: 'Manage the m-Advisory service to improve the technical advisory service.',
        sortorder: 2,
        details: advisoryDetails('m-Advisory service'),
      },
      {
        servicekey: 'public-exhibitions',
        title: 'Public exhibitions',
        description: 'Manage public exhibitions to improve the technology transfer process.',
        sortorder: 3,
        details: advisoryDetails('Public exhibitions'),
      },
    ],
  },
  {
    servicekey: 'academic-institutes',
    title: 'Services on academic institutes',
    description:
      'Academic supervision, visiting lectures and technical workshops for higher education institutes and schools.',
    sortorder: 4,
    items: [
      {
        servicekey: 'academic-supervision',
        title: 'Academic supervision',
        description:
          'External supervision for diploma, undergraduate, MSc, MPhil and PhD research; internships; industrial trainings on the technology transfer process of rubber farming.',
        sortorder: 1,
        details: advisoryDetails('Academic supervision'),
      },
      {
        servicekey: 'visiting-lectures',
        title: 'Visiting lectures',
        description:
          'Visiting lectures on technology transfer, agricultural extension, strategic communication, adult education, rubber farming, capacity building, social and community development, livelihood analysis, participatory rural development, poverty and rural development, and monitoring and evaluation.',
        sortorder: 2,
        details: advisoryDetails('Visiting lectures'),
      },
      {
        servicekey: 'hei-workshops',
        title: 'Workshops for higher educational institutes',
        description:
          'Technical workshops on rubber farming practices and rubber processing for undergraduates and higher diploma / diploma students.',
        sortorder: 3,
        details: advisoryDetails('Workshops for higher educational institutes'),
      },
      {
        servicekey: 'school-workshops',
        title: 'Workshops and exhibitions for schools',
        description:
          'Technical workshops on rubber farming practices and rubber processing for technology teachers and A/L technology students.',
        sortorder: 4,
        details: advisoryDetails('Workshops and exhibitions for schools'),
      },
    ],
  },
];

function getPopulate() {
  return {
    servicesection: {
      populate: {
        sectionheader: true,
        servicecards: true,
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

    const existingGroups = department.servicesection?.servicegroups || [];
    const servicegroups = buildServiceGroups(existingGroups);
    const expectedImages = imageSnapshot(
      servicegroups.map((group) => ({
        servicekey: group.servicekey,
        images: (group.images || []).map((id) => ({ id })),
        items: (group.items || []).map((item) => ({
          servicekey: item.servicekey,
          images: (item.images || []).map((id) => ({ id })),
        })),
      }))
    );

    await repository.update({
      documentId: department.documentId,
      locale: LOCALE,
      data: {
        servicesectionpresent: true,
        servicesection: {
          sectionheader: {
            eyebrow: department.servicesection?.sectionheader?.eyebrow?.trim() || 'Services',
            title: department.servicesection?.sectionheader?.title?.trim() || 'Our ',
            hightlightedtext:
              department.servicesection?.sectionheader?.hightlightedtext?.trim() || 'Services',
            alignment: department.servicesection?.sectionheader?.alignment || 'left',
          },
          servicecards: [],
          servicegroups,
        },
      },
    });

    await repository.publish({
      documentId: department.documentId,
      locale: LOCALE,
    });

    const updatedDepartment = await repository.findOne({
      documentId: department.documentId,
      locale: LOCALE,
      status: 'published',
      populate: getPopulate(),
    });

    assertPublishedResult(updatedDepartment, expectedImages);

    const itemCount = SERVICE_GROUPS.reduce((sum, group) => sum + group.items.length, 0);

    console.log(
      `Updated and published the ${LOCALE} ${DEPARTMENT_LABEL} services section with ${SERVICE_GROUPS.length} groups and ${itemCount} items (images left for CMS).`
    );
  } finally {
    if (app.isLoaded) {
      await app.destroy();
    }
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
