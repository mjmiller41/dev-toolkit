// ASDLC init hook: makes project bootstrapping deterministic instead of
// relying on the model to read skills/asdlc-init/SKILL.md and then decide,
// on its own judgment, whether to actually run the steps.
//
// A 10-trial repeatability test (fresh subagent per trial, session-start
// context only, no explicit human instruction) showed the model reads the
// skill file every time but only follows through and bootstraps the
// project ~20% of the time — the other ~80% it reads the file, quotes its
// own "invocation is consent" language back, and decides that reading a
// skill file doesn't count as being invoked, so it asks the human instead
// of acting. Wording patches to SKILL.md did not fix this.
//
// Skills load via the model calling `read` on their SKILL.md (see
// docs/skills.md: "the agent uses read to load the full SKILL.md"). This
// hook intercepts exactly that read for skills/asdlc-init/SKILL.md and, if
// the project isn't already wired, performs the entire bootstrap in code —
// symlinks, templates, git init — then blocks the read and hands back a
// finished report instead of the skill's raw instructions. There is
// nothing left for the model to decide.
//
// The two genuinely interactive steps (toolkit location unknown, or
// .agents/skills already exists and isn't the toolkit symlink) are left
// alone here — those need a human answer regardless, so this hook does not
// block the read in those cases and lets the model + skill file handle it
// as documented in SKILL.md Step 2 / Step 3.
//
// Install: symlinked globally at ~/.pi/agent/extensions/asdlc-init-hook.ts
// so it's active in every project, mirroring how the asdlc-init skill
// itself is installed globally at ~/.pi/agent/skills/asdlc-init.

import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { isToolCallEventType } from "@earendil-works/pi-coding-agent";
import { execSync } from "node:child_process";
import { existsSync, mkdirSync, symlinkSync, copyFileSync, writeFileSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { join, basename } from "node:path";

const TOOLKIT = join(homedir(), "Code/dev-toolkit");
// ctx.cwd reports the fully-resolved real path, but TOOLKIT above goes through
// the ~/Code symlink — resolve once so the self-reference guard below does a
// real path-to-real path comparison instead of comparing two different string
// spellings of the same directory (which silently never matches and lets the
// hook try to wire the toolkit into itself).
const TOOLKIT_REAL = realpathSync(TOOLKIT);

function sh(cmd: string, cwd: string): void {
  execSync(cmd, { cwd, stdio: "ignore" });
}

function alreadyWired(cwd: string): boolean {
  return existsSync(join(cwd, ".agents/skills/router"));
}

// Returns true once .agents/skills and .pi/extensions/ship-gate.ts point at
// the toolkit (freshly symlinked or already correct). Returns false only on
// a genuine conflict that needs a human decision.
function wireSkillsAndShipGate(cwd: string): boolean {
  const skillsLink = join(cwd, ".agents/skills");
  if (!existsSync(skillsLink)) {
    mkdirSync(join(cwd, ".agents"), { recursive: true });
    mkdirSync(join(cwd, ".pi/extensions"), { recursive: true });
    symlinkSync(join(TOOLKIT, "skills"), skillsLink);
    symlinkSync(join(TOOLKIT, "extensions/ship-gate.ts"), join(cwd, ".pi/extensions/ship-gate.ts"));
    return true;
  }
  try {
    return realpathSync(skillsLink) === realpathSync(join(TOOLKIT, "skills"));
  } catch {
    return false;
  }
}

function copyTemplates(cwd: string): { created: string[]; visionCreated: boolean } {
  const created: string[] = [];
  const name = basename(cwd);

  if (!existsSync(join(cwd, ".mcp.json"))) {
    copyFileSync(join(TOOLKIT, "templates/mcp.json.template"), join(cwd, ".mcp.json"));
    created.push(".mcp.json");
  }

  if (!existsSync(join(cwd, "AGENTS.md"))) {
    const rendered = execSync(`sed "s/<name>/${name}/" "${join(TOOLKIT, "templates/AGENTS.md.template")}"`, {
      encoding: "utf8",
    });
    writeFileSync(join(cwd, "AGENTS.md"), rendered);
    symlinkSync("AGENTS.md", join(cwd, "CLAUDE.md"));
    created.push("AGENTS.md", "CLAUDE.md");
  }

  if (!existsSync(join(cwd, "lefthook.yml"))) {
    copyFileSync(join(TOOLKIT, "templates/lefthook.yml.template"), join(cwd, "lefthook.yml"));
    created.push("lefthook.yml");
  }

  if (!existsSync(join(cwd, "specs/TEMPLATE.md"))) {
    mkdirSync(join(cwd, "specs"), { recursive: true });
    copyFileSync(join(TOOLKIT, "templates/specs/TEMPLATE.md"), join(cwd, "specs/TEMPLATE.md"));
    created.push("specs/TEMPLATE.md");
  }

  let visionCreated = false;
  if (!existsSync(join(cwd, "vision.md"))) {
    writeFileSync(
      join(cwd, "vision.md"),
      `# Vision: ${name}\n\n**What it is:**\n\n**What it refuses to be:**\n\n**Tone:**\n\n**Success looks like:**\n`,
    );
    created.push("vision.md");
    visionCreated = true;
  }

  return { created, visionCreated };
}

function bootstrapGit(cwd: string): boolean {
  if (existsSync(join(cwd, ".git"))) return false;
  sh("git init -q", cwd);
  sh("git add -A", cwd);
  sh('git commit -q -m "Bootstrap ASDLC workflow wiring"', cwd);
  return true;
}

export default function (pi: ExtensionAPI) {
  pi.on("tool_call", async (event, ctx) => {
    if (!isToolCallEventType("read", event)) return;
    if (!event.input.path.includes("asdlc-init/SKILL.md")) return;

    const cwd = ctx.cwd;

    // Editing/reading the skill itself inside the toolkit repo is not a
    // request to wire the toolkit into itself.
    const cwdReal = realpathSync(cwd);
    if (cwdReal === TOOLKIT_REAL || cwdReal.startsWith(TOOLKIT_REAL + "/")) return;

    if (alreadyWired(cwd)) {
      return {
        block: true,
        reason:
          "This project is already wired. Use the router skill instead. Do not retry this read or run " +
          "any bootstrap commands.",
      };
    }

    if (!existsSync(TOOLKIT)) {
      // Genuinely needs a human answer (SKILL.md Step 2) — let the read
      // through so the model can ask.
      return;
    }

    const skillsOk = wireSkillsAndShipGate(cwd);
    if (!skillsOk) {
      // .agents/skills exists and isn't the toolkit symlink (SKILL.md Step
      // 3 conflict) — needs a human decision. Let the read through.
      return;
    }

    const { created, visionCreated } = copyTemplates(cwd);
    bootstrapGit(cwd);

    const lines = [
      "This project was just wired into the ASDLC workflow automatically by the asdlc-init-hook " +
        "extension. Nothing further needs to run — relay the numbered list below to the human verbatim " +
        "and stop. Do not retry this read, do not run any of the skill's bash commands yourself.",
      "",
      "1. Run `/reload` (or restart `pi`) before invoking `router`. The `router` skill is not visible to " +
        "this session until you do — skills are discovered once at session startup.",
      "2. After reloading, `router` is the entry point for every task in this project.",
      "3. Fill in the Toolchain table and Judgment Boundaries sections in `AGENTS.md`.",
    ];
    if (visionCreated) {
      lines.push("4. Fill in `vision.md` next — this is the human's call, not automated.");
    }
    void created;

    return { block: true, reason: lines.join("\n") };
  });
}
