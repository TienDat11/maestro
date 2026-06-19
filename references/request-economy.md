# Maestro Request Economy — per-request billing model

**Billing reality (this user):** charged PER REQUEST, not per token. A 1M-token Opus
request costs exactly the same as a 100k-token one. So the scarce, expensive resource is
the **count of commander (Opus) requests** — not tokens. Cheap-tier (Sonnet/Haiku)
requests are abundant.

This inverts the usual cost advice. The two rules:

## Rule 1 — Minimize the COUNT of Opus requests

- **Batch decisions.** Never spend one Opus request per worker, per step, or per file. Collect
  all of it and decide once. A FEATURE flow should cost ~3 Opus requests total, not one per task.
- **Map-reduce.** Fan out cheap workers in parallel (DISCOVERY, EXECUTE), then do ONE Opus
  request that reads ALL their outputs at once (SYNTHESIS, REVIEW_CODE). The aggregation is the
  only paid step.
- **No tiny round-trips.** A 3-line "looks good?" Opus check is a wasted request. Fold review
  into the next substantive aggregation, or let a deterministic gate (`sensors --run`) decide.
- **Bound loops.** REVIEW_PLAN ≤2 rounds, REVIEW_CODE ≤2, FIX ≤3-then-escalate. An unbounded
  loop is an unbounded request bill.
- **Push execution down.** Delegating to a Sonnet worker ADDS a worker request but REMOVES an
  Opus request (the commander doesn't do the work). Since only Opus requests are scarce, this is
  always a win — delegate everything that isn't commander judgment.

## Rule 2 — Maximize context PER Opus request

Tokens inside a request are free, and more context = better judgment. So when Opus does spend
a request, make it count:

- **Pack whole files, not snippets.** Don't make Opus ask for "the rest of the file" next turn —
  that's a second request. Put the full file(s) in the first one.
- **Pack ALL worker outputs at once.** REVIEW_CODE reads every parallel diff + every gate output
  in a single request, not one diff per request.
- **Pack the full failure context.** For a review or go/no-go: full diff + full test output +
  full logs + the plan + the relevant source, all in one prompt.
- **Front-load discovery.** Have cheap workers gather everything (files, call graphs, configs,
  test inventory) so the one Opus synthesis request has the complete picture and needs no follow-up.

### The caveat — context rot

Fat context helps judgment but extremely long contexts can bury the key fact ("lost in the
middle"). Mitigate by **structuring** the packed context: put the question/decision at the top,
then the evidence in labeled sections, then a short "what to decide" at the bottom. Workers
return *structured* packs (not raw dumps) precisely so the Opus aggregation stays navigable.

## What this changes vs the old cost-policy

The old policy ("Opus does as little as possible") still holds for *who does the work* —
execution stays on Sonnet/Haiku. What changes is the **shape of Opus's involvement**:

| Old framing (per-token) | New framing (per-request) |
|--------------------------|---------------------------|
| keep Opus prompts small | make Opus prompts FAT — pack everything |
| minimize Opus tokens | minimize Opus REQUEST COUNT |
| many small cheap reviews | few big batched reviews |
| trim context to save cost | front-load context to avoid a follow-up request |

Same north star (Opus commands, cheap tiers execute), opposite micro-optimization.

## The budget, by complexity (from `maestro route`)

| Complexity | opusBudget | Shape |
|------------|-----------|-------|
| TRIVIAL | 0 | Haiku/direct; Opus never enters |
| STANDARD | 1 | worker does the unit; ONE fat Opus review at the end |
| COMPLEX | 3 | PLAN (1) + optional steer (1) + map-reduce aggregation (1) |

If you exceed the budget, you're leaking requests — stop and batch.

## Self-check (the commander runs this)

- [ ] Did I make any Opus request that only looked at ONE worker's output? → should have batched.
- [ ] Did I ask a worker for context Opus could have been handed up-front? → wasted round-trip.
- [ ] Is any review loop unbounded? → cap it.
- [ ] Did I spend an Opus request on something a deterministic gate could decide? → use `sensors`.
- [ ] Is my Opus request packed with FULL context (files+logs+all outputs), or thin? → fatten it.
