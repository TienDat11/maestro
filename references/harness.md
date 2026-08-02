# Maestro Harness Engineering — Agent Eval & Progression System

> **How to measure, improve, and guarantee agent behavior over time.**
> Mirrors the RUNTIME (`scripts/maestro.mjs`). When this doc and the runtime
> disagree, the runtime wins. Sections labelled *(principle)* are guidance that
> informs the runtime; everything with a `node maestro.mjs …` command is tested.

---

## Core Concept: What Is Harness Engineering?

The **harness** is what agents touch. The **app** is what users touch. The harness provides:
- Where to start (AGENTS.md, facts.json)
- What the contract says (spec, acceptance criteria)
- How risky the work is (complexity, blast radius)
- What proof is required (tests, lint, typecheck, review)
- Which decisions future agents should inherit (decisions log)

The model only generates text; everything that makes it *reliable* lives in the
harness around it. Maestro is a **domain harness** on top of Claude Code's execution
harness: routing, lanes, sensors, model tiering, memory, eval.

---

## What the Runtime Actually Does (v9.2)

All eval/reflection commands live in one CLI and share state under `.omc/maestro/`:

```
node maestro.mjs harness run|trend|baseline|compare|eval          # golden dataset + LLM-output layer
node maestro.mjs harness asset-capture|asset-import              # SF-5: failures → golden fixtures
node maestro.mjs step grade|grades [--flow <id>]                 # v9.2: AUTO per-step grade + reflection
node maestro.mjs lessons add|verify|relevant|curator|compile|list # episodic memory + auto-gate + →constraint
node maestro.mjs trajectory record|show --flow <id>              # immutable WAL of flow gates
node maestro.mjs knowledge record|distill|suggest|rerank|status   # cross-project task/bug reuse
node maestro.mjs review adversarial|verdict|twoaxis               # adversarial + two-axis review briefs
node maestro.mjs verify "<report>"                               # iron-law + red-green process check
node maestro.mjs loop stall|status|land                          # stall detection + escalation ladder + budget landing
node maestro.mjs policy suggest|best|ingest|table|reward|clear   # Q-table learning from trajectories
node maestro.mjs audit | doctor                                  # health checks
```

## Golden Fixture Layout

Golden fixtures live at `fixtures/golden/{NNN}-{name}/` (committed) plus a
state-local `{STATE_DIR}/golden-assets/` (SF-5, never pollutes committed dirs):

```
fixtures/golden/
├── 001-route-debug/     task.txt        # the natural-language task
│                        grader.mjs      # exit 0 = PASS
├── 002-route-mechanical/
├── 003-route-build/
├── 004-fix-recount/     .eval           # marker: skip in `harness run`, run in `harness eval` only
└── …
```

- **`harness run`** iterates golden dirs (skipping `.eval`-marked ones), feeds each
  `task.txt` through `route`, then runs `grader.mjs <lane> <confidence>`. The grader
  is deterministic: `exit 0` = PASS. Results append to `.omc/maestro/eval.jsonl`.
  A golden graded by the LANE it routes to — the lane signal, not the model.
- **`harness eval`** (LLM-output layer) runs `grader.mjs <artifact>` against a real
  artifact path and exits 0/1 — grades the OUTPUT, not the routing.
- **`harness trend` / `baseline` / `compare`** aggregate `eval.jsonl` into pass-rate
  over time and diff candidate vs baseline (exit 2 on error, 1 if `!ok`).
- **`harness asset-capture --flow X --fail <evidence>`** stores a real failure;
  **`asset-import`** turns each captured failure into a `900-asset-*` golden with a
  regression-test grader stub. This is the self-improving loop: a bug that slips
  through becomes a permanent canary.

## Step-Level Eval — `step grade|grades` (v9.2, PRM analog)

*Research basis: 2026 shift from trajectory-level to dense step-level evaluation;
Process Reward Models (per-step reward by progress advantage); auto-reflection that
grades each step and feeds the harness.*

Every step of a `drive` flow is **auto-graded** the moment it resolves — no manual
eval invocation:

- `drive done` (first try / after retries) → grade the accepted step
- `drive done --pass false` (retry round) → grade the failed round
- `drive block` → grade the blocked step

**Deterministic rubric** (`stepGrade`, 0–5, verdict + reasons):

| result | base score | verdict | deductions |
|--------|-----------|---------|------------|
| done, ≤1 attempt | 5 | EXCELLENT | −1 if no evidence; −0.5 if escalated |
| done, 2 attempts | 4 | GOOD | same |
| done, ≥3 attempts | 3 | OK | same |
| retry (round failed) | 2 | WEAK | −0.5 if no next-attempt hint |
| escalate | 3 | GOOD/OK | −0.5 if escalation carried no evidence |
| blocked | 1 | FAIL | (need recorded) |

Verdict bands: `≥4.5 EXCELLENT · ≥3.5 GOOD · ≥2.5 OK · ≥1.5 WEAK · else FAIL`.

```
node maestro.mjs step grades
→ { summary: { count, avgScore },
    weakest: { node, score, verdict, reasons },
    strongest: { node, score, verdict },
    steps: [{ index, node, result, score, verdict, reasons }],
    reflection: "Reflection: weakest step \"FIX\" (WEAK, 1.5/5) — round failed — needs rework, no next hint. …" }
```

The grade is **persisted** in the drive history entry (`h.grade`) and the reflection
line names the weakest step and why — that is what the commander reads to decide
"re-run focusing on the weak step before advancing". `step grade <node> --result …`
grades a single ad-hoc step.

