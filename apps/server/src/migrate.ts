import { migrateDatabase } from '@hns/db';
import { createLogger } from './logger.ts';
import { readSettingsOrExit, sharedSettings } from './settings.ts';

const settings = readSettingsOrExit(sharedSettings);
const logger = createLogger(settings.LOG_LEVEL);

try {
  await migrateDatabase(settings.DATABASE_URL);
  logger.info('database is up to date');
} catch (error) {
  const cause = error instanceof Error ? (error.cause ?? error) : error;
  const reason = cause instanceof Error ? cause.message : undefined;
  logger.fatal({ err: error, reason }, 'could not migrate the database');
  process.exitCode = 1;
}
