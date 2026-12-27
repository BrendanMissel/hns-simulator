import { twinCities, type City } from '@hns/core';
import { createContext, useContext } from 'react';

export const cities: readonly City[] = [twinCities];

export const CityContext = createContext<City>(twinCities);

export function useCity(): City {
  return useContext(CityContext);
}