## Metrics That Matter

| Metric | Definition | Target (Senior) | Signal |
|--------|-----------|----------------|--------|
| **Task Completion Rate** | % flows that reach `complete` | > 90% | Value metric #1 |
| **Step Grade (avg)** | `step grades` summary.avgScore | ≥ 4.0 | Leading quality |
| **False Confidence Rate** | steps marked done but wrong | < 3% | Most dangerous |
| **Review Rounds** | avg retries per node before done | < 1.5 | Review burden |
| **Gate Trip Rate** | `harness run` pass rate vs baseline | ≥ baseline − 5pp | Regression |
| **Cost per Flow** | tokens + latency per flow | < manual cost | ROI |
| **Escalation Rate** | drives that needed `--escalated true` | low | Judgment quality |

*(principle)* A composite score could weight these; the runtime exposes the raw
numbers so the commander computes what matters for the current task.

## Six-Layer Evaluation System — What Maestro Has Now

| Layer | Maestro implementation | Status |
|-------|------------------------|--------|
| **L1 Golden Dataset** | `fixtures/golden/*` + `harness run` | ✅ runtime |
| **L2 Trajectory Eval** | `trajectory record/show` + `step grades` + `policy ingest` | ✅ runtime |
| **L3 Cost/Latency Gates** | `loop land` (budget), `route` cost estimate | ✅ runtime |
| **L4 Safety/Absence** | PreToolUse hook: semantic bash danger, spawn contract, read-before-edit, AI-author ban | ✅ runtime |
| **L5 Per-Line Ablation** | *(principle)* — manual A/B via `harness compare` | ⏳ partial |
| **L6 Continuous Eval** | `lessons verify` auto-gate + `knowledge distill` | ✅ runtime |

*(principle)* Full per-line ablation and always-on LLM-judge sampling of live
sessions remain aspirational; the deterministic layers (L1–L4) are live.

## Pass^k (Stability) vs Pass@k (Capability)

- **Pass@k** measures *capability*: at least one of k samples succeeds.
- **Pass^k** measures *stability*: all k samples succeed. For an agent harness the
  stable-answer rate is the honest metric — one lucky run is not a fix.
- `harness trend` reads the pass-rate series; a candidate that improves Pass@1 but
  drops Pass^3 is a regression, not an improvement.

## Regression Gates *(policy constants, runtime-checked)*

The runtime blocks on hard thresholds:
- Completion rate drop > 5pp
- Cost increase > 30%
- P95 latency increase > 50%
- False confidence > 2pp
- Safety violation > 0 — ALWAYS BLOCK

`harness compare --baseline <b> --candidate <c>` diffs the two eval.jsonl series and
reports PASS/BLOCK. *(principle)* Canary deploy (shadow → canary → staged → full)
is the deployment shape the harness implies; the CLI gives the numbers to gate it.

## Progression Ladder: Agent Seniority Tracking

*(principle, partially runtime)* The `policy` system is the quantitative core:
Q-values over `state|action` learned from real trajectories (`policy best` reads it).
Seniority levels below frame the qualitative progression:

| L | Title | Key Behavior |
|---|-------|-------------|
| L1 | Intern | Follows instructions exactly. Escalates when unsure. |
| L2 | Junior | Follows patterns. 1-2 file changes. |
| L3 | Mid-Level | Multi-file. Self-corrects. Asks clarifying questions. |
| L4 | Senior | Architecture decisions. Debugs own failures. |
| L5 | Staff | Authors patterns others follow. |
| L6 | Principal | Shapes technical direction. |

Promotion gates are evaluated by: tasks completed, completion rate, max false
confidence, escalation rate — all surfaced by `audit` / `step grades` / `harness trend`.

## Weekly Improvement Loop (tested commands)

```
node maestro.mjs harness run              # golden dataset pass rate
node maestro.mjs step grades              # step-level quality + reflection
node maestro.mjs lessons verify           # auto-gate new lessons with real tests
node maestro.mjs lessons compile          # verified lessons → enforced constraints
node maestro.mjs policy table             # Q-table learned from trajectories
node maestro.mjs knowledge distill        # recent flows → cross-project knowledge
node maestro.mjs audit                    # health + levels + incidents + regression
```

## Honest Terminology Rule

Do not inflate. Maestro is **experience-based learning**, not formal RL beyond a
Q-table + Thompson-Sampling bandit. Precise terms:
- "Step grade" / "trajectory WAL" — not "RL reward" (only `policy`/`bandit` are real RL)
- "Lesson → constraint enforcement" — not "self-modifying policy"
- "Verified lesson" — a lesson whose evidence is a runnable test that exits 0
- `stepReward` → `stepGrade` are separate: reward feeds Q, grade feeds reflection

---

## Sources

- Anthropic "Demystifying evals for AI agents" (Jan 2026) — 6-layer eval, harness-as-unit
- Oh et al., "Neglected Free Lunch from Post-training: Progress Advantage for LLM Agents" (Jun 2026) — PRM per-step reward
- Chen et al., "From Failed Trajectories to Reliable LLM Agents" (Jun 2026) — trace step-level data/control flow
- Braintrust / LangSmith — offline/online evals, `evaluate()` API
- SWE-bench / SWE-rebench — coding benchmarks + statistical rigor
- Addy Osmani — agent harness engineering / loop engineering
- `github.com/hoangnb24/repository-harness` — agent-ready repo patterns, honest terminology
