# Maestro Lanes — v8 canonical reference

15 supported lanes: 13 operational lanes plus 2 optional intake/durable lanes.

Sonnet is the commander (routes, plans, gates, reviews). Haiku is the lead executor (code, research, mechanical). Opus is escalation-only (security audit, destructive judgment, high-risk go/no-go, low-confidence commander judgment). A clean flow uses zero Opus calls.

## Inline Commander Lanes (Sonnet, main session)

These lanes run inline in the Sonnet commander's main session. They never spawn workers. They author artifacts, not source code.

| Lane | Produces | Edit authority |
|---|---|---|
| `ARCHITECT_PLAN` | Plan file under `.omc/maestro/context/plan-{id}.md` | Plan artifact only |
| `PLAN_GATE` | Gate verdict: APPROVE / REVISE / REJECT | Gate record only |
| `CODE_REVIEW` | Review record with severity-tagged findings | Review record only |
| `VERIFY_BATCH_GATE` | Gate verdict: ACCEPT / BOUNCE-TO-FIX / ESCALATE | Gate record only |
| `LESSON_WRITE` | Memory records (lessons.json, facts.json) | Memory records only |

## Optional Intake/Durable Lanes

| Lane | Mode | Model | Produces |
|---|---|---|---|
| `INTERVIEW` | Spawned (intake) | `sonnet` | Specification state (`.omc/specs/`) |
| `GOAL` | Spawned (durable) | `sonnet` | Goal ledger (`.omc/ultragoal/`) |

## Spawned Worker Lanes

Every worker lane runs as a subagent with an explicit `model:` in the `Agent()` call. Workers return structured packs (STATUS / LANE / ARTIFACTS / EVIDENCE / NEXT) ≤ 500 tokens. Longer output writes to `.omc/maestro/context/{lane}-{flowId}-{timestamp}.md`.

| Lane | Model | Role | Edit authority |
|---|---|---|---|
| `DISCOVERY` | `haiku` | Codebase mapping: scan files, contracts, decisions, risk, validation path | Read-only artifacts |
| `DEEP_RESEARCH` | `haiku` | Multi-source research with citations | Research artifacts |
| `IMPLEMENT` | `haiku` | Code authoring per plan | Code and tests |
| `DEBUG_DIAG` | `sonnet` | Root-cause analysis from traces, logs, stack traces | No source edits |
| `FIX` | `haiku` | Apply diagnosed fix from DEBUG_DIAG handoff | Diagnosed fix only |
| `WRITE_TESTS` | `haiku` | Red-phase test authoring before IMPLEMENT | Tests only |
| `HEAVY` | `haiku` | Bulk plan-following on high-context tier | Plan-following edits |
| `MECHANICAL` | `haiku` | Rename, format, typo, comment-only | Rename, format, typo only |

## Per-Lane Contracts

### ARCHITECT_PLAN
- **When:** non-trivial or vague build/refactor; risky blast radius
- **Exec tier:** Sonnet inline
- **Produces:** plan file with falsifiable acceptance criteria
- **Gate:** PLAN_GATE ≤ 2 rounds

### DISCOVERY
- **When:** every flow starts here unless explicitly skipped
- **Exec tier:** Haiku subagent
- **Returns:** structured pack with affected files, contracts, decisions, risk, validation path
- **Gate:** consumed by ARCHITECT_PLAN; no standalone gate

### DEEP_RESEARCH
- **When:** "investigate / compare approaches / benchmark / state of the art"
- **Exec tier:** Haiku subagent
- **Returns:** research report with per-source evidence and confidence
- **Gate:** cross-validation; [FINDING] requires [EVIDENCE] + [CONFIDENCE] + cited source

### IMPLEMENT
- **When:** well-scoped implementation per plan
- **Exec tier:** Haiku subagent
- **Returns:** `{status, artifacts[], evidence}`
- **Gate:** CODE_REVIEW + VERIFY_BATCH_GATE downstream; `sensors --run`

### DEBUG_DIAG
- **When:** "why does X fail / crash / regress"; stack traces; flaky tests
- **Exec tier:** Sonnet subagent
- **Returns:** `{rootCause, evidence, fixLocation}` — NO edit
- **Gate:** FIX lane must consume this output before editing source
- **`commanderMayEdit: false`, `handoffTo: FIX`**

### FIX
- **When:** diagnosed fix from DEBUG_DIAG exists
- **Exec tier:** Haiku subagent
- **Returns:** `{status, artifacts[], evidence}`
- **Gate:** VERIFY_BATCH_GATE

### CODE_REVIEW
- **When:** after IMPLEMENT or FIX
- **Exec tier:** Sonnet inline
- **Returns:** `{issues[], severity[], file:line refs}`
- **Gate:** VERIFY_BATCH_GATE reads the review pack

