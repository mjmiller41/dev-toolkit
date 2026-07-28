---
name: asdlc-init
description: Wire a project into the dev-toolkit ASDLC workflow — symlinks .agents/skills and .pi/extensions/ship-gate.ts back to ~/Code/dev-toolkit, copies in AGENTS.md/lefthook.yml/mcp.json/vision.md templates for whatever's missing, and initializes the git repo with a bootstrap commit if none exists yet. Use FIRST, before router, in any project where `.agents/skills/router` does not yet exist — e.g. "start the ASDLC workflow here", "wire this project", "init asdlc". If `.agents/skills/router` already exists, this project is already wired — use the router skill instead, not this one.
---

# ASDLC Init

The one skill in this workflow that lives outside `~/Code/dev-toolkit/skills/` and is installed globally at
`~/.pi/agent/skills/asdlc-init` (source of truth still lives in the toolkit — see the toolkit's README for
the one-time symlink command). It has to be reachable in a project *before* that project has been wired,
which none of the other skills can be — `router`, `spec-engineer`, `critic`, and `ship` only become
available after this one runs.

Its only job is bootstrapping. It does not classify tasks or run any phase of the loop — that's `router`,
once this hands off to it.

Being invoked — by name, by the skill picker, or by description match — is itself the human's request to
bootstrap. Begin at Step 0 in this same turn. Do not respond with a summary of what you're about to do and
wait for a second go-ahead; that just re-asks a question the human already answered by invoking this skill.

This applies even if the turn that triggered this skill contains no other text from the human — e.g. only
system/session context, or a bare skill selection with nothing typed alongside it. An empty-looking turn is
not evidence there's no task: this skill only loads when the project is unwired and something (name, picker,
or description match) decided it was relevant, and that decision already is the task. Do not respond by
asking "what would you like me to do" or listing bootstrapping as one option among several — begin at Step 0
immediately, with no further input needed, exactly as if the human had typed "wire this project."

The only points where you stop and ask are called out explicitly below (Step 1: toolkit location unknown;
Step 2: `.agents/skills` exists but isn't this symlink) — nowhere else.

## Step 0 — Check if this project is already wired

```bash
test -e .agents/skills/router && echo already-wired || echo not-wired
```

If already wired: stop, tell the human this project is already on the workflow, and point them at the
`router` skill instead.

## Step 1 — Locate the toolkit

Default: `~/Code/dev-toolkit`. If it isn't there, ask the human where it lives before doing anything else — don't guess.

## Step 2 — Symlink skills + ship-gate

```bash
mkdir -p .agents .pi/extensions
ln -s ~/Code/dev-toolkit/skills .agents/skills
ln -s ~/Code/dev-toolkit/extensions/ship-gate.ts .pi/extensions/ship-gate.ts
```

If `.agents/skills` already exists and isn't this symlink, stop and ask rather than overwriting it.

## Step 3 — Bring in per-project templates, but only what's missing

These are copied, never symlinked — they're meant to diverge per project. Never overwrite a file that
already exists; merge by hand instead.

| File | If missing | If it already exists |
|---|---|---|
| `.mcp.json` | copy `~/Code/dev-toolkit/templates/mcp.json.template` | merge in the `asdlc-kb` server entry |
| `AGENTS.md` | copy `~/Code/dev-toolkit/templates/AGENTS.md.template` (fill `<name>` from the directory name), symlink `CLAUDE.md -> AGENTS.md` | merge in the Toolchain table, Judgment Boundaries, and Workflow section shape |
| `lefthook.yml` | copy `~/Code/dev-toolkit/templates/lefthook.yml.template` | merge in the gate-ladder shape (cheapest-first) without clobbering existing hooks |
| `specs/TEMPLATE.md` | copy it | leave as-is |
| `vision.md` | create the blank skeleton (What it is / What it refuses to be / Tone / Success looks like) | leave as-is — this is the human's judgment call, never regenerate it |

## Step 4 — Bootstrap the git repo, if none exists

This project's own git workflow (see `AGENTS.md`) expects `main` to always be stable and every task done
on a branch — that only works if the repo and an initial commit exist *before* `router` starts routing
work onto it. Without this step, the gap surfaces later as an ad hoc improvisation by whichever skill
first needs a diff (typically `critic`), which is out of scope for that skill and has already caused a
confusing git-plumbing failure once.

```bash
test -d .git && echo has-repo || echo no-repo
```

If `no-repo`:

```bash
git init -q
git add -A
git commit -q -m "Bootstrap ASDLC workflow wiring"
```

If `has-repo`, leave it alone — don't commit on top of whatever history already exists.

## Step 5 — Hand off to router

Tell the human the project is now wired, as a short list of next steps, in this order:

1. **Run `/reload` (or restart `pi`) before invoking `router`.** Skills are discovered once at session
   startup, so the `.agents/skills/router` symlink this skill just created isn't visible to *this* running
   session yet — calling `router` right now would fail to find it. `/reload` re-scans skills, extensions,
   prompts, themes, and context files without losing the session.
2. `router` (`.agents/skills/router`) is the entry point for every task in this project from here on.
3. Note any `AGENTS.md` sections (Toolchain, Judgment Boundaries) still worth filling in.
4. If `vision.md` was just created, mention that filling it in is the natural next step (Phase 1: Frame)
   — but don't block on it; `router` can still classify a Quick-track fix without a filled-in vision.

Do not invoke `router` automatically in the same turn, and don't tell the human to invoke it before they've
reloaded — this step adds new symlinks and possibly a new `AGENTS.md`; let the human look at what changed
and reload before work starts on top of it.
