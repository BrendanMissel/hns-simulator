import { makeId, twinCities } from '@hns/core';

/** Settings for the Twin Cities. Feeds, borders and station corrections come later. */
export const msp = {
  ...twinCities,
  blueLineId: makeId(twinCities.id, '901'),
};
