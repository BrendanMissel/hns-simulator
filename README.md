# Twin Cities hider app

An unofficial planning tool for transit hide and seek games. It shows how far a hider can get by bus and train before time runs out.

Early days: the code is only a skeleton so far. See the [mockups](https://brendanmissel.github.io/hns-simulator/mockups/) for where it is going, and the [project plan](docs/project-plan.md) for how it gets there.

## Set up

You need Node 26.15 or later in the 26 line (`.nvmrc` has the exact version, so `nvm install` works) and pnpm:

```bash
npm install -g pnpm@12.31.0
```

Then, in this folder:

```bash
pnpm install
```

## Commands

Run these from the root.

| Command          | What it does                                                                             |
| ---------------- | ---------------------------------------------------------------------------------------- |
| `pnpm dev`       | Runs the web app on http://localhost:5173 and the API on port 3000, reloading on changes |
| `pnpm test`      | Runs all tests once                                                                      |
| `pnpm typecheck` | Checks types in every package                                                            |
| `pnpm lint`      | Checks code rules and formatting                                                         |
| `pnpm format`    | Fixes formatting                                                                         |
| `pnpm build`     | Builds everything into `dist` folders                                                    |

Tests and type checks do not need a build first.

## Layout

| Folder             | What it holds                                                                                         |
| ------------------ | ----------------------------------------------------------------------------------------------------- |
| `apps/web`         | React app                                                                                             |
| `apps/server`      | API and worker                                                                                        |
| `packages/core`    | Shared types and the reach engine. Must not depend on the browser or the server, and lint checks this |
| `packages/transit` | Schedule and live data adapters, and city settings                                                    |
| `packages/db`      | Postgres tables, migrations and queries                                                               |
| `mockups`          | Design mockups. Edit `mockups/src`, then run `python3 mockups/src/build.py`                           |

GitHub Pages serves the mockups from the root of `main`, which is why the root has an `index.html`.

## Docs

- [Project plan](docs/project-plan.md)
- [Feasibility](docs/feasability.md)
- [ADR 1: common transit interface](docs/adr/0001-common-transit-interface.md)
- [ADR 2: stack and hosting](docs/adr/0002-stack-and-hosting.md)
