import type { Core } from '@strapi/strapi';
import { closeExpiredVacancies } from './api/vacancy/services/close-expired-vacancies';

export default {
  /**
   * An asynchronous register function that runs before
   * your application is initialized.
   *
   * This gives you an opportunity to extend code.
   */
  register(/* { strapi }: { strapi: Core.Strapi } */) {},

  /**
   * An asynchronous bootstrap function that runs before
   * your application gets started.
   *
   * This gives you an opportunity to set up your data model,
   * run jobs, or perform some special logic.
   */
  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    // The manual command runs the check itself after Strapi has loaded.
    if (process.env.RRISL_MANUAL_VACANCY_CLOSE === 'true') {
      return;
    }

    try {
      await closeExpiredVacancies(strapi);
    } catch (error) {
      strapi.log.error('Failed to close expired vacancies on startup. The scheduled job will retry.');
      strapi.log.error(error);
    }
  },
};
