# dev-toolkit

Reusable ASDLC workflow: router → frame → design → plan/spec → build → review → ship → learn.
Distilled from `asdlc.io`'s knowledge base and the Director's Loop pattern.

Skills stay **in this toolkit**, not in `~/.pi/agent/skills` (global) — with one exception
(`asdlc-init`, see below). Each project symlinks `.agents/skills/` back here, so there's one
source of truth and edits propagate to every project instantly.

## Structure

```
dev-toolkit/
  skills/
    asdlc-init/      # global entry point — symlinked once to ~/.pi/agent/skills, wires a project to this workflow
      SKILL.md       # command-only — one bash block, no prose
      bootstrap.sh   # all the actual wiring logic lives here
    router/          # Phase 0 — classify blast radius (Quick/Standard/Heavy), the in-project entry point once wired
    spec-engineer/    # Phase 3 — create/reverse/update specs/<domain>/spec.md
    critic/           # Phase 5 — adversarial review, PASS/PASS WITH NOTES/FAIL
    ship/             # Phase 6 — gate ladder + atomic commit + push
  extensions/
    ship-gate.ts          # symlinked per-project — blocks commit/push until a human confirms the diff
  templates/         # copied (not symlinked) into new projects — meant to be edited per-project
    AGENTS.md.template
    specs/TEMPLATE.md
    lefthook.yml.template
    mcp.json.template
  bin/
    new-project.sh   # scaffold a new project wired to this workflow
```

## One-time setup

`asdlc-init` has to be reachable *before* a project is wired, so unlike every other skill here it's
symlinked globally instead of per-project. Do this once per machine:

```bash
ln -s ~/Code/dev-toolkit/skills/asdlc-init ~/.pi/agent/skills/asdlc-init
```

`asdlc-init/SKILL.md` is deliberately command-only — frontmatter, one header, one bash block that runs
`bootstrap.sh` — with no prose steps for the model to read and then reason its way out of. Two earlier
prose versions (a wording pass, then a full imperative rewrite) both still let the model talk itself out
of acting once it had already read the file; a 10-trial test measuring that exact failure mode put the
prose version at ~20% follow-through. The same test against this command-only version, same condition,
came back 10/10. See `skills/asdlc-init/SKILL.md.prose.bak` for the retired version.

## Start a new project

```bash
~/Code/dev-toolkit/bin/new-project.sh ~/Code/my-new-app
cd ~/Code/my-new-app
pi
> /skill:router
```

`new-project.sh` wires the project at creation time (skills symlink, ship-gate extension, templates), so
`router` is available immediately — no need to invoke `asdlc-init` here.

`/skill:router` (or just describing the task — the skill's `description` frontmatter
is written to auto-match on session start) is the trigger for the whole workflow.
Everything downstream — spec-engineer, critic, ship — is invoked by the router
skill itself as the work progresses through phases.

## Wire an existing project instead

```bash
cd ~/Code/my-existing-app
pi
> use the asdlc-init skill
```

(or just describe the task — `asdlc-init`'s `description` frontmatter is written to auto-match whenever
`.agents/skills/router` isn't present yet). Reading the skill file means running `bootstrap.sh`, which
symlinks `.agents/skills` and `.pi/extensions/ship-gate.ts` back to this toolkit, and copies in
`AGENTS.md`, `lefthook.yml`, `.mcp.json`, `specs/TEMPLATE.md`, and a blank `vision.md` for anything not
already present — existing files are always left untouched, never merged or overwritten. Once it's done,
`router` is available and becomes Phase 0 of every task from here on.

## Design convention: invocation is consent

Every skill in this toolkit assumes that being invoked — by name, by the skill picker, or by
description match — is itself the human's go-ahead to act, not context to summarize back as a question.
A skill should never respond to being called with "here's what I'm about to do, should I proceed?" unless
it is specifically designed to gather more information first (e.g. router's Frame step, or asking for an
unknown toolkit path in `asdlc-init`) — those are deliberate, narrow pauses, not a blanket habit. If you
add a skill to this toolkit, state this explicitly in its body; it doesn't happen by default, and without
it models tend to fall back to asking for a second confirmation out of general caution.

## Design convention: command-only for mechanical steps, prose only for judgment

Any step that is purely mechanical — a fixed sequence with exactly one correct action, no real decision to
make — is written as a literal runnable command, not prose describing what to do. If several mechanical
steps chain together, the sequence lives in a script file next to `SKILL.md` and the skill invokes that one
script, instead of spelling out each step in prose. Prose is reserved for steps that need genuine judgment
(classifying a task, writing a spec, an adversarial review, authoring a commit message).

`asdlc-init` is the reference case: it was originally an imperative, step-by-step prose skill, tightened
twice, and still only followed through ~20% of the time in a 10-trial test — the model would read the
file, then reason itself out of acting on it. Rewriting it down to frontmatter plus a single command that
runs `bootstrap.sh` (see `skills/asdlc-init/SKILL.md.prose.bak` for the retired version) took the same test
to 10/10. If a skill in this toolkit has a compliance problem, suspect prose around a mechanical step
before anything else.

## What's global vs. per-project

| Stays in this toolkit (shared) | Copied fresh (per-project) |
|---|---|
| Router logic (blast-radius classification) | `vision.md` — this product's taste, written by a human |
| Critic persona (adversarial rubric) | `AGENTS.md` — this project's actual toolchain commands + NEVER/ASK/ALWAYS rules |
| Spec Engineer persona (create/reverse/update modes) | `specs/*/spec.md` — this feature's actual contract |
| Ship persona (gate ladder → commit → push shape) | `lefthook.yml` — this project's actual lint/test/build commands |

The test that this is working: starting a second project should take you straight
to writing `vision.md`, with router/spec-engineer/critic/ship mechanics already solved.