### WRITE_TESTS
- **When:** red-first testing; before IMPLEMENT in FEATURE_TDD
- **Exec tier:** Haiku subagent
- **Returns:** `{testFiles[], coverageGaps[]}`
- **Gate:** `sensors --run` shows red BEFORE IMPLEMENT runs

### VERIFY_BATCH_GATE
- **When:** after CODE_REVIEW + sensors
- **Exec tier:** Sonnet inline
- **Returns:** `{decision: ACCEPT | BOUNCE-TO-FIX | ESCALATE, notes}`
- **Gate:** itself; ≤ 3 rounds

### PLAN_GATE
- **When:** after ARCHITECT_PLAN
- **Exec tier:** Sonnet inline
- **Returns:** `{decision: APPROVE | REVISE | REJECT, feedback}`
- **Gate:** itself; ≤ 2 rounds

### LESSON_WRITE
- **When:** after every flow completion or abort
- **Exec tier:** Sonnet inline
- **Returns:** confirmation
- **Gate:** none; mandatory

### INTERVIEW
- **When:** request is genuinely vague; cannot write testable acceptance criteria
- **Exec tier:** Sonnet spawned
- **Produces:** specification file
- **Gate:** ambiguity ≤ threshold (0.2)

### GOAL
- **When:** durable, multi-session objectives that survive restarts
- **Exec tier:** Sonnet spawned
- **Produces:** goal ledger
- **Gate:** final story blocked behind deslop + verification + code-review

### RELEASE
- **When:** version bump, tag, push, publish
- **Exec tier:** Haiku (plumbing); Sonnet go/no-go inline
- **Gate:** CI status, registry check, explicit go/no-go

### HEAVY
- **When:** large batches of plan-following; high-context tier sufficient
- **Exec tier:** Haiku subagent
- **Gate:** commander spot-checks a sample
- **BLOCKED on any design decision** — plan-following only

### MECHANICAL
- **When:** typo, rename, comment, reformat (trivial class)
- **Exec tier:** Haiku subagent
- **Gate:** `sensors --run` still green

## Fixed Loop Order

### Feature
```text
INTERVIEW? → bootstrap/discovery check → DISCOVERY? → DEEP_RESEARCH?
→ ARCHITECT_PLAN → PLAN_GATE → WRITE_TESTS?
→ IMPLEMENT → CODE_REVIEW → sensors → VERIFY_BATCH_GATE
→ FIX loop if bounced → LESSON_WRITE → Vietnamese report
```

### Bug
```text
DISCOVERY? → DEBUG_DIAG → FIX → CODE_REVIEW
→ sensors → VERIFY_BATCH_GATE → LESSON_WRITE → Vietnamese report
```

### Release
```text
verified implementation → explicit go/no-go → RELEASE
→ release sensors → LESSON_WRITE → Vietnamese report
```

Stop at boundaries needing human decision: scope/prioritization, oversight level, external API design. Auto-continue deterministic transitions.


---
# Flows (merged from flows.md)
---

# Maestro Flows — named multi-node playbooks

A **flow** is the end-to-end recipe for a class of work. A **node** is one step.
The Sonnet commander runs ALL inline judgment nodes (ARCHITECT_PLAN, PLAN_GATE,
CODE_REVIEW, VERIFY_BATCH_GATE, LESSON_WRITE). Opus is escalation-only and never
appears in a clean flow. Only Haiku is spawned; inline nodes run in the commander's
session.

Canonical nodes: ARCHITECT_PLAN, PLAN_GATE, DISCOVERY, DEEP_RESEARCH, IMPLEMENT,
CODE_REVIEW, VERIFY_BATCH_GATE, DEBUG_DIAG, FIX, WRITE_TESTS, LESSON_WRITE.

Get any flow: `maestro flow <NAME>`. Get a node prompt: `maestro node <NODE>`.

## How to pick a flow

`maestro route "<request>"` suggests one via `suggestedFlow`:

| Signal | Flow | Opus needed? |
|--------|------|-------------|
| new feature / non-trivial change | FEATURE | No (clean) |
| FEATURE with green test net | FEATURE_TDD | No (clean) |
| reported bug, have symptom | BUGFIX | No (clean) |
| restructure, behavior unchanged | REFACTOR | No (clean) |
| ship verified code | DEPLOY | No (clean) |
| prod is down NOW | HOTFIX | No (clean) |
| investigate / compare | RESEARCH_ONLY | No (clean) |
| typo/rename/one-liner | (none) | 0 |

Escalate to Opus (`drive done --escalated true`) only for: security audit, destructive
migration judgment, high-risk go/no-go, or low-confidence commander judgment.

## FEATURE (the heaviest flow)

