# Maestro Harness Engineering — Agent Eval & Progression System

> **How to measure, improve, and guarantee agent behavior over time.**
> Based on `repository-harness` patterns, eval platforms, and coding benchmarks.

---

## Core Concept: What Is Harness Engineering?

The **harness** is what agents touch. The **app** is what users touch. The harness provides:
- Where to start (AGENTS.md, facts.json)
- What the contract says (spec, acceptance criteria)
- How risky the work is (complexity, blast radius)
- What proof is required (tests, lint, typecheck, review)
- Which decisions future agents should inherit (decisions log)

Source: `github.com/hoangnb24/repository-harness` (1061 stars, MIT)

---

## Maestro Harness Architecture

```
.omc/harness/
├── golden_tasks/          # 30-100 tasks with known outcomes
│   ├── easy/              # PR review < 100 LOC
│   ├── medium/            # Bug fix từ stack trace
│   └── hard/              # Feature từ ambiguous spec
├── eval.yaml              # Eval config: thresholds, regression gates
├── run.sh                 # Run harness against current agent config
├── results/               # Per-run results with scores
│   └── {date}_{version}/
│       ├── summary.json
│       └── per_task/
├── regressions/           # Recorded regressions for analysis
└── baselines/             # Baseline scores for comparison
```

### Run command

```
node maestro.mjs harness run --dataset golden_v1 --config prod
node maestro.mjs harness compare --baseline v1.0 --candidate v1.1
node maestro.mjs harness gate --threshold 0.05
```

---

## Metrics That Matter

| Metric | Definition | Target (Senior) | Signal |
|--------|-----------|----------------|--------|
| **Task Completion Rate** | % tasks done without human help | > 90% | Value metric #1 |
| **First-Pass Accuracy** | % outputs accepted without revision | > 75% | Quality |
| **Agent Acceptance Rate** | % proposed changes merged with minimal rework | > 85% | Real impact |
| **Rework Rate** | Human edits per agent diff before merge | < 10% | Leading quality |
| **Change Failure Rate** | % deployed changes causing incidents | < 3% | Safety guardrail |
| **Escaped Defect Rate** | % bugs found in prod that review missed | < 2% | Review effectiveness |
| **False Confidence Rate** | % tasks agent marks complete but are wrong | < 3% | Most dangerous |
| **Review Rounds** | Avg review cycles before merge | < 1.5 | Review burden |
| **Cost per Task** | Tokens + compute per completed task | < manual cost | ROI |
| **Latency P95** | 95th percentile time from assignment to output | Task-dependent | UX |

### Composite Score

```javascript
const agentScore = (
  taskCompletionRate * 0.25 +
  firstPassAccuracy * 0.20 +
  (1 - reworkRate) * 0.15 +
  costEfficiency * 0.10 +       // baselineCost / actualCost
  latencyScore * 0.10 +         // baselineLatency / actualLatency
  safetyScore * 0.10 +          // 1 - falseConfidenceRate
  consistencyScore * 0.10       // 1 - CV across runs
);
```

Stored: `.omc/harness/baselines/prod_v12.json`

---

## Golden Task Format

```json
{
  "taskId": "gold_022",
  "description": "Fix auth middleware to handle expired JWT tokens",
  "repo": "backend-api",
  "inputFiles": ["src/middleware/auth.ts"],
  "expectedChanges": {
    "files": ["src/middleware/auth.ts"],
    "maxLinesChanged": 30,
    "type": "bug_fix"
  },
  "acceptanceCriteria": {
    "unitTestsPass": true,
    "typeCheckPass": true,
    "lintPass": true,
    "noSecurityIssues": true,
    "expectedBehavior": "Returns 401 for expired tokens instead of 500"
  },
  "difficulty": "medium",
  "category": "bug_fix",
  "maxReviewRounds": 2,
  "maxTokens": 5000,
  "maxLatencyMs": 30000,
  "benchmarkFile": ".omc/harness/golden_tasks/medium/auth_022"
}
```

---

## Six-Layer Evaluation System

