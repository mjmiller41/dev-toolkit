---
name: router
description: Classify a new task by blast radius before starting work, once this project is already wired to the dev-toolkit workflow (.agents/skills/router present — it is, since you're reading this). Use this FIRST for any new task, feature, bugfix, in an already-wired project — before writing a spec, before touching code. Triggers on "start", "new task", "route this", "what track", or the beginning of any session where the user describes work to be done. If this skill isn't showing up in an unwired project, use the global asdlc-init skill first — it wires the project and hands off back here.
---

# Router

The entry point of the *running* workflow, once a project has been wired to dev-toolkit (that's what makes this skill available at all — see `asdlc-init`, the global skill that does the wiring). Every task gets classified into a track before anything else happens. This determines how much process the rest of the workflow actually runs — most tasks don't need the full loop.

Invocation is the go-ahead — being called (by name, by the picker, or by description match) means the
human wants the task on the table routed now, not a plan for routing summarized back to them. Classify
and announce the track in this same turn. The only designed pause is the Frame step in Standard/Heavy
track below — that exists to confirm intent in one sentence, not to re-ask permission to start.

## Step 1 — Classify

Ask: what is the blast radius of this change?

| Signal | Track |
|---|---|
| Typo, config value, single-line fix, no behavior change | **Quick** |
| Feature, bugfix, new component, touches a known spec domain | **Standard** (default) |
| Migration, new subsystem, schema change, auth, anything cross-cutting | **Heavy** |

**When unsure, round up.** A Heavy task mis-routed as Standard fails expensively later. The reverse just costs a bit of extra ceremony.

## Step 2 — Announce the track and what it means

**Quick track:**
- Edit directly.
- Run the gate ladder (lint/format/type-check/test, defined in this project's `lefthook.yml` or `AGENTS.md` toolchain table).
- Commit. No spec, no PBI, no subagent review needed.

**Standard track** (default for real feature work):
1. Frame — confirm intent with the human in one sentence before proceeding. Do not skip this even if it feels obvious.
2. Design — if the approach isn't already obvious/established, propose 2-3 candidate approaches with tradeoffs and let the human pick one, before writing the spec.
3. Plan — invoke the `spec-engineer` skill to create/update `specs/<domain>/spec.md`, then write a PBI (see `templates/specs/TEMPLATE.md` in this toolkit) that points at the spec and states only the delta. **Stop here.** Show the human the spec (Blueprint + Contract) and the PBI, and get explicit approval before Build starts — this is a designed pause, not the general re-confirm habit skills otherwise avoid. Do not proceed to Step 4 on an assumed yes.
4. Build (only after the human approves the spec/PBI in Step 3) — first make sure you're on a feature branch, not `main`/`master` (per this project's git workflow in `AGENTS.md`), off a clean `main`:

   ```bash
   git checkout -b feature/<short-slug>   # or fix/<short-slug> for bugfixes
   ```

   Do this before writing any code, so Review later is a plain diff against `main` instead of something a downstream skill has to improvise. Then test-first, always. Invoke the `tdd` skill (global skill, not part of this toolkit) and work one Gherkin scenario at a time: write the failing test for a scenario, watch it fail for the right reason, then write only enough code to pass it, before moving to the next scenario. Never write implementation code first and backfill tests after — that produces tests that confirm what the code already does, not tests that specify what it must do. Tests should map 1:1 to the spec's Gherkin scenarios.
5. Review — invoke the `critic` skill. This must run as a genuinely separate pass — do not just switch stance in the same reasoning; if the harness supports spawning a fresh sub-agent/session for this, do that. Verdict is PASS / PASS WITH NOTES / FAIL. Show the human the diff + verdict before shipping.
6. Ship — invoke the `ship` skill.
7. Operate & Learn — after shipping, ask: what was discovered this cycle that the spec didn't anticipate? If anything, propose an update to the spec (or a `NOTE.md` under the feature's spec folder) and get explicit human approval before persisting it. Never auto-write discoveries back into `AGENTS.md` or the spec without this checkpoint.

**Heavy track:**
- Same as Standard, but Step 1-2 happen as an explicit brainstorm/design doc first.
- Decompose into independent PBIs and, where the harness supports it, run parallel builder sub-agents in isolated git worktrees.
- Step 5 (Review) becomes multi-vote: more than one Critic pass, or a Critic plus a domain-specific check, before integration.
- Integration into `main` is the one step that always needs an explicit human go-ahead, regardless of track.

## Step 3 — Do not silently expand scope

If, mid-task, you discover the change is bigger than the track chosen in Step 1, stop and re-route. Announce the re-route to the human rather than quietly absorbing the extra scope into the current track.
