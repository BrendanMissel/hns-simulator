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
cp apps/server/.env.example apps/server/.env
```

The second command creates your local server settings, which git ignores. The API will not start without the required ones:

| Setting     | Required | What it does                                                                       |
| ----------- | -------- | ---------------------------------------------------------------------------------- |
| `HOST`      | Yes      | Address the API listens on. Use `0.0.0.0` inside a container                       |
| `PORT`      | Yes      | Port the API listens on. The web app's dev server expects 3000                     |
| `LOG_LEVEL` | No       | `trace`, `debug`, `info`, `warn`, `error`, `fatal` or `silent`. Defaults to `info` |

Requests can contain a player's location, so logs leave out bodies, URLs, IP addresses and error messages. Do not log anything a player sent.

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
| `pnpm check:new-packages` | Checks packages this branch adds, compared with `origin/main`                            |

Tests and type checks do not need a build first.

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

Every pull request, and every push to `main`, runs the [CI workflow](.github/workflows/ci.yml): package checks, install, lint, type check, test and build. It starts an empty Postgres 18 database for tests, with its address in `DATABASE_URL`.

A failed check does not block merging until the repo owner makes it required. This is done once, after CI has run at least once:

1. On GitHub, open **Settings → Rules → Rulesets** and choose the `main` ruleset.
2. Turn on **Require status checks to pass**.
3. Choose **Add checks**, search for `check`, and pick the one from GitHub Actions.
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
- [Feasibility](docs/feasability.md)
- [ADR 1: common transit interface](docs/adr/0001-common-transit-interface.md)
- [ADR 2: stack and hosting](docs/adr/0002-stack-and-hosting.md)
