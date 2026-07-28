---
name: asdlc-init
description: Wire a project into the dev-toolkit ASDLC workflow — symlinks .agents/skills and .pi/extensions/ship-gate.ts back to ~/Code/dev-toolkit, copies in AGENTS.md/lefthook.yml/mcp.json/vision.md templates for whatever's missing, and initializes the git repo with a bootstrap commit if none exists yet. Use FIRST, before router, in any project where `.agents/skills/router` does not yet exist — e.g. "start the ASDLC workflow here", "wire this project", "init asdlc". If `.agents/skills/router` already exists, this project is already wired — use the router skill instead, not this one.
---

# ASDLC Init

Source of truth lives at `~/Code/dev-toolkit/skills/asdlc-init`, installed globally at
`~/.pi/agent/skills/asdlc-init`. This is the only skill in this workflow reachable before a project is
wired — `router`, `spec-engineer`, `critic`, and `ship` don't exist in this project until this skill runs.

**In normal usage you will not read this far.** A global extension, `extensions/asdlc-init-hook.ts`
(installed at `~/.pi/agent/extensions/asdlc-init-hook.ts`), intercepts the `read` tool call that loads this
file and runs Steps 1, 3, 4, and 5 itself in code before the read ever completes — a repeatability test
found the model only followed through on this skill's own instructions about 20% of the time, so the
steps below are no longer trusted to run via the model reading and acting on them. If you are reading this
text, the hook let the read through, which only happens for Step 2 (toolkit not found) or a Step 3
conflict (`.agents/skills` exists and isn't the toolkit symlink) — both genuinely need a human answer.
Follow the matching step below and stop; do not re-run steps the hook already handled.

**Whenever this skill appears in context, for any reason, do this immediately: execute Step 1 below in
this same turn. Do not post any message first. Do not summarize what you're about to do. Do not ask the
human what they want. It does not matter whether the human's message contains any text — empty, blank,
system-context-only, or a bare skill selection all mean the same thing: run Step 1 now.**

The only two points where you stop and wait for the human are Step 2 (toolkit not found) and Step 3
(`.agents/skills` exists and isn't the toolkit symlink). Every other step runs to completion with no pause.

## Step 1 — Check if already wired

Run:

```bash
test -e .agents/skills/router && echo already-wired || echo not-wired
```

- Output `already-wired` → print exactly: `This project is already wired. Use the router skill instead.`
  Then stop. Run nothing else.
- Output `not-wired` → go to Step 2.

## Step 2 — Locate the toolkit

Run:

```bash
test -d ~/Code/dev-toolkit && echo found || echo missing
```

- Output `found` → go to Step 3.
- Output `missing` → ask the human exactly: `Where does dev-toolkit live on this machine?` Then stop and
  wait for their reply. Do not guess a path. Do not proceed until they answer.

## Step 3 — Symlink skills and ship-gate

Run:

```bash
test -e .agents/skills && echo exists || echo absent
```

- Output `absent` → run:

  ```bash
  mkdir -p .agents .pi/extensions
  ln -s ~/Code/dev-toolkit/skills .agents/skills
  ln -s ~/Code/dev-toolkit/extensions/ship-gate.ts .pi/extensions/ship-gate.ts
  ```

  Then go to Step 4.

- Output `exists` → run:

  ```bash
  readlink .agents/skills
  ```

  - If the printed path resolves to `~/Code/dev-toolkit/skills` → go to Step 4 (already correctly wired,
    do nothing further here).
  - Any other output → stop. Ask the human exactly: `.agents/skills already exists and is not the
    dev-toolkit symlink. How do you want me to handle it?` Do not delete or overwrite it. Wait for their
    reply.

## Step 4 — Copy per-project templates

Run each "Check" command below in order. If it prints `missing`, run that row's exact "Create" command. If
it prints `present`, run nothing for that row and move to the next row. Never edit, merge, or regenerate a
file that already exists — `present` always means skip.

**`.mcp.json`**

Check: `test -e .mcp.json && echo present || echo missing`
Create: `cp ~/Code/dev-toolkit/templates/mcp.json.template .mcp.json`

**`AGENTS.md`**

Check: `test -e AGENTS.md && echo present || echo missing`
Create:

```bash
sed "s/<name>/$(basename "$PWD")/" ~/Code/dev-toolkit/templates/AGENTS.md.template > AGENTS.md
ln -s AGENTS.md CLAUDE.md
```

**`lefthook.yml`**

Check: `test -e lefthook.yml && echo present || echo missing`
Create: `cp ~/Code/dev-toolkit/templates/lefthook.yml.template lefthook.yml`

**`specs/TEMPLATE.md`**

Check: `test -e specs/TEMPLATE.md && echo present || echo missing`
Create: `mkdir -p specs && cp ~/Code/dev-toolkit/templates/specs/TEMPLATE.md specs/TEMPLATE.md`

**`vision.md`**

Check: `test -e vision.md && echo present || echo missing`
Create:

```bash
cat > vision.md <<'EOF'
# Vision: <name>

**What it is:**

**What it refuses to be:**

**Tone:**

**Success looks like:**
EOF
sed -i "s/<name>/$(basename "$PWD")/" vision.md
```

After all five rows are checked, go to Step 5.

## Step 5 — Bootstrap the git repo

Run:

```bash
test -d .git && echo has-repo || echo no-repo
```

- Output `no-repo` → run:

  ```bash
  git init -q
  git add -A
  git commit -q -m "Bootstrap ASDLC workflow wiring"
  ```

- Output `has-repo` → run nothing. Do not commit.

Go to Step 6.

## Step 6 — Report and stop

Print this list to the human, filling in item 4 only if `vision.md` was created in Step 4:

1. Run `/reload` (or restart `pi`) before invoking `router`. The `router` skill is not visible to this
   session until you do — skills are discovered once at session startup.
2. After reloading, `router` is the entry point for every task in this project.
3. Fill in the Toolchain table and Judgment Boundaries sections in `AGENTS.md`.
4. (Only if `vision.md` was created this run) Fill in `vision.md` next — this is the human's call, not
   automated.

Then stop. Do not invoke `router`. Do not run any further commands.
