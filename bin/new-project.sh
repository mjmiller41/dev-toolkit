#!/usr/bin/env bash
# Scaffold a new project wired to the dev-toolkit workflow.
#
# Usage: new-project.sh <path>
set -euo pipefail

if [ $# -ne 1 ]; then
  echo "Usage: $0 <path>" >&2
  exit 1
fi

TOOLKIT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PROJECT_DIR="$1"
NAME="$(basename "$PROJECT_DIR")"

if [ -e "$PROJECT_DIR" ]; then
  echo "Error: $PROJECT_DIR already exists." >&2
  exit 1
fi

mkdir -p "$PROJECT_DIR/specs"
cd "$PROJECT_DIR"
git init -q

# Skills stay in the toolkit — projects symlink to them, never copy.
# This is the pi/Agent-Skills discovery path: .agents/skills/ in cwd.
ln -s "$TOOLKIT_DIR/skills" .agents/skills 2>/dev/null || {
  mkdir -p .agents
  ln -s "$TOOLKIT_DIR/skills" .agents/skills
}

# Ship-gate extension stays in the toolkit too — symlinked in, same reasoning as skills.
mkdir -p .pi/extensions
ln -s "$TOOLKIT_DIR/extensions/ship-gate.ts" .pi/extensions/ship-gate.ts

# Templates ARE copied — they're meant to be edited per-project.
sed "s/<name>/$NAME/" "$TOOLKIT_DIR/templates/AGENTS.md.template" > AGENTS.md
ln -s AGENTS.md CLAUDE.md
cp "$TOOLKIT_DIR/templates/specs/TEMPLATE.md" specs/TEMPLATE.md
cp "$TOOLKIT_DIR/templates/lefthook.yml.template" lefthook.yml
cp "$TOOLKIT_DIR/templates/mcp.json.template" .mcp.json

cat > vision.md <<'EOF'
# Vision: <name>

**What it is:**

**What it refuses to be:**

**Tone:**

**Success looks like:**
EOF
sed -i "s/<name>/$NAME/" vision.md

git add -A
git commit -q -m "Bootstrap $NAME from dev-toolkit"

cat <<EOF

Project scaffolded at $PROJECT_DIR

  vision.md          — fill this in first (Phase 1: Frame). Not templated further — this is the judgment call.
  AGENTS.md           — fill in the Toolchain table and Judgment Boundaries for this project.
  lefthook.yml        — fill in the actual gate commands once the toolchain exists; run 'lefthook install' after.
  .mcp.json           — already points at https://asdlc.io/mcp
  .agents/skills/     — symlinked to $TOOLKIT_DIR/skills (router, spec-engineer, critic, ship)
  .pi/extensions/     — symlinked ship-gate.ts: blocks git commit/push until you confirm the diff

To start the workflow:
  cd $PROJECT_DIR
  pi
  > /skill:router
  (or just describe the task — the router skill's description is written to auto-match)
EOF
