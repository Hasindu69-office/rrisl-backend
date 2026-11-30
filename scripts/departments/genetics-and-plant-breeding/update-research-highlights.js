'use strict';

const { compileStrapi, createStrapi } = require('@strapi/strapi');

const CONTENT_TYPE_UID =
  'api::genetics-and-plant-breeding-department.genetics-and-plant-breeding-department';
const LOCALE = 'en';
const DEPARTMENT_LABEL = 'Genetics and Plant Breeding';

const HIGHLIGHTS = [
  {
    title: 'Conventional Breeding and Hybridization',
    description:
      'Selection of superior parental clones and implementation of controlled hand pollination programmes to generate new genetic variability and promising hybrid progenies.',
    researchteam:
      'Dr K.K. Liyanage, Dr. N. Galagedara, Mrs. T. Waduge, Mr T.M.S.K. Gunasekara, Mr A. Baddewithana',
    sortorder: 1,
  },
  {
    title: 'Germplasm Collection, Conservation and Utilization',
    description:
      'Broadening and strengthening the genetic foundation of the Sri Lankan rubber breeding programme through systematic collection, conservation, characterization and utilization of diverse germplasm, particularly Non-Wickham and foreign genetic resources, to facilitate the development of high-yielding, disease-resistant and climate-resilient rubber clones.',
    researchteam:
      'Dr K.K. Liyanage, Dr. N. Galagedara, Mrs. T. Waduge, Mr A. Baddewithana',
    sortorder: 2,
  },
  {
    title: 'Selection and Evaluation of Promising Genotypes',
    description:
      'Accelerating the development of improved rubber clones through systematic multi-stage selection and evaluation of genetically diverse HP-derived genotypes, targeting enhanced productivity, disease resistance, stress tolerance and wider environmental adaptability.',
    researchteam:
      'Dr K.K. Liyanage, Dr. N. Galagedara, Mrs. T. Waduge, Mr T.M.S.K. Gunasekara, Mrs. A.K. Gamage, Mr A. Baddewithana, Mrs. N.S. Jayasinghe',
    sortorder: 3,
  },
  {
    title: 'Molecular Breeding and Genetic Characterization',
    description:
      'Integrating molecular genetics, DNA marker technologies and gene expression analysis into the conventional rubber breeding programme to enhance genetic characterisation, broaden the breeding population and accelerate the identification and development of high-yielding, disease-resistant and climate-resilient rubber clones.',
    researchteam:
      'Dr K.K. Liyanage, Dr. N. Galagedara, Mrs. T. Waduge, Mrs. N.S. Jayasinghe',
    sortorder: 4,
  },
  {
    title: 'Disease Resistance Breeding',
    description:
      'Strengthening the genetic resistance of the Sri Lankan rubber population through the identification, characterization and utilization of disease-tolerant genetic resources, supported by molecular and conventional breeding approaches, to develop productive and disease-resilient rubber clones.',
    researchteam:
      'Dr K.K. Liyanage, Dr. N. Galagedara, Mrs. T. Waduge, Mr T.M.S.K. Gunasekara, Mrs. A.K. Gamage, Mr A. Baddewithana, Mrs. N.S. Jayasinghe',
    sortorder: 5,
  },
  {
    title: 'Breeding for Abiotic Stress Tolerance',
    description:
      'Identification and utilization of genetically diverse, drought-tolerant breeding materials through integrated molecular, physiological and conventional breeding strategies to develop climate-resilient rubber clones capable of maintaining growth and productivity under changing environmental conditions.',
    researchteam:
      'Dr K.K. Liyanage, Dr. N. Galagedara, Mrs. T. Waduge, Mr T.M.S.K. Gunasekara, Mrs. A.K. Gamage, Mr A. Baddewithana, Mrs. N.S. Jayasinghe',
    sortorder: 6,
  },
];

function normalizeTitle(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function mediaId(media) {
  return Number.isInteger(media?.id) ? media.id : null;
}

function getPopulate() {
  return {
    researchhighlightssection: {
      populate: {
        researchhighlightcards: {
          populate: {
            image: true,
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

function findExistingCard(existingCards, highlight, usedIds) {
  const expectedTitle = normalizeTitle(highlight.title);

  const byTitle = existingCards.find((candidate) => {
    if (usedIds.has(candidate?.id)) return false;
    return normalizeTitle(candidate?.title) === expectedTitle;
  });

  if (byTitle) return byTitle;

  return existingCards.find(
    (candidate) => !usedIds.has(candidate?.id) && candidate?.sortorder === highlight.sortorder
  );
}

function buildCards(existingCards) {
  const usedIds = new Set();

  return HIGHLIGHTS.map((highlight) => {
    const existing = findExistingCard(existingCards, highlight, usedIds);

    if (existing?.id) {
      usedIds.add(existing.id);
    }

    const image = mediaId(existing?.image);
    const payload = {
      title: highlight.title,
      description: highlight.description,
      sortorder: highlight.sortorder,
    };

    if (highlight.researchteam) {
      payload.researchteam = highlight.researchteam;
    }

    if (image) {
      payload.image = image;
    }

    return payload;
  });
}

function assertPublishedResult(department) {
  if (department?.researchhighlightspresent !== true) {
    throw new Error('Research highlights verification failed: the visibility flag is not enabled.');
  }

  const cards = department?.researchhighlightssection?.researchhighlightcards || [];

  if (cards.length !== HIGHLIGHTS.length) {
    throw new Error(
      `Research highlights verification failed: expected ${HIGHLIGHTS.length} cards, found ${cards.length}.`
    );
  }

  for (const expected of HIGHLIGHTS) {
    const actual = cards.find((card) => card?.sortorder === expected.sortorder);

    if (!actual) {
      throw new Error(
        `Research highlights verification failed: missing card with sortorder ${expected.sortorder}.`
      );
    }

    if (actual.title?.trim() !== expected.title) {
      throw new Error(
        `Research highlights verification failed: unexpected title for sortorder ${expected.sortorder}.`
      );
    }

    if (!actual.description?.trim() || actual.description.trim().length < 10) {
      throw new Error(
        `Research highlights verification failed: description missing for sortorder ${expected.sortorder}.`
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

    const existingCards = department.researchhighlightssection?.researchhighlightcards || [];
    const researchhighlightcards = buildCards(existingCards);
    const preservedCount = researchhighlightcards.filter((card) => card.image).length;
    const verticalText =
      department.researchhighlightssection?.verticaltext?.trim() || 'Research Highlights';

    await repository.update({
      documentId: department.documentId,
      locale: LOCALE,
      data: {
        researchhighlightspresent: true,
        researchhighlightssection: {
          verticaltext: verticalText,
          researchhighlightcards,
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

    console.log(
      `Updated and published the ${LOCALE} ${DEPARTMENT_LABEL} research highlights section with ${HIGHLIGHTS.length} flip tiles (preserved images on ${preservedCount}; upload remaining in CMS).`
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
    console.error(`Failed to update the ${DEPARTMENT_LABEL} research highlights section.`);
    console.error(error);
    process.exit(1);
  });
