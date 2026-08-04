> **SUPERSEDED (v9.8, 2026-08-05):** legacy design doc. Live lane→skill mapping lives in `scripts/maestro.mjs` LANES (now ECC: council, blueprint, plan-orchestrate, tdd-workflow, verification-loop, agent-introspection-debugging, team-agent-orchestration, dynamic-workflow-mode, deep-research+research-ops, continuous-learning-v2, ecc-guide). Any `superpowers:*` references below are historical only — do NOT load them; ECC equivalents are installed. See `references/ecc-integration.md` + `references/team-skills.md`.

# Maestro Lanes — full reference

Each lane = one job-type → one superpowers skill → one execution tier → one gate.
The commander (Sonnet/glm-5.2, in the MAIN session) picks a lane via `maestro.mjs route`, dispatches it, then reviews the returned context against the gate. The Sonnet commander authors plans and gates INLINE (ARCHITECT_PLAN / PLAN_GATE / VERIFY_BATCH_GATE / LESSON_WRITE); Opus is dispatched only on explicit escalation when the commander self-assesses low confidence on hard judgment.

> **v5.1 lane vocabulary** — the table below maps each v5.1 lane name to its executor tier, role, and contract. The CLAUDE.md / skill front-matter still references the older v5.0 lane names (BUILD, BUILD_PERSIST, BUILD_AUTO, PLAN, RESEARCH, QA, VERIFY, DEBUG, FIX, RELEASE, HEAVY, MECHANICAL) and routes them through the alias table in `scripts/maestro.mjs`. v5.1 introduces new explicit names: ARCHITECT_PLAN, DISCOVERY, DEEP_RESEARCH, IMPLEMENT, DEBUG_DIAG, FIX, CODE_REVIEW, WRITE_TESTS, VERIFY_BATCH_GATE, PLAN_GATE, LESSON_WRITE, HEAVY, MECHANICAL.

### v5.1 lane table (single source of truth)

| Lane | Executor | What it does | Returns to commander | Spawn directive |
|---|---|---|---|---|
| **ARCHITECT_PLAN** | Sonnet commander (inline) | Write plan from research + intent | plan file path | inline (escalate `model:"opus"` if low confidence) |
| **DISCOVERY** | Haiku | scan codebase, read facts.json/sourcemap.json | summary + evidence[] | `Agent(model:"haiku", …)` |
| **DEEP_RESEARCH** | Haiku (+ exa/web_search) | multi-source research, citations | summary + per-source evidence[] | `Agent(model:"haiku", …)` |
| **IMPLEMENT** | Haiku (lead executor) | code per plan | summary + artifacts[] | `Agent(model:"haiku", …)` |
| **DEBUG_DIAG** | Sonnet | root-cause only, no fix | summary + {rootCause, evidence, fixLocation} | `Agent(model:"sonnet", …)` |
| **FIX** | Haiku (lead executor) | apply diagnosed fix | summary + artifacts[] | `Agent(model:"haiku", …)` |
| **CODE_REVIEW** | Sonnet commander (inline) | review diff vs plan spec | summary + {issues[], severity[]} | inline (escalate `model:"opus"` if low confidence) |
| **WRITE_TESTS** | Haiku | tests from plan spec | summary + new test files[] | `Agent(model:"haiku", …)` |
| **VERIFY_BATCH_GATE** | Sonnet commander (inline) | read review pack + sensors | ACCEPT / BOUNCE / ESCALATE | inline (escalate `model:"opus"` if low confidence) |
| **PLAN_GATE** | Sonnet commander (inline) | read plan file | APPROVE / REVISE / REJECT | inline (escalate `model:"opus"` if low confidence) |
| **LESSON_WRITE** | Sonnet commander (inline) | write to lessons.json | confirmation | inline |
| **HEAVY** | Haiku | bulk plan-following, big file reads in subagent ctx | summary | `Agent(model:"haiku", …)` |
| **MECHANICAL** | Haiku | typo/rename/format | summary | `Agent(model:"haiku", …)` |

> **Spawn contract (mandatory):** the Sonnet commander runs the inline lanes itself; for
> the worker lanes above, every `Agent()` call MUST pass `model:` matching this column.
> **Omitting it falls back to the main session model (glm-5.2) and misroutes the worker.**
> Escalate to `model:"opus"` ONLY for hard judgment when confidence is low. Use
> `node maestro.mjs spawn --lane <LANE>` or `node maestro.mjs spawn-hint --lane <LANE>`
> to derive the directive. Full contract: `references/spawn-contract.md`.

