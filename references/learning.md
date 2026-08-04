# Maestro Learning, Memory & Worker Contracts — reference

> Mirrors the RUNTIME (`scripts/maestro.mjs`). When this doc and the runtime
> disagree, the runtime wins. Maestro is **experience-based learning**: a Q-table +
> Thompson-Sampling bandit are the only real-RL pieces; everything else is verbal
> reflection + structured memory + deterministic gates. Do not call it "RL" loosely.

> ECC alignment: instinct/lesson harvesting maps to the `continuous-learning-v2` skill + `/learn` `/evolve` commands.

---

## 1. Worker contracts (`maestro brief`) — anti-hallucination at dispatch

The single highest-leverage fix for cheap-model hallucination is to never hand a worker
a vague instruction. `brief` emits a contract with:
- **Allowed-files scope** — fail-closed; anything outside → BLOCKED.
- **Testable acceptance criteria** — the worker knows exactly what "done" is judged against.
- **Six hard rules** — ground-before-writing, evidence-not-claims, BLOCKED-instead-of-guess,
  run-the-gate, stay-in-scope, no-speculative-extras.
- **Injected lessons** — relevant verified lessons pulled automatically + `## Agent Status`
  block (code-rendered K/V context state, ends the brief).
- **Structured return shape** — `{status, filesTouched, commandsRun, gate, summary, need}`.

## 2. Memory — episodic (`lessons`) + durable (`facts`)

Two distinct stores so the harness never confuses "past failure mode" with "durable repo fact".

### 2a. Lessons — episodic (failures & rules)

```
node maestro.mjs lessons add --lane <L> --trigger "<when>" --rule "<do this>" --why "<incident>"
node maestro.mjs lessons relevant <LANE>     # top lessons for this lane (+ANY) — auto-injected by brief
node maestro.mjs lessons verify --id <id> --evidence <test-path|trajectory-id|none>   # AUTO-GATE: evidence must be a runnable test (exit 0) or trajectory
node maestro.mjs lessons curator             # prune non-prose ids, dedupe, recompute activationRate
node maestro.mjs lessons compile             # verified lessons → enforced constraints (CONSTRAINTS_FILE)
node maestro.mjs lessons list | clear
```

- **`lessons verify`** is the honesty gate: a lesson is only "verified" when its
  evidence is a test that actually runs and exits 0 (or a trajectory WAL record).
  Unverified lessons never reach the brief-filter or constraints.
- **`lessons compile`** turns each verified lesson into a constraint checked by the
  PreToolUse hook. A lesson starting with "read before X" becomes a `requireReadFirst`
  constraint (Edit/Write to X is DENIED until Read); a lesson with a forbidden pattern
  becomes a deny-list regex. Enforcement happens at call time — no stale compile.
- Bounding: duplicate rule (same lane + text) bumps a hit counter; cap 50; retrieval
  bumps hits so useful lessons survive eviction.
- **Write only**: gate tripped, retry ≥2, or avoidable BLOCKED. **Skip**: infra flakes,
  restatements of existing context, secrets/PII.

### 2b. Facts — semantic (durable repo knowledge)

```
node maestro.mjs facts add --key "k" --value "v" [--where "path" --stack S]
node maestro.mjs facts list | get | merge | stale
```

Repo truths that survive across sessions: architecture, conventions, invariants,
version-pinned APIs. Distinct from `lessons` — facts are "always true here", not failures.

## 3. Trajectory WAL — immutable per-flow log

```
node maestro.mjs trajectory record --flow <id> --event <type> [--data x]
node maestro.mjs trajectory show <flowId>
```

`drive done` appends a `gate` event per accepted node; `record` writes arbitrary
events. Append-only JSONL under `.omc/maestro/trajectories/`. This is the source for
`policy ingest`, `knowledge distill`, and `lessons verify` (trajectory-based evidence).

## 4. Step-Level Eval & Reflection — `step grade|grades` (v9.2)

Every step of a `drive` flow is **auto-graded** when it resolves (done / retry /
block / escalate). Deterministic rubric → `{score 0-5, verdict, reasons}`:

- done ≤1 attempt → 5 EXCELLENT · done 2 attempts → 4 GOOD · done ≥3 → 3 OK
- retry → 2 WEAK (no next hint −0.5) · escalate → 3 · blocked → 1 FAIL
- −1 if a done step has no evidence; −0.5 if escalated

```
node maestro.mjs step grades    # avgScore, weakest step + reasons, strongest, reflection line
node maestro.mjs step grade <node> --result done --attempts 1 --evidence "…"   # ad-hoc single step
```

