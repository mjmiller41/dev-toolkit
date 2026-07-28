---
name: spec-engineer
description: Create, reverse-engineer, or update a living feature spec at specs/<domain>/spec.md. Use when a new feature needs a spec before implementation, when existing code has no spec and one should be established, or when a feature has evolved and its spec no longer reflects reality.
---

# Spec Engineer

Specs are spec-anchored, not spec-first: they persist across the feature's whole lifespan and get refined every cycle, not written once and discarded. Code remains the source of truth for runtime logic — the spec is never generated code, and generated code is never treated as the spec.

Invocation is the go-ahead — once you've picked a mode below, start writing in this same turn. Don't
summarize the plan and ask whether you should draft the spec now before doing it.

## Determine the mode

1. **Create** — new feature, no spec exists yet.
2. **Reverse** — code exists, no spec exists; derive one from the code (illustrate intent, don't transcribe implementation details).
3. **Update** — spec exists but drifted from reality; reconcile.

## Step 1 — Context

- Check for `specs/TEMPLATE.md` in this project (copied from this toolkit's `templates/specs/TEMPLATE.md` at bootstrap) and use it as the base structure.
- If the project's `.mcp.json` has an `asdlc-kb` server configured, query it for methodology grounding: `get_article('the-spec')`, `get_article('living-specs')`, `get_article('spec-driven-development')`. If unavailable, proceed on the principles below.
- If updating or reversing, read the existing spec and the relevant source files first.

## Step 2 — Write

Every spec has two parts:

**Blueprint** — how the feature works. Plain prose, structural — enough for a new agent (or human) to understand the shape without reading all the code.

**Contract** — how we know it works. Gherkin scenarios (Given/When/Then) covering the happy path and every failure mode you can identify. State constraints positively where possible. Every scenario must be machine-verifiable by an automated test — if a scenario can't be turned into a test, it's not precise enough yet.

## Step 3 — Verify

- Every constraint in the Contract section must be strictly verifiable by a machine (a test, a lint rule, a type). If a rule can only be checked by human judgment, it belongs in `AGENTS.md`'s Judgment Boundaries, not the spec's Contract.
- Cross-check: does the Blueprint describe anything the Contract doesn't test? Close the gap or note it explicitly as a known gap.

## Step 4 — Hand off

Once the spec is written or updated, the next artifact is a PBI pointing at it (see the `router` skill, Standard track Step 3) — the spec defines the state, the PBI defines the delta for this cycle only. Do not embed implementation-cycle scope inside the spec itself.

Stop once the spec and PBI are written. `router`'s Standard/Heavy track Step 3 requires explicit human
approval of both before Build starts — don't continue into implementation yourself, and don't assume
approval because nothing pushed back.
