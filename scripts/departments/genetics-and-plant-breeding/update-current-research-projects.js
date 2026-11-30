'use strict';

const { compileStrapi, createStrapi } = require('@strapi/strapi');

const CONTENT_TYPE_UID =
  'api::genetics-and-plant-breeding-department.genetics-and-plant-breeding-department';
const LOCALE = 'en';
const DEPARTMENT_LABEL = 'Genetics and Plant Breeding';

const PROJECTS = [
  {
    title: 'Annual Hand Pollination Programme',
    description:
      'Generation of new genetically diverse Hevea progenies annually. Selection of superior parental clones and implementation of controlled hand-pollination programmes to generate new genetic variability and promising hybrid progenies.',
    researchteam:
      'Dr K.K. Liyanage, Dr. N. Galagedara, Mrs. T. Waduge, Mr T.M.S.K. Gunasekara, Mr A. Baddewithana',
    sortorder: 1,
  },
  {
    title:
      'Preliminary evaluation of the newly developed genotypes at the HP mother plant nursery',
    description:
      'Preliminary screening and selection of vigorous, healthy and morphologically superior genotypes for subsequent evaluation. Strengthening the early-generation selection process by identifying promising HP-derived genotypes at the mother-plant nursery stage, thereby accelerating the progression of superior genetic materials towards advanced clonal evaluation.',
    researchteam:
      'Dr K.K. Liyanage, Dr. N. Galagedara, Mrs. T. Waduge, Mr T.M.S.K. Gunasekara, Mrs. A.K. Gamage, Mr A. Baddewithana, Mrs. N.S. Jayasinghe',
    sortorder: 2,
  },
  {
    title:
      'Evaluation of new genotypes selected from the mother plant nursery under Small-scale Trials (SSCTs)',
    description:
      'Evaluation of superior genotypes selected from the HP mother plant nursery to assess their clonal performance under field conditions. Genetic potential of the superior genotypes is identified under experimental conditions to select the best genotypes that show high genetic potential for yield and girth, along with other important characters.',
    researchteam:
      'Dr K.K. Liyanage, Dr. N. Galagedara, Mrs. T. Waduge, Mr T.M.S.K. Gunasekara, Mrs. A.K. Gamage, Mr A. Baddewithana, Mrs. N.S. Jayasinghe',
    sortorder: 3,
  },
  {
    title:
      'Evaluation of selected HP entries and clones under Estate Collaborative Trials (ECTs)',
    description:
      'Evaluate the field performance of selected HP entries, newly developed clones, and registered clones under estate-scale, commercial conditions. Validation of the growth, yield potential, physiological stability, disease tolerance and environmental adaptability of promising HP-derived genotypes and selected clones under commercial estate conditions, providing the scientific basis for upgrading the national rubber clonal portfolio.',
    researchteam:
      'Dr K.K. Liyanage, Dr. N. Galagedara, Mrs. T. Waduge, Mr T.M.S.K. Gunasekara, Mrs. A.K. Gamage, Mr A. Baddewithana, Mrs. N.S. Jayasinghe',
    sortorder: 4,
  },
  {
    title:
      'Evaluation of selected HP entries/clones with smallholders in traditional and non-traditional areas (SRTs)',
    description:
      'Establishment and evaluation of selected HP-derived entries and promising clones in collaboration with smallholder rubber growers under actual smallholder farming conditions. Identification and validation of high-performing, adaptable and disease-tolerant rubber clones under smallholder farming conditions, supporting the expansion of rubber cultivation into non-traditional areas while improving productivity, livelihood opportunities and the sustainability of the smallholder rubber sector.',
    researchteam:
      'Dr K.K. Liyanage, Dr. N. Galagedara, Mrs. T. Waduge, Mr T.M.S.K. Gunasekara, Mrs. A.K. Gamage, Mrs. N.S. Jayasinghe',
    sortorder: 5,
  },
  {
    title:
      'Molecular biology strategies to characterize genotypes/clones and develop DNA markers for early identification',
    description:
      'Application of DNA-based molecular techniques to characterize selected new genotypes and promising rubber clones, providing insights into their genetic profiles and relationships. Strengthening the RRISL rubber breeding programme through the integration of molecular biology and conventional selection approaches, enabling early identification of genetically diverse, high-yielding, disease-resistant and stress-tolerant genotypes while reducing the time and resources required for developing improved rubber clones.',
    researchteam:
      'Dr K.K. Liyanage, Dr. N. Galagedara, Mrs. T. Waduge, Mrs. N.S. Jayasinghe',
    sortorder: 6,
  },
  {
    title:
      'Conservation and evaluation of Hevea germplasm and multilateral clone exchange programme',
    description:
      'Systematic evaluation of collected accessions for growth, morphological, agronomic, physiological and economically important characteristics to identify valuable genetic materials. Coordination and execution of international clone exchange activities with collaborating rubber research institutions to facilitate the exchange of promising genetic materials and broaden the available genetic base. Safeguarding and expanding the genetic resources of Hevea brasiliensis through systematic conservation, characterization and utilization of germplasm, together with international multilateral clone exchange and adaptability evaluation.',
    researchteam: 'Dr K.K. Liyanage, Dr. N. Galagedara, Mrs. T. Waduge, Mr A. Baddewithana',
    sortorder: 7,
  },
];

