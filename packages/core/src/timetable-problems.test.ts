import { expect, test } from 'vitest';
import {
  findTimetableProblems,
  timetableSchema,
  twinCities,
  type Call,
  type Timetable,
} from './index.ts';
import { at, smallTimetable } from './timetable.testing.ts';

function item<Item>(items: Item[], position: number): Item {
  const found = items[position];
  if (found === undefined) throw new Error(`Nothing at position ${position}`);
  return found;
}

function railCall(timetable: Timetable, position: number): Call {
  return item(item(timetable.trips, 0).calls, position);
}

test('the hand-made timetable is valid and has no problems', () => {
  const timetable = smallTimetable();
  expect(timetableSchema.parse(timetable)).toStrictEqual(timetable);
  expect(findTimetableProblems(timetable)).toEqual([]);
});

test('the hand-made timetable has a trip that runs past midnight', () => {
  const localDate = new Intl.DateTimeFormat('en-CA', { timeZone: twinCities.timeZone });
  const night = smallTimetable().trips.find((trip) => trip.id === 'msp:rail-night');
  const dates = night?.calls.map((call) => localDate.format(call.arrive * 1000));
  expect(dates).toEqual(['2026-12-26', '2026-12-27', '2026-12-27']);
});

test('allows a call with no time to spare', () => {
  const timetable = smallTimetable();
  railCall(timetable, 1).arrive = railCall(timetable, 0).depart;
  railCall(timetable, 1).depart = railCall(timetable, 1).arrive;
  expect(findTimetableProblems(timetable)).toEqual([]);
});

test.each<[string, (timetable: Timetable) => void, string]>([
  [
    'a departure before the arrival',
    (timetable) => (railCall(timetable, 1).depart = at('12:04')),
    'trip msp:rail-noon, call 1 at msp:center-rail, departs before it arrives',
  ],
  [
    'calls out of time order',
    (timetable) => (railCall(timetable, 2).arrive = at('12:05')),
    'trip msp:rail-noon, call 2 at msp:south, arrives before the previous call departs',
  ],
  [
    'a stop in a missing station',
    (timetable) => (item(timetable.stops, 0).stationId = 'msp:gone'),
    'stop msp:north is in station msp:gone, which does not exist',
  ],
  [
    'a station with a missing stop',
    (timetable) => item(timetable.stations, 0).stopIds.push('msp:gone'),
    'station msp:s-north has stop msp:gone, which does not exist',
  ],
  [
    'a station with a missing route',
    (timetable) => item(timetable.stations, 0).routeIds.push('msp:gone'),
    'station msp:s-north has route msp:gone, which does not exist',
  ],
  [
    'a trip on a missing route',
    (timetable) => (item(timetable.trips, 0).routeId = 'msp:gone'),
    'trip msp:rail-noon is on route msp:gone, which does not exist',
  ],
  [
    'a call at a missing stop',
    (timetable) => (railCall(timetable, 1).stopId = 'msp:gone'),
    'trip msp:rail-noon calls at stop msp:gone, which does not exist',
  ],
  [
    'a repeated stop',
    (timetable) => timetable.stops.push(item(timetable.stops, 0)),
    'stop msp:north is listed more than once',
  ],
  [
    'a repeated station',
    (timetable) => timetable.stations.push(item(timetable.stations, 0)),
    'station msp:s-north is listed more than once',
  ],
  [
    'a repeated route',
    (timetable) => timetable.routes.push(item(timetable.routes, 0)),
    'route msp:rail is listed more than once',
  ],
  [
    'a repeated trip',
    (timetable) => timetable.trips.push(item(timetable.trips, 0)),
    'trip msp:rail-noon is listed more than once',
  ],
])('reports %s', (_name, breakIt, problem) => {
  const timetable = smallTimetable();
  breakIt(timetable);
  expect(findTimetableProblems(timetable)).toEqual([problem]);
});

test('reports every problem, not just the first', () => {
  const timetable = smallTimetable();
  railCall(timetable, 1).depart = at('12:04');
  item(timetable.trips, 1).routeId = 'msp:gone';
  expect(findTimetableProblems(timetable)).toHaveLength(2);
});
