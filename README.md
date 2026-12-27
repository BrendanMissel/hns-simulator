# Transit Hideout Helper

An unofficial planning tool for transit hide and seek games. It shows how far a hider can get by bus and train before time runs out.

Early days: the code is only a skeleton so far. See the [mockups](https://brendanmissel.github.io/hns-simulator/mockups/) for where it is going, and the [project plan](docs/project-plan.md) for how it gets there.

## Set up

You need Docker, Node 26.15 or later in the 26 line (`.nvmrc` has the exact version, so `nvm install` works) and pnpm:

```bash
npm install -g pnpm@12.31.0
```

Then, in this folder:

```bash
pnpm install
cp apps/server/.env.example apps/server/.env
pnpm db:start
pnpm db:migrate
```

The second command creates your local server settings, which git ignores. The last two start Postgres in Docker and set up its tables. The API will not start without the required ones:

| Setting        | Required | What it does                                                                       |
| -------------- | -------- | ---------------------------------------------------------------------------------- |
| `HOST`         | Yes      | Address the API listens on. Use `0.0.0.0` inside a container                       |
| `PORT`         | Yes      | Port the API listens on. The web app's dev server expects 3000                     |
| `DATABASE_URL` | Yes      | Postgres address, for the API, the worker and migrations                           |
| `LOG_LEVEL`    | No       | `trace`, `debug`, `info`, `warn`, `error`, `fatal` or `silent`. Defaults to `info` |

Requests can contain a player's location, so logs leave out bodies, URLs, IP addresses and error messages. Do not log anything a player sent. Migrations are the exception: they log the database's error message, because they never handle a request.

## Commands

Run these from the root.

| Command                   | What it does                                                                             |
| ------------------------- | ---------------------------------------------------------------------------------------- |
| `pnpm dev`                | Runs the web app on http://localhost:5173 and the API on port 3000, reloading on changes |
| `pnpm test`               | Runs all tests once                                                                      |
| `pnpm typecheck`          | Checks types in every package                                                            |
| `pnpm lint`               | Checks code rules and formatting                                                         |
| `pnpm format`             | Fixes formatting                                                                         |
| `pnpm build`              | Builds everything into `dist` folders                                                    |
| `pnpm db:start`           | Starts the local Postgres and waits until it answers                                     |
| `pnpm db:stop`            | Stops it and keeps its data                                                              |
| `pnpm db:generate`        | Writes a migration for changes to the tables                                             |
| `pnpm db:migrate`         | Runs the migrations that have not run yet                                                |
| `pnpm check:new-packages` | Checks packages this branch adds, compared with `origin/main`                            |

Tests and type checks do not need a build first. Tests do need Postgres, so run `pnpm db:start` before them.

## Run the whole app in Docker

This is how the app runs on the server. The [operations guide](docs/operations.md) covers the server itself. To try it on your own computer, create `.env` in this folder once, then start everything:

```bash
(umask 077 && echo "POSTGRES_PASSWORD=$(openssl rand -hex 32)" > .env)
docker compose -f compose.yaml -f compose.local.yaml up --build --detach --wait
```

The app is then on http://localhost:8080, and its Postgres on port 5433. Without `compose.local.yaml`, no ports are open. It has its own database, separate from the one `pnpm db:start` runs. To stop it and keep its data:

```bash
docker compose down
```

## Changing the database

1. Edit the tables in `packages/db/src/schema.ts`.
2. Run `pnpm db:generate`, and read the SQL it writes to `packages/db/migrations`.
3. Run `pnpm db:migrate`, then commit the SQL together with the change to the tables.

Rules:

- **Add first, remove in a later release.** A release may add tables and columns, but may only remove or rename something that the release before it had already stopped using. The previous version then still works with the new database, so a rollback only means running the old code. A new column needs a default or has to allow nulls, because the old code does not fill it in.
- **Never edit a migration that has been merged.** Add another one.
- **Generate again after a conflict.** If someone else's migration was merged first, delete yours, take theirs, and run `pnpm db:generate`. Drizzle skips migrations that are older than the last one it ran, and a test checks the order.
- **Times are `timestamptz`**, with `timestamp(..., { withTimezone: true })`. A test checks this.
- **Service dates are `date`.** A transit day can run past midnight, so a 1:15 AM departure can belong to the day before. Store the service date next to the time instead of working it out.

Migrations run as their own step, before the API and worker start. Neither of them migrates.

A test that needs a database calls `createTestDatabase()` from `@hns/db/testing` in `beforeAll`, and `drop()` in `afterAll`. It gets its own database with every migration applied.

## Adding a package

Packages from npm have to pass these limits:

| Limit                                                                | Applies to                | Checked by                                                                  |
| -------------------------------------------------------------------- | ------------------------- | --------------------------------------------------------------------------- |
| The version is at least 7 days old                                   | Everything                | `pnpm install`                                                              |
| It was not published in a less trustworthy way than earlier versions | Everything                | `pnpm install`                                                              |
| It does not run a script on install                                  | Everything                | `pnpm install`                                                              |
| It comes from the registry, not from git or a link                   | Everything                | `pnpm install`, and `pnpm check:new-packages` for packages we add ourselves |
| It has no known vulnerability rated high or critical                 | Everything                | `pnpm audit` in CI                                                          |
| It has at least 50,000 downloads a week                              | Packages we add ourselves | `pnpm check:new-packages`                                                   |
| It was first published at least 90 days ago                          | Packages we add ourselves | `pnpm check:new-packages`                                                   |

If a package is blocked, first look for an older version or a better-known package. If it is still needed, such as an urgent security fix, add an exception for that exact version, and say why in the pull request:

- **Version age:** `minimumReleaseAgeExclude` in `pnpm-workspace.yaml`
- **Publishing trust:** `trustPolicyExclude` in `pnpm-workspace.yaml`
- **Install scripts:** `allowBuilds` in `pnpm-workspace.yaml`
- **Downloads and package age:** `exceptions` in `scripts/check-new-packages.ts`, as `'some-package@1.2.3': 'reason'`

If npm cannot be reached, CI skips the vulnerability check rather than failing.

## Checks on pull requests

Every pull request, and every push to `main`, runs the [CI workflow](.github/workflows/ci.yml): package checks, install, lint, type check, migration check, test and build. It starts Postgres for the tests with `pnpm db:start`, the same way you do. A second job builds the Docker images, starts the whole stack, and checks that every page and `/api/ready` answer.

A failed check does not block merging until the repo owner makes it required. This is done once, after CI has run at least once:

1. On GitHub, open **Settings → Rules → Rulesets** and choose the `main` ruleset.
2. Turn on **Require status checks to pass**.
3. Choose **Add checks**, search for `check` and `stack`, and pick the ones from GitHub Actions.
4. Save changes.

## Layout

| Folder             | What it holds                                                                                         |
| ------------------ | ----------------------------------------------------------------------------------------------------- |
| `apps/web`         | React app                                                                                             |
| `apps/server`      | API and worker                                                                                        |
| `packages/core`    | Shared types and the reach engine. Must not depend on the browser or the server, and lint checks this |
| `packages/transit` | Schedule and live data adapters, and city settings                                                    |
| `packages/db`      | Postgres tables, migrations and queries                                                               |
| `scripts`          | Checks that run in CI                                                                                 |
| `mockups`          | Design mockups. Edit `mockups/src`, then run `python3 mockups/src/build.py`                           |

GitHub Pages serves the mockups from the root of `main`, which is why the root has an `index.html`.

## Docs

- [Project plan](docs/project-plan.md)
- [Operations guide](docs/operations.md)
- [Feasibility](docs/feasability.md)
- [ADR 1: common transit interface](docs/adr/0001-common-transit-interface.md)
- [ADR 2: stack and hosting](docs/adr/0002-stack-and-hosting.md)