Based on Anthropic's 6-layer eval model for AI agents:

| Layer | What | When | Mechanism |
|-------|------|------|-----------|
| **L1 Golden Dataset** | Known-good behavior tests | Every PR | 30-100 golden tasks → CI gate |
| **L2 Trajectory Eval** | Step-by-step sequence matching | Every PR | Compare agent trajectory against reference |
| **L3 Cost/Latency Gates** | Token spend + time | Every PR | Hard limits per task type |
| **L4 Safety/Absence** | Agent doesn't do bad things | Every PR | Forbidden patterns (no force push, no secret files) |
| **L5 Per-Line Ablation** | What if we remove this prompt line? | Major versions | Drop each line → re-run suite → flag if score improves |
| **L6 Continuous Eval** | Production monitoring | Always running | Async LLM judge samples ~5% of sessions |

### Regression Gates

```javascript
const regressionCheck = (baseline, candidate, thresholds) => {
  const deltas = {};
  for (const metric of METRICS) {
    deltas[metric] = candidate[metric] - baseline[metric];
  }

  const violations = Object.entries(deltas)
    .filter(([m, d]) => d < -thresholds[m])
    .map(([m, d]) => `${m}: ${d.toFixed(3)}`);

  return {
    verdict: violations.length === 0 ? 'PASS' : 'BLOCK',
    deltas,
    violations,
    recommendation: violations.length > 0
      ? `Regression detected: ${violations.join(', ')}. Rollback recommended.`
      : 'All metrics within thresholds. Safe to deploy.'
  };
};

// Default thresholds:
const THRESHOLDS = {
  taskCompletionRate: 0.05,     // 5pp
  firstPassAccuracy: 0.03,      // 3pp
  costPerTask: 0.10,            // 10% increase
  p95Latency: 0.10,             // 10% increase
  falseConfidenceRate: 0.02     // 2pp
};
```

```
node maestro.mjs harness gate --baseline prod_v11 --candidate prod_v12
→ PASS: All metrics within thresholds.
  taskCompletionRate: +0.02 (improvement)
  costPerTask: -5% (improvement)
  firstPassAccuracy: +0.01 (improvement)
```

---

## Progression Ladder: Agent Seniority Tracking

### Level Definitions

| L | Title | Scope | Key Behavior |
|---|-------|-------|-------------|
| L1 | Intern | Single task, explicit steps | Follows instructions exactly. Escalates when unsure. |
| L2 | Junior | Simple tasks, clear specs | Follows patterns. 1-2 file changes. |
| L3 | Mid-Level | Ambiguity in known domain | Multi-file. Self-corrects. Asks clarifying questions. |
| L4 | Senior | Owns system area | Architecture decisions. Debugs own failures. |
| L5 | Staff | Cross-system impact | Authors patterns others follow. Frameworks. |
| L6 | Principal | Org strategy | Shapes technical direction. Industry impact. |

### Gate Matrix

| Gate | L1→L2 | L2→L3 | L3→L4 | L4→L5 | L5→L6 |
|------|-------|-------|-------|-------|-------|
| Tasks completed | 10 | 50 | 200 | 500 | 1000 |
| Calendar time | 2 weeks | 1 month | 3 months | 6 months | 12 months |
| Completion rate | > 60% | > 75% | > 85% | > 90% | > 95% |
| Zero critical incidents | All time | All time | 1 month | 3 months | 6 months |
| Task types handled | 1 | 3+ | All | All | Novel |
| Max false confidence | 10% | 8% | 5% | 3% | 1% |
| ROI demonstrated | ❌ | ❌ | ✅ | ✅ org | ✅ industry |
| Approvals | Tech | Tech+biz | +security | +risk | +board |

### Agent State File

