# Maestro Spawn Contract (v6)

> **Mandatory:** Every `Agent()` call from the Sonnet commander MUST pass `model:` matching the lane.
> Omitting it falls back to the main session model (glm-5.2) and burns the commander budget.

## Contract (13 v6 lanes)

| Lane | `model:` | Reason |
|------|----------|--------|
| **ARCHITECT_PLAN** | `sonnet` (inline) | Sonnet commander authors plan inline; opus on escalation |
| **PLAN_GATE** | `sonnet` (inline) | Sonnet commander gates inline; opus on escalation |
| **VERIFY_BATCH_GATE** | `sonnet` (inline) | Sonnet commander gates inline; opus on escalation |
| **LESSON_WRITE** | `sonnet` (inline) | Sonnet commander writes lesson inline; opus on escalation |
| **INTERVIEW** | `sonnet` | Socratic disambiguation rounds (when ESCALATED) |
| **GOAL** | `sonnet` | durable goal ledger authoring (when ESCALATED) |
| **IMPLEMENT** | `haiku` | lead executor writes code |
| **DEBUG_DIAG** | `sonnet` | root-cause analysis, no edit |
| **FIX** | `haiku` | lead executor applies diagnosed fix |
| **CODE_REVIEW** | `sonnet` (inline) | Sonnet commander reviews inline |
| **DISCOVERY** | `haiku` | codebase map |
| **DEEP_RESEARCH** | `haiku` | multi-source research |
| **WRITE_TESTS** | `haiku` | red phase test authoring |
| **HEAVY** | `haiku` | bulk plan-following on cheap tier |
| **MECHANICAL** | `haiku` | typo/rename/format |

## Usage

```bash
# Get the full contract as JSON
node maestro.mjs spawn-contract

# Get the literal Agent() JSON for a single lane (copy/paste)
node maestro.mjs spawn-hint --lane IMPLEMENT

# Use it as a model-only shortcut
node maestro.mjs route "implement dark mode" --model-only
# -> "sonnet"
```

## Failure mode this contract prevents

**Symptom:** A commander authors an `Agent({ subagent_type: "general-purpose" })` call
without the `model` param. Claude Code inherits the main session model (glm-5.2).
The worker runs as Sonnet at Sonnet cost instead of the intended tier.

**Fix:** This contract makes the `model:` value unmissable. `route`, `cost`, `spawn`,
`spawn-hint`, and `spawn-contract` all return it; the LLM commander has zero reason
to omit it. After-the-fact forensics: `node maestro.mjs spawns` reads the last 20
entries of `state.json.__spawns` so a misroute is auditable.

## Spawn contract block — paste into every dispatch prompt

```text
SPAWN CONTRACT (DO NOT FORGET):
  Lane:     <LANE>
  model:    "<haiku|sonnet|opus>"   ← required, MUST match the contract; opus for escalation only
  reason:   <one-line>
  verify:   `node maestro.mjs spawn --lane <LANE>` returns the same `model` value
```
