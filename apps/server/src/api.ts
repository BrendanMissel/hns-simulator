import { connect } from '@hns/db';
import { buildApp } from './app.ts';
import { createLogger } from './logger.ts';
import { apiSettings, readSettingsOrExit } from './settings.ts';

const shutdownLimitMs = 9_000;

const settings = readSettingsOrExit(apiSettings);
const logger = createLogger(settings.LOG_LEVEL);
const database = connect({
  url: settings.DATABASE_URL,
  onConnectionError: (error) => logger.warn({ err: error }, 'lost a database connection'),
});
const app = buildApp({ logger, readinessChecks: { database: database.ping } });

let stopping = false;
async function stop(signal: NodeJS.Signals): Promise<void> {
  if (stopping) return;
  stopping = true;
  logger.info({ signal }, 'stopping');
  setTimeout(() => {
    logger.error('requests did not finish in time');
    process.exit(1);
  }, shutdownLimitMs).unref();
  await app.close();
  await database.close();
  logger.info('stopped');
}
process.on('SIGTERM', (signal) => void stop(signal));
process.on('SIGINT', (signal) => void stop(signal));

try {
  await app.listen({ host: settings.HOST, port: settings.PORT });
} catch (error) {
  logger.fatal({ err: error }, 'could not start');
  process.exit(1);
}
