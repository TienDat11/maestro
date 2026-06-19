# Maestro Flows — named multi-node playbooks

A **flow** is the end-to-end recipe for a class of work. A **node** is one step.
The commander (Opus) only occupies nodes marked `tier: opus`; everything else runs on
Sonnet/Haiku. The count of opus-nodes = the **per-flow Opus request budget** — and since
billing is per-request, that number is the real cost of the flow.

Get any flow from the CLI: `maestro flow <NAME>` (or `flow list`). Get a node's
best-in-world prompt: `maestro node <NODE>`.

## How to pick a flow

`maestro route "<request>"` suggests one via `suggestedFlow`. The mapping:

| Signal in the request | Flow | Opus requests |
|-----------------------|------|---------------|
| new feature / non-trivial change | **FEATURE** | 3 |
| reported bug, have a symptom | **BUGFIX** | 1 |
| restructure, behavior unchanged | **REFACTOR** | 2 |
| ship verified code | **DEPLOY** | 1 (go/no-go) |
| prod is down NOW | **HOTFIX** | 1 (go/no-go) |
| investigate / compare / report | **RESEARCH_ONLY** | 1 |
| new ask arrived mid-flow | **INSERT** | 1 (triage) |
| typo/rename/one-liner | (none — just do it) | 0 |

## FEATURE (the heaviest flow)

The full path you described: discovery → synthesis → plan → review-plan (loop) →
execute → review-code (loop, with error-learning) → write-tests → test → debug → fix.

```
DISCOVERY    sonnet  parallel   → fan out N workers to map the area (structured findings packs)
SYNTHESIS    OPUS    1 request  → MAP-REDUCE: read ALL packs at once, write problem+constraints+approach
PLAN         OPUS    (same req) → author the task list; each task verifiable + falsification test
REVIEW_PLAN  OPUS    loop ≤2    → read a Sonnet critic's findings, accept/revise
EXECUTE      sonnet  parallel   → workers implement plan tasks under brief contracts
REVIEW_CODE  OPUS    loop ≤2    → MAP-REDUCE: read ALL diffs at once; reject→record lesson (error-learning)
WRITE_TESTS  sonnet  parallel   → tests that prove acceptance criteria (red-before-green)
TEST         sonnet             → run the gate; deterministic
DEBUG        sonnet             → only if TEST fails: diagnosis only, hands off to FIX
FIX          sonnet  loop ≤3    → apply diagnosed fix; after 3 strikes escalate ONE Opus arch question
```

Opus budget = 3 paid requests: SYNTHESIS+PLAN are authored in **one** fat request (4 opus-nodes,
3 requests), then REVIEW_PLAN, then REVIEW_CODE. The two review loops are bounded to 2 rounds so
they can't burn unlimited requests. FIX's 3-strike rule may add **one contingency** Opus request
(an architecture question) only if a fix fails 3× — budgeted as contingency, not baseline.

**Error-learning:** every REVIEW_CODE rejection emits a lesson signature
(`maestro lessons add`) so the next EXECUTE wave doesn't repeat it.

## BUGFIX

```
REPRODUCE    sonnet          → a failing command/test that reproduces the bug narrowly
DEBUG        sonnet          → root cause + exact fix location (diagnosis only)
FIX          sonnet  loop ≤3 → apply the fix; repro must go green
REVIEW_CODE  OPUS    1 req   → ONE fat request: full diff + repro before/after + test output
```

## REFACTOR

```
CHARACTERIZE sonnet          → ensure a green test net pins CURRENT behavior first
PLAN         OPUS    1 req   → ordered, individually-safe steps
SIMPLIFY     sonnet  loop    → apply step-by-step, tests green after each
REVIEW_CODE  OPUS    1 req   → behavior identical, structure improved, no scope creep
```

## DEPLOY

```
PREFLIGHT  haiku   → CI green, version bumped, changelog, registry reachable
GO_NOGO    OPUS    → ONE request reads ALL preflight evidence + diff + blast radius → ship decision
RELEASE    haiku   → tag, publish, release
POSTCHECK  sonnet  → smoke test the deployed artifact
```

## HOTFIX (urgent prod)

```
REPRODUCE  sonnet          → minimal repro of the prod symptom
FIX        sonnet  loop ≤2 → smallest change that fixes it, no cleanup
GO_NOGO    OPUS    1 req   → diff + repro proof + blast radius → ship; the one safety gate kept under urgency
```

## RESEARCH_ONLY

```
DISCOVERY  sonnet  parallel → fan out across sources/angles
SYNTHESIS  OPUS    1 req    → MAP-REDUCE: read all packs, write the cited report
```

## INSERT (new request mid-flow)

```
TRIAGE  OPUS  1 req → reads new ask + current flow state + open stories; classifies:
                       FOLD (into current plan) | QUEUE (next flow) | PREEMPT (urgent)
```

Before PREEMPT, persist the active flow with `maestro state set` so it resumes cleanly —
never silently drop the in-flight flow.

## Driving a flow (the loop the commander runs)

1. `maestro route "<request>"` → note `complexity`, `opusBudget`, `suggestedFlow`.
2. `maestro flow <NAME>` → the node list.
3. For each node:
   - `tier: opus` → the commander does it directly, packing MAXIMUM context into ONE request.
   - else → `maestro node <NODE>` to get the worker prompt; dispatch to that tier (Sonnet/Haiku).
4. Honor loop `exitWhen` bounds — don't loop past them (it burns Opus requests).
5. `maestro eval record` after each node; `maestro lessons add` on any rejection.
6. Gate every node before advancing (`sensors --run` / `story verify`).

The golden rule: **the number of Opus requests should equal the flow's opusRequestBudget.**
If you find yourself making a 4th Opus request on a FEATURE, you're leaking — batch it back in.

## `maestro drive` — stateful flow runner with checkpoints

Driving a flow by hand means tracking which node you're on across many turns. If the session
dies mid-flow (quota exhausted, crash, context compaction), that position is lost and the
commander re-derives it — wrongly. `maestro drive` removes that risk: it persists a **run-card
checkpoint** to `.omc/maestro/state.json` (`__drive`) after every node transition, so resuming
is exact, not reconstructed.

```
maestro drive start <FLOW>          # begin; cursor at node 1, checkpoint written
maestro drive status                # the run-card: checklist + the EXACT next action
maestro drive resume                # alias for status — use after a quota death / new session
maestro drive done --evidence "..." # mark current node done (+1 opusSpent if it was an opus node), advance
maestro drive block --need "..."    # mark current node blocked on a named dependency
maestro drive goto <n>              # jump the cursor (re-run a node, or skip after manual work)
maestro drive abort                 # clear the checkpoint when the flow is finished/abandoned
```

The run-card every command prints includes:
- **checklist** — every node with `[x]` done / `[>]` active / `[!]` blocked / `[ ]` pending, and
  a `<- HERE` marker on the cursor.
- **nextAction** — the literal next move: for an opus node "YOU run it, pack MAX context into ONE
  request"; for a worker node "get the prompt with `maestro node <X>`, dispatch to <tier>".
- **opusRequestsSpent / opusRequestBudget** — live request-economy meter. If spent approaches
  budget before the flow is done, you're leaking requests.
- **history** — every node's evidence/blocked-reason, timestamped.

**Why this matches the quota-death requirement:** the checkpoint is written *before* the model
acts on the next node, so whatever interrupts the session (rate-limit 429, crash, `/clear`), the
next `maestro drive resume` reproduces the exact position, the spent-budget, and the next action.
No work is lost and the commander never re-does a completed node. This is the harness carrying the
state, not the model's memory — the same doctrine as the rest of maestro.