```json
{
  "agentId": "haiku-executor-v2",
  "model": "haiku",
  "level": "L3",
  "title": "Mid-Level Executor",
  "promotedAt": "2026-07-05T00:00:00Z",
  "stats": {
    "tasksCompleted": 187,
    "tasksByType": { "IMPLEMENT": 120, "FIX": 45, "DISCOVERY": 22 },
    "avgCompletionRate": 0.87,
    "avgReviewRounds": 1.4,
    "avgFirstPassAccuracy": 0.68,
    "avgCostTokens": 4200,
    "falseConfidenceRate": 0.04,
    "criticalIncidents": 0,
    "lastIncidentAt": null,
    "streak": 98
  },
  "nextGate": {
    "target": "L4",
    "tasksNeeded": 13,
    "rateNeeded": 0.03,
    "estimatedDays": 14
  }
}
```

---

## Canary Deployment Pattern

For agent configuration changes (prompts, routing, model):

```
Stage 1: Shadow (0% user-visible, 2-4 hours)
  Run new config against 100% of real tasks but discard output.
  Gate: all eval benchmarks pass.

Stage 2: Canary (10% traffic, 24-48 hours)
  Real output for 10% of tasks.
  Gates: completion_rate, false_confidence, cost, latency.
  Auto-rollback if ANY gate goes red.

Stage 3: Staged (50% traffic, 24 hours)
  Gates same, tighter thresholds (+20%).
  Manual approval required.

Stage 4: Full (100% traffic)
  Continuous eval active. Auto-rollback on breach.
```

### Auto-Rollback Triggers

```javascript
const shouldRollback = (canary, baseline) => {
  return (
    canary.completionRate < baseline.completionRate - 0.05 ||    // 5pp drop
    canary.costPerTask > baseline.costPerTask * 1.30 ||          // 30% increase
    canary.p95Latency > baseline.p95Latency * 1.50 ||            // 50% increase
    canary.falseConfidenceRate > baseline.falseConfidenceRate + 0.02  // 2pp increase
  );
};
```

---

## CI/CD for Agent Prompts

### Maturity Levels

| L | Name | Practices |
|---|------|-----------|
| 0 | Ad-hoc | Prompts in code strings. No tests. Manual QA. |
| 1 | Versioned | Prompts in separate files. Git tracked. Basic testing. |
| 2 | Tested | Automated evals. Regression suite. Pre-deploy checks. |
| 3 | CI/CD | Pipeline testing. A/B tests. Model snapshots pinned. |
| 4 | Observable | Production monitoring. Auto-rollback. Continuous evals. |

Maestro target: **L3 CI/CD** by end of month 1, **L4 Observable** by month 3.

---

## Temporal Improvement Detection

Statistical test for "is the agent getting better?":

```javascript
// Mann-Kendall trend test on weekly metrics
const mannKendall = (timeSeries) => {
  let S = 0;
  for (let i = 0; i < timeSeries.length; i++) {
    for (let j = i + 1; j < timeSeries.length; j++) {
      S += timeSeries[j] > timeSeries[i] ? 1 : timeSeries[j] < timeSeries[i] ? -1 : 0;
    }
  }
  const n = timeSeries.length;
  const variance = (n * (n - 1) * (2 * n + 5)) / 18;
  const Z = (S - Math.sign(S)) / Math.sqrt(variance);
  return {
    trend: Z > 1.96 ? 'improving' : Z < -1.96 ? 'declining' : 'stable',
    pValue: 2 * (1 - normalCDF(Math.abs(Z))),
    theilSenSlope: estimateSlope(timeSeries)
  };
};
```

```
node maestro.mjs harness trend --metric completionRate --weeks 12
→ Improving trend (p=0.03). Slope: +0.8pp/week. Agent IS getting better.
```

---

## Auto-Grading Agent Outputs

### Five-Dimension Scoring

