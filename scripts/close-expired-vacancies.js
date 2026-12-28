/**
 * Manually close expired vacancies using the same service as the cron job.
 *
 * Usage (from rrisl-backend):
 *   npm run close-expired-vacancies
 *
 * In production, run after `npm run build`.
 */

const fs = require('fs');
const path = require('path');

async function main() {
  const appDir = path.resolve(__dirname, '..');
  process.chdir(appDir);
  process.env.RRISL_MANUAL_VACANCY_CLOSE = 'true';

  const { compileStrapi, createStrapi } = require('@strapi/strapi');
  const distDir = path.join(appDir, 'dist');
  const servicePath = path.join(
    distDir,
    'src',
    'api',
    'vacancy',
    'services',
    'close-expired-vacancies.js'
  );

  let appContext = { appDir, distDir };
  if (!fs.existsSync(servicePath)) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Compiled backend not found. Run `npm run build` first.');
    }
    appContext = await compileStrapi({ appDir });
  }

  const app = createStrapi(appContext);
  let exitCode = 0;

  try {
    await app.load();

    const { closeExpiredVacancies } = require(
      path.join(
        appContext.distDir,
        'src',
        'api',
        'vacancy',
        'services',
        'close-expired-vacancies.js'
      )
    );

    const closedCount = await closeExpiredVacancies(app);
    app.log.info(`Manual vacancy close completed. Closed ${closedCount} vacancy row(s).`);
  } catch (error) {
    exitCode = 1;
    console.error('Failed to manually close expired vacancies.');
    console.error(error);
  } finally {
    try {
      await app.destroy();
    } catch (error) {
      exitCode = 1;
      console.error('Failed to shut down Strapi.');
      console.error(error);
    }
  }

  process.exit(exitCode);
}

main().catch((error) => {
  console.error('Failed to manually close expired vacancies.');
  console.error(error);
  process.exit(1);
});
