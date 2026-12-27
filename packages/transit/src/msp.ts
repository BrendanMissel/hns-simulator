import { makeId } from '@hns/core';

/** Settings for the Twin Cities. Feeds, borders and station corrections come later. */
export const msp = {
  id: 'msp',
  name: 'Twin Cities',
  timeZone: 'America/Chicago',
  blueLineId: makeId('msp', '901'),
};
