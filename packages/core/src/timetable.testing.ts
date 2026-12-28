import type { Call, Time, Timetable } from './index.ts';

const midnight = Date.UTC(2026, 11, 26, 6) / 1000;

export function at(clock: string): Time {
  const [hours, minutes] = clock.split(':').map(Number) as [number, number];
  return midnight + (hours * 60 + minutes) * 60;
}

function calls(...stops: [stopId: string, arrive: string, depart?: string][]): Call[] {
  return stops.map(([stopId, arrive, depart = arrive], position) => ({
    stopId,
    arrive: at(arrive),
    depart: at(depart),
    canBoard: position < stops.length - 1,
    canAlight: position > 0,
  }));
}

export function smallTimetable(): Timetable {
  return {
    serviceDate: '2026-12-26',
    validFrom: '2026-12-05',
    validTo: '2027-03-12',
    stops: [
      { id: 'msp:north', name: 'North', lat: 44.99, lon: -93.27, stationId: 'msp:s-north' },
      { id: 'msp:center-rail', name: 'Center', lat: 44.97, lon: -93.27, stationId: 'msp:s-center' },
      {
        id: 'msp:center-bus',
        name: 'Center',
        lat: 44.9701,
        lon: -93.2702,
        stationId: 'msp:s-center',
      },
      { id: 'msp:south', name: 'South', lat: 44.95, lon: -93.27, stationId: 'msp:s-south' },
      { id: 'msp:east', name: 'East', lat: 44.97, lon: -93.24, stationId: 'msp:s-east' },
      { id: 'msp:corner', name: 'Corner', lat: 44.97, lon: -93.3 },
    ],
    stations: [
      {
        id: 'msp:s-north',
        name: 'North',
        lat: 44.99,
        lon: -93.27,
        stopIds: ['msp:north'],
        routeIds: ['msp:rail'],
      },
      {
        id: 'msp:s-center',
        name: 'Center',
        lat: 44.97005,
        lon: -93.2701,
        stopIds: ['msp:center-rail', 'msp:center-bus'],
        routeIds: ['msp:rail', 'msp:rapid'],
      },
      {
        id: 'msp:s-south',
        name: 'South',
        lat: 44.95,
        lon: -93.27,
        stopIds: ['msp:south'],
        routeIds: ['msp:rail'],
      },
      {
        id: 'msp:s-east',
        name: 'East',
        lat: 44.97,
        lon: -93.24,
        stopIds: ['msp:east'],
        routeIds: ['msp:rapid'],
      },
    ],
    routes: [
      {
        id: 'msp:rail',
        name: 'Rail Line',
        mode: 'rail',
        countsAsStation: true,
        color: '#0053a0',
        shapes: [
          [
            [44.99, -93.27],
            [44.95, -93.27],
          ],
        ],
      },
      { id: 'msp:rapid', name: 'Rapid Line', mode: 'rapidBus', countsAsStation: true, shapes: [] },
      { id: 'msp:bus', name: '2', mode: 'bus', countsAsStation: false, shapes: [] },
    ],
    trips: [
      {
        id: 'msp:rail-noon',
        routeId: 'msp:rail',
        headsign: 'South',
        calls: calls(
          ['msp:north', '12:00'],
          ['msp:center-rail', '12:05', '12:06'],
          ['msp:south', '12:12'],
        ),
      },
      {
        id: 'msp:rapid-noon',
        routeId: 'msp:rapid',
        headsign: 'East',
        calls: calls(['msp:center-bus', '12:10'], ['msp:east', '12:20']),
      },
      {
        id: 'msp:bus-noon',
        routeId: 'msp:bus',
        headsign: 'Corner',
        calls: calls(['msp:center-bus', '12:15'], ['msp:corner', '12:25']),
      },
      {
        id: 'msp:rail-night',
        routeId: 'msp:rail',
        headsign: 'South',
        calls: calls(
          ['msp:north', '23:55'],
          ['msp:center-rail', '24:00', '24:01'],
          ['msp:south', '24:07'],
        ),
      },
    ],
  };
}
