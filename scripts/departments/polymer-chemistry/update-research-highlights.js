'use strict';

const { compileStrapi, createStrapi } = require('@strapi/strapi');

const CONTENT_TYPE_UID = 'api::polymer-chemistry-department.polymer-chemistry-department';
const LOCALE = 'en';
const DEPARTMENT_LABEL = 'Polymer Chemistry';

const HIGHLIGHTS = [
  {
    title:
      'Development of an Environmentally friendly Preservative System for Concentrated Natural Rubber Latex Using Nano Zinc Oxide',
    description:
      'This study investigated the potential of nano zinc oxide (nanoZnO) as a replacement for conventional zinc oxide in the low-ammonia TMTD/ZnO (LATZ) preservative system used for concentrated natural rubber latex. The incorporation of nanoZnO significantly improved latex preservation by reducing volatile fatty acid (VFA) development and enhancing mechanical stability time (MST) during storage. The preserved latex also produced vulcanized films with tensile and tear properties comparable to those obtained using the conventional preservative system. Statistical analysis identified suitable nanoZnO-based formulations that maintained latex quality for up to 55 and 75 days, respectively. The findings demonstrate the potential of nanoZnO as an effective secondary preservative, allowing a reduction in conventional preservative chemicals while maintaining the quality and performance of concentrated natural rubber latex.',
    researchteam: 'Y.R. Somarathna, I.H.K. Samarasinghe, S. Siriwardena, and D. De Silva',
    sortorder: 1,
  },
  {
    title:
      'Development of Property Correlations for Nitrosamine Safe Binary Accelerator Systems in Sulfur Vulcanized Natural Rubber',
    description:
      'Nitrosamines, potential carcinogens formed from conventional rubber accelerators, have raised significant environmental and occupational health concerns, further intensified by stringent regulations. This study developed nitrosamine-safe binary accelerator systems for sulfur-vulcanized natural rubber using DIXP with TBzTD, ZBeC, and TBBS. The effects of single and binary systems on cure, mechanical, dynamic-mechanical, and thermal properties were evaluated. While DIXP alone performed poorly, DIXP/TBBS (0.6/1.4), DIXP/TBzTD (1.4/0.6), and DIXP/ZBeC (1.4/0.6) exhibited superior properties and cured faster. A reaction mechanism was proposed from TGA-FTIR and GC-MS analyses, established property correlations for nitrosamine-safe accelerator systems and offered strategies for developing sustainable rubber products.',
    researchteam:
      'I.H.K. Samarasinghe, D.G. Edirisinghe, Prof Shantha Walpalage & Prof. Shantha Egodage',
    sortorder: 2,
  },
  {
    title: 'Development of Sustainable Natural Rubber Composites Using Mica Mining Waste',
    description:
      'Waste mica powder obtained from the mining industry in Sri Lanka was successfully exfoliated as a value-addition step to local mica and investigated for incorporation of processed waste mica into both dry rubber compounds and natural rubber latex foam composites. Studies demonstrated that processed mica waste could reinforce natural rubber latex foams by enhancing tensile strength, tear strength, modulus and thermal resistance. Its application in both centrifuged and creamed natural rubber latex revealed opportunities to produce foam composites with improved biodegradability and antibacterial properties, while reducing extractable protein content. Further investigations compared waste mica with conventional carbon black and demonstrated its potential as an environmentally friendly filler at lower loading levels. Exfoliation and latex-stage incorporation improved filler–rubber interactions, tensile properties, abrasion resistance and processability, and established the influence of mica and latex type on structural, thermal and electrical properties of natural latex foam composites.',
    researchteam:
      'Y.R. Somaratne, S. Siriwardena, D.V.D. Mallikarachchi and Shani Rupasinghe',
    sortorder: 3,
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
    if (error?.details?.errors) {
      console.error(JSON.stringify(error.details.errors, null, 2));
    }
    console.error(error);
    process.exit(1);
  });
