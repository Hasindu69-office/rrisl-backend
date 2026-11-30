'use strict';

/**
 * Seeds / updates the English Library Page single type from the client PDF copy.
 * Images and PDF request forms are left for manual upload in Strapi Admin —
 * any already-uploaded media IDs are preserved.
 *
 * Usage (from rrisl-backend):
 *   npm run update-library-page
 *   node scripts/library/update-library-page.js
 *
 * Prerequisites:
 *   1. Deploy the library-page content type and restart Strapi once.
 *   2. Enable Public -> find on Library Page (Settings -> Users & Permissions).
 */

const { compileStrapi, createStrapi } = require('@strapi/strapi');

const CONTENT_TYPE_UID = 'api::library-page.library-page';
const LOCALE = 'en';

const PAGE_DATA = {
  pagehero: {
    PageTitle: 'The Library',
    backgroundImageAlt: 'RRISL library reading room',
    Breadcrumb: [
      { label: 'Home', href: '/' },
      { label: 'The Library', href: '/library' },
    ],
  },
  aboutsection: {
    eyebrow: 'Information & Knowledge',
    title: 'About the',
    hightlightedtext: 'Library',
    alignment: 'left',
  },
  aboutparagraphs: [
    'The Library of the Rubber Research Institute of Sri Lanka (RRISL), located at Dartonfield, was established in 1953 with the primary responsibility of meeting the information needs of the rubber sector. Subsequently, the Ratmalana Library was established in 1975, and the collection of books and periodicals related to rubber technology was transferred to the Ratmalana Library to facilitate access to specialized information resources.',
    'The primary objective of the RRISL Library is to provide relevant and up-to-date information resources and services to research scientists, extension officers, and the general public. The Library supports research, development, and extension activities by facilitating access to scientific literature, technical information, and other knowledge resources essential for the effective implementation of research and development programmes in the rubber industry. Through its information services and resource facilities, the Library plays an important role in supporting knowledge dissemination, research advancement, and the sustainable development of Sri Lanka\'s rubber sector.',
  ],
  activitiessection: {
    eyebrow: 'What we do',
    title: 'Major',
    hightlightedtext: 'Activities',
    alignment: 'left',
  },
  activities: [
    'Collecting, disseminating of information on natural rubber and related areas.',
    'Maintaining processing and publishing of institute\'s regular publications.',
    'Participation in AGRINET activities.',
  ],
  librariansection: {
    eyebrow: 'Meet the team',
    title: 'About the',
    hightlightedtext: 'Librarian',
    alignment: 'left',
  },
  librarian: {
    name: 'Mrs. Chanika Wijesekara',
    role: 'Librarian & Publication Officer',
    education: 'BA (SL), MSSc (SL), PhD (SL - Reading)',
    phone: '074 3246672',
    emails: ['chaniwijesekara@gmail.com', 'chanikaw@rrisl.gov.lk'],
    paragraphs: [
      'Mrs. Chanika Wijesekara is currently serving as the Librarian and Publication Officer at the Rubber Research Institute of Sri Lanka (RRISL). She holds a Bachelor of Arts Special Degree in Library and Information Science from the University of Kelaniya, which she completed in 2015 with Second Class Upper Division Honours. In 2017, she successfully completed the Diploma in Tamil (Basic Course) at the Institute of Human Resource Advancement, University of Colombo. Subsequently, she obtained her Master of Social Sciences (MSSc) degree from the University of Kelaniya in 2019. She is currently reading for a PhD at the University of Kelaniya.',
      'Mrs. Wijesekara has a strong academic and research background, with more than eight research articles published in academic journals, institutional bulletins, and local and international conference proceedings. Her academic interests and professional experience encompass library and information science, research, academic publications, and knowledge management. Through her professional responsibilities at RRISL, she contributes to the management and development of library resources, dissemination of research information, and coordination of institutional publications.',
    ],
  },
  servicessection: {
    eyebrow: 'How we help',
    title: 'Library',
    hightlightedtext: 'Services',
    alignment: 'left',
  },
  services: [
    { title: 'Lending' },
    { title: 'Reference' },
    {
      title: 'Inter-Library Loans',
      description: 'Submit a request to borrow materials from partner libraries.',
      requestformlabel: 'Request form',
    },
    { title: 'Photocopying' },
    { title: 'Indexing Services' },
    { title: 'Content Pages Service' },
    { title: 'Current Awareness Services' },
    { title: 'Selective Dissemination of Information (SDI) Services' },
    {
      title: 'Document Delivery Service',
      description: 'Request delivery of journal articles and research documents.',
      requestformlabel: 'Request form',
    },
    { title: 'Internet Searching' },
  ],
  articlefeature: {
    eyebrow: 'Featured reading',
    title:
      'පුස්තකාලය හා ප්‍රකාශන අංශය මගින් රබර් ක්ෂේත්‍රයට සිදුවන නිහඬ මෙහෙවර',
    supportingText:
      'Explore how the Library and Publication Unit quietly supports research, extension, and knowledge sharing across Sri Lanka\'s rubber sector.',
    buttonLabel: 'Read article',
  },
};

