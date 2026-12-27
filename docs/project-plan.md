# Project plan: Twin Cities hider app

Built from the [feasibility doc](feasability.md), [ADR 1](adr/0001-common-transit-interface.md) and the [mockups](../mockups/index.html). GitHub issues hold the detail and current status. This page explains how they fit together.

## Decisions

| Topic | Decision |
|---|---|
| Stack | All TypeScript: React, Vite and MapLibre in the browser, Fastify on the server, Postgres |
| Hosting | A home Ubuntu server, with Docker Compose |
| Access | Cloudflare Tunnel, no open router ports |
| Reach calculation | On the server. The browser sends a starting point and gets the results back |
| Accounts and games | None. No sign-in, no saved games, no sharing. Each page is just for whoever has it open |
| Scope | Twin Cities only: city check, reach map, recorded delays, phone view |

**Left out:** Madison, Atlanta, MVTA, public launch work, accounts, games, shared links, and anything for seekers. The ADR 1 interface is still built, so more cities can follow.

## Working rules

1. **The server stores nothing about players.** Starting point, time left and hiding place are kept in that browser. The starting point is sent to calculate reach, but never saved or logged.
2. **Anyone with the web address can open the app**, since there is no sign-in. Rate limits protect the server.
3. **Postgres stays**, for schedule versions, City check results and recorded delays.
4. **Recording live delays starts in milestone 3**, well before anything uses it. Metro Transit's archive has no past delays, so waiting would lose weeks of data.
5. **The phone view is a website that can be added to the home screen**, not an app store app.
6. **Deploys are pulled by the server.** GitHub builds the images and the server fetches them. A self-hosted GitHub runner is unsafe on a public repo.

## How it fits together

```
apps/web          React app: City check, Reach map, Phone view
apps/server       Two processes: api (HTTP) and worker (imports, polling, nightly stats)
packages/core     ADR 1 types shared by browser and server, and the reach engine (server only)
packages/transit  Schedule and live adapters, plus city settings for "msp"
packages/db       Postgres tables, migrations and queries
```

