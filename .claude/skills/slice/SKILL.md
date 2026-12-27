---
name: slice
description: Split an issue's implementation plan into a stack of reviewable PRs, one per acceptance criterion or small group of them, each under 1000 changed lines (code and tests, generated files excluded). Use during planning, before writing code, for any issue or plan that has acceptance criteria. Usage /slice <issue-number | plan-file>.
argument-hint: <issue-number | plan-file>
disable-model-invocation: false
---

# Slice

`$ARGUMENTS` is an issue number (`221` or `#221`) or the path of a plan file.

Reviewers can't hold a 4,000-line PR in their head, so big changes get approved on trust instead of read. Slice cuts the work along acceptance criteria into PRs a person can review properly. It plans only: it writes no code, makes no branches, and opens no PRs. `/cook` builds and ships the slices.

## The cap

**No PR may exceed 1000 changed lines** (additions plus deletions). Tests and migrations count. `pnpm-lock.yaml`, `mockups/**`, `packages/db/migrations/meta/**`, snapshots and binary files don't. `.claude/skills/slice/count-lines.sh` applies exactly this rule; use it instead of eyeballing.

Plan each slice to **800 or less**. The 200-line gap is headroom for fixes from code review and simplify, so a slice that was fine when planned doesn't end up over the cap.

## 1. Read the input

- Issue: `gh issue view <N> --json number,title,body,comments`. Read the comments; they often settle open questions.
- Plan file: read it.

Take the `**Done when**` checklist as the units to slice by. Those are the acceptance criteria (AC) below, numbered in the order they are listed. If there is none, derive criteria from Goal and Scope, and say in the output that you did.

## 2. Estimate each criterion

For each criterion, list what it needs, layer by layer: tables and migration (`packages/db`), reach engine and shared types (`packages/core`), transit adapters (`packages/transit`), API and worker (`apps/server`), web app (`apps/web`), and the tests for each. Read the files it will change, and follow `CLAUDE.md`, `README.md` and the ADRs in `docs/adr` for the areas involved.

Turn that into a changed-lines estimate from real numbers: the size of the files being edited, and comparable merged PRs (`gh pr list --state merged --limit 30 --json number,title,additions,deletions`). Tests are usually as large as the code they cover, so count them. Don't guess low: slices that blow the cap are the problem this skill exists to prevent.

## 3. Cut the slices

- **Each slice is vertical.** It carries whatever its criteria need across the database, packages, server and web app, with their tests, and is green and mergeable on its own: builds pass, tests pass, and nothing half-built is reachable by a user. If a slice would leave a dead endpoint or a hidden UI, say so in its notes and keep it behind nothing that can break.
- **Group small criteria.** Criteria estimated under about 250 lines merge with the neighbor they share code or files with, as long as the group stays at 800 or less. Never group criteria that touch unrelated areas just to fill a PR.
- **Split big criteria.** A criterion over 800 on its own is split along a seam that keeps both halves green, for example the database and server with their tests first, then the web app with its tests. Say so in the table.
- **Fold in cross-cutting criteria.** "Tests cover this", "docs updated" and similar belong to every slice that touches them, not to a slice of their own.
- **Order by dependency.** Schema and shared plumbing first, then features, then removals ("X is gone") after what replaces X has landed. The stack merges bottom-up, so every slice may rely on the ones below it and never on the ones above.
- **One PR is a valid answer.** If the whole issue fits at 800 or less, say "One PR" and stop. Don't slice for the sake of slicing.

## 4. Output

Write the result into the plan, in this shape:

```markdown
## Slices (n PRs, stacked)

| #   | Branch                   | Acceptance criteria | Layers / key files                          | Est. lines | Needs |
| --- | ------------------------ | ------------------- | ------------------------------------------- | ---------: | ----- |
| 1   | `departure-tables-24-1`  | AC 1 (tables)       | `packages/db` schema and migration, tests   |        420 | main  |
| 2   | `departure-queries-24-2` | AC 2, 3             | `packages/db` queries, `apps/server`, tests |        680 | 1     |

**Review focus**

1. Slice 1: service dates are stored next to the times.
2. Slice 2: recording the same departure twice keeps one row.

**Splits and groupings:** which criteria were grouped or split, and why.
```

- Branch names are `<short-kebab-summary>-<N>-<k>`: `/cook`'s `<summary>-<N>` convention plus the slice number.
- Every acceptance criterion appears in exactly one slice (or, when split, in consecutive ones). Check this before you finish. A criterion no slice covers is a missed requirement.
- Put any assumption you made (an open question, a guessed size) under the table, so the person can push back.

## 5. While the slices are built

These rules bind whoever implements the plan:

1. Before committing a slice, run `.claude/skills/slice/count-lines.sh <parent>`, where the parent is `origin/<base>` for the first slice and the previous slice's branch after that. Pass no second argument to count uncommitted work.
2. If it exits 1, don't commit it as is. Stop at the last criterion boundary that is green, commit that, and move the rest into a new slice above it. Update the table.
3. Re-run it after review and simplify fixes. If a slice has crept over 1000, report that in the final summary and don't hide it.
4. A slice that turns out much smaller than estimated is fine. Don't pad it, and don't merge slices after the fact.
