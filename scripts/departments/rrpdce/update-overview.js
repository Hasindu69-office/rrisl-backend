'use strict';

const { compileStrapi, createStrapi } = require('@strapi/strapi');

const CONTENT_TYPE_UID =
  'api::raw-rubber-process-development-and-chemical-engineering-department.raw-rubber-process-development-and-chemical-engineering-department';
const LOCALE = 'en';
const DEPARTMENT_LABEL = 'RRPD & CE';

const OVERVIEW = {
  eyebrow: 'RRPD & CE',
  title: 'Innovative, Sustainable and Value-Added Natural Rubber Processing Technologies',
  highlightedText: 'Natural Rubber Processing',
  paragraph:
    'The Raw Rubber Process Development and Chemical Engineering (RRPD&CE) Department conducts research focusing on the development of innovative, sustainable and value-added natural rubber processing technologies.',
  points: [
    'Development of advanced natural rubber materials through the incorporation of nanomaterials, including graphene oxide and multi-walled carbon nanotubes.',
    'Development of value-added raw rubbers, including reinforced natural raw rubber, rubber nanocomposites and nanomaterial-incorporated adhesives.',
    'Improvement and optimization of conventional natural rubber processing technologies, including Ribbed Smoked Sheet (RSS), crepe rubber, and centrifuged latex.',
    'Development of environmentally friendly processing chemicals and techniques, including alternative latex preservatives, coagulants and low-nitrogen natural rubber.',
    'Development of energy-efficient rubber drying technologies to improve processing efficiency and reduce production costs.',
    'Development of sustainable rubber processing systems, focusing on wastewater treatment, water conservation, waste minimization and resource recovery.',
    'Improvement of raw rubber quality through process optimization, quality evaluation and advanced analytical techniques.',
    "Technology transfer and industry collaboration to promote innovative processing technologies, improve productivity and enhance the competitiveness of Sri Lanka's natural rubber industry.",
  ],
};

function logYupDetails(error) {
  if (error?.details?.errors) {
    console.error(JSON.stringify(error.details.errors, null, 2));
  }
}

async function findDepartment(repository) {
  const populate = {
    introductionsection: {
      populate: {
        sectionheader: true,
        points: {
          populate: {
            icon: true,
          },
        },
        videothumbnail: true,
        backgroundimage: true,
        featureimage: true,
      },
    },
  };

  return (
    (await repository.findFirst({ locale: LOCALE, status: 'published', populate })) ||
    repository.findFirst({ locale: LOCALE, status: 'draft', populate })
  );
}

function getReusableIconId(department) {
  const points = department?.introductionsection?.points;

  if (!Array.isArray(points)) {
    return null;
  }

  for (const point of points) {
    const iconId = point?.icon?.id;

    if (iconId) {
      return iconId;
    }
  }

  return null;
}

async function findFallbackIconId(strapi) {
  const files = await strapi.db.query('plugin::upload.file').findMany({
    where: {
      mime: { $containsi: 'image' },
    },
    limit: 20,
  });

  for (const file of files || []) {
    const name = `${file?.name || ''} ${file?.hash || ''}`.toLowerCase();

    if (
      name.includes('thumbnail_') ||
      name.includes('small_') ||
      name.includes('medium_') ||
      name.includes('large_')
    ) {
      continue;
    }

    if (Number.isInteger(file?.id)) {
      return file.id;
    }
  }

  return null;
}

function mediaId(media) {
  return Number.isInteger(media?.id) ? media.id : null;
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

    const introduction = department.introductionsection || {};
    let iconId = getReusableIconId(department);

    if (!iconId) {
      iconId = await findFallbackIconId(app);
    }

    if (!iconId) {
      throw new Error(
        'No overview point icon is available to reuse. Upload any image in Media Library (or set one overview point icon in CMS), then re-run this script.'
      );
    }

    const preservedUrl = introduction.url?.trim() || null;
    const videoUrl = preservedUrl || 'https://www.rrisl.gov.lk';

    if (!preservedUrl) {
      console.warn(
        'No existing overview video URL found. Wrote a temporary placeholder URL; replace it in CMS when you upload the department video.'
      );
    }

    const introductionPayload = {
      sectionheader: {
        eyebrow: OVERVIEW.eyebrow,
        title: OVERVIEW.title,
        hightlightedtext: OVERVIEW.highlightedText,
        alignment: 'left',
      },
      paragraph: OVERVIEW.paragraph,
      points: OVERVIEW.points.map((point) => ({
        point,
        icon: iconId,
      })),
      videotitle: introduction.videotitle?.trim() || DEPARTMENT_LABEL,
      url: videoUrl,
      includethumbnail: introduction.includethumbnail === true,
    };

    const backgroundimage = mediaId(introduction.backgroundimage);
    const featureimage = mediaId(introduction.featureimage);
    const videothumbnail = mediaId(introduction.videothumbnail);

    if (backgroundimage) introductionPayload.backgroundimage = backgroundimage;
    if (featureimage) introductionPayload.featureimage = featureimage;
    if (videothumbnail) introductionPayload.videothumbnail = videothumbnail;

    await repository.update({
      documentId: department.documentId,
      locale: LOCALE,
      data: {
        introductionsection: introductionPayload,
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
      populate: {
        introductionsection: {
          populate: {
            points: true,
          },
        },
      },
    });

    const pointCount = updatedDepartment?.introductionsection?.points?.length || 0;

    if (pointCount !== OVERVIEW.points.length) {
      throw new Error(
        `Overview verification failed: expected ${OVERVIEW.points.length} points, found ${pointCount}.`
      );
    }

    console.log(
      `Updated and published the ${LOCALE} ${DEPARTMENT_LABEL} overview with ${pointCount} focus areas (video/images left for CMS when missing).`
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
    console.error(`Failed to update the ${DEPARTMENT_LABEL} overview.`);
    logYupDetails(error);
    console.error(error);
    process.exit(1);
  });
