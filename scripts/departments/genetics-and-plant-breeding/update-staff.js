'use strict';

const { compileStrapi, createStrapi } = require('@strapi/strapi');

const CONTENT_TYPE_UID =
  'api::genetics-and-plant-breeding-department.genetics-and-plant-breeding-department';
const LOCALE = 'en';
const DEPARTMENT_LABEL = 'Genetics and Plant Breeding';

const RESEARCH_STAFF = [
  {
    match: (normalizedName) =>
      normalizedName.includes('liyanage') || normalizedName.includes('kapila'),
    name: 'Dr Kapila K. Liyanage',
    role: 'Principal Research Officer',
    education: 'BSc Agric (SL), MPhil (SL), PhD (Thailand)',
    emails: ['lkapila@ymail.com', 'kapilakliyanage@gmail.com', 'kapilal@rrisl.gov.lk'],
    biography:
      'Dr. Kapila K. Liyanage obtained his PhD from the Kunming Institute of Botany, China, affiliated with Mae Fah Luang University, Thailand. He completed his MPhil in Agricultural Biology at the Postgraduate Institute of Agriculture, University of Peradeniya, and earned his BSc in Agriculture from the University of Peradeniya, Sri Lanka. He has published more than thirty research papers in international and national journals, conference proceedings and institutional bulletins. His research focuses on genetic improvement of Hevea brasiliensis, germplasm conservation, molecular breeding, clone identification, and selection of superior genotypes using both morphological and molecular markers. He currently leads research programmes to develop improved rubber clones with enhanced productivity, stress tolerance, and wider adaptability.',
  },
  {
    match: (normalizedName) =>
      normalizedName.includes('galagedara') || normalizedName.includes('nelomie'),
    name: 'Dr (Mrs.) Nelomie N. Galagedara',
    role: 'Senior Research Officer',
    education: 'BSc (SL), MSc (USA), PhD (USA)',
    emails: ['nelomie_1988@yahoo.com'],
    biography:
      'Dr. Nelomie Galagedara has a strong multidisciplinary profile combining Plant Pathology, Plant Biotechnology, Applied Statistics, Molecular Biology, Genetics and Plant Breeding. Her academic qualifications, including a Ph.D. in Plant Pathology with a minor in Applied Statistics from Louisiana State University and an M.S. in Plant Pathology from North Dakota State University, are complemented by extensive international research experience. Her expertise includes GWAS, QTL mapping, molecular diagnostics, PCR/qPCR, disease phenotyping, disease epidemiology, metagenomics and statistical analysis, supported by experience with a range of molecular, genomic and bioinformatic tools. She has demonstrated research productivity through peer-reviewed publications, scientific presentations, professional awards and participation in international scientific organizations. Her current role as Senior Research Officer in the Genetics and Plant Breeding Department at RRISL provides an appropriate setting to apply this expertise to rubber research, particularly disease resistance, genetic characterization, molecular approaches to breeding, disease phenotyping and the development and evaluation of improved planting materials.',
  },
  {
    match: (normalizedName) =>
      normalizedName.includes('waduge') || normalizedName.includes('thanuja'),
    name: 'Mrs. Thanuja D. Waduge',
    role: 'Research Officer',
    education: 'BSc (Agriculture) (SL), MSc (SL)',
    emails: ['thanujawadu@gmail.com'],
    biography:
      'Ms. Thanuja Dilhani Waduge is a Research Officer in the Genetics and Plant Breeding Department of the Rubber Research Institute of Sri Lanka (RRISL). She holds a B.Sc. in Agriculture specializing in Biotechnology (Second Class Upper Division) from Wayamba University of Sri Lanka and is currently pursuing an M.Sc. in Crop Protection and Plant Biotechnology at the University of Kelaniya. She has research experience in molecular biotechnology, including DNA extraction, PCR, gel electrophoresis, cloning, transformation, primer design and sequence analysis using bioinformatics tools. She also has prior experience in teaching, microbiology and administrative work. Her professional interests encompass agricultural biotechnology, crop protection, genetics and plant breeding. Her research focuses on developing novel Hevea genotypes using conventional and molecular breeding approaches, and she is actively involved in germplasm characterization, hand pollination, nursery evaluation, small-scale clonal trials, estate collaborative trials, and smallholder collaborative trials.',
  },
];

