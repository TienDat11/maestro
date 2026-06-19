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

## 2. Memory (`maestro lessons`) — retrieval-before-action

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

## 3. Self-eval (`maestro eval`) — harness coverage signals

Append-only telemetry (`eval.jsonl`), one record per lane attempt, aggregated by `eval report`.

Recorded fields: `lane, outcome (pass|fail|blocked), retries, gate (pass|fail), sig (error signature), tier, note`.

Report produces, per lane:
- **failureRate** = (fail+blocked)/runs → high ⇒ gate through PLAN/INTERVIEW first.
- **avgRetriesToGreen** → high ⇒ first brief under-specified; add criteria + scope.
- **gateTripRate** → **0 over many runs is an alarm**, not a trophy: either genuine quality
  or the sensor never actually ran (Böckeler's "sensors never fired" question).
- **recurringErrorSignatures** (≥2×) → prompt to write a lesson.
- **selfTuningHints** → the above turned into concrete next actions Opus applies.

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