function getPopulate() {
  return {
    currentresearchprojectsection: {
      populate: {
        sectionheader: true,
        researchprojects: {
          populate: {
            image: true,
            galleryimages: true,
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

function buildSectionHeader(existingHeader) {
  return {
    eyebrow: existingHeader?.eyebrow?.trim() || 'Current Research Projects',
    title: existingHeader?.title?.trim() || 'Current Research ',
    hightlightedtext: existingHeader?.hightlightedtext?.trim() || 'Projects',
    alignment: existingHeader?.alignment || 'left',
  };
}

function normalizeTitle(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function mediaId(media) {
  return Number.isInteger(media?.id) ? media.id : null;
}

function mediaIds(media) {
  return (media || []).map((asset) => asset?.id).filter(Number.isInteger);
}

function findExistingProject(existingProjects, project, usedIds) {
  const expectedTitle = normalizeTitle(project.title);

  const byTitle = existingProjects.find((candidate) => {
    if (usedIds.has(candidate?.id)) return false;
    return normalizeTitle(candidate?.title) === expectedTitle;
  });

  if (byTitle) return byTitle;

  return existingProjects.find(
    (candidate) => !usedIds.has(candidate?.id) && candidate?.sortorder === project.sortorder
  );
}

function mediaSnapshot(projects) {
  return Object.fromEntries(
    (projects || []).map((project) => [
      String(project.sortorder),
      {
        image: mediaId(project.image),
        galleryimages: mediaIds(project.galleryimages),
      },
    ])
  );
}

function buildResearchProjects(existingProjects) {
  const usedIds = new Set();

  return PROJECTS.map((project) => {
    const existing = findExistingProject(existingProjects, project, usedIds);

    if (existing?.id) {
      usedIds.add(existing.id);
    }

    const image = mediaId(existing?.image);
    const galleryimages = mediaIds(existing?.galleryimages);
    const payload = {
      title: project.title,
      sortorder: project.sortorder,
      includeinhomepage: existing?.includeinhomepage === true,
    };

    if (project.description) {
      payload.description = project.description;
    }

    if (project.researchteam) {
      payload.researchteam = project.researchteam;
    }

    if (image) {
      payload.image = image;
    }

    if (galleryimages.length > 0) {
      payload.galleryimages = galleryimages;
    }

    return payload;
  });
}

function assertPublishedResult(department, expectedMedia) {
  if (department?.currentprojectpresent !== true) {
    throw new Error('Current research projects verification failed: the visibility flag is not enabled.');
  }

  const projects = department?.currentresearchprojectsection?.researchprojects || [];

  if (projects.length !== PROJECTS.length) {
    throw new Error(
      `Current research projects verification failed: expected ${PROJECTS.length} projects, found ${projects.length}.`
    );
  }

  for (const expected of PROJECTS) {
    const actual = projects.find((project) => project?.sortorder === expected.sortorder);

    if (!actual) {
      throw new Error(
        `Current research projects verification failed: missing project with sortorder ${expected.sortorder}.`
      );
    }

    if (actual.title?.trim() !== expected.title) {
      throw new Error(
        `Current research projects verification failed: unexpected title for sortorder ${expected.sortorder}.`
      );
    }
  }

  if (JSON.stringify(mediaSnapshot(projects)) !== JSON.stringify(expectedMedia)) {
    throw new Error(
      'Current research projects verification failed: one or more image/gallery relationships changed.'
    );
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

    const existingProjects = department.currentresearchprojectsection?.researchprojects || [];
    const researchprojects = buildResearchProjects(existingProjects);
    const expectedMedia = mediaSnapshot(
      researchprojects.map((project) => ({
        sortorder: project.sortorder,
        image: project.image ? { id: project.image } : null,
        galleryimages: (project.galleryimages || []).map((id) => ({ id })),
      }))
    );
    const preservedCount = researchprojects.filter(
      (project) => project.image || (project.galleryimages && project.galleryimages.length > 0)
    ).length;

    await repository.update({
      documentId: department.documentId,
      locale: LOCALE,
      data: {
        currentprojectpresent: true,
        currentresearchprojectsection: {
          sectionheader: buildSectionHeader(department.currentresearchprojectsection?.sectionheader),
          researchprojects,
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

    assertPublishedResult(updatedDepartment, expectedMedia);

    console.log(
      `Updated and published the ${LOCALE} ${DEPARTMENT_LABEL} current research projects section with ${PROJECTS.length} projects (preserved media on ${preservedCount}; upload remaining in CMS).`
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
    console.error(`Failed to update the ${DEPARTMENT_LABEL} current research projects section.`);
    console.error(error);
    process.exit(1);
  });
