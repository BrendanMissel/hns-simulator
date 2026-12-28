import type { Id } from './id.ts';
import type { Timetable } from './transit.ts';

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

  const checkExists = (ids: Set<Id>, id: Id, reference: string): void => {
    if (!ids.has(id)) problems.push(`${reference} ${id}, which does not exist`);
  };

  const stopIds = collectIds('stop', timetable.stops);
  const stationIds = collectIds('station', timetable.stations);
  const routeIds = collectIds('route', timetable.routes);
  collectIds('trip', timetable.trips);

  for (const { id, stationId } of timetable.stops) {
    if (stationId !== undefined) checkExists(stationIds, stationId, `stop ${id} is in station`);
  }

  for (const station of timetable.stations) {
    for (const id of station.stopIds) checkExists(stopIds, id, `station ${station.id} has stop`);
    for (const id of station.routeIds) checkExists(routeIds, id, `station ${station.id} has route`);
  }

  for (const trip of timetable.trips) {
    checkExists(routeIds, trip.routeId, `trip ${trip.id} is on route`);
    let previousDepart = -Infinity;
    for (const [position, { stopId, arrive, depart }] of trip.calls.entries()) {
      checkExists(stopIds, stopId, `trip ${trip.id} calls at stop`);
      const call = `trip ${trip.id}, call ${position} at ${stopId},`;
      if (depart < arrive) problems.push(`${call} departs before it arrives`);
      if (arrive < previousDepart) {
        problems.push(`${call} arrives before the previous call departs`);
      }
      previousDepart = depart;
    }
  }

  return problems;
}
