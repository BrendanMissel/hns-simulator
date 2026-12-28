import type { LiveSnapshot } from './live-snapshot.ts';
import type { SystemInfo, Timetable } from './transit.ts';

export interface TransitSystem {
  info: SystemInfo;
  loadTimetable(serviceDate: string): Promise<Timetable>;
  fetchLive?(timetable: Timetable): Promise<LiveSnapshot>;
}
