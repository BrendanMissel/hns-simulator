import { msp } from '@hns/transit';
import { createLogger } from './logger.ts';
import { readSettingsOrExit, sharedSettings } from './settings.ts';

const settings = readSettingsOrExit(sharedSettings);
const logger = createLogger(settings.LOG_LEVEL);

logger.info({ city: msp.name }, 'worker has no jobs yet');
