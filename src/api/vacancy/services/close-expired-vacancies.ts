/**
 * Close open vacancies whose closing date has passed in Asia/Colombo.
 * closingdate and state are not localized, so this updates matching rows
 * for both draft and published copies without locale-specific handling.
 */

import type { Core } from '@strapi/strapi';

const VACANCY_UID = 'api::vacancy.vacancy';
const TIME_ZONE = 'Asia/Colombo';

function todayInColombo(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export async function closeExpiredVacancies(strapi: Core.Strapi): Promise<number> {
  const today = todayInColombo();
  const expiredConditions = {
    state: 'open',
    closingdate: { $lt: today },
  };

  const expired = await strapi.db.query(VACANCY_UID).findMany({
    where: expiredConditions,
    select: ['id', 'documentId', 'slug', 'closingdate', 'publishedAt'],
  });

  if (expired.length === 0) {
    strapi.log.info(`No expired open vacancies to close (today in ${TIME_ZONE}: ${today}).`);
    return 0;
  }

  // Recheck the conditions so concurrent editor changes are preserved.
  const result = await strapi.db.query(VACANCY_UID).updateMany({
    where: {
      id: { $in: expired.map((vacancy: { id: number }) => vacancy.id) },
      ...expiredConditions,
    },
    data: {
      state: 'closed',
    },
  });

  const closedCount = Number(result.count);
  const slugs = [...new Set(expired.map((vacancy: { slug?: string }) => vacancy.slug).filter(Boolean))];
  strapi.log.info(
    `Closed ${closedCount} expired vacancy row(s) with closing date before ${today} (${TIME_ZONE}). Matched slugs: ${slugs.join(', ')}`
  );

  return closedCount;
}