- Reach is computed **on the server**, which keeps the timetable and live predictions in memory. The feasibility doc suggested the browser, so ADR 2 records the change and [#3](https://github.com/BrendanMissel/hns-simulator/issues/3) updates the doc.
- One response covers every "if you leave in N minutes" choice, so the phone slider needs no further requests and the last result still works without signal.
- Processed timetables are files on a disk volume. Postgres holds their versions, City check results and delays.
- Station corrections live in a reviewed file in git, not in the database.

**Reused from the mockups:** colors, type and components in `mockups/src/assets/base.css`, the Overpass fonts, and the `legsHTML`, `bullet`, `cleanStop` and `slice` logic in `mockups/src/assets/map.js`.

## Milestones

**Mockup needed** means the issue has the `needs-mockups` label.

### 1. Foundations

*Done when: a placeholder page deploys from `main` to the server and opens over HTTPS on a phone using cellular.*

| Issue | Title | Tech | Mockup needed | Depends on |
|---|---|---|---|---|
| [#3](https://github.com/BrendanMissel/hns-simulator/issues/3) | Set up the TypeScript monorepo, and record the stack in ADR 2 | infra |  |  |
| [#4](https://github.com/BrendanMissel/hns-simulator/issues/4) | Run type checks, lint, tests and builds on every PR | infra |  | [#3](https://github.com/BrendanMissel/hns-simulator/issues/3) |
| [#5](https://github.com/BrendanMissel/hns-simulator/issues/5) | Build the API skeleton: settings, health check, errors, logs | backend |  | [#3](https://github.com/BrendanMissel/hns-simulator/issues/3) |
| [#6](https://github.com/BrendanMissel/hns-simulator/issues/6) | Set up Postgres access and migrations | database |  | [#3](https://github.com/BrendanMissel/hns-simulator/issues/3) |
| [#7](https://github.com/BrendanMissel/hns-simulator/issues/7) | Package the app as a Docker Compose stack | infra |  | [#5](https://github.com/BrendanMissel/hns-simulator/issues/5), [#6](https://github.com/BrendanMissel/hns-simulator/issues/6) |
| [#8](https://github.com/BrendanMissel/hns-simulator/issues/8) | Expose the app through Cloudflare Tunnel, with rate limits | infra |  | [#7](https://github.com/BrendanMissel/hns-simulator/issues/7) |
| [#9](https://github.com/BrendanMissel/hns-simulator/issues/9) | Deploy by publishing images that the server pulls, with rollback | infra |  | [#4](https://github.com/BrendanMissel/hns-simulator/issues/4), [#7](https://github.com/BrendanMissel/hns-simulator/issues/7) |
| [#10](https://github.com/BrendanMissel/hns-simulator/issues/10) | Build the web shell: design tokens, routes, navigation | frontend | Yes | [#3](https://github.com/BrendanMissel/hns-simulator/issues/3) |

### 2. Twin Cities timetable

*Done when: the weekly schedule imports itself and gives 147 reviewed stations for the feasibility week.*

| Issue | Title | Tech | Mockup needed | Depends on |
|---|---|---|---|---|
| [#11](https://github.com/BrendanMissel/hns-simulator/issues/11) | Implement the ADR 1 types, with checks on incoming data | backend |  | [#3](https://github.com/BrendanMissel/hns-simulator/issues/3) |
| [#12](https://github.com/BrendanMissel/hns-simulator/issues/12) | Read GTFS schedules: both calendar styles, trips past midnight, clock changes | backend |  | [#11](https://github.com/BrendanMissel/hns-simulator/issues/11) |
| [#13](https://github.com/BrendanMissel/hns-simulator/issues/13) | Build METRO stations from borders, distance and manual corrections | backend |  | [#12](https://github.com/BrendanMissel/hns-simulator/issues/12) |
| [#14](https://github.com/BrendanMissel/hns-simulator/issues/14) | Add tables for schedule versions, stations and City check results | database |  | [#6](https://github.com/BrendanMissel/hns-simulator/issues/6), [#11](https://github.com/BrendanMissel/hns-simulator/issues/11) |
| [#15](https://github.com/BrendanMissel/hns-simulator/issues/15) | Import current and next schedules, and flag station changes | backend |  | [#13](https://github.com/BrendanMissel/hns-simulator/issues/13), [#14](https://github.com/BrendanMissel/hns-simulator/issues/14) |
| [#16](https://github.com/BrendanMissel/hns-simulator/issues/16) | Build a timetable file per service day that the reach engine can load quickly | backend |  | [#15](https://github.com/BrendanMissel/hns-simulator/issues/15) |
| [#17](https://github.com/BrendanMissel/hns-simulator/issues/17) | Host our own OpenStreetMap basemap for the metro area | infra |  | [#7](https://github.com/BrendanMissel/hns-simulator/issues/7) |

### 3. Reach engine and live data

*Done when: reach matches the feasibility results, live predictions change it, and delays are being recorded.*

| Issue | Title | Tech | Mockup needed | Depends on |
|---|---|---|---|---|
| [#18](https://github.com/BrendanMissel/hns-simulator/issues/18) | Compute the earliest arrival at every stop | backend |  | [#11](https://github.com/BrendanMissel/hns-simulator/issues/11) |
| [#19](https://github.com/BrendanMissel/hns-simulator/issues/19) | Return the journey behind each arrival, with time to spare at changes | backend |  | [#18](https://github.com/BrendanMissel/hns-simulator/issues/18) |
| [#20](https://github.com/BrendanMissel/hns-simulator/issues/20) | Check reach against the feasibility tables | backend |  | [#13](https://github.com/BrendanMissel/hns-simulator/issues/13), [#18](https://github.com/BrendanMissel/hns-simulator/issues/18) |
| [#21](https://github.com/BrendanMissel/hns-simulator/issues/21) | Convert Metro Transit live feeds into a matched LiveSnapshot | backend |  | [#12](https://github.com/BrendanMissel/hns-simulator/issues/12) |
| [#22](https://github.com/BrendanMissel/hns-simulator/issues/22) | Poll live feeds once and share them through the API | backend |  | [#15](https://github.com/BrendanMissel/hns-simulator/issues/15), [#21](https://github.com/BrendanMissel/hns-simulator/issues/21) |
| [#23](https://github.com/BrendanMissel/hns-simulator/issues/23) | Apply live predictions to the timetable, or fall back to the schedule | backend |  | [#18](https://github.com/BrendanMissel/hns-simulator/issues/18), [#21](https://github.com/BrendanMissel/hns-simulator/issues/21) |
| [#24](https://github.com/BrendanMissel/hns-simulator/issues/24) | Add tables for observed departures | database |  | [#14](https://github.com/BrendanMissel/hns-simulator/issues/14) |
| [#25](https://github.com/BrendanMissel/hns-simulator/issues/25) | Start recording observed departures | backend |  | [#22](https://github.com/BrendanMissel/hns-simulator/issues/22), [#24](https://github.com/BrendanMissel/hns-simulator/issues/24) |
| [#26](https://github.com/BrendanMissel/hns-simulator/issues/26) | Alert when imports, polling or recording stop | infra |  | [#8](https://github.com/BrendanMissel/hns-simulator/issues/8), [#15](https://github.com/BrendanMissel/hns-simulator/issues/15), [#25](https://github.com/BrendanMissel/hns-simulator/issues/25) |
| [#27](https://github.com/BrendanMissel/hns-simulator/issues/27) | Back up recorded delays off the server, and prove a restore works | infra |  | [#25](https://github.com/BrendanMissel/hns-simulator/issues/25), [#26](https://github.com/BrendanMissel/hns-simulator/issues/26) |
| [#28](https://github.com/BrendanMissel/hns-simulator/issues/28) | Serve reach through the API, with every leaving time in one response | backend |  | [#16](https://github.com/BrendanMissel/hns-simulator/issues/16), [#19](https://github.com/BrendanMissel/hns-simulator/issues/19), [#23](https://github.com/BrendanMissel/hns-simulator/issues/23) |

### 4. Planning release

*Done when: the group can use City check and Reach map to plan a game.*

| Issue | Title | Tech | Mockup needed | Depends on |
|---|---|---|---|---|
| [#29](https://github.com/BrendanMissel/hns-simulator/issues/29) | Compute City check results after each import | backend |  | [#15](https://github.com/BrendanMissel/hns-simulator/issues/15), [#18](https://github.com/BrendanMissel/hns-simulator/issues/18), [#20](https://github.com/BrendanMissel/hns-simulator/issues/20) |
| [#30](https://github.com/BrendanMissel/hns-simulator/issues/30) | Build the shared map: basemap, METRO lines, borders, stations | frontend |  | [#10](https://github.com/BrendanMissel/hns-simulator/issues/10), [#16](https://github.com/BrendanMissel/hns-simulator/issues/16), [#17](https://github.com/BrendanMissel/hns-simulator/issues/17) |
| [#31](https://github.com/BrendanMissel/hns-simulator/issues/31) | Build the City check page | frontend |  | [#10](https://github.com/BrendanMissel/hns-simulator/issues/10), [#29](https://github.com/BrendanMissel/hns-simulator/issues/29), [#30](https://github.com/BrendanMissel/hns-simulator/issues/30) |
| [#32](https://github.com/BrendanMissel/hns-simulator/issues/32) | Fetch and save reach results, ignoring replies that arrive too late | frontend |  | [#10](https://github.com/BrendanMissel/hns-simulator/issues/10), [#28](https://github.com/BrendanMissel/hns-simulator/issues/28) |
| [#33](https://github.com/BrendanMissel/hns-simulator/issues/33) | Build the Reach map with its timeline and playback | frontend |  | [#30](https://github.com/BrendanMissel/hns-simulator/issues/30), [#32](https://github.com/BrendanMissel/hns-simulator/issues/32) |
| [#34](https://github.com/BrendanMissel/hns-simulator/issues/34) | Build the hiding place list and details | frontend |  | [#33](https://github.com/BrendanMissel/hns-simulator/issues/33) |
| [#35](https://github.com/BrendanMissel/hns-simulator/issues/35) | Choose any starting point, date and time | frontend | Yes | [#33](https://github.com/BrendanMissel/hns-simulator/issues/33) |
| [#36](https://github.com/BrendanMissel/hns-simulator/issues/36) | Show live, schedule-only and out-of-date data, plus service alerts | frontend | Yes | [#22](https://github.com/BrendanMissel/hns-simulator/issues/22), [#33](https://github.com/BrendanMissel/hns-simulator/issues/33) |
| [#37](https://github.com/BrendanMissel/hns-simulator/issues/37) | Show moving vehicles on the Reach map | frontend |  | [#16](https://github.com/BrendanMissel/hns-simulator/issues/16), [#22](https://github.com/BrendanMissel/hns-simulator/issues/22), [#33](https://github.com/BrendanMissel/hns-simulator/issues/33) |
| [#38](https://github.com/BrendanMissel/hns-simulator/issues/38) | Add the About page: credits, data sources, unofficial notice | frontend |  | [#10](https://github.com/BrendanMissel/hns-simulator/issues/10) |
| [#39](https://github.com/BrendanMissel/hns-simulator/issues/39) | Test the planning pages end to end, including phones and keyboard use | frontend |  | [#31](https://github.com/BrendanMissel/hns-simulator/issues/31), [#34](https://github.com/BrendanMissel/hns-simulator/issues/34), [#35](https://github.com/BrendanMissel/hns-simulator/issues/35), [#36](https://github.com/BrendanMissel/hns-simulator/issues/36) |

### 5. Recorded delays

*Done when: the reach map says how often a connection works, based on our own recordings.*

| Issue | Title | Tech | Mockup needed | Depends on |
|---|---|---|---|---|
| [#40](https://github.com/BrendanMissel/hns-simulator/issues/40) | Add delay statistics tables, and limits on how long raw records are kept | database |  | [#24](https://github.com/BrendanMissel/hns-simulator/issues/24) |
| [#41](https://github.com/BrendanMissel/hns-simulator/issues/41) | Compute typical delays every night | backend |  | [#25](https://github.com/BrendanMissel/hns-simulator/issues/25), [#40](https://github.com/BrendanMissel/hns-simulator/issues/40) |
| [#42](https://github.com/BrendanMissel/hns-simulator/issues/42) | Estimate how often each connection works | backend |  | [#19](https://github.com/BrendanMissel/hns-simulator/issues/19), [#41](https://github.com/BrendanMissel/hns-simulator/issues/41) |
| [#43](https://github.com/BrendanMissel/hns-simulator/issues/43) | Show connection reliability on the Reach map | frontend | Yes | [#34](https://github.com/BrendanMissel/hns-simulator/issues/34), [#42](https://github.com/BrendanMissel/hns-simulator/issues/42) |

### 6. Hider on the go

*Done when: a hider uses it on a phone for a full hiding period in a real game.*

| Issue | Title | Tech | Mockup needed | Depends on |
|---|---|---|---|---|
| [#44](https://github.com/BrendanMissel/hns-simulator/issues/44) | Build the phone view: time left, map, and "if you leave" slider | frontend |  | [#30](https://github.com/BrendanMissel/hns-simulator/issues/30), [#32](https://github.com/BrendanMissel/hns-simulator/issues/32) |
| [#45](https://github.com/BrendanMissel/hns-simulator/issues/45) | Set the time left and where the hider is, by GPS or by choosing a stop | frontend | Yes | [#35](https://github.com/BrendanMissel/hns-simulator/issues/35), [#44](https://github.com/BrendanMissel/hns-simulator/issues/44) |
| [#46](https://github.com/BrendanMissel/hns-simulator/issues/46) | List what is still reachable, grouped by next departure, with a journey sheet | frontend |  | [#44](https://github.com/BrendanMissel/hns-simulator/issues/44) |
| [#47](https://github.com/BrendanMissel/hns-simulator/issues/47) | Set a hiding place and keep working with poor signal | frontend | Yes | [#46](https://github.com/BrendanMissel/hns-simulator/issues/46) |
