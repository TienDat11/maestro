# Thinking Frameworks Catalog (v3)

39 frameworks vendored from `tjboudreaux/cc-thinking-skills` (MIT) + 1 custom (`thinking-user-pressure`).

## Lane → recommended framework

| Lane | Recommended frameworks |
|------|------------------------|
| ARCHITECT_PLAN | `thinking-pre-mortem`, `thinking-reversibility`, `thinking-user-pressure`, `thinking-first-principles` |
| DISCOVERY | `thinking-systems-thinking`, `thinking-bayesian-updating`, `thinking-analogical-reasoning` |
| DEBUG_DIAG | `thinking-5-whys-plus`, `thinking-ooda-loop`, `thinking-root-cause`, `thinking-rubber-duck-debugging` |
| CODE_REVIEW | `thinking-bayesian-updating`, `thinking-confirmation-bias`, `thinking-inversion` |
| FIX | `thinking-first-principles`, `thinking-rubber-duck-debugging`, `thinking-root-cause` |
| VERIFY_BATCH_GATE | `thinking-pre-mortem`, `thinking-second-order-thinking`, `thinking-reversibility` |
| INTERVIEW | `thinking-inversion`, `thinking-comparative-advantage`, `thinking-first-principles` |
| DEEP_RESEARCH | `thinking-systems-thinking`, `thinking-bayesian-updating`, `thinking-analogical-reasoning` |
| IMPLEMENT | `thinking-pareto-principle`, `thinking-bottlenecks`, `thinking-critical-path` |
| HEAVY | `thinking-pareto-principle`, `thinking-leverage-points` |
| MECHANICAL | (none) |

## How to invoke

From any Opus commander turn or worker dispatch:

```
invoke the skill `thinking-pre-mortem` on this plan: <plan>
```

The harness does not auto-invoke. The commander chooses.

## CLI

```
maestro.mjs thinking list            # list all vendored frameworks
maestro.mjs thinking for-lane PLAN   # list recommended for a lane
maestro.mjs thinking show pre-mortem # print the SKILL.md body
```

## Full list (40)

- thinking-5-whys-plus
- thinking-abstraction-ladder
- thinking-analogical-reasoning
- thinking-anchoring
- thinking-availability-heuristic
- thinking-bayesian-updating
- thinking-bottlenecks
- thinking-cognitive-load
- thinking-comparative-advantage
- thinking-conceptual-blending
- thinking-confirmation-bias
- thinking-critical-path
- thinking-deliberate-practice
- thinking-diminishing-returns
- thinking-dunning-kruger
- thinking-feedback-loops
- thinking-first-principles
- thinking-flow-state
- thinking-framing-effect
- thinking-fundamental-attribution-error
- thinking-inversion
- thinking-lateral-thinking
- thinking-leverage-points
- thinking-marginal-thinking
- thinking-mental-models
- thinking-ooda-loop
- thinking-opportunity-cost
- thinking-pareto-principle
- thinking-planning-fallacy
- thinking-pre-mortem
- thinking-representativeness
- thinking-reversibility
- thinking-root-cause
- thinking-rubber-duck-debugging
- thinking-second-order-thinking
- thinking-sunk-cost-fallacy
- thinking-survivorship-bias
- thinking-systems-thinking
- thinking-user-pressure  (custom, maestro v3)
- thinking-working-backwards