'use strict';

const { compileStrapi, createStrapi } = require('@strapi/strapi');

const CONTENT_TYPE_UID = 'api::advisory-services-department.advisory-services-department';
const LOCALE = 'en';
const DEPARTMENT_LABEL = 'Advisory Services';

const ACHIEVEMENT_CATEGORIES = [
  {
    title: 'Grants (International / Local)',
    sortorder: 1,
    points: [
      'Introducing RRISL certified technicians on rain-guard fixing — RMP-MPI (2025).',
      'Skill development of rubber harvesting assistants on rubber farming practices / recommendations — RMP-MPI (2025).',
      'Increasing national natural rubber production through tapping of abandoned mature rubber lands — RMP-MPI (2024).',
      'Introducing the Rubber Farming Service Providers (RFSP) into the rubber sector — RMP-MPI (2023–2024).',
      'Introduction and Establishment of New Fuel Wood Growing Models in Selected Lands of Smallholder Rubber Farmers — FAO (2017–2020).',
      'Empowering Rubber Farmers in Non-traditional Rubber Growing Areas Through Knowledge on Combating Adverse Impacts of Environment for Better Productivity — NRC (2011–2014).',
      'Economic Efficiency of Smallholder Rubber Farming in Moneragala District — RRISL (2011–2012).',
      'An Approach Towards Sustainable Development and Economics of the Smallholder Rubber Sector in the Moneragala District — NSF (2006–2009).',
      'An Examination of Profit Inefficiency of Smallholder Rubber Producers in Sri Lanka — CARP (2005–2006).',
      'Strategies for Enhancing the Productivity in Smallholder Units of Non-traditional Rubber Growing Areas in Sri Lanka — CEPA (2003–2005).',
      'Appropriate Policies, Technologies and Activities implemented in rubber industry development programmes in ANRPC countries (The Competitiveness Initiative Programme) — USAID (2005–2007).',
      'Role of institutions in global environmental change — APN (2004–2005).',
      'Interaction between the Environment, Society and Technology (INTEREST) — EU (2003–2005).',
    ],
  },
  {
    title: 'Publication Output',
    sortorder: 2,
    points: [
      '164 publications since 2001 (as at 27 Aug 2024): 23 peer-reviewed journal papers; 30 peer-reviewed conference full papers; 29 peer-reviewed conference abstracts; 4 books / book chapters; 19 RRISL Bulletin articles; 2 terminal reports; 1 newspaper article; 43 RRISL Rubber Puwath articles; 6 international institutional reports; 4 national institutional reports; 3 other technical advisory reports.',
    ],
  },
];

function toPoints(entries) {
  return entries.map((paragraph) => ({ paragraph }));
}

function mediaId(media) {
  return Number.isInteger(media?.id) ? media.id : null;
}

function getPopulate() {
  return {
    achievementssection: {
      populate: {
        rightimage: true,
        categories: {
          populate: {
            points: true,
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
  if (department?.achievementspresent !== true) {
    throw new Error('Achievements verification failed: achievementspresent is not enabled.');
  }

  const section = department?.achievementssection;

  if (section?.sectiontitle?.trim() !== 'Our Achievements') {
    throw new Error('Achievements verification failed: section title is not Our Achievements.');
  }

  const categories = section?.categories || [];

  if (categories.length !== ACHIEVEMENT_CATEGORIES.length) {
    throw new Error(
      `Achievements verification failed: expected ${ACHIEVEMENT_CATEGORIES.length} categories, found ${categories.length}.`
    );
  }

  for (const expected of ACHIEVEMENT_CATEGORIES) {
    const actual = categories.find((category) => category?.sortorder === expected.sortorder);

    if (!actual) {
      throw new Error(
        `Achievements verification failed: missing category sortorder ${expected.sortorder}.`
      );
    }

    if (actual.title?.trim() !== expected.title) {
      throw new Error(
        `Achievements verification failed: unexpected title for sortorder ${expected.sortorder}.`
      );
    }

    const pointCount = actual.points?.length || 0;

    if (pointCount !== expected.points.length) {
      throw new Error(
        `Achievements verification failed: expected ${expected.points.length} entries for "${expected.title}", found ${pointCount}.`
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

    const rightimage = mediaId(department.achievementssection?.rightimage);
    const achievementsPayload = {
      sectiontitle: 'Our Achievements',
      categories: ACHIEVEMENT_CATEGORIES.map((category) => ({
        title: category.title,
        sortorder: category.sortorder,
        points: toPoints(category.points),
      })),
    };

    if (rightimage) {
      achievementsPayload.rightimage = rightimage;
    }

    await repository.update({
      documentId: department.documentId,
      locale: LOCALE,
      data: {
        achievementspresent: true,
        achievementssection: achievementsPayload,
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

    const totalEntries = ACHIEVEMENT_CATEGORIES.reduce(
      (sum, category) => sum + category.points.length,
      0
    );

    console.log(
      `Updated and published the ${LOCALE} ${DEPARTMENT_LABEL} achievements section with ${ACHIEVEMENT_CATEGORIES.length} categories and ${totalEntries} entries (right image left for CMS).`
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
    console.error(`Failed to update the ${DEPARTMENT_LABEL} achievements section.`);
    if (error?.details?.errors) {
      console.error(JSON.stringify(error.details.errors, null, 2));
    }
    console.error(error);
    process.exit(1);
  });
