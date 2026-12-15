'use strict';

const { compileStrapi, createStrapi } = require('@strapi/strapi');

const CONTENT_TYPE_UID = 'api::advisory-services-department.advisory-services-department';
const LOCALE = 'en';
const DEPARTMENT_LABEL = 'Advisory Services';

const RESEARCH_STAFF = [
  {
    match: (normalizedName) =>
      normalizedName.includes('gunarathna') ||
      normalizedName.includes('gunarathne') ||
      normalizedName.includes('kapila'),
    name: 'Dr P.K.K.S. Gunarathna',
    role: 'Head (Cover up) / Senior Advisory Officer',
    education:
      'PhD (SL), MSc. (SL), BSc. (SL) (Agric.) (Hons.), Dip. (Psy. and Cou.), Dip. (HRM) (Reading)',
    emails: ['kapila.s.gunarathne@gmail.com'],
    biography:
      'Dr P.K.K.S. Gunarathna holds a PhD in Agricultural Extension, Honours and Master’s degrees in Agriculture and Agricultural Extension and a Diploma in Psychology and Counselling. Currently, he serves as the Head (Cover-up) of the Advisory Services Department and a Senior Advisory Officer with over 20 years of research and extension experience. He is serving as a competency-based assessor (CBA/3675/2023) appointed by the Tertiary and Vocational Education Commission of Sri Lanka. His main role is the management of strategic extension research and advisory service in the rubber sector for improving the technology transfer process. His expertise broadly encompasses sustainability of the technology transfer process, including capacity building, social and community development, livelihood analysis, participatory rural development, strategic communication, poverty and rural development, monitoring and evaluation and adult education. He has served as investigator of research projects and coordinator of development programmes and projects, and as a resource person on development programmes, curriculum development and adult education. He is a visiting lecturer and research supervisor of universities and technical colleges, and has presented more than 25 scientific communications and published more than 100 research articles in indexed and peer-reviewed journals.',
  },
];

const TECHNICAL_STAFF_GROUPS = [
  {
    title: 'Rubber Extension Officers',
    members: [
      { name: 'W.P.G.B.C.P.K. Senanayake', qualifications: 'Dip. in Agri. — Galle district' },
      { name: 'D.S. Dissanayake', qualifications: 'BSc. (SL) (Agric.) (Hons.) — Colombo district' },
      { name: 'G.R. Tennakoon', qualifications: 'BSc. (SL) (Agric.) (Hons.) — Kalutara district' },
      { name: 'H.G.M.B. Jayasinghe', qualifications: 'BSc. (SL) (Agric) (Hons.) — Kegalle District' },
      {
        name: 'E. W. Sisira Ruwan Kumara',
        qualifications: 'BSc. (SL) (Natural Science) — Ratnapura district',
      },
      {
        name: 'P.V.S. Madhubhashana',
        qualifications: 'BSc. (SL) (Agric.) (Hons.) — Ratnapura district',
      },
      { name: 'M.K.S.N. Kumara', qualifications: 'BSc. (SL) — Moneragala district' },
      {
        name: 'C.A. Supun Prasad',
        qualifications: 'BSc. (SL) (Agric.) (Hons.) — Matara and Hambantota district',
      },
      {
        name: 'K. H. D. M. Premarathana',
        qualifications: 'BSc. (SL) (Agric.) (Hons.) — Gampaha district',
      },
      {
        name: 'R. M. S. M. Wijenayake',
        qualifications: 'BSc. (SL) (Agric.) (Hons.) — Kegalle district',
      },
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

  if (groups.length !== 1 || groupCounts[0] !== 10) {
    throw new Error(
      `Staff verification failed: expected 1 technical group with 10 members, found ${groups.length} groups (${groupCounts.join(', ')} members).`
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
      `Updated and published the ${LOCALE} ${DEPARTMENT_LABEL} staff section with ${RESEARCH_STAFF.length} research profiles and 1 technical staff group (preserved portraits on ${preservedPortraits}; upload remaining portraits in CMS).`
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
    if (error?.details?.errors) {
      console.error(JSON.stringify(error.details.errors, null, 2));
    }
    console.error(error);
    process.exit(1);
  });
