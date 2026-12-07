'use strict';

/**
 * Seeds / updates FlipbookContents (table of contents) for
 * Journal of the RRISL 2016 (slug: journal-of-the-rrisl-2016).
 *
 * Printed journal pages map to PDF/flipbook pages with offset +4:
 *   cover(1) + editorial(2) + contents(3) + divider(4) → article page 1 = PDF page 5
 *
 * Usage (from rrisl-backend, after deploying the schema and restarting Strapi once):
 *   npm run update-journal-2016-flipbook-contents
 *   node scripts/e-publications/update-journal-2016-flipbook-contents.js
 *
 * Prerequisites:
 *   1. Deploy publication schema with FlipbookContents + shared.flipbook-content-item
 *   2. Restart Strapi so the new component is registered
 *   3. Publication with slug "journal-of-the-rrisl-2016" already exists
 */

const { compileStrapi, createStrapi } = require('@strapi/strapi');

const CONTENT_TYPE_UID = 'api::publication.publication';
const LOCALE = 'en';
const PUBLICATION_SLUG = 'journal-of-the-rrisl-2016';

/**
 * Client-provided printed page ranges (red-marked Journal 2016 Vol. 96)
 * paired with titles/authors from the journal CONTENTS page.
 * StartPage/EndPage are PDF page numbers used by pdflip goTo().
 */
const FLIPBOOK_CONTENTS = [
  {
    Title:
      'Property improvements of natural rubber and low density polyethylene blends through dynamic vulcanization',
    Authors: 'W D M Sampath, D G Edirisinghe and S M Egodage',
    PrintedStartPage: 1,
    PrintedEndPage: 11,
    StartPage: 5,
    EndPage: 15,
    DisplayOrder: 1,
  },
  {
    Title:
      'Early growth of rubber in the Dry Zone of Sri Lanka: an investigation in Vavuniya District',
    Authors:
      'S M M Iqbal, V H L Rodrigo, E S Munasinghe, B M D C Balasooriya, K V V S Kudaligama, P M M Jayathilake and R P S Randunu',
    PrintedStartPage: 12,
    PrintedEndPage: 23,
    StartPage: 16,
    EndPage: 27,
    DisplayOrder: 2,
  },
  {
    Title:
      'Effectiveness of low frequency harvesting systems in rubber smallholder sector of Eastern province (IL2) of Sri Lanka',
    Authors:
      'R G N Lakshman, K V V S Kudaligama, V H L Rodrigo, A Nugawela, A P Attanayake, M E P Perera and P D T L Madushani',
    PrintedStartPage: 24,
    PrintedEndPage: 32,
    StartPage: 28,
    EndPage: 36,
    DisplayOrder: 3,
  },
  {
    Title:
      'Treatment with nitric oxide and seed coat removal improve germination and growth of rubber (Hevea brasiliensis)',
    Authors:
      'N M C Nayanakantha, K D Madushani, L A R Amarathunga, G A S Wijesekera, P D Pathirana, W Karunatilake, D L N de Zoysa, M N de Alwis, R Handagampoda and P Seneviratne',
    PrintedStartPage: 33,
    PrintedEndPage: 49,
    StartPage: 37,
    EndPage: 53,
    DisplayOrder: 4,
  },
  {
    Title:
      'Exogenous application of Salicylic Acid alleviates drought stress of rubber nursery plants in the Intermediate Zone of Sri Lanka',
    Authors:
      'S A Nakandala, K D N Weerasinghe, P Seneviratne, S M M Iqbal, W G D Lakmini and P M P S Vijithasiri',
    PrintedStartPage: 50,
    PrintedEndPage: 58,
    StartPage: 54,
    EndPage: 62,
    DisplayOrder: 5,
  },
  {
    Title:
      'Effect of using sub soil with organic materials as a substitute to top soil in potting medium of rubber nurseries',
    Authors:
      'R P Hettiarachchi, V Edirimanna, A Thewarapperuma, T Gunathilake, E de Silva, J A S Chandrasiri and G C Malawaraarachchi',
    PrintedStartPage: 59,
    PrintedEndPage: 68,
    StartPage: 63,
    EndPage: 72,
    DisplayOrder: 6,
  },
];

const POPULATE = {
  CoverImage: true,
  PublicationDocument: true,
  publication_categories: true,
  FlipbookContents: true,
};

function mediaId(media) {
  return Number.isInteger(media?.id) ? media.id : null;
}

