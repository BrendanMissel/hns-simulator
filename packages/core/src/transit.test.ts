import { expect, expectTypeOf, test } from 'vitest';
import type { z } from 'zod';
import {
  alertSchema,
  callSchema,
  liveCallSchema,
  matchQualitySchema,
  routeSchema,
  stationSchema,
  stopSchema,
  systemInfoSchema,
  timetableSchema,
  tripSchema,
  vehicleSchema,
  type LiveCall,
  type LiveSnapshot,
  type LiveTrip,
} from './index.ts';

const info = {
  id: 'msp',
  name: 'Twin Cities',
  timeZone: 'America/Chicago',
  attribution: 'Metro Transit',
  termsUrl: 'https://example.com/terms',
  minPollSeconds: 15,
};
const stop = { id: 'msp:1', name: 'Target Field', lat: 44.98, lon: -93.28, stationId: 'msp:s1' };
const station = {
  id: 'msp:s1',
  name: 'Target Field',
  lat: 44.98,
  lon: -93.28,
  stopIds: ['msp:1'],
  routeIds: ['msp:901'],
};
const route = {
  id: 'msp:901',
  name: 'Blue Line',
  mode: 'rail',
  countsAsStation: true,
  color: '#0053A0',
  shapes: [[[44.98, -93.28]]],
};
const call = { stopId: 'msp:1', arrive: 100, depart: 130, canBoard: true, canAlight: true };
const trip = { id: 'msp:t1', routeId: 'msp:901', headsign: 'Mall of America', calls: [call] };
const timetable = {
  serviceDate: '2026-12-26',
  validFrom: '2026-12-05',
  validTo: '2027-03-12',
  stops: [stop],
  stations: [station],
  routes: [route],
  trips: [trip],
};
const vehicle = { id: '1234', lat: 44.98, lon: -93.28, asOf: 100, tripId: 'msp:t1' };
const alert = { text: 'Detour', routeIds: ['msp:901'], stopIds: ['msp:1'], from: 100, to: 200 };
const liveCall = { arrive: 100, depart: 130, skipped: false };
const quality = { tripsMatched: 0.98, stopsMatched: 1, usable: true };

const examples: [string, z.ZodType, object][] = [
  ['system info', systemInfoSchema, info],
  ['stop', stopSchema, stop],
  ['station', stationSchema, station],
  ['route', routeSchema, route],
  ['call', callSchema, call],
  ['trip', tripSchema, trip],
  ['timetable', timetableSchema, timetable],
  ['vehicle', vehicleSchema, vehicle],
  ['alert', alertSchema, alert],
  ['live call', liveCallSchema, liveCall],
  ['match quality', matchQualitySchema, quality],
];

test.each(examples)('accepts a valid %s and keeps every field', (_name, schema, value) => {
  expect(schema.parse(value)).toStrictEqual(value);
});

test.each<[string, z.ZodType, object, string]>([
  ['a system ID with a colon', systemInfoSchema, { ...info, id: 'msp:1' }, 'id'],
  ['an unknown time zone', systemInfoSchema, { ...info, timeZone: 'Minneapolis' }, 'timeZone'],
  ['a script as a link', systemInfoSchema, { ...info, termsUrl: 'javascript:a()' }, 'termsUrl'],
  ['no wait between polls', systemInfoSchema, { ...info, minPollSeconds: 0 }, 'minPollSeconds'],
  ['an ID without its system', stopSchema, { ...stop, id: '1' }, 'id'],
  ['an undefined station', stopSchema, { ...stop, stationId: undefined }, 'stationId'],
  ['a latitude past the pole', stopSchema, { ...stop, lat: 93.28 }, 'lat'],
  ['a longitude past 180', stopSchema, { ...stop, lon: -193.28 }, 'lon'],
  ['a stop without its system', stationSchema, { ...station, stopIds: ['1'] }, 'stopIds.0'],
  ['an unknown mode', routeSchema, { ...route, mode: 'tram' }, 'mode'],
  ['a color without #', routeSchema, { ...route, color: '0053A0' }, 'color'],
  ['a short color', routeSchema, { ...route, color: '#05A' }, 'color'],
  ['a time in text', callSchema, { ...call, arrive: '100' }, 'arrive'],
  ['a part of a second', callSchema, { ...call, depart: 130.5 }, 'depart'],
  ['a missing headsign', tripSchema, { ...trip, headsign: undefined }, 'headsign'],
  [
    'a date that does not exist',
    timetableSchema,
    { ...timetable, serviceDate: '2026-02-30' },
    'serviceDate',
  ],
  ['a vehicle nowhere', vehicleSchema, { ...vehicle, lat: null }, 'lat'],
  ['an alert without text', alertSchema, { ...alert, text: undefined }, 'text'],
  ['a live time in text', liveCallSchema, { ...liveCall, depart: '130' }, 'depart'],
  ['a share over 1', matchQualitySchema, { ...quality, tripsMatched: 98 }, 'tripsMatched'],
])('rejects %s', (_name, schema, value, path) => {
  const result = schema.safeParse(value);
  expect(result.error?.issues.map((issue) => issue.path.join('.'))).toEqual([path]);
});

test('live data is held in maps', () => {
  expectTypeOf<LiveSnapshot['trips']>().toEqualTypeOf<Map<string, LiveTrip>>();
  expectTypeOf<LiveTrip['calls']>().toEqualTypeOf<Map<number, LiveCall>>();
});