## INTERVIEW  *(alias: v5.1 lane `INTERVIEW`)*
- **Skill:** `superpowers:brainstorming`
- **When:** request is genuinely vague; you cannot write testable acceptance criteria yet.
- **Exec tier:** sonnet (opus only scores ambiguity if needed).
- **State:** `.omc/state/deep-interview-state.json`, `.omc/specs/deep-interview-{slug}.md`.
- **Gate:** ambiguity ≤ threshold (default 0.2); topology locked in Round 0.
- **Returns to commander:** a spec file. Opus reads it and decides ARCHITECT_PLAN vs direct IMPLEMENT.

## GOAL  *(alias: v5.1 lane `GOAL`)*
- **Skill:** `superpowers:writing-plans` (durable ledger use-case)
- **When:** durable, multi-session objectives that must survive restarts.
- **Exec tier:** sonnet.
- **State:** `.omc/ultragoal/plans/{planId}/` ledger.
- **Gate:** final story blocked behind deslop + verification + code-review.
- **Loop:** yes (ordered goal ledger).

## ARCHITECT_PLAN *(formerly `PLAN`; the only authoring lane Opus runs in its own context)*
- **Skill:** `superpowers:writing-plans` (Planner → Architect → Critic, strictly sequential).
- **When:** any non-trivial or vague build/refactor; risky blast radius; before ralph/autopilot/team.
- **Exec tier:** Opus (in **own** context, not main — writes plan file `.omc/maestro/context/plan-{id}.md`).
- **Returns to Opus main:** the plan file path. NEVER the inline plan text.
- **Gate:** PLAN_GATE (`loop ≤ 2`) — see §"Two Opus gates" below.
- **Falsification:** `node maestro.mjs plan new "<prompt>"` must produce a file under `.omc/maestro/context/plan-*.md` whose first 5 lines contain `## Goal` and at least one falsifiable acceptance criterion.
- **Alias:** v5.0 callers using lane `PLAN` are routed through `aliasOf("PLAN")` in `scripts/maestro.mjs` and resolve to `ARCHITECT_PLAN`.

## DEEP_RESEARCH *(formerly `RESEARCH`)*
- **Skill:** `superpowers:brainstorming` / `superpowers:deep-research`
- **When:** "investigate / compare approaches / what's the state of the art / benchmark".
- **Exec tier:** sonnet (haiku for LOW, opus for HIGH complexity stages); ≤20 concurrent scientists.
- **State:** `.omc/research/{session-id}/` (`state.json`, `stages/`, `findings/`, `figures/`, `report.md`).
- **Gate:** cross-validation stage; every [FINDING] needs [EVIDENCE] + [CONFIDENCE] + cited source.
- **Loop:** AUTO mode up to 10 iterations.

## IMPLEMENT *(formerly `BUILD` on sonnet; v5.1 makes Sonnet the code owner)*
- **Skill:** `superpowers:subagent-driven-development`
- **When:** well-scoped implementation that parallelizes into independent waves.
- **Exec tier:** sonnet (haiku for trivial items in the wave).
- **State:** none (stateless; rely on `maestro state`).
- **Returns:** `{status, artifacts[], evidence}` per worker (structured pack ≤ 500 tokens).
- **Gate:** CODE_REVIEW + VERIFY_BATCH_GATE downstream. `sensors --run` is the live check.
- **Falsification:** `node maestro.mjs thinking for-lane IMPLEMENT` returns a non-empty array; `node maestro.mjs route "implement X"` returns JSON containing `canonicalLane: "IMPLEMENT"`.
- **Alias:** v5.0 `BUILD` / `BUILD_PERSIST` / `BUILD_AUTO` resolve through `aliasOf()` to `IMPLEMENT`.

## BUILD_PERSIST *(alias: v5.1 lane `IMPLEMENT`)*
- **Skill:** `superpowers:test-driven-development` (boulder loop covered by TDD RED/GREEN cycling)
- **When:** "don't stop until done"; a PRD with many stories to grind through.
- **Exec tier:** sonnet executors; reviewer = architect/critic; mandatory `superpowers:code-review` pass.
- **State:** `.omc/state/sessions/{sessionId}/prd.json`, `progress.txt`.
- **Gate:** fresh reviewer verification per story + regression re-verify + deslop.
- **Loop:** yes (boulder; cancel on verified success).