function relationIds(relation) {
  if (!Array.isArray(relation)) {
    return undefined;
  }

  const ids = relation
    .map((item) => (Number.isInteger(item?.id) ? item.id : null))
    .filter((id) => id !== null);

  return ids.length > 0 ? ids : undefined;
}

async function findPublication(repository) {
  const published = await repository.findMany({
    locale: LOCALE,
    status: 'published',
    filters: { slug: { $eq: PUBLICATION_SLUG } },
    populate: POPULATE,
    limit: 1,
  });

  if (published?.[0]?.documentId) {
    return published[0];
  }

  const drafts = await repository.findMany({
    locale: LOCALE,
    status: 'draft',
    filters: { slug: { $eq: PUBLICATION_SLUG } },
    populate: POPULATE,
    limit: 1,
  });

  return drafts?.[0] || null;
}

function buildUpdatePayload(existing) {
  const coverImageId = mediaId(existing?.CoverImage);
  const documentId = mediaId(existing?.PublicationDocument);
  const categoryIds = relationIds(existing?.publication_categories);

  const payload = {
    FlipbookContents: FLIPBOOK_CONTENTS.map((entry) => ({
      Title: entry.Title,
      Authors: entry.Authors,
      StartPage: entry.StartPage,
      EndPage: entry.EndPage,
      PrintedStartPage: entry.PrintedStartPage,
      PrintedEndPage: entry.PrintedEndPage,
      DisplayOrder: entry.DisplayOrder,
    })),
  };

  // Preserve required media / relation fields on update.
  if (coverImageId) {
    payload.CoverImage = coverImageId;
  }

  if (documentId) {
    payload.PublicationDocument = documentId;
  }

  if (categoryIds) {
    payload.publication_categories = categoryIds;
  }

  if (existing?.CoverImgAltText) {
    payload.CoverImgAltText = existing.CoverImgAltText;
  }

  if (Number.isInteger(existing?.DisplayOrder)) {
    payload.DisplayOrder = existing.DisplayOrder;
  }

  if (typeof existing?.IsActive === 'boolean') {
    payload.IsActive = existing.IsActive;
  }

  return payload;
}

async function main() {
  const appContext = await compileStrapi({ appDir: process.cwd() });
  const app = createStrapi(appContext);

  try {
    await app.load();

    const repository = app.documents(CONTENT_TYPE_UID);
    const publication = await findPublication(repository);

    if (!publication?.documentId) {
      throw new Error(
        `Publication with slug "${PUBLICATION_SLUG}" was not found (${CONTENT_TYPE_UID}).`
      );
    }

    await repository.update({
      documentId: publication.documentId,
      locale: LOCALE,
      data: buildUpdatePayload(publication),
    });

    await repository.publish({
      documentId: publication.documentId,
      locale: LOCALE,
    });

    const published = await repository.findOne({
      documentId: publication.documentId,
      locale: LOCALE,
      status: 'published',
      populate: POPULATE,
    });

    const contents = Array.isArray(published?.FlipbookContents)
      ? published.FlipbookContents
      : [];

    if (contents.length !== FLIPBOOK_CONTENTS.length) {
      throw new Error(
        `Verification failed: expected ${FLIPBOOK_CONTENTS.length} FlipbookContents entries, found ${contents.length}.`
      );
    }

    const firstStart = contents[0]?.StartPage;
    if (firstStart !== 5) {
      throw new Error(
        `Verification failed: first entry StartPage should be 5 (PDF page), found ${firstStart}.`
      );
    }

    console.log(
      `Updated and published FlipbookContents for "${published?.title || PUBLICATION_SLUG}" (${LOCALE}).`
    );
    console.log(`  documentId: ${published.documentId}`);
    console.log(`  entries: ${contents.length}`);
    for (const entry of contents) {
      const printed =
        entry.PrintedStartPage && entry.PrintedEndPage
          ? `printed ${entry.PrintedStartPage}-${entry.PrintedEndPage}`
          : 'printed n/a';
      console.log(
        `  ${entry.DisplayOrder}. PDF ${entry.StartPage}-${entry.EndPage || entry.StartPage} (${printed}) — ${String(entry.Title).slice(0, 72)}…`
      );
    }
  } finally {
    if (app.isLoaded) {
      await app.destroy();
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Failed to update Journal 2016 FlipbookContents.');
    console.error(error);
    process.exit(1);
  });
