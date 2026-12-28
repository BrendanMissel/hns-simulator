import { expect, test } from 'vitest';
import { readLiveSnapshot, writeLiveSnapshot, type LiveSnapshot } from './index.ts';

const empty: LiveSnapshot = {
  asOf: 1_798_300_800,
  trips: new Map(),
  vehicles: [],
  alerts: [],
  quality: { tripsMatched: 0, stopsMatched: 0, usable: false },
};

const full: LiveSnapshot = {
  asOf: 1_798_300_800,
  trips: new Map([
    [
      'msp:late',
      {
        cancelled: false,
        calls: new Map([
          [10, { arrive: 1_798_300_900, depart: 1_798_300_930, skipped: false }],
          [2, { depart: 1_798_300_700, skipped: false }],
          [3, { arrive: 1_798_300_800, skipped: false }],
          [4, { skipped: true }],
        ]),
      },
    ],
    ['msp:cancelled', { cancelled: true, calls: new Map() }],
  ]),
  vehicles: [
    {
      id: '1234',
      lat: 44.97785,
      lon: -93.26995,
      asOf: 1_798_300_790,
      tripId: 'msp:late',
      routeId: 'msp:901',
    },
    { id: '1235', lat: 44.9, lon: -93.2, asOf: 1_798_300_795 },
  ],
  alerts: [
    {
      text: 'Détour: use "Gate 2"\nuntil 5 pm',
      routeIds: ['msp:901'],
      stopIds: ['msp:51408'],
      from: 1_798_300_000,
      to: 1_798_310_000,
    },
    { text: 'Elevator out', routeIds: [], stopIds: [] },
  ],
  quality: { tripsMatched: 0.987, stopsMatched: 1, usable: true },
};

test.each([
  ['a full snapshot', full],
  ['an empty snapshot', empty],
])('writing and reading back %s loses nothing', (_name, snapshot) => {
  const read = readLiveSnapshot(writeLiveSnapshot(snapshot));
  expect(read).toStrictEqual(snapshot);
  expect([...read.trips.keys()]).toEqual([...snapshot.trips.keys()]);
  for (const [id, trip] of snapshot.trips) {
    expect([...(read.trips.get(id)?.calls.keys() ?? [])]).toEqual([...trip.calls.keys()]);
  }
});

test('refuses to write a value that JSON would change', () => {
  const broken = { ...empty, quality: { ...empty.quality, tripsMatched: NaN } };
  expect(() => writeLiveSnapshot(broken)).toThrow('tripsMatched');
});

test('refuses to write a broken value inside a map', () => {
  const calls = new Map([[1.5, { skipped: true }]]);
  const broken = { ...empty, trips: new Map([['msp:1', { cancelled: false, calls }]]) };
  expect(() => writeLiveSnapshot(broken)).toThrow('calls');
});

test('refuses to read a half-written snapshot', () => {
  const text = writeLiveSnapshot(full);
  expect(() => readLiveSnapshot(text.slice(0, text.length / 2))).toThrow(SyntaxError);
});

test('refuses to read the same trip twice', () => {
  const trip = ['msp:1', { cancelled: false, calls: [] }];
  const text = JSON.stringify({ ...empty, trips: [trip, trip] });
  expect(() => readLiveSnapshot(text)).toThrow('has the same key twice');
});
