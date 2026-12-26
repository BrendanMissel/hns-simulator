# Feasibility: Hide and Seek transit simulator, Twin Cities first

Tested against live feeds on Saturday, December 26, 2026, around 12:15 pm.

## Short answer

**It is feasible, and the Twin Cities is a good first city.** Metro Transit publishes everything needed, free and without a key. A throwaway prototype computed real hider reach from it in 3 to 10 milliseconds per query.

Three findings should shape the app:

1. **Minneapolis and St. Paul are playable, on the line between small and medium.** Inside the two city borders there are 147 METRO stations in 113 square miles. The rulebook suggests 100 to 500 stations and 100 to 1,000 square miles for medium. With three players, the small game's 30-minute hiding period suits this map better.
2. **Live data only helps for about the next hour.** Beyond that, agencies have not published predictions yet. Planning a future game has to run on schedules, ideally with typical delays added.
3. **Where trains are now is not the useful part.** Arrival predictions decide how far a hider gets. Vehicle positions mostly make the map feel alive.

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

From three of the four starting points, an hour reaches essentially the whole map. That gives seekers no clue from travel time alone, and gives the hider full choice. Thirty minutes makes the hider commit to a direction.

Late evening shrinks: from Union Depot, 60-minute reach averages 113 stations at noon and 80 after 11 pm.

### Does live data change the answer?

Yes, for individual hiding places more than for totals. From Target Field at 12:13 pm with 60 minutes, schedules gave 142 stations and live predictions gave 145, but **37 of those 142 arrival times moved by more than 5 minutes**, by up to 14. That can cost a hider a connection.

How far ahead predictions exist:

| Trips starting in | Have a prediction |
|---|---|
| 0 to 60 minutes | 360 of 376 (96%) |
| 60 to 120 minutes | 32 of 373 (9%) |

## How long would a round take?

Times run from the end of the hiding period until seekers enter the zone.

| Starting point | Small game, median | Medium game, median | Medium, slowest tenth |
|---|---|---|---|
| Target Field | 1 h 48 min | 2 h 55 min | over 5 h 55 min |
| Lake St / Midtown | 1 h 40 min | 2 h 51 min | over 4 h 56 min |
| Stadium Village | 1 h 27 min | 2 h 54 min | over 4 h 42 min |
| Union Depot | 1 h 17 min | 2 h 47 min | over 5 h |

### What the simulated seekers do

1. Start with every station the hider could have reached in the hiding period.
2. Ask the distance question ("are you within X miles of us?") that splits that list most evenly. Each question costs 5 minutes.
3. Cross off stations the answer rules out, allowing for the quarter-mile hiding zone.
4. When another question from the same spot would not help much, ride to the station nearest the middle of what is left, using predicted service.
5. Repeat until they step into the hider's zone. They never see where the hider is.

It is ordinary search logic written for this project. It uses no rulebook text, cards or artwork.

**Treat its times as rough, and probably slow.** Real seekers have six kinds of question and better judgment. On the other hand, it ignores hider cards and the final search on foot, and repeats questions freely. It never finished 35 of 553 medium rounds and 14 of 208 small ones. It covers one departure time on one day.

### Three players, one turn each

Each person hides once while the other two seek. Estimates start every turn at Target Field, add a guessed 20 minutes per turn for the final search, and count unfinished rounds as 11 hours.

| Turns | Small game: typical day | Under 10 hours | Medium game: typical day | Under 10 hours |
|---|---|---|---|---|
| 3 | 11 hours | 42% | 14½ hours | 9% |
| 4 | 15 hours | 16% | 19 hours | under 1% |
| 6 | 23 hours | under 1% | 29 hours | never |

So **turns, not people, decide the length of the day.** Six people work best as three pairs. Even three turns needs the 30-minute start, and probably a time limit per round. The app should let you set players, team size, hiding period and time limit.

## Adding other cities

Most agencies use the same standard formats (GTFS and GTFS Realtime), so a new city should mostly be configuration: feed addresses, any key, which routes count as stations, and map borders. I requested one live feed from each of these and checked only that it answered.