## BUILD_AUTO *(alias: v5.1 lane `IMPLEMENT`)*
- **Skill:** `superpowers:brainstorming` + `superpowers:writing-plans` + `superpowers:test-driven-development` (pipeline-of-superpowers-skills replaces the monolithic `autopilot`)
- **When:** idea → working code, full pipeline, minimal human touch.
- **Exec tier:** sonnet executors; opus for analyst/architect phases only.
- **State:** `.omc/autopilot/spec.md`, `.omc/plans/autopilot-impl.md`, `.omc/state/autopilot-state.json`.
- **Gate:** QA ≤5 cycles (3× same error stops); multi-perspective validation (all reviewers approve).
- **Loop:** yes (5 phases: expansion → planning → execution → QA → validation).

## QA *(alias: v5.1 lane `CODE_REVIEW`)*
- **Skill:** `superpowers:test-driven-development` + `superpowers:verification-before-completion`
- **When:** "make tests pass / fix the build / get to green".
- **Exec tier:** sonnet (qa-tester + executor); opus only for diagnosis on a hard failure.
- **State:** `.omc/ultraqa-state.json` (deleted on completion).
- **Gate:** fresh run each cycle; ≤5 cycles; 3× identical failure = early exit + escalate.
- **Loop:** yes.

## VERIFY *(alias: v5.1 lane `CODE_REVIEW`)*
- **Skill:** `superpowers:verification-before-completion`
- **When:** confirm a fix/feature actually works before accepting or releasing.
- **Exec tier:** sonnet.
- **State:** none.
- **Gate:** existing tests → typecheck/build → narrow commands → manual validation; report passed/failed/unverified.

## DEBUG_DIAG *(formerly `DEBUG`; diagnosis only)*
- **Skill:** `superpowers:systematic-debugging`
- **When:** "why does X fail / crash / regress"; flaky tests; stack traces.
- **Exec tier:** sonnet.
- **State:** reads trace/state/notepad.
- **Returns:** `{rootCause, evidence, fixLocation}` — NO edit performed.
- **Gate:** FIX lane must consume this output before editing source.
- **`commanderMayEdit: false`, `handoffTo: FIX`.** Opus must NOT apply the fix here even when it
  looks small/obvious — that's the #1 Opus cost leak. The fix is the separate FIX lane, dispatched
  to a Sonnet worker. `route` enforces this in its note.
- **Falsification:** `node maestro.mjs thinking for-lane DEBUG_DIAG` returns a non-empty array.
- **Alias:** v5.0 `DEBUG` resolves through `aliasOf()` to `DEBUG_DIAG`.

## FIX *(apply diagnosed fix only; never auto-trigger without a DEBUG_DIAG output)*
- **Skill:** `superpowers:test-driven-development` (RED-then-GREEN)
- **Exec tier:** Sonnet (Haiku if mechanical).
- **Returns:** `{status, artifacts[], evidence}` per worker.
- **Gate:** VERIFY_BATCH_GATE.
- **Falsification:** `node maestro.mjs thinking for-lane FIX` returns a non-empty array.

## CODE_REVIEW *(Sonnet code-owner reviewing IMPLEMENT/FIX diffs vs plan spec)*
- **Skill:** `superpowers:verification-before-completion` + `superpowers:receiving-code-review`.
- **Exec tier:** Sonnet.
- **Returns:** `{issues[], severity[], file:line refs}`.
- **Gate:** VERIFY_BATCH_GATE reads the review pack.
- **Falsification:** `node maestro.mjs thinking for-lane CODE_REVIEW` returns a non-empty array.

## WRITE_TESTS *(Haiku writes the red tests; promoted before IMPLEMENT in FEATURE_TDD)*
- **Skill:** `superpowers:test-driven-development`.
- **Exec tier:** Haiku.
- **Returns:** `{testFiles[], coverageGaps[]}`.
- **Gate:** `sensors --run` shows red BEFORE IMPLEMENT runs.
- **Falsification:** `node maestro.mjs thinking for-lane WRITE_TESTS` returns a non-empty array.

## VERIFY_BATCH_GATE *(one fat Opus request that reads review pack + sensor tail)*
- **Skill:** none (gate, Opus in main).
- **Exec tier:** Opus (gate, in main session).
- **Returns:** `{decision: ACCEPT | BOUNCE-TO-FIX | ESCALATE, notes}`.
- **Gate:** itself — Opus decides; loop ≤ 3.
- **Falsification:** `node maestro.mjs thinking for-lane VERIFY_BATCH_GATE` returns a non-empty array.

