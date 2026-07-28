---
name: ship
description: Lint, build, test, and commit a validated changeset as one atomic micro-commit, then push. Use after a Critic pass has returned PASS or PASS WITH NOTES, and the human has approved shipping the diff.
---

# Ship

The final, irreversible step. Never run this before a human has seen the diff and the Critic's verdict on Standard/Heavy track work. Quick track changes may skip straight here after the gate ladder passes.

## Preconditions

- Do not run this if the Critic verdict is FAIL.
- Do not run this if there is no diff (`git status` clean).
- Confirm which branch you're on; this repo's convention is small, frequent commits on a feature branch, not directly on `main` unless the project's `AGENTS.md` says otherwise.

Invocation is the go-ahead to run the gate ladder and prepare the commit — the preconditions above are
correctness checks, not a request for permission. The actual human checkpoint happens at commit/push time
via the `ship-gate` hook (an interactive confirmation showing the diff), not as a narrated question here.

## Step 1 — Run the gate ladder

Pull the actual commands from this project's `AGENTS.md` Toolchain table or `lefthook.yml`, in this order (cheapest first, so a bad change fails fast and cheap):

1. Secret scan (if configured)
2. Format / auto-fix
3. Lint
4. Type check
5. Tests
6. Spec/contract lint, if the project has one (e.g. `pnpm lint:specs`)

Stop at the first failure. Do not proceed to commit with a red gate.

## Step 2 — Stage deliberately

Use `git add -p` (or the file-scoped equivalent), not `git add .` — review every hunk. This is a forcing function to catch debug logs, stray edits, or scope creep the Critic missed.

## Step 3 — Commit

Write a message in this shape:

```
Short imperative headline, 50 chars or less

Optional body: why, not just what. Reference the PBI/spec if one exists.
```

One logical change per commit. If the diff bundles two unrelated things, split it.

## Step 4 — Push

Push to the remote. The remote is the backup — a change that only exists locally isn't shipped.

## Step 5 — Tag, if this is a release/milestone

`git tag -a vX.Y.Z -m "..."` and `git push origin --tags` — skip for ordinary feature commits.
