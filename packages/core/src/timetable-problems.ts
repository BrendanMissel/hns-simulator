import type { Id } from './id.ts';
import type { Timetable, Trip } from './transit.ts';

export function findTimetableProblems(timetable: Timetable): string[] {
  const problems: string[] = [];

  const collectIds = (kind: string, items: { id: Id }[]): Set<Id> => {
    const ids = new Set<Id>();
    for (const { id } of items) {
      if (ids.has(id)) problems.push(`${kind} ${id} is listed more than once`);
      ids.add(id);
    }
    return ids;
  };

  const stopIds = collectIds('stop', timetable.stops);
  const stationIds = collectIds('station', timetable.stations);
  const routeIds = collectIds('route', timetable.routes);
  collectIds('trip', timetable.trips);

  for (const { id, stationId } of timetable.stops) {
    if (stationId !== undefined && !stationIds.has(stationId)) {
      problems.push(`stop ${id} is in station ${stationId}, which does not exist`);
    }
  }

  for (const station of timetable.stations) {
    for (const stopId of station.stopIds) {
      if (!stopIds.has(stopId)) {
        problems.push(`station ${station.id} has stop ${stopId}, which does not exist`);
      }
    }
    for (const routeId of station.routeIds) {
      if (!routeIds.has(routeId)) {
        problems.push(`station ${station.id} has route ${routeId}, which does not exist`);
      }
    }
  }

  for (const trip of timetable.trips) {
    if (!routeIds.has(trip.routeId)) {
      problems.push(`trip ${trip.id} is on route ${trip.routeId}, which does not exist`);
    }
    for (const { stopId } of trip.calls) {
      if (!stopIds.has(stopId)) {
        problems.push(`trip ${trip.id} calls at stop ${stopId}, which does not exist`);
      }
    }
    addTimeProblems(trip, problems);
  }

  return problems;
}

function addTimeProblems(trip: Trip, problems: string[]): void {
  let previousDepart = -Infinity;
  for (const [position, { stopId, arrive, depart }] of trip.calls.entries()) {
    const call = `trip ${trip.id}, call ${position} at ${stopId},`;
    if (depart < arrive) problems.push(`${call} departs before it arrives`);
    if (arrive < previousDepart) problems.push(`${call} arrives before the previous call departs`);
    previousDepart = depart;
  }
}
