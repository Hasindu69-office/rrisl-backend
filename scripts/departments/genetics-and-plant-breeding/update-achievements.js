'use strict';

const { compileStrapi, createStrapi } = require('@strapi/strapi');

const CONTENT_TYPE_UID =
  'api::genetics-and-plant-breeding-department.genetics-and-plant-breeding-department';
const LOCALE = 'en';
const DEPARTMENT_LABEL = 'Genetics and Plant Breeding';

const ACHIEVEMENT_CATEGORIES = [
  {
    title: 'Awards',
    sortorder: 1,
    points: [
      'Dr. K.K. Liyanage was awarded the best presenter in the Crop Characterization and Diversity session at the twenty-fourth Annual Congress of the Post Graduate Institute of Agriculture, University of Peradeniya. November 15 – 16, 2012.',
      'Dr. S.P. Withnage won the Silver Medal for her presentation on Gibberellin (GA); The Kenaf Fiber Quality Enhancer. Bio Malaysia. Kuala Lumpur: MOSTI. 17-19 November 2009.',
      'Dr S.P. Withnage won the gold medal for her research presentation on “Overexpression of gibberellin 20 oxidase gene increase of cellulose fiber length Kenaf (Hibiscus cannabinus L.)”, Exhibition of Invention, Research and innovation Serdang: University Putra Malaysia. (July 28-30, 2009).',
      'Dr. Nelomie N. Galagedara was awarded the Louisiana Agricultural Consultants’ Association PhD Student Award for Excellence in Agriculture – 2023.',
      'Dr. Nelomie N. Galagedara was awarded the Phi Kappa Phi Honor Society – Membership / recognition for academic excellence.',
    ],
  },
  {
    title: 'Grants',
    sortorder: 2,
    points: [
      'A research grant was awarded by the National Science Foundation (NSF) (RG/2010/AG/01) on “Identification of Recommended Hevea Clones Grown in Sri Lanka by Morphological and Physiological Analysis”.',
      'A research grant from the Ministry of Plantation Industries (Development project) on “Evaluation and Utilization of the Hevea Germplasm collected from the 1981 IRRDB expedition to the Amazon” from 2011 to 2013.',
      'A research grant from the Ministry of Plantation Industries (Development project) on “Screening of Drought/stress tolerant Hevea clones for sustainable rubber cultivation in marginal areas” from 2020 to 2024.',
      'A research grant was awarded by the National Science Foundation (NSF) (RG/2025/BT/02) on “Genome-Wide Association Studies (GWAS) for Circular Leaf Spot Disease (CLSD) Resistance in Hevea Germplasm” from 2025 to 2027.',
    ],
  },
  {
    title: 'Programme Achievements',
    sortorder: 3,
    points: [
      'Developed high-yielding rubber clones capable of producing 3,000–3,500 kg/ha/year.',
      'Expanded the national Hevea breeding pool.',
      'Established international clone exchange programmes.',
      'Introduced underutilized clones into budwood nurseries.',
      'Released five estate and two smallholder interim clones.',
      'Identified six drought-tolerant clones.',
      'Conducted molecular studies on drought tolerance and tapping panel dryness.',
      'Applied DNA markers for early identification of superior genotypes.',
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
    console.error(error);
    process.exit(1);
  });
