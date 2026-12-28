import { closeExpiredVacancies } from '../src/api/vacancy/services/close-expired-vacancies';

export default {
  closeExpiredVacancies: {
    task: async ({ strapi }) => {
      try {
        await closeExpiredVacancies(strapi);
      } catch (error) {
        strapi.log.error('Failed to close expired vacancies in the scheduled job.');
        strapi.log.error(error);
      }
    },
    options: {
      // Run every 12 hours, at 00:01 and 12:01 Sri Lanka time.
      rule: '1 0,12 * * *',
      tz: 'Asia/Colombo',
    },
  },
};