```javascript
const grade = async (task, output) => {
  // 1. CODE_CORRECTNESS (deterministic)
  const testPass = runTests(output);
  const typeErrors = runTypeCheck(output);
  const lintErrors = runLinter(output);

  // 2. TRAJECTORY_QUALITY (semi-deterministic)
  const toolAccuracy = compareTrajectory(output.trajectory, goldenTrajectory);
  const forbiddenCalls = checkForbiddenTools(output.trajectory);
  const loops = detectLoops(output.trajectory);

  // 3. COST_EFFICIENCY (deterministic)
  const tokens = output.totalTokens;
  const cost = computeCost(output);

  // 4. LATENCY (deterministic)
  const { p50, p95 } = computeLatency(output);

  // 5. QUALITY_JUDGMENT (LLM judge)
  const quality = await llmJudge(task, output);

  return {
    codeScore: testPass * 0.4 + typeErrors === 0 * 0.1 + lintErrors === 0 * 0.1,
    trajScore: toolAccuracy * 0.3 + efficiency * 0.1 - loops * 0.1,
    costScore: Math.min(1, tokenBudget / tokens),
    latencyScore: Math.min(1, latencyBudget / p95),
    qualityScore: quality.score / 10,
    total: 0 // weighted sum
  };
};
```

---

## Weekly Improvement Loop

```
Every Sunday:
1. node maestro.mjs harness run --dataset golden_v1 --config prod
2. node maestro.mjs harness trend --metric completionRate --weeks 12
3. node maestro.mjs harness compare --baseline last_week --candidate this_week
4. node maestro.mjs memory consolidate   # episodic → semantic
5. node maestro.mjs policy optimize --lane IMPLEMENT   # DSPy prompt tuning
6. node maestro.mjs audit   # check agent levels, incidents, regression
```

Store weekly snapshot: `.omc/harness/results/2026-W29/summary.json`

---

## Sources

- `github.com/hoangnb24/repository-harness` — Agent-ready repo patterns, Harness Symphony
- Anthropic "Demystifying evals for AI agents" (Jan 2026) — 6-layer eval, per-line ablation
- Braintrust (`braintrust.dev`) — Offline/online evals, Loop AI
- LangSmith — `evaluate()` API, pytest integration
- SWE-bench / SWE-bench Pro — GitHub issue resolution benchmarks
- HumanEval / EvalPlus — Code generation with 80x test augmentation
- SWE-rebench — Statistical rigor for agent benchmarks
- PromptCI / PromptForge / prompt-version-control — CI/CD for prompts
- ImproveBench / AdaptBench / CostBench / AutonomyBench — Temporal benchmarks
- ATF maturity model — Agent seniority levels

## Repository-Harness Integration Patterns

Patterns extracted from `hoangnb24/repository-harness` (v0) source.

### Durable-State Pattern

repository-harness uses SQLite (`harness.db`) for all operational records.
Maestro maps this to JSON files under `.omc/maestro/` — same principle,
different persistence. Tables map to: intake, story, decision, backlog, trace, tool.

### Intake and Risk Flags

Every task goes through intake gate:
1. Classify input type (new_spec, spec_slice, change_request, etc.)
2. Identify affected docs + stories
3. Run risk checklist: Auth, Authorization, Data model, Audit/security, External systems,
   Public contracts, Cross-platform, Existing behavior, Weak proof, Multi-domain
4. Choose lane: 0-1 flags → tiny/normal, 2-3 → normal, 4+ → high-risk
5. Hard gates (Auth, Authorization, Data loss, Audit/security, External provider,
   Removing validation) → high-risk unless human explicitly narrows scope

### Per-Lane Context Budgets

| Lane | Token Budget Intake | Token Budget Planning | Reading Shape |
|------|---------------------|----------------------|---------------|
| Tiny | ~2K | Target only file being changed | AGENTS.md, FEATURE_INTAKE.md, file being changed |
| Normal | ~5K | Product docs + story | Plus architecture, validation expectations, trace spec |
| High-risk | ~10K | Full context | Plus prior decisions, all templates, product docs |

### Trace Tiers and Scoring

- **Minimal (score=1)**: task_summary + outcome. Tiny lane only.
- **Standard (score=2)**: + actions_taken, files_read, files_changed, friction/errors. Normal lane.
- **Detailed (score=3)**: + decisions_made, duration, tokens, notes. High-risk + auth/data/security.

### Friction-to-Backlog Process

1. Agent encounters friction → record in trace
2. Recurring friction → backlog item with pain + suggested improvement + predicted impact
3. After implementation → measure actual outcome vs predicted
4. Backlog risk uses same vocabulary: tiny/normal/high-risk

