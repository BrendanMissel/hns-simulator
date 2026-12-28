# ADR 1: One common transit interface, with an adapter per system

**Status:** Accepted, December 28, 2026

## Context

The app should work in many cities, but building directly on Metro Transit's feeds would bake in assumptions that fail elsewhere: that live trip IDs match, that stop IDs match, that a departure time is always present, and that every vehicle has a position. Each of those is false for at least one system in the [feed comparison](../feasability.md#adding-other-cities).

## Decision

1. **The app only ever sees our own model**, never raw agency data. The map, trip planner and phone view all use the interface below.
2. **The schedule is the base, and live data is a patch on top.** A system with no live data still works fully for planning.
3. **Each system gets an adapter.** One shared GTFS adapter covers most of them through settings. Unusual systems override only the step that differs.
4. **Live data must prove it matches before it is used.** If the checks fail, the app falls back to the schedule and says so.
5. **Vehicle positions are optional.** Nothing about reach depends on them.

## Interface

The code is in `packages/core`. Each type comes from a Zod schema there, which also checks data read from files, API responses and city settings.

```ts
// Every ID is prefixed with its system ("msp:901"), so cities never collide.
// Every time is epoch seconds. Adapters handle time zones and trips past midnight.
type Id = string;
type Time = number;

interface TransitSystem {
  info: SystemInfo;
  loadTimetable(serviceDate: string): Promise<Timetable>;     // "2026-12-26"
  fetchLive?(timetable: Timetable): Promise<LiveSnapshot>;    // absent: schedule only
}

interface SystemInfo {
  id: string;                      // "msp"
  name: string;
  timeZone: string;                // "America/Chicago"
  attribution: string;
  termsUrl?: string;
  minPollSeconds: number;          // respects each agency's request limit
}

interface Timetable {
  serviceDate: string;
  validFrom: string;
  validTo: string;
  stops: Stop[];
  stations: Station[];
  routes: Route[];
  trips: Trip[];
}

interface Stop { id: Id; name: string; lat: number; lon: number; stationId?: Id }

// What a player can hide at. Built from parent stations, distance and manual fixes.
interface Station { id: Id; name: string; lat: number; lon: number; stopIds: Id[]; routeIds: Id[] }

interface Route {
  id: Id;
  name: string;
  mode: "rail" | "rapidBus" | "bus" | "ferry" | "other";   // ours, not the agency's code
  countsAsStation: boolean;                                // the game rule, set per city
  color?: `#${string}`;                                    // "#0053a0"
  shapes: [lat: number, lon: number][][];
}

interface Trip { id: Id; routeId: Id; headsign: string; calls: Call[] }

interface Call {
  stopId: Id;
  arrive: Time;
  depart: Time;
  canBoard: boolean;
  canAlight: boolean;
}

interface LiveSnapshot {
  asOf: Time;
  trips: Map<Id, LiveTrip>;        // keyed by Trip.id, already matched to the timetable
  vehicles: Vehicle[];             // may be empty
  alerts: Alert[];
  quality: MatchQuality;
}

interface LiveTrip {
  cancelled: boolean;
  calls: Map<number, LiveCall>;    // keyed by position in Trip.calls. Missing: use schedule
}

interface LiveCall { arrive?: Time; depart?: Time; skipped: boolean }

interface Vehicle { id: string; lat: number; lon: number; asOf: Time; tripId?: Id; routeId?: Id }

interface Alert { text: string; routeIds: Id[]; stopIds: Id[]; from?: Time; to?: Time }

interface MatchQuality {
  tripsMatched: number;            // 0 to 1
  stopsMatched: number;            // 0 to 1, checked against that trip's own stops
  usable: boolean;                 // false: ignore live data and tell the user
}
```

### Changes made while building it

- **`Route.color` is `#` and six hex digits**, not any string. GTFS leaves out the `#`, so adapters add it. Pages can then use the color as it is.
- **Times are whole seconds.** Adapters round anything finer.

### Writing a live snapshot as JSON

JSON has no `Map`, so `writeLiveSnapshot` writes each one as a list of `[key, value]` pairs, and `readLiveSnapshot` turns them back:

```json
{ "trips": [["msp:123", { "cancelled": false, "calls": [[4, { "depart": 1798300930, "skipped": false }]] }]] }
```

Pairs keep call positions as numbers, where an object would turn them into text. Both functions check the whole snapshot, and throw rather than write or read something broken.

## What each adapter must handle

| Difference | Rule | Needed by |
|---|---|---|
| Trip IDs differ | Adapter supplies a trip matching function | New York subway |
| Stop IDs differ | Match by position in the trip first, then by stop ID | Atlanta |
| No stop order sent | Match by stop ID | BART |
| Only arrival or only departure | Fill the missing one from the other, keeping the scheduled dwell | Metro Transit, Pittsburgh, Philadelphia, Madison |
| Delay with no clock time | Add the delay to the schedule and carry it to later stops | Philadelphia rail |
| "No data" for a stop | Use the schedule, never treat it as on time | Atlanta, Metro Transit, Madison, MVTA |
| Position missing or 0,0 | Drop the vehicle | New York subway, Metro Transit, Seattle |
| Several schedule files | Merge them into one timetable | New York buses, Philadelphia |
| Schedule published early | Keep past downloads and pick by date | BART |
| No parent stations | Group by distance, then apply manual fixes | Metro Transit, Seattle, Pittsburgh |
| Live trip not in the schedule | Count it in `quality`, and leave it out of reach | All |

## Checks before a system goes live

- At least 95% of live trips match, and at least 95% of their stops match. These limits are a starting proposal.
- Typical gap between live and scheduled times is under 10 minutes. It was under 3 minutes in every system where I could measure it.
- The timetable covers the chosen date.
- A person has reviewed the station list.

Save one real snapshot per system as a test case, so a change made for one city cannot quietly break another.

## Alternatives considered

| Option | Why not |
|---|---|
| Use GTFS objects directly in the app | Every difference in the feed comparison would leak into the map and planner |
| Rely on Transitland for everything | Live data refreshes once a minute, there are usage limits, and matching problems remain |
| Run an existing trip planner such as OpenTripPlanner | Worth revisiting. It is a heavier service to run, and reach was fast enough to compute ourselves |

## Consequences

- **Good:** most new cities become settings plus a station review. Planning works everywhere a schedule is available. Bad live data is caught instead of shown.
- **Cost:** some extra work before the first city ships, and a station list to maintain for each city.
- **Still unknown:** live data from Portland, Washington DC, Bay Area 511 and Chicago, plus Pittsburgh rail's missing matches. The interface should fit them, but that is untested.

**Suggested test of this decision:** build Metro Transit first, then Madison as the easy second city, then Atlanta as the awkward third. If the third fits without changing the interface, the design holds.
