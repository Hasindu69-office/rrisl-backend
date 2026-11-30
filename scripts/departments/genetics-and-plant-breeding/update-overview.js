'use strict';

const { compileStrapi, createStrapi } = require('@strapi/strapi');

const CONTENT_TYPE_UID =
  'api::genetics-and-plant-breeding-department.genetics-and-plant-breeding-department';
const LOCALE = 'en';
const DEPARTMENT_LABEL = 'Genetics and Plant Breeding';

const OVERVIEW = {
  eyebrow: 'Genetics & Plant Breeding',
  title:
    'Genetic Improvement and Development of High-Yielding, Disease-Resistant, and Climate-Resilient Rubber Clones Through Conventional and Molecular Breeding Approaches.',
  highlightedText: 'Climate-Resilient Clones',
  paragraph:
    'The Genetics and Plant Breeding Department is responsible for the genetic improvement of Hevea brasiliensis through systematic breeding, selection and evaluation of superior genotypes. The Department integrates conventional breeding techniques with molecular and physiological approaches to accelerate the development of improved rubber clones with enhanced productivity, disease resistance, stress tolerance and broader adaptability.',
  points: [
    'Conventional Breeding and Hybridization – Selection of superior parental clones and controlled hand pollination programmes to generate new genetic variability and promising hybrid progenies.',
    'Germplasm Collection, Conservation and Utilization – Introduction, characterization, conservation and utilization of Wickham, Non-Wickham and foreign germplasm to broaden the Sri Lankan rubber breeding base.',
    'Selection and Evaluation of Promising Genotypes – Identification and evaluation of superior genotypes through nursery, Small-Scale Clonal Trials (SSCT), Estate Clonal Trials (ECT) and large-scale field evaluation.',
    'Molecular Breeding and Genetic Characterization – Molecular markers, gene expression analysis and genomic approaches for diversity assessment, early selection and identification of desirable alleles.',
    'Disease Resistance Breeding – Development of rubber clones with enhanced resistance or tolerance to major diseases, particularly CLFD, CLSD and other economically important diseases.',
    'Breeding for Abiotic Stress Tolerance – Identification and development of genotypes with improved drought and environmental stress tolerance through molecular, physiological and field-based screening.',
    'Early Selection Technologies – Molecular, physiological, latex physiological and bark anatomical techniques to identify superior genotypes early and shorten the breeding cycle.',
    'Genetic Diversity and Breeding-Pool Enhancement – Assessment and utilization of genetic diversity to build a broader, more resilient breeding population and reduce narrow clonal vulnerability.',
    'Clone Performance Evaluation and Recommendation – Assessment of yield, growth, physiology, disease tolerance, adaptability and long-term stability to support clone recommendation and release.',
    'Maintenance and Management of Breeding Materials and Trials – Maintenance of parental clones, selected genotypes, hybrid progenies and breeding trials for programme continuity.',
  ],
};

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
    console.error(error);
    process.exit(1);
  });