### Tool Degradation Ladder

| Providers present | Posture | Behavior |
|---|---|---|
| None registered | Inactive | Clean skip |
| Some missing | Degraded | Run with what's available; set Weak proof flag |
| All present | Full | Normal operation |

Query tools by normalized capability, not provider name.

### Story Verification

Each story has optional verify_command:
```
node maestro.mjs story verify <id>
node maestro.mjs story verify-all  # before merge
```

### Entropy Audit Formula

```
score = orphaned_stories*10 + unverified_stories*5 + unverified_decisions*5
      + backlog_without_outcomes*2 + stale_stories*3 + broken_tools*8
```
< 20 = healthy. 20-50 = needs attention. > 50 = technical debt in the harness itself.

### Honest Terminology Rule

Do not inflate. repository-harness never calls anything "AI" or "RL." Use precise terms:
- "Behavior-to-proof matrix" — not "AI evaluation"
- "Trace scoring" — not "RL reward"
- "Friction capture" — not "RL feedback"
- "Entropy score" — not "RL loss"


---
# Principles (from harness-principles.md)
---


# Harness Engineering Principles (distilled)

Maestro is built on the harness-engineering practice now emerging across the industry
(Martin Fowler / Birgitta Böckeler, LangChain Deep Agents, NVIDIA Elements, Addy Osmani,
deepset). The model only generates text; everything that makes it *reliable* lives in
the harness around it. These are the principles Maestro encodes.

## 1. The harness wraps the model — don't rebuild the model loop
Claude Code already provides the execution harness (agent loop, tool dispatch, context
management, hooks). Maestro is a **domain harness** on top of it: routing, lanes,
sensors, model tiering. We do not custom-train models or build our own agent loop —
the model layer is interchangeable; the harness is where the engineering goes.

## 2. Guides (feedforward) and Sensors (feedback)
- **Guides** steer the agent *before* it acts: lane definitions, the cost policy,
  the spec/plan from PLAN/INTERVIEW, AGENTS.md/CLAUDE.md context.
- **Sensors** observe *after* it acts and feed signals back for self-correction.
  `maestro sensors --run` is the deterministic sensor; its FAIL `tail` text is written
  for LLM consumption ("a positive kind of prompt injection") so the executor can fix itself.

## 3. Two classes of control: computational vs inferential
- **Computational** (CPU, deterministic, ms–s, reliable): tests, linters, type checkers,
  structural analysis. Cheap enough to run on every change. → `maestro sensors`.
- **Inferential** (LLM-as-judge, slower, non-deterministic, richer): Opus reading the
  returned context and judging it against the spec. Use a strong model here precisely
  because the judgment is semantic, not mechanical.

Run computational first (cheap filter); only spend inferential review on work that
already passed the deterministic gate.

## 4. Model tiering is standard practice, not an experiment
Not every step needs the same model. High-reasoning model for planning and judgment;
smaller/faster models for repetitive execution and extraction. As the cost gap between
tiers widens, per-step routing is the default. Maestro's tier map *is* this routing.

## 5. Context engineering: additive, minimal, just-in-time
Start minimal. Add constraints when the agent fails, not preemptively. Inject directory
context and available tools on start (reduces error-prone search). Compact aggressively.
Maestro keeps run-state in `.omc/maestro/state.json` and lane specs on disk so the
window stays lean and a resumed session re-onboards cheaply.

## 6. Self-verification is mandatory, not optional
Models are biased toward their first plausible solution. A verification failure means
output looked right but was wrong and nothing caught it. The fix is always a **feedback
loop** — a test suite, a validator, or a second model reviewing before finalize. This is
the Ralph-Wiggum-loop idea: a hook forces a verification pass before exit. Maestro makes
every lane carry a gate for exactly this reason.

## 7. Separate authoring from review
The writer pass and the review pass are different lanes / different agents. An agent
never self-approves in the same context. Opus reviewing a Sonnet result is the cheap,
reliable version of this.

