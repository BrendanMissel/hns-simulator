---
name: cook
description: Take a GitHub issue from number to review-ready PR in one run. Slices big issues into a stack of PRs under 1000 lines each, implements full stack with tests, commits, opens the PR(s), then runs /code-review --fix and /simplify on each (committing after each) and pushes. Usage /cook <issue-number> [base-branch], base defaulting to main (e.g. /cook 112 next).
argument-hint: <issue-number> [base-branch]
disable-model-invocation: false
---

# Cook

`$ARGUMENTS` is `<issue-number> [base-branch]`. Below, `<N>` is the issue number and `<BASE>` is the base branch: the second argument if given, else `main`. A long-lived branch such as `next` works as `<BASE>`: the work branches from it and the PR merges back into it.

Turn GitHub issue `#<N>` into a pull request, or a stack of them when the issue is too big for one, that is ready for a human to review. The person who typed `/cook` wants to walk away and come back to a finished PR, so run every step below in this session without stopping to check in. Stop early only for the blockers named below, and when you do, say exactly where you stopped and why.

Never merge the PR. Review and merge belong to the person.

## 1. Preflight

1. If the first argument isn't an issue number (a bare `73` or `#73`), stop and ask for one. If a base branch was given, check it exists with `git ls-remote --exit-code --heads origin <BASE>`; if it doesn't, stop and ask.
2. `git status --porcelain`: if the working tree has uncommitted changes, stop and ask. They are someone's work, and cooking on top of them would mix it into the PR.
3. Read the issue: `gh issue view <N> --json number,title,body,state,labels,comments`. Comments often settle questions the body left open, so read them too. If the issue is closed, stop and ask. Also stop and ask if an issue under `**Depends on:**` is still open, or if it has the `needs-mockups` label and no approved mockup is linked in the issue or its comments.
4. Look for work already under way: `gh pr list --state open --search "<N> in:body"` and `git branch -a --list "*-<N>" "*-<N>-*"`. If a PR or branch exists, stop and ask whether to continue on it or start fresh.
5. `export GH_STACK_NO_UPDATE_NOTIFIER=1`, and make sure the stack extension is there: `gh extension list | grep -q gh-stack || gh extension install github/gh-stack`.
6. `git fetch origin <BASE>`, then branch from `origin/<BASE>` (with `--no-track`, so a later `git push -u origin HEAD` doesn't push to `<BASE>`) as `<short-kebab-summary>-<N>` (e.g. `departure-tables-24`).

## 2. Slice

Invoke the `slice` skill with `<N>`. It returns either **One PR** or a table of slices, each under 1000 changed lines, cut along the issue's acceptance criteria.

- **One PR:** carry on with the steps below exactly as written, once.
- **Several slices:** follow "Stacked PRs" at the end of this file. Steps 3 to 7 then run per slice.

## 3. Implement

Read `CLAUDE.md`, `README.md`, and the parts of `docs/project-plan.md` and `docs/adr` that cover what the issue touches. Then build what the issue asks for, following them, across every layer the feature needs (tables and migration, packages, server, web app), with tests written in the same change. Add no comments to code, config or CI. In particular:

- **Tables:** follow "Changing the database" in `README.md`. Generate migrations with `pnpm db:generate`, and never edit a merged one.
- **New npm packages:** follow "Adding a package" in `README.md`, and run `pnpm check:new-packages` once the package is committed.
- **`packages/core`:** must not depend on the browser or the server.
- **Logs:** never log anything a player sent.
- **Screens:** match the approved mockup in `mockups`.

Update `README.md` or the relevant `docs/` page when the change makes it untrue.

Keep to the issue's scope. Its "Unchanged" or "Out of scope" notes are part of the spec.

Issues here sometimes carry an "Open question". Don't stop for it: take the assumption the issue states, or failing that the simplest choice that keeps the other option open later, and record the choice in the PR description so the reviewer can push back.

## 4. Verify

Run what CI runs, from the root. Tests need Postgres, which needs Docker:

```bash
pnpm db:start
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

If the tables changed, also run `pnpm db:generate` and check it says there is nothing to migrate. If it fails to ask a question because there is no terminal, it still exits 0. `pnpm format` fixes formatting.

Run these again after each later step that changes code. Don't commit a red build: fix it. If you can't get it green after a real effort, stop and report the failure with its output rather than pushing broken work.

## 5. Commit, push, open the PR

Commit with the repo's style: an imperative subject that names the change, then a short body saying what changed and why, then the attribution trailer lines your system instructions give for commits.

```
Set up Postgres access and migrations

The API now shares one connection pool and reports in /api/ready whether the
database answers. Migrations run as their own step, so the API and worker
never change tables. ...
```

Push with `git push -u origin HEAD`, then `gh pr create --base <BASE>` with the same title and this body:

```markdown
Closes #<N>

## What changed

**Server and packages**

- ...

**Web app**

- ...

**Unchanged:** ... (only if the issue called something out)

## Decisions

- (each open question or ambiguity and the choice you made; drop the section if none)

## Tests

- (what the new tests cover, and the suites you ran with their pass counts)
```

When `<BASE>` isn't `main`, write `Part of #<N>. Closes when <BASE> merges into main.` as the first line instead: GitHub only closes an issue from a PR merged into the default branch, so `Closes` would mislead.

End the body with the PR attribution lines from your system instructions. Note the PR number for the next steps.

## 6. Code review with fixes

Invoke the `code-review` skill with args `--fix <PR-number>` so it reviews the whole PR (after the commit, the working-tree diff is empty, so without a target it would review nothing). It applies its fixes to the working tree.

Then run the checks from step 4. If files changed, commit them with a subject like `Apply code review fixes (#<PR>)` and a body listing each fix in a line. If the review found nothing to fix, make no commit and note that for the report.

## 7. Simplify

Invoke the `simplify` skill, telling it to cover the whole branch: `the changes on this branch against origin/<BASE> (PR #<PR>)`. Run the checks from step 4 again, and if files changed, commit with a subject like `Simplify <area> (#<PR>)` and a line per cleanup in the body.

## 8. Final push

`git push`. If review or simplify changed something the PR description states (a name, a status code, behavior), update the body with `gh pr edit <PR> --body-file ...` so it stays true.

## 9. Report back

Tell the person the feature is ready for review, briefly:

- PR link and title, and its base branch when it isn't `main`
- What was built, in two or three lines
- What code review fixed, and anything it raised that you left alone and why
- What simplify changed
- Decisions you made on open questions
- Test results (suites and pass counts)

Anything that needs their eyes first (a skipped finding, a judgment call, a flaky test) goes at the top.

## Stacked PRs (when `slice` returns several slices)

Never merge any of them, and never run `gh stack merge`: the stack merges bottom-up, by the person. Slice 1 branches from `origin/<BASE>`; each later slice branches from the one below it.

**Build** (replaces the single branch from preflight; use the slice table's branch names):

1. `gh stack init --base <BASE> <branch-1>`.
2. For each slice k in order: implement only its acceptance criteria (step 3), run the checks (step 4), then `.claude/skills/slice/count-lines.sh <parent>` with the parent being `origin/<BASE>` for slice 1 and the previous branch after that. If it exits 1, follow the cap rules in the `slice` skill: commit up to the last green criterion, move the rest into a new slice, and update the table. Commit (step 5's message style, naming the slice's change), then `gh stack add <branch-k+1>` to start the next layer. Don't add a layer after the last slice.

**Open the PRs:** `gh stack submit --auto --open` pushes every branch and opens the PRs, each based on the one below. Exit code 9 means stacked PRs aren't enabled for this repo: stop and report it. Then `gh pr edit` each PR with its own title and the body from step 5, plus:

- First line: `Part of #<N>, slice k of n`. Only the **top** slice says `Closes #<N>`, because it merges last. When `<BASE>` isn't `main`, every slice says `Part of #<N>` and the top one adds the "Closes when <BASE> merges into main" line.
- Under the title, a **Stack** list of every PR with a marker on this one, and which acceptance criteria this slice covers.
- The "Tests" section covers this slice's tests only.

**Review each slice, bottom-up** (steps 6 and 7, once per slice): `gh stack bottom`, then for each PR run `code-review --fix <PR>`, the checks, and commit; `simplify` scoped to `that branch against its parent`, the checks, and commit. Then `.claude/skills/slice/count-lines.sh <parent> HEAD`. A slice that went over 1000 gets reported, not hidden. After each slice, `gh stack rebase --upstack` so the fixes carry into the layers above, re-run the checks, and `gh stack up`. If a rebase conflicts (exit code 3), resolve it, `git add`, and `gh stack rebase --continue`.

**Final push:** `gh stack push`, then update any PR body that review or simplify made untrue (step 8).

**Report** (step 9), in stack order: each PR's link, title, acceptance criteria and changed-line count, then the usual findings per slice. Remind them to merge from the bottom up.
