'use strict';

const { compileStrapi, createStrapi } = require('@strapi/strapi');

const CONTENT_TYPE_UID =
  'api::soils-and-plant-nutrition-department.soils-and-plant-nutrition-department';
const LOCALE = 'en';
const DEPARTMENT_LABEL = 'Soils & Plant Nutrition';

const RESEARCH_STAFF = [
  {
    match: (normalizedName) =>
      normalizedName.includes('liyanaarachchi') ||
      normalizedName.includes('liyanarachchi') ||
      normalizedName.includes('sangeeth'),
    name: 'Mr. L.A.T.S. Liyanaarachchi',
    role: 'Research Officer',
    education: 'BSc. (Agric)',
    emails: ['sangeethl@rrisl.gov.lk'],
    biography:
      'Mr. L.A.T.S. Liyanaarachchi is a Research Officer in the Soils and Plant Nutrition Department of the Rubber Research Institute of Sri Lanka (RRISL), with over seven years of research experience in soil science and plant nutrition. He holds a B.Sc. in Agriculture (Special), with Second Class Upper Division honours, from the Wayamba University of Sri Lanka. His research focuses on soil fertility, nutrient management, precision agriculture, digital soil mapping, GIS, remote sensing and spectroscopy-based nutrient assessment. He is actively involved in developing innovative approaches for rapid nutrient estimation, fertilizer management and sustainable rubber cultivation. He has authored and co-authored more than 20 scientific and technical publications.',
  },
];

const TECHNICAL_STAFF_GROUPS = [
  {
    title: 'Experimental Officers',
    members: [
      { name: 'Miss. V.U. Edirimanne', qualifications: 'BSc. – SL' },
      { name: 'Miss A.P. Thewarapperuma' },
      { name: 'Mr. P.A.D.T.C. Gunatilleke', qualifications: 'NDT- Agric' },
    ],
  },
  {
    title: 'Technical Officers',
    members: [
      { name: 'Mrs. K. Eranga De Silva', qualifications: 'NDT – Chem - Eng' },
      { name: 'Mr. G.C. Malawararachchi', qualifications: 'HNDT – Agric' },
      { name: 'Mr. B.M.K. Rangana', qualifications: 'BSc. – SL' },
    ],
  },
  {
    title: 'Management Assistant',
    members: [{ name: 'Mr. M.A.D.W.K. Thilakarathna' }],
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

  if (groups.length !== 3 || groupCounts[0] !== 3 || groupCounts[1] !== 3 || groupCounts[2] !== 1) {
    throw new Error(
      `Staff verification failed: expected 3 technical groups (3 + 3 + 1 members), found ${groups.length} groups (${groupCounts.join(', ')} members).`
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
      `Updated and published the ${LOCALE} ${DEPARTMENT_LABEL} staff section with ${RESEARCH_STAFF.length} research profiles and 3 technical staff groups (preserved portraits on ${preservedPortraits}; upload remaining portraits in CMS).`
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