```
ARCHITECT_PLAN  Sonnet inline     → write plan file; escalate opus if low-confidence
PLAN_GATE       Sonnet inline     → APPROVE / REVISE / REJECT (loop ≤2)
IMPLEMENT       Haiku spawn       → code per plan; structured pack ≤500 tokens
CODE_REVIEW     Sonnet inline     → review pack with severity-tagged findings
sensors         deterministic     → `maestro sensors --run`: tests/lint/typecheck
VERIFY_BATCH_GATE Sonnet inline   → ACCEPT / BOUNCE-TO-FIX (loop ≤3)
LESSON_WRITE    Sonnet inline     → record lesson to lessons.json
→ Vietnamese report
```

Fixed loop order: `ARCHITECT_PLAN → PLAN_GATE → WRITE_TESTS? → IMPLEMENT → CODE_REVIEW → sensors → VERIFY_BATCH_GATE → FIX loop? → LESSON_WRITE`

A clean FEATURE uses **zero** Opus calls. Pass `--escalated true` only for low-confidence judgment.

## FEATURE_TDD (tests-before-code)

```
DISCOVERY     Haiku spawn     → map area; confirm existing test net green
ARCHITECT_PLAN Sonnet inline  → plan orders WRITE_TESTS BEFORE IMPLEMENT
WRITE_TESTS   Haiku spawn     → RED phase: tests fail against current code
IMPLEMENT     Haiku spawn     → GREEN phase: minimum code passing tests
CODE_REVIEW   Sonnet inline   → review red/green proof + diff
sensors       deterministic   → `maestro sensors --run`
VERIFY_BATCH_GATE Sonnet inline → ACCEPT / BOUNCE-TO-FIX / ESCALATE
LESSON_WRITE  Sonnet inline
→ Vietnamese report
```

## BUGFIX

```
DISCOVERY      Haiku spawn      → reproduce + identify failure surface
DEBUG_DIAG     Sonnet spawn     → root cause + fix location (diagnosis only; NO edit)
FIX            Haiku spawn      → apply diagnosed fix; repro must go green
CODE_REVIEW    Sonnet inline    → review diff
sensors        deterministic   → `maestro sensors --run`
VERIFY_BATCH_GATE Sonnet inline → ONE request: diff + before/after + sensor tail
LESSON_WRITE   Sonnet inline
→ Vietnamese report
```

## REFACTOR

```
DISCOVERY      Haiku spawn     → ensure green test net pins current behavior
ARCHITECT_PLAN Sonnet inline   → ordered, individually-safe steps
PLAN_GATE      Sonnet inline   → APPROVE / REVISE / REJECT
IMPLEMENT      Haiku spawn     → apply step-by-step, tests green after each
sensors        deterministic   → `maestro sensors --run`
VERIFY_BATCH_GATE Sonnet inline
LESSON_WRITE   Sonnet inline
```

## DEPLOY

```
PREFLIGHT   Haiku spawn     → CI green, version bumped, changelog, registry reachable
GO_NOGO     Sonnet inline   → read ALL preflight evidence → ship decision
RELEASE     Haiku spawn     → tag, publish, release
POSTCHECK   Sonnet inline   → smoke test deployed artifact
```

Escalate GO_NOGO to Opus on high-risk deployments.

## HOTFIX (urgent prod)

```
REPRODUCE  Haiku spawn     → minimal repro of prod symptom
FIX        Haiku spawn     → smallest fix, no cleanup
GO_NOGO    Sonnet inline   → diff + repro proof + blast radius → ship
```

## RESEARCH_ONLY

```
DISCOVERY       Haiku spawn      → map area; per-source structured findings
DEEP_RESEARCH   Haiku spawn      → multi-source research with citations
SYNTHESIS       Sonnet inline    → write cited report
```

## Driving a flow

1. `maestro route "<request>"` → note `complexity`, `suggestedFlow`
2. `maestro flow <NAME>` → the node list
3. For each node:
   - Inline node → Sonnet commander does it directly
   - Spawned node → `maestro node <NODE>` → dispatch to Haiku
4. Honor loop bounds; never loop past them
5. Gate every node before advancing (`sensors --run`)
6. `maestro drive` persists checkpoints to `.omc/maestro/state.json`

### `maestro drive` — stateful flow runner

```
maestro drive start <FLOW>          # begin, checkpoint written
maestro drive status                # run-card with next action
maestro drive resume                # after quota death / new session
maestro drive done --evidence "..." # mark node done, advance
maestro drive block --need "..."    # mark blocked on dependency
maestro drive goto <n>              # jump cursor
maestro drive abort                 # clear checkpoint
```

The run-card: checklist (`[x] [>] [!] [ ]`), nextAction, evidence history. Checkpoint
written BEFORE the model acts — survives rate-limit 429, crash, `/clear`.

## INSERT (new request mid-flow)

```
TRIAGE  Sonnet inline   → reads new ask + current state; classifies:
                          FOLD (into current plan) | QUEUE (next flow) | PREEMPT (urgent)
```

Before PREEMPT, persist active flow with `maestro state set` — never silently drop in-flight work.