## PLAN_GATE *(one fat Opus request that reads plan file)*
- **Skill:** none (gate).
- **Exec tier:** Opus (gate, in main session).
- **Returns:** `{decision: APPROVE | REVISE | REJECT, feedback}`.
- **Gate:** itself; loop ≤ 2.
- **Falsification:** `node maestro.mjs thinking for-lane PLAN_GATE` returns a non-empty array.

## LESSON_WRITE *(Opus writes lessons.json after every gate decision)*
- **Skill:** `superpowers:remember`.
- **Exec tier:** Opus (in main).
- **Returns:** confirmation.
- **Gate:** none; mandatory at the end of every flow.
- **Falsification:** after any flow, `node maestro.mjs lessons list | grep -c <tag>` returns ≥ 1.

## DISCOVERY *(new canonical; alias for v5.0 inline mapping in FEATURE flow)*
- **Skill:** none — direct read of `facts.json` + `sourcemap.json`.
- **When:** every flow starts here unless explicitly skipped.
- **Exec tier:** Haiku (subagent).
- **Returns to Opus main:** structured pack `{summary, evidence:[]}` ≤ 500 tokens; longer output → file.
- **Gate:** none standalone; consumed by ARCHITECT_PLAN.
- **Falsification:** `node maestro.mjs thinking for-lane DISCOVERY` returns a non-empty array.

## RELEASE
- **Skill:** `superpowers:verification-before-completion` (go/no-go gate)
- **When:** version bump, tag, push, publish.
- **Exec tier:** haiku (mostly plumbing); opus reviews the go/no-go.
- **State:** `.omc/RELEASE_RULE.md`.
- **Gate:** CI status (`gh run list`), registry check, GitHub release check. Confirm before publishing.

## MECHANICAL
- **Skill:** none — direct edit.
- **When:** typo, rename, comment, reformat (V5-R007 trivial class).
- **Exec tier:** haiku.
- **Gate:** `maestro sensors --run` still green.

## HEAVY  *(high-volume plan-following on the cheap 1M-context tier)*
- **Skill:** `superpowers:subagent-driven-development` (parallel waves of plan-following).
- **When:** large batches of plan-following work where the cheap high-context tier
  (haiku / MiniMax-M3) is sufficient — bulk edits, mass scans, content migrations,
  long-context reads where the plan removes design decisions. The 1M context window
  is the lever: load the entire plan + every target file in one pass, then execute.
- **Exec tier:** **haiku (MiniMax-M3)** — native vision + web-research + agentic tool use
  are bonuses for any multimodal piece of the batch.
- **Gate:** commander (opus) spot-checks a sample, not the whole batch. Opus must NOT
  bulk-read the batch — that's the cost leak HEAVY exists to avoid.
- **Pairs with the BULK_EXECUTE node:** the BULK_EXECUTE prompt is the worker contract for
  this lane; it BLOCKED-out on any real design decision (the lane is plan-following only).
- **Rate-limit doctrine still applies:** when MiniMax-M3 429s mid-batch, stash context with
  `maestro stash set` and fall back (the cascade is capability-aware, not just cheap-first).

## Default chains (v5.1, from `route`'s suggestedChain)

Each chain is the v5.1 canonical; v5.0 chain names resolve via the alias table.

- INTERVIEW → ARCHITECT_PLAN → PLAN_GATE → IMPLEMENT → CODE_REVIEW → VERIFY_BATCH_GATE → LESSON_WRITE
- ARCHITECT_PLAN → PLAN_GATE → IMPLEMENT → VERIFY_BATCH_GATE → LESSON_WRITE
- DEEP_RESEARCH → ARCHITECT_PLAN
- IMPLEMENT / IMPLEMENT_PERSIST / IMPLEMENT_AUTO → CODE_REVIEW → VERIFY_BATCH_GATE → LESSON_WRITE
- HEAVY → spot-check → VERIFY_BATCH_GATE → LESSON_WRITE
- DEBUG_DIAG → FIX → CODE_REVIEW → VERIFY_BATCH_GATE → LESSON_WRITE
- VERIFY_BATCH_GATE → RELEASE → LESSON_WRITE

Stop at boundaries that need a human decision: scope/prioritization, oversight level,
external API design. Auto-continue deterministic transitions otherwise.
