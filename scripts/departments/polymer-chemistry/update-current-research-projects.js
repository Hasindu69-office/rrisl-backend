'use strict';

const { compileStrapi, createStrapi } = require('@strapi/strapi');

const CONTENT_TYPE_UID = 'api::polymer-chemistry-department.polymer-chemistry-department';
const LOCALE = 'en';
const DEPARTMENT_LABEL = 'Polymer Chemistry';

const PROJECTS = [
  {
    title:
      'Development of silica-filled epoxidized natural rubber compounds with improved abrasion resistance, reduced heat build-up and enhanced mechanical properties for tyres and engineering applications',
    description:
      'This research project focuses on developing silica-filled epoxidised natural rubber (ENR) compounds with improved performance characteristics for tyre and engineering applications. The study investigates the incorporation of silica into ENR-based rubber compounds to enhance abrasion resistance, reduce heat build-up and improve mechanical properties. The project aims to develop high-performance, value-added natural rubber compounds with improved durability and service performance, supporting the development of advanced rubber products for the tyre and engineering industries.',
    researchteam: 'I.H.K. Samarasinghe and Hiruni Dhanukamalee',
    sortorder: 1,
  },
  {
    title: 'Epoxidized Natural Rubber Latex for Advanced Latex Product Development',
    description:
      'This research project investigates the potential of epoxidized natural rubber (ENR) latex for developing advanced latex-based products, particularly gloves and other dipped products. The study focuses on preparing and characterizing ENR latex and evaluating the effects of blending natural rubber (NR) latex with ENR latex at different proportions on film formation, mechanical properties, oil resistance and chemical resistance. Special attention is given to overcoming processing challenges associated with ENR latex to improve its suitability for latex dipping applications. The project aims to develop improved ENR-based latex formulations with enhanced performance characteristics, promote value addition to Sri Lankan natural rubber and expand opportunities for high-performance latex product development.',
    researchteam:
      'I.H.K. Samarasinghe, Nirmala Jayawardena and M.T.P. Wijethilaka (Uva Wellassa University)',
    sortorder: 2,
  },
  {
    title: 'Utilization of Epoxidized Natural Rubber in Eco-friendly Shoe Sole Development',
    description:
      'This research project focuses on developing environmentally friendly shoe sole compounds using epoxidized natural rubber (ENR) as a sustainable alternative to petroleum-based synthetic rubber. The study investigates the incorporation of ENR at different proportions into natural rubber-based compounds and evaluates their physical, mechanical, vulcanization and abrasion properties. The research aims to identify suitable ENR-based formulations with improved performance characteristics for shoe sole applications. This work is expected to promote the utilization of value-added natural rubber, reduce dependence on petroleum-based synthetic rubber and support the development of sustainable footwear materials.',
    researchteam:
      'I.H.K. Samarasinghe, Hiruni Dhanukamalee, Wasana Sandadarshani (Uva Wellassa University)',
    sortorder: 3,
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
    if (error?.details?.errors) {
      console.error(JSON.stringify(error.details.errors, null, 2));
    }
    console.error(error);
    process.exit(1);
  });
