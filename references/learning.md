# Maestro Eval, Memory & Worker Contracts — reference

The upgrade layer that turns Maestro from a router into a self-tuning harness.
Backed by current harness-engineering research (Fowler/Böckeler harness coverage;
Reflexion episodic memory; agent-contract / structured-output anti-hallucination;
cross-model critic passes). All three live in the same CLI so they share state under
`.omc/maestro/`.

## 1. Worker contracts (`maestro brief`) — anti-hallucination at dispatch

The single highest-leverage fix for cheap-model hallucination is to never hand a worker
a vague instruction. `brief` emits a contract with:
- **Allowed-files scope** — fail-closed; anything outside → BLOCKED.
- **Testable acceptance criteria** — the worker knows exactly what "done" is judged against.
- **Six hard rules** — ground-before-writing, evidence-not-claims, BLOCKED-instead-of-guess,
  run-the-gate, stay-in-scope, no-speculative-extras.
- **Injected lessons** — relevant past-mistake rules pulled from memory automatically.
- **Structured return shape** — `{status, filesTouched, commandsRun, gate, summary, need}`.

Opus then applies the **inferential gate**: reject any reply that omits evidence or cites a
path that doesn't exist, and re-dispatch naming the specific gap. "BLOCKED" is explicitly a
*valid, encouraged* answer — abstaining beats fabricating.

## 2. Memory (`maestro lessons` / `maestro facts`) — two stores, two purposes

Maestro keeps **two distinct memories** under `.omc/maestro/` so the harness never confuses
"past failure mode" with "durable repo fact".

### 2a. Lessons — episodic (failures & rules)

A small episodic store of failures so the harness never dies twice in the same spot.

| Op | Use |
|----|-----|
| `lessons relevant <LANE>` | pull top lessons for this lane (+ANY) BEFORE dispatch; auto-injected by `brief` |
| `lessons add --lane L --rule "..." --why "..."` | record a durable lesson after a real failure |
| `lessons list` / `lessons clear` | inspect / reset |

Bounding (keeps it high-signal, avoids bloat):
- Duplicate rule (same lane + text) **bumps a hit counter** instead of duplicating.
- Cap 50; lowest-hit oldest evicted.
- **Write only**: gate tripped, retry ≥2, or avoidable BLOCKED. **Skip**: infra flakes,
  restatements of existing context, anything with secrets/PII.
- Retrieval bumps hit counts, so genuinely useful lessons rise and survive eviction.

### 2b. Facts — semantic (durable repo knowledge)

A separate store for repo truths that should survive across sessions: architecture,
conventions, invariants, version-pinned APIs. **Distinct from `lessons`** — facts are not
failures; they're "always true here."

| Op | Use |
|----|-----|
| `facts add --key "k" --value "v" [--where "path" --stack S]` | record a durable repo fact (file/line anchor + optional stack tag) |
| `facts list` | inspect all facts |
| `facts relevant <KEY>` | pull facts matching a key before planning (auto-injected) |
| `facts clear` | reset |

Facts are read by `brief` / `route` the same way lessons are, so workers dispatch with the
repo's ground truth already in context — no re-deriving "which test runner is canonical"
or "what the auth middleware signature is" every session.

## 3. Self-eval (`maestro eval`) — harness coverage signals

Append-only telemetry (`eval.jsonl`), one record per lane attempt, aggregated by `eval report`.

Recorded fields: `lane, outcome (pass|fail|blocked), retries, gate (pass|fail), sig (error signature), tier, note`.

