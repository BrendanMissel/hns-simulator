import type { SystemInfo } from './transit.ts';

export type City = Pick<SystemInfo, 'id' | 'name' | 'timeZone'>;

export const twinCities: City = {
  id: 'msp',
  name: 'Twin Cities',
  timeZone: 'America/Chicago',
};
