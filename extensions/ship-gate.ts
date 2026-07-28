// Ship gate: blocks `git commit` / `git push` bash calls until a human
// explicitly confirms, showing the diff being shipped. Fixes the gap where
// the `ship` skill's "show the human the diff before shipping" instruction
// was just a sentence the agent could (and did) narrate past.
//
// Install: symlinked into each project via new-project.sh as
// .pi/extensions/ship-gate.ts (project-local, auto-discovered).

import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { execSync } from "node:child_process";

const COMMIT_RE = /\bgit\s+commit\b/;
const PUSH_RE = /\bgit\s+push\b/;

function isInsideGitRepo(cwd: string): boolean {
  try {
    execSync("git rev-parse --is-inside-work-tree", { cwd, stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

function safeDiff(cwd: string): string {
  // This hook fires before the bash command it's gating actually runs, so a
  // chained `git init && ... && git commit` (the toolkit's own bootstrap
  // commit) hits this with no repo at cwd yet. Outside any repo, `git diff
  // --cached` doesn't fail cleanly — git falls back to its --no-index two-path
  // parser, which rejects --cached with a wall of usage text instead of a
  // normal error. Check first and skip straight to a clear message.
  if (!isInsideGitRepo(cwd)) {
    return "(no git repository here yet — this commit will create one; nothing to diff against)";
  }
  try {
    const staged = execSync("git diff --cached", { cwd, encoding: "utf8", maxBuffer: 1024 * 1024 });
    if (staged.trim()) return staged;
    return execSync("git diff", { cwd, encoding: "utf8", maxBuffer: 1024 * 1024 });
  } catch {
    return "(could not compute diff)";
  }
}

function truncate(text: string, max = 4000): string {
  if (text.length <= max) return text;
  return text.slice(0, max) + `\n... [truncated, ${text.length - max} more chars]`;
}

export default function (pi: ExtensionAPI) {
  pi.on("tool_call", async (event, ctx) => {
    if (event.toolName !== "bash") return;
    const command: string = (event.input as { command?: string }).command ?? "";
    const isCommit = COMMIT_RE.test(command);
    const isPush = PUSH_RE.test(command);
    if (!isCommit && !isPush) return;

    if (!ctx.hasUI) {
      // No interactive UI available (print/JSON mode) — nothing to confirm against.
      return;
    }

    const action = isCommit && isPush ? "commit and push" : isCommit ? "commit" : "push";
    const diff = isCommit ? truncate(safeDiff(ctx.cwd)) : "";
    const body = isCommit
      ? `About to ${action}:\n\n${diff}\n\nProceed?`
      : `About to ${action} to the remote. Proceed?`;

    const ok = await ctx.ui.confirm(`Ship gate: ${action}`, body);
    if (!ok) {
      return { block: true, reason: "Blocked by ship gate: human declined to ship" };
    }
  });
}
