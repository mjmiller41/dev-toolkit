#!/usr/bin/env bash
set -euo pipefail

TOOLKIT="$HOME/Code/dev-toolkit"

if [ -e .agents/skills/router ]; then
  echo "This project is already wired. Use the router skill instead."
  exit 0
fi

if [ ! -d "$TOOLKIT" ]; then
  echo "Where does dev-toolkit live on this machine?"
  exit 1
fi

if [ -e .agents/skills ]; then
  target=$(readlink .agents/skills || true)
  if [ "$target" != "$TOOLKIT/skills" ]; then
    echo ".agents/skills already exists and is not the dev-toolkit symlink. How do you want me to handle it?"
    exit 1
  fi
else
  mkdir -p .agents .pi/extensions
  ln -s "$TOOLKIT/skills" .agents/skills
  ln -s "$TOOLKIT/extensions/ship-gate.ts" .pi/extensions/ship-gate.ts
fi

[ -e .mcp.json ] || cp "$TOOLKIT/templates/mcp.json.template" .mcp.json

[ -e AGENTS.md ] || {
  sed "s/<name>/$(basename "$PWD")/" "$TOOLKIT/templates/AGENTS.md.template" > AGENTS.md
  ln -s AGENTS.md CLAUDE.md
}

[ -e lefthook.yml ] || cp "$TOOLKIT/templates/lefthook.yml.template" lefthook.yml

[ -e specs/TEMPLATE.md ] || {
  mkdir -p specs
  cp "$TOOLKIT/templates/specs/TEMPLATE.md" specs/TEMPLATE.md
}

vision_created=0
if [ ! -e vision.md ]; then
  cat > vision.md <<'EOF'
# Vision: <name>

**What it is:**

**What it refuses to be:**

**Tone:**

**Success looks like:**
EOF
  sed -i "s/<name>/$(basename "$PWD")/" vision.md
  vision_created=1
fi

if [ ! -d .git ]; then
  git init -q
  git add -A
  git commit -q -m "Bootstrap ASDLC workflow wiring"
fi

echo "Wired."
echo "1. Run /reload (or restart pi) before invoking router."
echo "2. After reloading, router is the entry point for every task in this project."
echo "3. Fill in the Toolchain table and Judgment Boundaries sections in AGENTS.md."
if [ "$vision_created" -eq 1 ]; then
  echo "4. Fill in vision.md next."
fi
