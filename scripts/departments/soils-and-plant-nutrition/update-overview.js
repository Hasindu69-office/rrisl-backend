'use strict';

const { compileStrapi, createStrapi } = require('@strapi/strapi');

const CONTENT_TYPE_UID =
  'api::soils-and-plant-nutrition-department.soils-and-plant-nutrition-department';
const LOCALE = 'en';
const DEPARTMENT_LABEL = 'Soils & Plant Nutrition';

const OVERVIEW = {
  eyebrow: 'Soils & Plant Nutrition',
  title: 'Soil Fertility, Plant Nutrition and Sustainable Soil Management for Rubber',
  highlightedText: 'Sustainable Soil Management',
  paragraph:
    'The Soils and Plant Nutrition Department (SPND) of the Rubber Research Institute of Sri Lanka (RRISL) is responsible for research, development and advisory services related to soil fertility, plant nutrition and sustainable soil management in rubber cultivation. Its major functions include improving soil fertility, enhancing fertilizer and nutrient-use efficiency, and promoting sustainable soil, water and weed management practices. The Department conducts research on innovative fertilizer technologies, environmentally friendly agricultural practices, land suitability assessment, soil and nutrient mapping, and precision agriculture. It provides technical, advisory and consultancy services, including site-specific fertilizer recommendations, land suitability assessments and laboratory analysis of soil, plant, fertilizer and organic materials. Furthermore, the Department serves as a technical and information resource centre for the rubber industry while contributing to stakeholder training, capacity development and evidence-based decision-making.',
  points: [
    'Improving soil fertility in rubber growing lands through research-based nutrient and soil management approaches.',
    'Enhancing fertilizer and nutrient-use efficiency to support economical and sustainable rubber cultivation.',
    'Promoting sustainable soil, water and weed management practices in rubber plantations.',
    'Developing innovative fertilizer technologies and environmentally friendly agricultural practices for rubber.',
    'Conducting land suitability assessment to guide rubber expansion and corrective management measures.',
    'Soil and nutrient mapping with precision agriculture tools for site-specific decision support.',
    'Laboratory analysis and advisory services for soil, plant, fertilizer and organic materials.',
    'Serving as a technical information resource centre with stakeholder training and capacity development.',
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
