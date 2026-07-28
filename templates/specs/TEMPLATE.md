# Spec: <domain>

## Blueprint

<How this feature works. Plain prose, structural. Enough for a new agent to
understand the shape without reading all the code.>

## Contract

```gherkin
Feature: <domain>

  Scenario: <happy path>
    Given <precondition>
    When <action>
    Then <expected result>

  Scenario: <a failure mode>
    Given <precondition>
    When <action>
    Then <expected result>
```

Every scenario above must be machine-verifiable by an automated test.

---

# PBI-<NNN>: <title>

**Spec:** this file (or the section above, if this file covers multiple PBIs over time)

**Delta:** <what specifically changes this cycle — not the whole feature>

**Scope boundary:** <what NOT to touch>

**Done when:** <the specific, checkable condition — usually "all scenarios above pass as tests">
