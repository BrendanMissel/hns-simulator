# ADR 2: TypeScript throughout, on a home server, with reach calculated there

**Status:** Accepted, December 27, 2026

## Context

The [feasibility doc](../feasability.md) showed that the Twin Cities works, and [ADR 1](0001-common-transit-interface.md) proposed a common interface for transit data. Neither chose a stack or a place to run it. The feasibility doc also suggested calculating reach in the browser, and adding Madison and then Atlanta.

The app is for one small group at first. It has to work on phones using cellular, and it has to record live delays around the clock.

## Decision

1. **TypeScript everywhere.** React, Vite and MapLibre in the browser, Fastify on the server, and Postgres for data. It is one repo, so the browser and server share the ADR 1 types.
2. **Reach is calculated on the server.** The browser sends a starting point and gets the results back.
3. **Docker Compose on a home Ubuntu server.** The API and the worker are separate processes from the same code.
4. **Cloudflare Tunnel for access.** No router ports are opened.
5. **No accounts.** No sign-in, saved games or sharing. The server never saves or logs a player's starting point.
6. **Twin Cities only.** Madison and Atlanta are left out. The ADR 1 interface is still built, so more cities can follow.

## Why reach runs on the server

- Phones avoid downloading a full day's timetable.
- Live predictions stay in one place, next to the timetable they change.

The cost is that a new starting point needs signal. To soften that, one response covers every "if you leave in N minutes" choice, so the phone slider and the last result still work offline.

## How the code is laid out

| Folder | Holds | May import |
|---|---|---|
| `packages/core` | ADR 1 types and the reach engine | Nothing from the browser, the server or other packages. A lint rule enforces this |
| `packages/transit` | Schedule and live adapters, city settings | `core` |
| `packages/db` | Postgres tables, migrations, queries | `core` |
| `apps/server` | `api` and `worker` | All packages |
| `apps/web` | The React app | `core` |

Only the `core` row is enforced by lint. The others are a convention.

In development and tests, packages use each other's TypeScript source directly, through an export condition named `hns-source`. Builds use the compiled `dist` files.

## Alternatives considered

| Option | Why not |
|---|---|
| Reach in the browser | Every phone would download the day's timetable and keep up with live predictions |
| A self-hosted GitHub runner for deploys | The repo is public, so a stranger's pull request could run code on the home server. The server pulls new images instead |
| Opening a router port | Reveals the home IP address and exposes the server directly |

## Consequences

- **Good:** one language and one set of types. Reach can be tested without a browser or a server.
- **Cost:** the app is down when the home server or its internet connection is down. Lost recording time cannot be recovered, so alerts and backups matter.
- **Cost:** anyone with the address can use the API, so it needs rate limits.
- **Untested:** ADR 1 suggested proving its interface with Madison and Atlanta. Until another city is added, only Metro Transit tests it.
- **TypeScript stays on 6.0 for now**, because typescript-eslint does not support later versions yet.
