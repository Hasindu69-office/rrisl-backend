'use strict';

const { compileStrapi, createStrapi } = require('@strapi/strapi');

const CONTENT_TYPE_UID = 'api::advisory-services-department.advisory-services-department';
const LOCALE = 'en';
const DEPARTMENT_LABEL = 'Advisory Services';

const HIGHLIGHTS = [
  {
    title: 'Rubber Farming Service Providers — Rain guarding',
    description: 'Introduction of RFSP rain-guard technicians into the rubber sector — 2025.',
    sortorder: 1,
  },
  {
    title: 'Cyber extension service for rubber farming',
    description: 'Introduction of a cyber-extension service supporting rubber farming technology transfer — 2024.',
    sortorder: 2,
  },
  {
    title: 'Rubber Farming Service Providers (RFSP)',
    description: 'Introduction of Rubber Farming Service Providers as entrepreneurs into the rubber sector — 2023–2024.',
    sortorder: 3,
  },
  {
    title: 'NVQ competency-based assessors',
    description:
      'Introduction of competency-based assessors for rubber harvesting assistants at NVQ Level 3 — 2023–2024.',
    sortorder: 4,
  },
  {
    title: 'Kirithura Adyana Kendraya',
    description: 'Establishment of Kirithura Adyana Kendraya at the Moneragala sub-station — 2020–2022.',
    sortorder: 5,
  },
  {
    title: 'New fuel wood growing models',
    description:
      'Introduction and establishment of new fuel-wood growing models on selected smallholder rubber lands — 2017–2020.',
    sortorder: 6,
  },
  {
    title: 'Pera gaman rubber gammana (model village)',
    description:
      'Establishment of the Botale model village (Mr K.P. Somasiri / Best farmer 2014) — 2012–2015.',
    sortorder: 7,
  },
  {
    title: 'Expansion to non-traditional areas',
    description:
      'Expansion of rubber cultivation to Moneragala, Ampara, Anuradhapura and Vavuniya districts — 2011–2014.',
    sortorder: 8,
  },
  {
    title: 'FSC certification for smallholders',
    description: 'Introduction of FSC certification for smallholders as a group approach — 2009–2010.',
    sortorder: 9,
  },
  {
    title: 'Rain-guard subsidy programme',
    description: 'Introduction of the subsidy programme on rain-guard — 2003.',
    sortorder: 10,
  },
  {
    title: 'Mature fertilizer subsidy programme',
    description: 'Introduction of the subsidy programme on mature fertilizer — 2005.',
    sortorder: 11,
  },
  {
    title: 'Group Processing Centre / FSC — Pandeniya',
    description: 'Introduction of the Group Processing Centre / FSC at Pandeniya — 2006.',
    sortorder: 12,
  },
  {
    title: 'Mobile Tapping Training Schools',
    description: 'Introduction of Mobile Tapping Training Schools for rubber harvesting assistants — 2007.',
    sortorder: 13,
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
    if (error?.details?.errors) {
      console.error(JSON.stringify(error.details.errors, null, 2));
    }
    console.error(error);
    process.exit(1);
  });
