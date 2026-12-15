'use strict';

const { compileStrapi, createStrapi } = require('@strapi/strapi');

const CONTENT_TYPE_UID = 'api::advisory-services-department.advisory-services-department';
const LOCALE = 'en';
const DEPARTMENT_LABEL = 'Advisory Services';

const GROUPS = [
  {
    title: 'New Recommendations',
    sortorder: 1,
    items: [
      {
        title: 'Introducing the Rubber Farming Service Providers (RFSP) into the rubber sector',
        sortorder: 1,
      },
      {
        title: 'Introducing RRISL certified technicians on rain-guard fixing',
        sortorder: 2,
      },
    ],
  },
  {
    title: 'Interim Recommendations',
    sortorder: 2,
    items: [
      {
        title:
          'Interpersonal communication is the best way to solve issues of the technology transfer process',
        sortorder: 1,
      },
      {
        title:
          'Cyber Extension service is recommended for the technology transfer process of rubber farming',
        sortorder: 2,
      },
    ],
  },
];

function getPopulate() {
  return {
    recommendationsection: {
      populate: {
        sectionheader: true,
        recommendationgroups: {
          populate: {
            items: true,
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

function assertPublishedResult(department) {
  if (department?.recommendationsectionpresent !== true) {
    throw new Error('Recommendations verification failed: visibility flag is not enabled.');
  }

  const section = department?.recommendationsection;
  const groups = section?.recommendationgroups || [];

  if (groups.length !== GROUPS.length) {
    throw new Error(
      `Recommendations verification failed: expected ${GROUPS.length} groups, found ${groups.length}.`
    );
  }

  for (const expected of GROUPS) {
    const actual = groups.find((group) => group?.sortorder === expected.sortorder);

    if (!actual) {
      throw new Error(
        `Recommendations verification failed: missing group sortorder ${expected.sortorder}.`
      );
    }

    if (actual.title?.trim() !== expected.title) {
      throw new Error(
        `Recommendations verification failed: unexpected title for sortorder ${expected.sortorder}.`
      );
    }

    if ((actual.items || []).length !== expected.items.length) {
      throw new Error(
        `Recommendations verification failed: unexpected item count for "${expected.title}".`
      );
    }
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

    const existingHeader = department.recommendationsection?.sectionheader;

    await repository.update({
      documentId: department.documentId,
      locale: LOCALE,
      data: {
        recommendationsectionpresent: true,
        recommendationsection: {
          sectionheader: {
            eyebrow: existingHeader?.eyebrow?.trim() || 'Recommendations',
            title: existingHeader?.title?.trim() || 'Recommendations & ',
            hightlightedtext: existingHeader?.hightlightedtext?.trim() || 'Guidelines',
            alignment: existingHeader?.alignment || 'left',
          },
          recommendationgroups: GROUPS.map((group) => ({
            title: group.title,
            sortorder: group.sortorder,
            items: group.items.map((item) => ({
              title: item.title,
              sortorder: item.sortorder,
            })),
          })),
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

    assertPublishedResult(updatedDepartment);

    const itemCount = GROUPS.reduce((sum, group) => sum + group.items.length, 0);

    console.log(
      `Updated and published the ${LOCALE} ${DEPARTMENT_LABEL} recommendations section with ${GROUPS.length} groups and ${itemCount} items.`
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
    console.error(`Failed to update the ${DEPARTMENT_LABEL} recommendations section.`);
    if (error?.details?.errors) {
      console.error(JSON.stringify(error.details.errors, null, 2));
    }
    console.error(error);
    process.exit(1);
  });
