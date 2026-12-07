'use strict';

/**
 * Seeds / updates FlipbookContents (table of contents) for
 * Journal of the RRISL 2015 (slug: journal-of-the-rrisl-2015).
 *
 * Printed journal pages map to PDF/flipbook pages with offset +4:
 *   cover(1) + editorial(2) + contents(3) + divider(4) → article page 1 = PDF page 5
 *
 * Usage (from rrisl-backend, after deploying the schema and restarting Strapi once):
 *   npm run update-journal-2015-flipbook-contents
 *   node scripts/e-publications/update-journal-2015-flipbook-contents.js
 *
 * Prerequisites:
 *   1. Deploy publication schema with FlipbookContents + shared.flipbook-content-item
 *   2. Restart Strapi so the new component is registered
 *   3. Publication with slug "journal-of-the-rrisl-2015" already exists
 */

const { compileStrapi, createStrapi } = require('@strapi/strapi');

const CONTENT_TYPE_UID = 'api::publication.publication';
const LOCALE = 'en';
const PUBLICATION_SLUG = 'journal-of-the-rrisl-2015';

/**
 * Client-provided printed page ranges (red-marked Journal 2015 Vol. 95)
 * paired with titles/authors from the journal CONTENTS page.
 * StartPage/EndPage are PDF page numbers used by pdflip goTo().
 */
const FLIPBOOK_CONTENTS = [
  {
    Title:
      'Effect of latex coated coconut fibre on cure characteristics and physico-mechanical properties of natural rubber-coir composites',
    Authors: 'D G Edirisinghe, W D M Sampath and P C Wettasinghe',
    PrintedStartPage: 1,
    PrintedEndPage: 13,
    StartPage: 5,
    EndPage: 17,
    DisplayOrder: 1,
  },
  {
    Title: 'Phenotypic diversity of Sri Lankan rubber clones at their immature stage',
    Authors: 'K K Liyanage and B W A N Baddewithana',
    PrintedStartPage: 14,
    PrintedEndPage: 23,
    StartPage: 18,
    EndPage: 27,
    DisplayOrder: 2,
  },
  {
    Title:
      'Evaluation and utilization of the Hevea germplasm collected from 1981 IRRDB expedition to the Amazon; a review',
    Authors:
      'S P Withanage, D P S T G Attanayake, N E M Jayasekara, K K Liyanage, K B Karunasekara and I D M J Sarath Kumara',
    PrintedStartPage: 24,
    PrintedEndPage: 38,
    StartPage: 28,
    EndPage: 42,
    DisplayOrder: 3,
  },
  {
    Title: 'Raw rubber and viscoelastic properties of organoclay filled latex crepe rubber',
    Authors: 'H G I M Wijesinghe, U N Ratnayake, A Alakolanga and N S Withanage',
    PrintedStartPage: 39,
    PrintedEndPage: 57,
    StartPage: 43,
    EndPage: 61,
    DisplayOrder: 4,
  },
  {
    Title:
      'Insight into prevention of enzymatic browning and increase of antioxidant potential of crepe rubber with ethephon stimulation',
    Authors: 'A P Attanayake, L Karunanayake and A H R L Nilmini',
    PrintedStartPage: 58,
    PrintedEndPage: 65,
    StartPage: 62,
    EndPage: 69,
    DisplayOrder: 5,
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
    console.error('Failed to update Journal 2015 FlipbookContents.');
    console.error(error);
    process.exit(1);
  });
