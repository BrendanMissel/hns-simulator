# Feasibility: Hide and Seek transit simulator, Twin Cities first

Tested against live feeds on Saturday, December 26, 2026, around 12:15 pm.

## Short answer

**It is feasible, and the Twin Cities is a good first city.** Metro Transit publishes everything needed, free and without a key. A throwaway prototype computed real hider reach from it in 3 to 10 milliseconds per query.

Four findings should shape the app:

1. **Minneapolis and St. Paul are playable, on the line between small and medium.** Inside the two city borders there are 147 METRO stations in 113 square miles. The rulebook suggests 100 to 500 stations and 100 to 1,000 square miles for medium. A 30-minute hiding period from Target Field reaches about 70 of them, a 60-minute one nearly all.
2. **Live data only helps for about the next hour.** Beyond that, agencies have not published predictions yet. Planning a future game has to run on schedules, ideally with typical delays added.
3. **Where trains are now is not the useful part.** Arrival predictions decide how far a hider gets. Vehicle positions mostly make the map feel alive.
4. **Other cities share the schedule format, but their live data varies.** Nine of the 14 live feeds decoded joined their schedule cleanly, and five need special handling. [ADR 1](#adr-1-one-common-transit-interface-with-an-adapter-per-system) proposes a common interface for this.

## What Metro Transit provides

All of these returned data with no key, and allow direct browser access (CORS `*`).

| Feed | What it contains | Observed |
|---|---|---|
| [Schedule (GTFS)](https://svc.metrotransit.org/mtgtfs/gtfs.zip) | Stops, routes, trips, times, route shapes, calendars | 12.4 MB zip, 8,592 stops, 127 routes, 17,905 trips |
| [Next schedule](https://svc.metrotransit.org/mtgtfs/next/gtfs.zip) | The coming week's version | Documented, not tested |
| [Trip updates](https://svc.metrotransit.org/mtgtfs/tripupdates.pb) | Predicted departure at each remaining stop, cancellations | 684 trips, 28,103 stop predictions, about 700 KB |
| [Vehicle positions](https://svc.metrotransit.org/mtgtfs/vehiclepositions.pb) | Location, route, trip, sometimes speed and heading | 388 vehicles, median position age 35 seconds |
| [Alerts](https://svc.metrotransit.org/mtgtfs/alerts.pb) | Closures and detours by route and stop | 35 alerts |
| [NexTrip](https://svc.metrotransit.org/nextrip/routes) | Simple JSON: routes, vehicles on a route, departures at a stop | Works. Handy for one stop, not for a whole network |
| [Schedule archive](https://svc.metrotransit.org/mtgtfs/archive/) | Past weekly schedules back to November 2020 | Documented, not tested |

[Metro Transit's data page](https://svc.metrotransit.org/) says the live feeds refresh every 5 seconds. In a two-minute test they changed about every 10.

The feed also covers Maple Grove, Plymouth, SouthWest Transit, the University of Minnesota and the airport shuttle. **Minnesota Valley Transit (MVTA) is separate.** Its schedule and live feeds also worked without a key (18 routes, about 610 stops). It mostly serves suburbs outside the chosen borders, so it is left out of the numbers and can wait.

### Problems found in the data

- **Phantom vehicles.** 242 of 388 vehicles appeared more than once. In the duplicates checked, the extra entry was an upcoming trip at latitude 0, longitude 0. Drop those, or buses appear off the coast of Africa.
- **No station grouping.** Platforms are mostly separate stops with no parent station. The prototype grouped METRO stops within 220 meters, which gave 190. Reviewing the merged and nearby pairs found four groupings to correct, all listed under "Station rule" below. They are now fixed, and the city borders bring the count to 147.
- **Agencies differ within the standard.** MVTA's schedule has no `calendar.txt`, for example, so the importer must handle both ways of describing service days.
- **Terms of use not found.** The data page states none that I could see. Confirm with Metro Transit before a public launch.

## Can a hider get anywhere interesting?

METRO stations reachable inside the borders, out of 147. Average, with the lowest and highest, for departures every 15 minutes from 8 am to 7:45 pm on the published Saturday schedule.

| Starting point | Small game, 30 min | Medium game, 60 min |
|---|---|---|
| Target Field | 78 (69 to 90) | 144 (142 to 147) |
| Lake St / Midtown | 64 (42 to 79) | 145 (142 to 147) |
| Stadium Village (UMN) | 52 (32 to 73) | 145 (128 to 147) |
| Union Depot (St Paul) | 29 (23 to 38) | 112 (93 to 130) |

From three of the four starting points, an hour reaches essentially the whole map. Thirty minutes makes the hider commit to a direction.

Late evening shrinks: from Union Depot, 60-minute reach averages 113 stations at noon and 80 after 11 pm.

### Does live data change the answer?

Yes, for individual hiding places more than for totals. From Target Field at 12:13 pm with 60 minutes, schedules gave 142 stations and live predictions gave 145, but **37 of those 142 arrival times moved by more than 5 minutes**, by up to 14. That can cost a hider a connection.

How far ahead predictions exist:

| Trips starting in | Have a prediction |
|---|---|
| 0 to 60 minutes | 360 of 376 (96%) |
| 60 to 120 minutes | 32 of 373 (9%) |

## Adding other cities

**Schedules are common ground. Live data is not.** I decoded every feed below that was available without a key on the evening of Saturday, December 26, 2026. Schedules came in the same format (GTFS) everywhere I could download one, so planning from schedules should carry over with little work. Live feeds mostly share a format too, but several cannot be joined to their own schedule without special handling.

| Group | Systems | What a new city takes |
|---|---|---|
| Works as is | Metro Transit, MVTA, Boston, New York buses, Philadelphia buses, Denver, Seattle, Pittsburgh buses, Madison | Settings only |
| Needs a small fix | New York subway, BART, Atlanta, Philadelphia rail, Pittsburgh rail | Settings plus a matching rule |
| Standard format, needs a key | Portland, Washington DC, Bay Area 511 | A key, then the same checks. **Live data not decoded** |
| Own live format | Chicago | A custom live adapter. The schedule is standard |

### What the schedules have in common

I checked 14 schedule downloads: all of the above except Washington DC and Bay Area 511, which need a key. For New York buses these details come from the Manhattan file.

- **Always there:** stops with coordinates, routes, trips, direction, and a time at every stop. None left times blank, and none used frequency-only service ("every 10 minutes").
- **Nearly always there:** route shapes and colors.
- **Different everywhere:** how stops group into stations, and which routes feel like "metro".

| System | Stops | Stops linked to a parent station | Notable |
|---|---|---|---|
| Metro Transit | 8,592 | 0% | METRO rapid bus is labeled as ordinary bus |
| MVTA | 610 | 0% | Lists service by date only, with no weekly calendar |
| Boston | 7,741 | 12% | Subway, light rail, bus, commuter rail and ferry in one file |
| New York subway | 992 | 100% | |
| New York buses | 1,823 | 0% | Six separate files, one per borough plus MTA Bus. Uses an extended bus type (711) |
| Philadelphia buses, trolleys and subway | 13,424 | 1% | Bus and rail are zips inside one zip |
| Denver | 8,037 | 8% | |
| Seattle | 6,271 | 0% | |
| Atlanta | 6,989 | 3% | |
| Pittsburgh | 6,354 | 0% | |
| Madison | 1,663 | 2% | |
| BART | 109 | 100% | The main download is the *next* schedule. The current one is a separate dated file |
| Chicago | 10,976 | 3% | |
| Portland | 5,939 | 2% | |

A low percentage is often fine, since only rail stops tend to be linked. Zero means the app must group platforms itself, as it does for METRO.

### How well live data joins the schedule

"Trips matched" means the live trip ID exists in the schedule. "Stops matched" means that trip really does visit that stop.

| System | Trips matched | Stops matched | Times given as | Vehicle positions |
|---|---|---|---|---|
| Metro Transit | 100% | 100% | Departure | Yes, with phantom entries at 0,0 |
| MVTA | 100% | 100% | Both | Yes |
| Boston | 98% | 100% | Both | Yes |
| New York buses | 100% | 100% | Both | Yes |
| Philadelphia buses | 100% | 100% | Mostly arrival | Yes, 44% name a trip |
| Denver | 100% | 100% | Both | Yes, 73% name a trip |
| Seattle | 100% | 100% | Both | Yes |
| Pittsburgh buses | 99% | 100% | Arrival | Yes, 55% name a trip |
| Madison | 100% | 100% | Mostly arrival | Yes |
| Atlanta | 100% | **38%** | Both, or none | Yes |
| Pittsburgh rail | 100% | **72%** | Arrival | Not checked |
| BART | **85%** | 100% | Both | No feed found |
| New York subway | **0%** | 100% exist in the schedule | Both | **No coordinates** |
| Philadelphia rail | 100% | **No stop IDs sent** | **Delay only** | Not checked |

What is behind the odd ones:

- **New York subway:** live IDs are a shortened form of the schedule's. Comparing the shared part matched 134 of 138 trips in the one feed I tested (the numbered lines).
- **Atlanta:** live and schedule use different stop IDs for many of the same stops. The order of stops lines up for every stop, and matching that way puts them about a minute off schedule, as expected. So match on order. This one is dangerous because trip IDs match perfectly and hide the problem.
- **BART:** sends no stop order, so match on stop ID. Its own documentation says Antioch trips have no match, which explains 10 of the 11 misses.
- **Philadelphia rail:** sends "60 seconds late" with no clock time, so the app must add the delay to the schedule.
- **Pittsburgh rail:** I did not find the cause of the 28% that miss.

### How far ahead live data reaches

Share of scheduled trips that already had a live record. This is one Saturday evening, so treat it as a rough guide.

| System | Starting in the next hour | Starting 1 to 2 hours out |
|---|---|---|
| Madison | 100% | 57% |
| Metro Transit | 96% | 9% |
| Seattle | 93% | 0% |
| Boston | 87% | 1% |
| Philadelphia buses | 65% | 7% |
| New York buses (Manhattan) | 62% | 12% |
| Denver | 53% | 0% |
| Atlanta | 41% | 15% |
| Pittsburgh buses | 30% | 0% |

MVTA had 100% in both columns, but only 7 trips in each. Atlanta's figure includes many cancelled trips. **Metro Transit is better than most.** Elsewhere the app will lean on the schedule sooner, so it should always show which times are live.

### Access limits

- **Chicago:** needs a key. The train service allows [50,000 requests a day](https://www.transitchicago.com/developers/traintracker/) by default.
- **Bay Area 511:** needs a key, and allows only [60 requests an hour](https://511.org/open-data/transit) by default. Two feeds would update every two minutes at best.
- **Portland:** needs an [application ID](https://developer.trimet.org/GTFS.shtml).
- **Washington DC:** the [Mobility Database](https://mobilitydatabase.org/faq) lists a key for both schedule and live feeds.
- Each agency has its own terms. Track them per city.

## ADR 1: One common transit interface, with an adapter per system

**Status:** Proposed, December 26, 2026

### Context

The app should work in many cities, but building directly on Metro Transit's feeds would bake in assumptions that fail elsewhere: that live trip IDs match, that stop IDs match, that a departure time is always present, and that every vehicle has a position. Each of those is false for at least one system above.

### Decision

1. **The app only ever sees our own model**, never raw agency data. The map, trip planner and phone view all use the interface below.
2. **The schedule is the base, and live data is a patch on top.** A system with no live data still works fully for planning.
3. **Each system gets an adapter.** One shared GTFS adapter covers most of them through settings. Unusual systems override only the step that differs.
4. **Live data must prove it matches before it is used.** If the checks fail, the app falls back to the schedule and says so.
5. **Vehicle positions are optional.** Nothing about reach depends on them.

### Proposed interface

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
  color?: string;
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

### What each adapter must handle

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

### Checks before a system goes live

- At least 95% of live trips match, and at least 95% of their stops match. These limits are a starting proposal.
- Typical gap between live and scheduled times is under 10 minutes. It was under 3 minutes in every system where I could measure it.
- The timetable covers the chosen date.
- A person has reviewed the station list.

Save one real snapshot per system as a test case, so a change made for one city cannot quietly break another.

### Alternatives considered

| Option | Why not |
|---|---|
| Use GTFS objects directly in the app | Every difference above would leak into the map and planner |
| Rely on Transitland for everything | Live data refreshes once a minute, there are usage limits, and matching problems remain |
| Run an existing trip planner such as OpenTripPlanner | Worth revisiting. It is a heavier service to run, and reach was fast enough to compute ourselves |

### Consequences

- **Good:** most new cities become settings plus a station review. Planning works everywhere a schedule is available. Bad live data is caught instead of shown.
- **Cost:** some extra work before the first city ships, and a station list to maintain for each city.
- **Still unknown:** live data from Portland, Washington DC, Bay Area 511 and Chicago, plus Pittsburgh rail's missing matches. The interface should fit them, but that is untested.

**Suggested test of this decision:** build Metro Transit first, then Boston as the easy second city, then BART or Atlanta as the awkward third. If the third fits without changing the interface, the design holds.

## Station rule

**Decided: only METRO stations count as hiding stations. Any bus or train can be used to travel.** Stations must sit inside the Minneapolis or St. Paul city limits. Riding through a suburb is allowed. Parts of the Blue, Green, Gold and Orange lines and the A, B, C, D and E lines qualify. The Red Line is entirely outside.

Opposite platforms and one-way street pairs count as one station (for example Emerson & Lowry with Fremont & Lowry). Distance alone gets these wrong, so the app needs a short list of manual corrections. The numbers here include them:

| Place | Problem | Correction |
|---|---|---|
| Hennepin & 5th St | One platform joined Warehouse District, the other stood alone | Join both to Warehouse District |
| Hennepin & 8th St | Absorbed into 7th St & Nicollet | Make it its own station |
| Lake & Nicollet | One platform joined I-35W & Lake St | Put both platforms together |
| Apple Valley Transit Station | Counted twice because of a layover stop | Now outside the borders |

The rule matters most downtown, where stations are closest together and quarter-mile zones overlap.

## Recommended design

- **Small server.** Polls each agency once and shares the result, so 50 players do not mean 50 times the load. It also hides keys and evens out agency differences.
- **Trip planner of our own.** Reach is an "everywhere I can get by time T" search over the timetable. It is fast enough to run in the browser.
- **Schedule first, live on top.** Same calculation, with predictions replacing schedule times where they exist.
- **Start recording live feeds early.** Metro Transit's archive covers schedules, not delays. A few weeks of recordings would let the app say "you make this connection 8 times in 10."
- **Map:** MapLibre with OpenStreetMap data.

Check existing work first. [JetLagHideAndSeek](https://github.com/taibeled/JetLagHideAndSeek) is an MIT-licensed map tool for the question side of the game. From its description it does not simulate transit, which is the gap here.

### Suggested order

1. City check and reach map for the Twin Cities, from schedules plus live predictions.
2. Recorded delays, so travel times show how reliable a connection is.
3. Boston as a second city, then BART or Atlanta, to test the common interface in ADR 1.
4. Phone view for use during a real game.

## Publishing it safely

This is general information, not legal advice. Talk to a lawyer before a public launch.

The [US Copyright Office](https://www.copyright.gov/register/tx-games.html) says the idea for a game, its name and its methods of play are not protected by copyright. The written rules and the artwork can be. Names and logos can still be protected as **trademarks**, which is a separate question.

| Fine to build on | Keep out |
|---|---|
| Hiding, timers, zones around stations | Rulebook sentences, or close paraphrases |
| Our own wording and settings | Card names, card text and curses |
| Transit and map data, with credit | The show's name, logo, art or look in our branding |

- **Give it its own name and look.** The mockups already use an original design.
- **Make game rules settings.** Hiding time and zone size become options that players fill in from the copy they own.
- **Leave hider cards out of the public version**, or let players define their own.
- **Say plainly that it is unofficial**, and ask the creators for permission before going public. I did not find a published fan-project policy.

## Main risks

| Risk | What to do |
|---|---|
| Tight connections fail in real life | Show the margin. Use recorded delays once available |
| METRO lines change, or stops move during construction | Rebuild the station list with each weekly schedule and flag differences |
| Copyright and branding | See "Publishing it safely" |

## Mockups

Open [mockups/index.html](mockups/index.html). All three use the same real snapshot, and nothing updates live.

| Mockup | Question it answers |
|---|---|
| [City check](mockups/2-city-check.html) | Is this city worth a trip? |
| [Reach map](mockups/1-reach-map.html) | Where could I hide? |
| [Hider on the go](mockups/4-phone.html) | What can I still reach from here? |

## Decisions so far

| Topic | Decision |
|---|---|
| Stations | METRO only, any transit for travel |
| Players | 3 to 6, configurable. Test with 3 |
| Purpose | Planning first. Help during a real game later |
| Audience | Your group now, possibly public later |
| Borders | Minneapolis and St. Paul city limits |
| Scope | Hider travel only. No seeker simulation or estimates of how long a hider lasts |

## Method and sources

Assumptions: walking at 1.3 m/s with 25% added for street layout, up to 800 m to a first stop, up to 400 m between stops, and at least one minute to change. A station counts as reached on arrival at any of its stops.

Game rules (hiding periods, station and area ranges, quarter-mile zones for small and medium) come from [this copy of the rulebook](https://jet-lag.pages.dev/docs/setting_up_your_map/choosing_a_transit_system). I could not confirm it is official, so check it against your boxed copy. Map water and city borders are © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
