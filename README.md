# dev-toolkit

Reusable ASDLC workflow: router → frame → design → plan/spec → build → review → ship → learn.
Distilled from `asdlc.io`'s knowledge base and the Director's Loop pattern.

Skills stay **in this toolkit**, not in `~/.pi/agent/skills` (global). Each project
symlinks `.agents/skills/` back here, so there's one source of truth and edits
propagate to every project instantly.

## Structure

```
dev-toolkit/
  skills/            # the 4 workflow skills — edit these, all projects see the update
    router/          # Phase 0 — classify blast radius (Quick/Standard/Heavy), entry point
    spec-engineer/    # Phase 3 — create/reverse/update specs/<domain>/spec.md
    critic/           # Phase 5 — adversarial review, PASS/PASS WITH NOTES/FAIL
    ship/             # Phase 6 — gate ladder + atomic commit + push
  templates/         # copied (not symlinked) into new projects — meant to be edited per-project
    AGENTS.md.template
    specs/TEMPLATE.md
    lefthook.yml.template
    mcp.json.template
  bin/
    new-project.sh   # scaffold a new project wired to this workflow
```

## Start a new project

```bash
~/dev-toolkit/bin/new-project.sh ~/Code/my-new-app
cd ~/Code/my-new-app
pi
> /skill:router
```

`/skill:router` (or just describing the task — the skill's `description` frontmatter
is written to auto-match on session start) is the trigger for the whole workflow.
Everything downstream — spec-engineer, critic, ship — is invoked by the router
skill itself as the work progresses through phases.

## Wire an existing project instead

```bash
mkdir -p .agents
ln -s ~/dev-toolkit/skills .agents/skills
cp ~/dev-toolkit/templates/mcp.json.template .mcp.json
# then manually add the Workflow section from templates/AGENTS.md.template
# to your existing AGENTS.md/CLAUDE.md, and the gate ladder shape from
# templates/lefthook.yml.template to your existing lefthook.yml.
```

## What's global vs. per-project

| Stays in this toolkit (shared) | Copied fresh (per-project) |
|---|---|
| Router logic (blast-radius classification) | `vision.md` — this product's taste, written by a human |
| Critic persona (adversarial rubric) | `AGENTS.md` — this project's actual toolchain commands + NEVER/ASK/ALWAYS rules |
| Spec Engineer persona (create/reverse/update modes) | `specs/*/spec.md` — this feature's actual contract |
| Ship persona (gate ladder → commit → push shape) | `lefthook.yml` — this project's actual lint/test/build commands |

The test that this is working: starting a second project should take you straight
to writing `vision.md`, with router/spec-engineer/critic/ship mechanics already solved.