const TECHNICAL_STAFF_GROUPS = [
  {
    title: 'Experimental Officers',
    members: [
      { name: 'Mr. T.M.S.K. Gunasekara', qualifications: 'Dip. Agric.' },
      { name: 'Mr. H.P. Peries', qualifications: 'Dip. Agric.' },
      { name: 'Mrs. A.K. Gamage', qualifications: 'BSc (SL)' },
    ],
  },
  {
    title: 'Technical Officers',
    members: [
      {
        name: 'Mr. B.W.A.N. Baddewithana',
        qualifications: 'BSc (Agriculture) (SL), MPhil (SL)',
      },
      { name: 'Mrs. N.S. Jayasinghe', qualifications: 'BSc (Agriculture)' },
    ],
  },
];

function normalizeName(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function getPopulate() {
  return {
    researchstaffsection: {
      populate: {
        sectionheader: true,
        staff: {
          populate: {
            email: true,
            paragraph: true,
            portrait: true,
          },
        },
        technicalstaffgroups: {
          populate: {
            members: true,
          },
        },
      },
    },
  };
}

async function findDepartment(repository) {
  const populate = getPopulate();

  return (
    (await repository.findFirst({ locale: LOCALE, status: 'published', populate })) ||
    repository.findFirst({ locale: LOCALE, status: 'draft', populate })
  );
}

function resolveEmails(profile, existing) {
  const existingEmails = (existing?.email || [])
    .map((item) => item?.email)
    .filter(Boolean);

  if (existingEmails.length > 0) {
    return existingEmails.map((email) => ({ email }));
  }

  return (profile.emails || []).map((email) => ({ email }));
}

function buildResearchStaff(existingStaff) {
  return RESEARCH_STAFF.map((profile) => {
    const existing = existingStaff.find((member) => profile.match(normalizeName(member?.name)));
    const portraitId = existing?.portrait?.id;
    const payload = {
      name: profile.name,
      departmenttitle: profile.role,
      education: profile.education,
      email: resolveEmails(profile, existing),
      paragraph: [{ paragraph: profile.biography }],
    };

    if (portraitId) {
      payload.portrait = portraitId;
    }

    return payload;
  });
}

function assertPublishedResult(department) {
  const section = department?.researchstaffsection;
  const staff = section?.staff || [];
  const groups = section?.technicalstaffgroups || [];

  if (department?.researchstaffpresent !== true) {
    throw new Error('Staff verification failed: researchstaffpresent is not enabled.');
  }

  if (staff.length !== RESEARCH_STAFF.length) {
    throw new Error(
      `Staff verification failed: expected ${RESEARCH_STAFF.length} research profiles, found ${staff.length}.`
    );
  }

  const groupCounts = groups.map((group) => group?.members?.length || 0);

  if (groups.length !== 2 || groupCounts[0] !== 3 || groupCounts[1] !== 2) {
    throw new Error(
      `Staff verification failed: expected 2 technical groups (3 + 2 members), found ${groups.length} groups (${groupCounts.join(', ')} members).`
    );
  }

  for (const expected of RESEARCH_STAFF) {
    const actual = staff.find((member) => expected.match(normalizeName(member?.name)));

    if (!actual) {
      throw new Error(`Staff verification failed: missing profile for ${expected.name}.`);
    }

    if (actual.departmenttitle?.trim() !== expected.role) {
      throw new Error(`Staff verification failed: unexpected role for ${expected.name}.`);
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

    const existingStaff = department.researchstaffsection?.staff || [];
    const researchStaff = buildResearchStaff(existingStaff);
    const preservedPortraits = researchStaff.filter((member) => member.portrait).length;

    await repository.update({
      documentId: department.documentId,
      locale: LOCALE,
      data: {
        researchstaffpresent: true,
        researchstaffsection: {
          sectionheader: {
            eyebrow: 'Staff',
            title: 'Research & ',
            hightlightedtext: 'Technical Staff',
            alignment: 'center',
          },
          staff: researchStaff,
          technicalstaffgroups: TECHNICAL_STAFF_GROUPS,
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
      `Updated and published the ${LOCALE} ${DEPARTMENT_LABEL} staff section with ${RESEARCH_STAFF.length} research profiles and 2 technical staff groups (preserved portraits on ${preservedPortraits}; upload remaining portraits in CMS).`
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
    console.error(`Failed to update the ${DEPARTMENT_LABEL} staff section.`);
    console.error(error);
    process.exit(1);
  });