const POPULATE = {
  pagehero: {
    populate: {
      backgroundImage: true,
      Breadcrumb: true,
    },
  },
  aboutsection: true,
  aboutparagraphs: true,
  activitiessection: true,
  activities: true,
  librariansection: true,
  librarian: {
    populate: {
      email: true,
      paragraph: true,
      portrait: true,
    },
  },
  servicessection: true,
  services: {
    populate: {
      requestform: true,
    },
  },
  articlefeature: {
    populate: {
      document: true,
    },
  },
};

function mediaId(media) {
  return Number.isInteger(media?.id) ? media.id : null;
}

function normalizeTitle(value) {
  return `${value || ''}`
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function findExistingService(existingServices, title) {
  if (!Array.isArray(existingServices)) {
    return null;
  }

  const target = normalizeTitle(title);
  return (
    existingServices.find((service) => normalizeTitle(service?.title) === target) || null
  );
}

async function findLibraryPage(repository) {
  return (
    (await repository.findFirst({
      locale: LOCALE,
      status: 'published',
      populate: POPULATE,
    })) ||
    repository.findFirst({
      locale: LOCALE,
      status: 'draft',
      populate: POPULATE,
    })
  );
}

function buildPayload(existing) {
  const existingHeroImageId = mediaId(existing?.pagehero?.backgroundImage);
  const existingPortraitId = mediaId(existing?.librarian?.portrait);
  const existingArticleDocumentId = mediaId(existing?.articlefeature?.document);
  const existingServices = existing?.services || [];

  const pagehero = {
    PageTitle: PAGE_DATA.pagehero.PageTitle,
    backgroundImageAlt: PAGE_DATA.pagehero.backgroundImageAlt,
    Breadcrumb: PAGE_DATA.pagehero.Breadcrumb,
  };

  if (existingHeroImageId) {
    pagehero.backgroundImage = existingHeroImageId;
  }

  const librarian = {
    name: PAGE_DATA.librarian.name,
    role: PAGE_DATA.librarian.role,
    education: PAGE_DATA.librarian.education,
    phone: PAGE_DATA.librarian.phone,
    email: PAGE_DATA.librarian.emails.map((email) => ({ email })),
    paragraph: PAGE_DATA.librarian.paragraphs.map((paragraph) => ({ paragraph })),
  };

  if (existingPortraitId) {
    librarian.portrait = existingPortraitId;
  }

  const services = PAGE_DATA.services.map((service) => {
    const existingService = findExistingService(existingServices, service.title);
    const payload = {
      title: service.title,
    };

    if (service.description) {
      payload.description = service.description;
    }

    if (service.requestformlabel) {
      payload.requestformlabel = service.requestformlabel;
    }

    const requestFormId = mediaId(existingService?.requestform);
    if (requestFormId) {
      payload.requestform = requestFormId;
    }

    return payload;
  });

  const articlefeature = {
    eyebrow: PAGE_DATA.articlefeature.eyebrow,
    title: PAGE_DATA.articlefeature.title,
    supportingText: PAGE_DATA.articlefeature.supportingText,
    buttonLabel: PAGE_DATA.articlefeature.buttonLabel,
  };

  if (existingArticleDocumentId) {
    articlefeature.document = existingArticleDocumentId;
  }

  return {
    pagehero,
    aboutsection: PAGE_DATA.aboutsection,
    aboutparagraphs: PAGE_DATA.aboutparagraphs.map((paragraph) => ({ paragraph })),
    activitiessection: PAGE_DATA.activitiessection,
    activities: PAGE_DATA.activities.map((text) => ({ text })),
    librariansection: PAGE_DATA.librariansection,
    librarian,
    servicessection: PAGE_DATA.servicessection,
    services,
    articlefeature,
  };
}

async function main() {
  const appContext = await compileStrapi({ appDir: process.cwd() });
  const app = createStrapi(appContext);

  try {
    await app.load();

    const repository = app.documents(CONTENT_TYPE_UID);
    let page = await findLibraryPage(repository);
    let created = false;

    if (!page?.documentId) {
      console.log('No English Library Page found. Creating a new draft entry...');
      page = await repository.create({
        locale: LOCALE,
        data: buildPayload(null),
      });
      created = true;
    }

    if (!page?.documentId) {
      throw new Error(
        `Failed to create or find Library Page document (${CONTENT_TYPE_UID}).`
      );
    }

    if (!created) {
      await repository.update({
        documentId: page.documentId,
        locale: LOCALE,
        data: buildPayload(page),
      });
    }

    await repository.publish({
      documentId: page.documentId,
      locale: LOCALE,
    });

    const published = await repository.findOne({
      documentId: page.documentId,
      locale: LOCALE,
      status: 'published',
      populate: POPULATE,
    });

    const aboutCount = published?.aboutparagraphs?.length || 0;
    const activityCount = published?.activities?.length || 0;
    const serviceCount = published?.services?.length || 0;
    const librarianName = published?.librarian?.name || '(missing)';
    const hasHeroImage = Boolean(mediaId(published?.pagehero?.backgroundImage));
    const hasPortrait = Boolean(mediaId(published?.librarian?.portrait));
    const hasArticlePdf = Boolean(mediaId(published?.articlefeature?.document));
    const requestFormCount = (published?.services || []).filter((service) =>
      Boolean(mediaId(service?.requestform))
    ).length;

    if (aboutCount !== PAGE_DATA.aboutparagraphs.length) {
      throw new Error(
        `Verification failed: expected ${PAGE_DATA.aboutparagraphs.length} about paragraphs, found ${aboutCount}.`
      );
    }

    if (activityCount !== PAGE_DATA.activities.length) {
      throw new Error(
        `Verification failed: expected ${PAGE_DATA.activities.length} activities, found ${activityCount}.`
      );
    }

    if (serviceCount !== PAGE_DATA.services.length) {
      throw new Error(
        `Verification failed: expected ${PAGE_DATA.services.length} services, found ${serviceCount}.`
      );
    }

    console.log(
      `${created ? 'Created' : 'Updated'} and published Library Page (${LOCALE}).`
    );
    console.log(`  Librarian: ${librarianName}`);
    console.log(`  About paragraphs: ${aboutCount}`);
    console.log(`  Activities: ${activityCount}`);
    console.log(`  Services: ${serviceCount}`);
    console.log(
      `  Media still for manual upload -> hero image: ${hasHeroImage ? 'set' : 'missing'}, librarian portrait: ${hasPortrait ? 'set' : 'missing'}, article PDF: ${hasArticlePdf ? 'set' : 'missing'}, service request forms: ${requestFormCount}/${serviceCount}`
    );
    console.log(
      '  Upload in Admin: pagehero.backgroundImage, librarian.portrait, Inter-Library Loans + Document Delivery requestform PDFs, articlefeature.document PDF.'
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
    console.error('Failed to update the Library Page.');
    console.error(error);
    process.exit(1);
  });
