import { msp } from '@hns/transit';
import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createLogger } from './logger.ts';
import { readSettingsOrExit, sharedSettings } from './settings.ts';

const heartbeatFile = join(tmpdir(), 'worker-heartbeat');
const heartbeatIntervalMs = 10_000;

const settings = readSettingsOrExit(sharedSettings);
const logger = createLogger(settings.LOG_LEVEL);

function beat(): void {
  writeFileSync(heartbeatFile, new Date().toISOString());
}

beat();
const heartbeat = setInterval(beat, heartbeatIntervalMs);

function stop(signal: NodeJS.Signals): void {
  logger.info({ signal }, 'stopping');
  clearInterval(heartbeat);
}
process.once('SIGTERM', stop);
process.once('SIGINT', stop);

logger.info({ city: msp.name }, 'worker has no jobs yet');