Report produces, per lane:
- **failureRate** = (fail+blocked)/runs → high ⇒ gate through PLAN/INTERVIEW first.
- **avgRetriesToGreen** → high ⇒ first brief under-specified; add criteria + scope.
- **gateTripRate** → **0 over many runs is an alarm**, not a trophy: either genuine quality
  or the sensor never actually ran (Böckeler's "sensors never fired" question).
- **trend** → recent (last 7 days) vs previous 7-day failure rate, so the commander can see
  drift before it becomes a hard signal.
- **recurringErrorSignatures** → errors clustered by a **normalized signature** (stripped
  paths, line numbers, hex addresses; ≥2× becomes a prompt to write a lesson).
- **selfTuningHints** → the above turned into concrete next actions Opus applies.

### 3a. `eval stuck --lane L [--window N]` — 3-layer stagnation verdict

When a loop is burning iterations without forward progress, `eval stuck` returns a layered
verdict (CONTINUE / ESCALATE) instead of letting the harness spin:
- **layer 1 (runaway):** are we making forward progress at all? same error again?
- **layer 2 (stuck):** are retries to green above the lane's historic norm?
- **layer 3 (false progress):** are gates passing but the actual artifact still wrong?

Use before deciding "spin one more retry" — the verdict names the layer that fired and
forces the commander to argue for the next attempt instead of defaulting to it.

This is the loop that lets the skill "tự tinh chỉnh": measure → hint → add lesson / tighten
contract / add gate → next run improves.

## 4. Commander reliability (PLAN lane)

Plans cause downstream hallucination when steps are goals, not verifiable units.
- Each task = "produce file Y passing test/criteria Z", never "implement X".
- Every step needs a falsification test; if none exists, the step is under-determined → re-scope.
- After Opus plans, a **Sonnet critic** (different model) hunts the 3 cheapest ways the plan
  yields the wrong artifact — cross-model review beats same-model self-review.
- Right-size handoffs: one cohesive scoped unit per dispatch.

## How it all chains in one dispatch

```
route <req>                       # pick lane
lessons relevant <LANE>           # recall past mistakes
brief --lane --task --files --accept   # contract (+lessons injected)  -> hand to Sonnet/Haiku
  worker executes, returns structured evidence
sensors --run                     # computational gate (deterministic)
  Opus reads returned context     # inferential gate
eval record --lane --outcome --gate --sig   # telemetry
  (on failure) lessons add        # so it never repeats
eval report                       # periodic self-tuning review
```

Cheap lanes (Sonnet/Haiku) do all execution; Opus only routes, contracts, gates, and
records. The deterministic CLI carries the state so oversight stays cheap.

---

## 5. Learning System Taxonomy — Formal behavioral learning vs Behavioral

| Technique | Category | GPU? | Implementable in Maestro? |
|-----------|----------|------|---------------------------|
| **Thompson Sampling (real RL) MAB (real RL)** | real RL (bandit) | No | ✅ Now |
| **Q-Learning (real RL) (table-based)** | real RL (value-based) | No | ✅ Needs training data |
| **GRPO (real RL) / DPO** | real RL (policy gradient) | Yes | ❌ Needs GPU cluster |
| Reflexion | Behavioral — verbal self-correction | No | ✅ Now |
| Voyager Skill Library | Behavioral — retrieval + composition | No | ✅ Week 2 |
| 3-Tier Memory | Cognitive architecture | No | ✅ Week 2 |
| SEC (real RL) Curriculum | Behavioral — bandit task selection | No | ✅ Week 4 |
| RLAIF Judge | Behavioral — LLM-as-judge | No | ✅ Week 3 |
| DSPy Prompt Optimization | Programmatic optimization | No | ✅ Monthly |

### 5a. Thompson Sampling — Multi-Armed Bandit (real RL)

Each model (haiku/sonnet/opus) is a bandit "arm." After each task, update Beta posterior.
Next selection samples from posterior to choose model. Bayesian update with `Beta(α, β)`.

### 5b. Q-Learning for Agent Routing (real RL)

Q-table maps (state, action) → expected reward. Updated via Bellman equation:
```
Q[s][a] = Q[s][a] + α * (reward + γ * max(Q[nextState]) - Q[s][a])
```
ε-greedy: 90% exploit (best action), 10% explore (random).

### Sources

- Reflexion: `arxiv.org/abs/2303.11366` (Noah Shinn, NeurIPS 2023)
- Voyager: `arxiv.org/abs//2305.16291` (Wang et al., NVIDIA 2023)
- Generative Agents: `arxiv.org/abs/2304.03442` (Park et al., Stanford 2023)
- Thompson Sampling: `doi.org/10.1093/biomet/25.3-4.285` (Thompson, 1933)
- Q-Learning: `doi.org/10.1007/BF00992698` (Watkins, 1992)
- DSPy: `arxiv.org/abs/2310.03714` (Khattab et al., Stanford 2023)
