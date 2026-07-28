---
name: ship
description: Lint, build, test, and commit a validated changeset as one atomic micro-commit, then push. Use after a Critic pass has returned PASS or PASS WITH NOTES, and the human has approved shipping the diff.
---

# Ship

The final, irreversible step. Never run this before a human has seen the diff and the Critic's verdict on Standard/Heavy track work. Quick track changes may skip straight here after the gate ladder passes.

Invocation is the go-ahead to run the gate ladder and prepare the commit — the preconditions below are
correctness checks, not a request for permission. The actual human checkpoint happens at commit/push time
via the `ship-gate` hook (an interactive confirmation showing the diff), not as a narrated question here.

## Preconditions

- Do not run this if the Critic verdict is FAIL.
- Confirm which branch you're on; this repo's convention is small, frequent commits on a feature branch, not directly on `main` unless the project's `AGENTS.md` says otherwise.

```bash
git status --porcelain
```

Empty output → nothing to ship, stop here. Non-empty → continue to Step 1.

## Step 1 — Run the gate ladder

```bash
lefthook run pre-commit
```

This runs this project's actual toolchain in the order defined in `lefthook.yml` (secret scan, format, lint, type check, tests — cheapest first). Stop at the first failure. Do not proceed to Step 2 with a red gate.

## Step 2 — Stage deliberately

```bash
git add -p
```

Review every hunk. Never `git add .` — this is a forcing function to catch debug logs, stray edits, or scope creep the Critic missed.

## Step 3 — Commit

```bash
git commit -m "Short imperative headline, 50 chars or less" -m "Optional body: why, not just what. Reference the PBI/spec if one exists."
```

One logical change per commit. If the diff bundles two unrelated things, split it.

## Step 4 — Push

```bash
git push
```

## Step 5 — Tag, if this is a release/milestone

```bash
git tag -a vX.Y.Z -m "Brief description of what this release contains"
git push origin --tags
```

Skip for ordinary feature commits.