The grade is persisted in the drive history entry and feeds reflection ("weakest step
FIX (WEAK, 1.5/5) — round failed — needs rework, no next hint"). This is the PRM
analog: dense per-step feedback instead of only a final outcome.

## 5. Learning Policy (NOT generic RL) — Q-table over trajectories

```
node maestro.mjs policy suggest --node <N> [--flow <F>]   # best learned action for a node
node maestro.mjs policy best --flow <F>                   # the learned golden path node-by-node
node maestro.mjs policy ingest --flow <F> --history '[...]' # fold a trajectory (drive does this automatically)
node maestro.mjs policy table | list [--flow <F>]          # Q-table dump
node maestro.mjs policy reward                            # the RL_REWARDS constants
node maestro.mjs policy clear
```

- **State key** = `FLOW|NODE` (abstract, repo-independent). **Action** = the tier/move.
- **`stepReward`** maps a step's resolution to an immediate reward
  (`firstTry 1.0, second 0.5, late 0.2, retry −0.2, escalate −0.8, blocked −1.0`).
- **`computeTrajectoryReturns`** does a backward pass → discounted returns G_t (γ).
- **`updatePolicyFromTrajectory`** folds returns into the Q-table as an incremental
  sample-mean (`Q[state][action] = {q, n}`).
- **`policy best --flow BUGFIX`** emits the golden path: for each node, the action
  with the highest Q — "copy this trajectory instead of improvising." Confidence gate:
  ≥2 visits before it's a real recommendation.
- This is **real RL (table-based Q-learning)**, the one place the skill honestly uses
  the term. `drive done`/`abort` auto-ingest so the table learns without manual calls.

## 6. Thompson-Sampling Bandit — model selection (`bandit`)

Each model tier is a bandit arm; `Beta(α, β)` posterior updated per task; next
selection samples from the posterior (explore) vs argmax (exploit). Real RL (bandit).

## 7. Knowledge Reuse — cross-project task/bug memory (`knowledge`)

```
node maestro.mjs knowledge record --family <F> --symptoms … --root-cause … --solution …
node maestro.mjs knowledge suggest "<problem>"    # BM25 → dense → RERANK → top candidates
node maestro.mjs knowledge ingest-web --symptoms "<problem>" --title <T> --url <U> --solution <sol> [--root-cause <rc>]
node maestro.mjs knowledge distill                # recent trajectories → knowledge docs
node maestro.mjs knowledge list | index | status | search | rerank
```

- Records are intent-classified (task family, symptoms, root cause, solution).
- Retrieval pipeline: **BM25 (Lucene IDF) → dense embedding (aibox `text-embedding-v4`)
  → rerank (aibox `qwen3-rerank`, fallback local `bge-reranker-v2-m3`)**.
- This is the cross-project reuse loop: a bug fixed in project A surfaces ranked for
  the same bug in project B — no re-research from scratch. Models are configured in
  one place: `scripts/maestro-config.mjs`.
- **v9.3 — google_search auto-fallback (MANDATORY when retrieval is stale/empty):**
  `knowledge suggest` returns `stale:true` (no match, or every candidate older than
  90 days) with a `webQuery` and a `fallback` directive. When that fires, the commander
  MUST run google_search (`mcp__aibox__google_search` or `WebSearch`) instead of
  re-researching from scratch, then write the finding back with
  `knowledge ingest-web` — which creates a **fresh** web-sourced record (`source:"web"`,
  `ts:now`) so the next `suggest` for the same problem is `stale:false`. Provenance
  matters: `source` distinguishes internal (`flow`) vs web evidence.

## 8. Commander Reliability (PLAN lane)

- Each task = "produce file Y passing test/criteria Z", never "implement X".
- Every step needs a falsification test; if none exists, the step is under-determined → re-scope.
- `review twoaxis` emits Standards+smell / Spec as two parallel review briefs; `review
  adversarial` hands a brief to a reviewer told to BREAK the work; `verdict` ACCEPTs
  only when 0 findings survive.

## 9. Verify Gate (`verify`) — anti-cheat

`verifyProcessCheck` rejects any report that lacks fresh command output with an exit
code (iron law) or red-green regression evidence. `verify "<report>"` → ACCEPT/BOUNCE.

## How it all chains in one dispatch

```
route <req>                       # pick lane
lessons relevant <LANE>           # recall verified past mistakes
brief --lane --task --files --accept   # contract (+lessons + Agent Status) -> hand to worker
  worker executes, returns structured evidence
sensors --run                     # computational gate (deterministic)
  commander reads returned context + step grade   # inferential gate
drive done                        # AUTO: stepGrade recorded, trajectory WAL, policy ingest
  (on failure) lessons add        # so it never repeats; lessons verify before compile
step grades                       # reflection: weakest step + why
knowledge record --family …       # when the fix is reusable cross-project
```

Cheap lanes do all execution; the commander only routes, contracts, gates, records,
and reads grades. The deterministic CLI carries the state so oversight stays cheap.

---

## Learning System Taxonomy — Formal RL vs Behavioral

| Technique | Category | In Maestro? |
|-----------|----------|-------------|
| **Q-Learning (table)** | real RL (value-based) | ✅ `policy` — Q-table from trajectories |
| **Thompson Sampling (bandit)** | real RL (bandit) | ✅ `bandit` — model selection |
| **GRPO / DPO** | real RL (policy gradient) | ❌ needs GPU cluster |
| **Reflexion** | Behavioral — verbal self-correction | ✅ `lessons` + `policy best` senior-move hints |
| **Step-level grade (PRM analog)** | Behavioral — dense per-step feedback | ✅ `step grade|grades` (deterministic rubric) |
| **Knowledge Reuse** | Behavioral — retrieval + composition | ✅ `knowledge` (BM25→dense→rerank) |
| **Voyager Skill Library** | Behavioral — retrieval + composition | ⏳ `skills` partial |
| **SEC Curriculum** | Behavioral — bandit task selection | ✅ `sec` |
| **RLAIF Judge** | Behavioral — LLM-as-judge | ⏳ `review adversarial` as the human-judge stand-in |

### Sources

- Reflexion: `arxiv.org/abs/2303.11366` (Noah Shinn, NeurIPS 2023)
- Progress Advantage for LLM Agents (Oh et al., Jun 2026) — per-step reward
- Q-Learning: `doi.org/10.1007/BF00992698` (Watkins, 1992)
- Thompson Sampling: `doi.org/10.1093/biomet/25.3-4.285` (Thompson, 1933)
- AgentReuse 2025 / xMemory ICML 2026 — intent classification + BM25 + dense + rerank for reuse