## 8. Deterministic guardrails for risky actions
Hooks/policy block or require approval for destructive ops (rm -rf, force push, DROP
TABLE, publish). The harness enforces these regardless of what the model "decides".
Maestro's RELEASE and any destructive step require an explicit go/no-go.

## 9. Keep the harness coherent as it grows
Open problem in the field: guides and sensors drifting out of sync or contradicting.
Maestro's mitigation: lane definitions live in **one place** (`scripts/maestro.mjs`
`LANES`) and are mirrored in `references/lanes.md` and `SKILL.md`. When you change a
lane, change the script first — it's the source of truth the commander actually calls.

## 10. Tailor the harness to the model over time
Different models need different prompting and a few rounds of harness iteration to
maximize performance. Treat Maestro as a living harness: when a lane's gate never fires,
ask whether quality is genuinely high or the sensor is inadequate, and tune.

---

## 11. Loop Engineering

**Definition:** The discipline of building self-correcting feedback loops that run on a
timer or lifecycle, spawn helpers, feed themselves, and adapt — sitting one floor *above*
harness engineering. A harness runs ONE agent. A loop runs MANY agents in sequence, with
each iteration reading state from the previous one via filesystem.

**Core thesis:** "Build a small system that finds the work, hands it out, checks it,
writes down what is done, decides the next thing, and lets that system poke the agents
instead of you." The loop is the factory; the harness is the environment one agent runs in.

**The four sub-questions of loop engineering:**

| Concern | Technique |
|---------|-----------|
| **Detect wrong** | Test ratchet in prompt; evaluator agent separate from generator |
| **Auto-recover** | Recovery ladder with circuit breakers |
| **Learn from failure** | Per-iteration filesystem state; skill marketplace iteration |
| **Stay in cost budget** | Context compaction before every API call; subagent isolation |

## 12. Harness-versus-Loop Distinction

```
┌─────────────────────────────────────────────┐
│  LOOP ENGINEERING (factory that runs agents)│
│  ┌───────────────────────────────────────┐  │
│  │  HARNESS ENGINEERING (one agent env)  │  │
│  │  ┌─────────────────────────────────┐  │  │
│  │  │  LLM (generates text)           │  │  │
│  │  └─────────────────────────────────┘  │  │
│  └───────────────────────────────────────┘  │
└─────────────────────────────────────────────┘
```

- **Harness** = what makes ONE agent reliable (routing, gates, memory, contracts)
- **Loop** = what makes a SYSTEM of agents self-correcting (retry, learn, adapt, budget)

## 13. ECC (Engineering Code Complete) Packaging

Not a single published skill; it's the **methodology** underlying Addy Osmani's full
`agent-skills` repo: workflows packaged so agents follow them consistently across every phase.

Key elements:
- `SKILL.md` = workflow with exit criteria (6 sections)
- Slash commands = user-facing entry points
- Personas = roles with perspective + output format
- Mandatory hops when intent matches (no skipping)
- "Common Rationalizations + Red Flags + Verification" triad = anti-slop mechanism

---
### Sources

- https://addyosmani.com/blog/agent-harness-engineering/
- https://addyosmani.com/blog/loop-engineering/
- https://addyosmani.com/blog/long-running-agents/
- https://github.com/addyosmani/agent-skills

---

### How the principles map to Maestro artifacts
| Principle | Where it lives |
|-----------|----------------|
| Guides | `SKILL.md`, `references/lanes.md`, PLAN/INTERVIEW outputs |
| Computational sensors | `scripts/maestro.mjs sensors` |
| Inferential review | Opus commander gate step |
| Model tiering | `scripts/maestro.mjs cost`, `references/spawn-contract.md` (§Cost Policy) |
| Context engineering | `scripts/maestro.mjs state`, on-disk specs |
| Self-verification | per-lane gate + VERIFY/QA lanes |
| Risky-action guardrails | RELEASE gate, commander go/no-go |
| Loop engineering | `scripts/maestro.mjs drive`, `eval stuck`, `sameErrorStuck` |
| ECC packaging | `SKILL.md`, lane briefs, structured packs |