| Answered without a key | Needs a key or refused |
|---|---|
| Boston, New York (subway and bus), Philadelphia, Denver, Seattle, Atlanta, Pittsburgh, Madison, BART | Chicago CTA, Washington DC, Bay Area 511, Portland TriMet |

- Chicago's train API uses its own format, so it needs a custom adapter.
- The [Mobility Database](https://mobilitydatabase.org/faq) and [Transitland](https://www.transit.land/documentation/concepts/source-feeds/) catalog feeds worldwide. Transitland refreshes live feeds only once a minute, so use catalogs to find feeds and poll the agency directly.
- Each agency has its own terms. Track them per city.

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
- **Start recording live feeds early.** Metro Transit's archive covers schedules, not delays. A few weeks of recordings would let a simulation say "you make this connection 8 times in 10."
- **Map:** MapLibre with OpenStreetMap data, which also supplies the parks, museums and airports that other questions need.

Check existing work first. [JetLagHideAndSeek](https://github.com/taibeled/JetLagHideAndSeek) is an MIT-licensed map tool for the question side of the game. From its description it does not simulate transit, which is the gap here.

### Suggested order

1. City check and reach map for the Twin Cities, from schedules plus live predictions.
2. Simulated rounds with a better seeker, and recorded delays.
3. A second city, preferably Boston or Denver, to prove the setup is reusable.
4. Phone view for use during a real game.

## Publishing it safely

This is general information, not legal advice. Talk to a lawyer before a public launch.

The [US Copyright Office](https://www.copyright.gov/register/tx-games.html) says the idea for a game, its name and its methods of play are not protected by copyright. The written rules and the artwork can be. Names and logos can still be protected as **trademarks**, which is a separate question.

| Fine to build on | Keep out |
|---|---|
| Hiding, seeking, timers, distance questions, zones around stations | Rulebook sentences, or close paraphrases |
| Our own question wording and settings | Card names, card text and curses |
| Transit and map data, with credit | The show's name, logo, art or look in our branding |

- **Give it its own name and look.** The mockups already use an original design.
- **Make game rules settings.** Hiding time, zone size and question types become options that players fill in from the copy they own.
- **Leave hider cards out of the public version**, or let players define their own.
- **Say plainly that it is unofficial**, and ask the creators for permission before going public. I did not find a published fan-project policy.

## Main risks

| Risk | What to do |
|---|---|
| Simulated round lengths are wrong | Play one real round and compare |
| Tight connections fail in real life | Show the margin. Use recorded delays once available |
| METRO lines change, or stops move during construction | Rebuild the station list with each weekly schedule and flag differences |
| A live hider view could be used to cheat | Keep hider and seeker views separate |
| Copyright and branding | See "Publishing it safely" |

## Mockups

Open [mockups/index.html](mockups/index.html). All four use the same real snapshot, and nothing updates live.

| Mockup | Question it answers |
|---|---|
| [City check](mockups/2-city-check.html) | Is this city worth a trip? |
| [Reach map](mockups/1-reach-map.html) | Where could I hide? |
| [Simulated round](mockups/3-round-replay.html) | How would a round play out? |
| [Hider on the go](mockups/4-phone.html) | What can I still reach from here? |

## Decisions so far

| Topic | Decision |
|---|---|
| Stations | METRO only, any transit for travel |
| Players | 3 to 6, configurable. Test with 3 |
| Purpose | Planning first. Help during a real game later |
| Audience | Your group now, possibly public later |
| Borders | Minneapolis and St. Paul city limits |

Still open:

1. **Is there a longest day you would play?** It decides the hiding period and any time limit per round.
2. **Does each turn start where the last one ended, or back at a fixed place?** I assumed a fixed start at Target Field.

## Method and sources

Assumptions: walking at 1.3 m/s with 25% added for street layout, up to 800 m to a first stop, up to 400 m between stops, and at least one minute to change. A station counts as reached on arrival at any of its stops.

Game rules (hiding periods, station and area ranges, quarter-mile zones for small and medium) come from [this copy of the rulebook](https://jet-lag.pages.dev/docs/setting_up_your_map/choosing_a_transit_system). I could not confirm it is official, so check it against your boxed copy. Map water and city borders are © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
