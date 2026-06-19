---
name: maestro
description: Opus-commander harness that routes any task into OMC skill lanes, keeping Sonnet/Haiku as the execution tiers and Opus as control + reviewer only. Use for AI engineering, software engineering, research, QA, debugging, and release work across any repo.
triggers:
  - maestro
  - harness
  - orchestrate this
  - run the full flow
  - commander mode
  - route this task
---

# Maestro — the OMC Harness Commander

Maestro is a **global, reusable harness** that wraps every OMC skill into a coherent
guides-and-sensors system. It exists to get the highest-quality result while spending the
fewest **commander (Opus) requests** — by keeping **Opus as commander only** (route, plan,
gate, review) and pushing **all execution down to Sonnet and Haiku**.

> Mental model (harness engineering): the LLM only generates text. Everything that
> makes it reliable — deterministic gates, routing, state, model tiering — lives in
> the harness *around* the model. Maestro is that harness for OMC.

## Billing model — per REQUEST, not per token

This harness assumes **per-request billing**: a 1M-token Opus request costs the same as a
100k-token one. So the scarce resource is the **number of Opus requests**, not tokens. Two
consequences drive everything below (full detail in `references/request-economy.md`):

1. **Minimize the count of Opus requests** — batch decisions, map-reduce (fan out cheap
   workers → ONE Opus aggregation), bound every loop, push all execution to cheap tiers.
2. **Maximize context per Opus request** — when Opus does spend a request, pack it FAT: whole
   files, full logs, ALL worker outputs at once. More context = better judgment, and it avoids a
   follow-up request. (Structure the pack so the key decision doesn't get lost in the middle.)

This inverts per-token intuition: make Opus prompts *fat*, not small; make them *few*, not cheap.

## Core doctrine — the harness carries the intelligence, not the model

Maestro is built so that **the smarts live in the harness, not the model in the chair**. The
deterministic CLI (routing, complexity sizing, sensors, story gates, eval, audit, lessons) plus
the rich per-node prompt templates encode *how a senior engineer thinks* — so a smaller model
(DeepSeek, a local 70B, a future cheap tier) driving maestro should still complete ~95% of work
at Opus-level quality, because it is following a 30-year-engineer's playbook with deterministic
guardrails catching its mistakes. When Opus *is* in the chair, the same structure lets it spend
its expensive reasoning only where judgment is irreplaceable (SYNTHESIS, PLAN, REVIEW_CODE,
GO_NOGO) and delegate the rest.

Test of every maestro upgrade: *would this still produce a correct result if the model were
half as smart?* If the answer depends on the model being brilliant, encode it into a node prompt,
a gate, or a CLI check instead.

### What OMC contributes vs what Osmani's skills contribute (both fused into maestro)

| Capability | From OMC | From Osmani's skills | Maestro fuses |
|------------|----------|----------------------|---------------|
| Model tiering / cheap-executor delegation | ✅ core | — | tier per node + per-request economy |
| Persistent loops, self-eval, lessons memory, entropy audit | ✅ (ralph/eval) | — | `eval`/`lessons`/`audit` CLI |
| Verifiable work units w/ executable gate | ✅ (repository-harness) | partial | `story verifyCommand` |
| 5-axis code-review rubric + severity tags | — | ✅ | REVIEW_CODE node |
| Test-state-not-interactions, Beyonce rule, prove-it | partial | ✅ | WRITE_TESTS / FIX nodes |
| Confidence-gated interview (95%, one-Q-at-a-time + guess) | — | ✅ | INTERVIEW node |
| STRIDE / SSRF / secret-scan release gate | — | ✅ | PREFLIGHT node |
| Rollout thresholds + rollback plan | — | ✅ | POSTCHECK / RELEASE nodes |
| Chesterton's Fence + 5-principle simplify | — | ✅ | CHARACTERIZE / SIMPLIFY nodes |
| Untrusted-error-output + surface-confusion rules | partial | ✅ | worker contract (`brief`) |
| STACK-DETECTED + UNVERIFIED grounding, "Not Doing" list | — | ✅ | DISCOVERY / PLAN nodes |

OMC gives maestro the **orchestration spine** (tiering, loops, memory, eval). Osmani's skills give
it the **craftsmanship content** (review rubrics, test discipline, security/release gates,
interview technique). Maestro is the fusion: OMC's machine running Osmani's playbook, deterministic
enough that a cheap model executes it like a senior one.

## The single rule of cost discipline

**Opus never bulk-writes code, runs tests, or does mechanical work.** Opus:
1. Classifies the request into a lane (with help from the deterministic `route` CLI).
2. Dispatches the lane to a Sonnet or Haiku agent / skill.
3. **Reads the context the worker returns** and reviews it against the lane's gate.
4. Decides: accept → next lane, or reject → send back with specific feedback.

This is "cheap oversight": Opus reasons over a *summary of work already done* instead of
redoing it. Anti-hallucination comes from the gate, not from Opus re-executing.

See `references/cost-policy.md` for the full tier policy and `references/harness-principles.md`
for the engineering rationale.

## Deterministic core (call the script, don't guess)

A zero-dependency Node CLI provides reproducible routing, sensors, memory, and
self-eval so the commander doesn't hallucinate lanes or test commands. Path:
`${CLAUDE_CONFIG_DIR:-~/.claude}/skills/maestro/scripts/maestro.mjs`

```
node maestro.mjs route "<request>"                 # -> lane, complexity, opusBudget, suggested flow (JSON)
node maestro.mjs flow <name|list>                  # named multi-node playbook + Opus request budget
node maestro.mjs node <NAME|list>                  # best-in-world prompt template for one node
node maestro.mjs brief --lane L --task "..." --files "..." --accept "..."   # anti-hallucination worker contract
node maestro.mjs lessons relevant <LANE>           # retrieve past-mistake rules BEFORE dispatch
node maestro.mjs lessons add --lane L --rule "..." --why "..." [--trigger "when"]   # remember a failure so it never repeats
node maestro.mjs sensors --run                     # run build/test/lint gates; PASS/FAIL + log tail
node maestro.mjs eval record --lane L --outcome pass|fail|blocked --retries N --gate pass|fail --sig "..."
node maestro.mjs eval report                        # per-lane failure rate, retries-to-green, recurring errors, tuning hints
node maestro.mjs story add --id US-1 --lane normal --accept "..." --verify "<shell cmd>" --predicted "..."
node maestro.mjs story verify US-1                  # run the story's executable acceptance gate (pass/fail)
node maestro.mjs story close US-1 --actual "..."    # pre-close gate: WARN if unverified or prediction has no actual
node maestro.mjs audit                              # entropy/drift score (0-100) over story state
node maestro.mjs state set activeLane '"BUILD"'     # persist run-state under .omc/maestro/
```

Mandatory rhythm for a non-trivial task:
1. `route` at the start.
2. `lessons relevant <LANE>` + `brief` to build the worker's dispatch (retrieval-before-action).
3. `sensors --run` before trusting any build/QA claim.
4. `eval record` after each lane attempt so the harness learns about itself.

## Flows — named multi-node playbooks (pick the right path for the job)

Not every task is the same shape. Maestro ships end-to-end **flows**; `maestro route` picks
one via `suggestedFlow`, and `maestro flow <NAME>` prints its nodes. Each flow declares an
**Opus request budget** = the number of `tier: opus` nodes (the real per-request cost).

| Flow | When | Opus reqs |
|------|------|-----------|
| **FEATURE** | new feature / non-trivial change | 3 |
| **BUGFIX** | reported bug, have a symptom | 1 |
| **REFACTOR** | restructure, behavior unchanged | 2 |
| **DEPLOY** | ship verified code | 1 (go/no-go) |
| **HOTFIX** | prod down NOW | 1 (go/no-go) |
| **RESEARCH_ONLY** | investigate / report, no code | 1 |
| **INSERT** | new request arrives mid-flow | 1 (triage) |
| TRIVIAL | typo/rename/one-liner | 0 — just do it |

FEATURE is the full path: **DISCOVERY → SYNTHESIS → PLAN → REVIEW_PLAN(loop≤2) → EXECUTE →
REVIEW_CODE(loop≤2, error-learning) → WRITE_TESTS → TEST → DEBUG → FIX(loop≤3)**. Cheap workers
fan out on DISCOVERY/EXECUTE/WRITE_TESTS; Opus only occupies SYNTHESIS+PLAN (one packed request),
REVIEW_PLAN, and REVIEW_CODE. Full node tables: `references/flows.md`.

**Driving a flow:** `route` → `flow <NAME>` → for each node, if `tier:opus` the commander does
it (pack max context into ONE request), else `maestro node <NODE>` gives the worker prompt to
dispatch to Sonnet/Haiku. Honor each loop's `exitWhen` bound — overrunning it leaks Opus requests.

**`maestro drive` — stateful runner with crash/quota-safe checkpoints.** Rather than tracking
flow position in your head (which is lost the moment a session dies on a quota error mid-flow),
`drive` persists a checkpoint to `.omc/maestro/state.json` after EVERY node transition. If the
session is killed at node 4 of 10, the next session runs `maestro drive resume` and gets back the
exact checklist, cursor, Opus-requests-spent, and the precise next action — nothing is lost.

```
node maestro.mjs drive start FEATURE         # begin; emits a run-card: checklist + next action
node maestro.mjs drive status                # the run-card again (alias: resume) — survives a crash
node maestro.mjs drive done --evidence "..."  # mark current node done, advance cursor, checkpoint
node maestro.mjs drive block --need "..."      # mark current node blocked + record what's needed
node maestro.mjs drive goto 3                 # jump cursor to node 3 (re-do / skip)
node maestro.mjs drive abort                   # clear the active flow + its checkpoint
```

The run-card shows a live checklist (`[x]` done · `[>]` active · `[!]` blocked · `[ ]` pending
with a `<- HERE` marker), `progress`, the `opusRequestBudget` vs `opusRequestsSpent` (so you can
see if a loop is leaking requests), and a `nextAction` string telling you exactly whether to run
the node yourself (opus) or dispatch `maestro node <X>` to a worker. This is the recommended way
to drive any multi-node flow: **the checkpoint is the resume contract — never track flow position
from memory, since the harness must survive a mid-flow quota death and pick up without losing a step.**

## Nodes — best-in-world prompt per step

`maestro node <NAME>` emits a rich, role-specific prompt engineered to extract maximum LLM
intelligence: explicit role, grounding mandate, structured I/O, evidence rules, anti-pattern
guards. Worker nodes (DISCOVERY, EXECUTE, WRITE_TESTS, DEBUG, FIX, TEST) are dispatched to
Sonnet/Haiku; commander nodes (SYNTHESIS, PLAN, REVIEW_PLAN, REVIEW_CODE, GO_NOGO, TRIAGE) are
what Opus runs — each written to consume a FAT single request. Because tokens are free per
request, these prompts are deliberately rich, not terse.

## How to pick a flow at the right moment

- **Cold new requirement** → FEATURE (full discovery-first path). Don't skip DISCOVERY/PLAN on
  anything COMPLEX — an unplanned high-risk edit is the most expensive mistake.
- **"It's broken"** with a symptom → BUGFIX. Reproduce before touching code.
- **"Make it cleaner"** → REFACTOR — but CHARACTERIZE first (behavior net) or you can't prove
  behavior is unchanged.
- **"Ship it"** → DEPLOY; production always hits GO_NOGO with explicit confirmation.
- **"Prod is down"** → HOTFIX — minimal diff, keep only the GO_NOGO safety gate.
- **A new ask lands while you're mid-flow** → INSERT/TRIAGE: FOLD, QUEUE, or PREEMPT — and
  persist the active flow with `state set` before preempting so nothing is lost.

## The lanes (skill ↔ tier ↔ gate)

| Lane | OMC skill | Exec tier | Loop | Commander gate |
|------|-----------|-----------|------|----------------|
| INTERVIEW | `/oh-my-claudecode:deep-interview` | sonnet | no | spec ambiguity resolved |
| GOAL | `/oh-my-claudecode:ultragoal` | sonnet | yes | each goal verified |
| INTERVIEW (node) | — confidence-gated Q&A | sonnet | no | goal restated at ~95% confidence |
| PLAN | `/oh-my-claudecode:ralplan` | **opus authors** | no | Critic approval |
| RESEARCH | `/oh-my-claudecode:sciomc` | sonnet | yes | evidence per finding |
| BUILD | `/oh-my-claudecode:ultrawork` | sonnet | no | gates green |
| BUILD_PERSIST | `/oh-my-claudecode:ralph` | sonnet | yes | fresh reviewer + deslop |
| BUILD_AUTO | `/oh-my-claudecode:autopilot` | sonnet | yes | multi-perspective validate |
| QA | `/oh-my-claudecode:ultraqa` | sonnet | yes | all checks pass |
| VERIFY | `/oh-my-claudecode:verify` | sonnet | no | evidence collected |
| DEBUG | `/oh-my-claudecode:debug` | sonnet | no | root cause identified → **hands off to FIX** |
| FIX | `/oh-my-claudecode:ultrawork` | sonnet | yes (gate) | fix applied, gate green |
| RELEASE | `/oh-my-claudecode:release` | haiku | no | CI + registry green |
| MECHANICAL | direct edit (no skill) | haiku | no | sensors pass |

Full per-lane detail (inputs, outputs, state files, sub-agent spawning) is in
`references/lanes.md`.

## Standard flow (what the commander does)

```dot
digraph maestro {
  "User request" -> "route CLI -> lane";
  "route CLI -> lane" -> "Vague / risky?";
  "Vague / risky?" -> "INTERVIEW or PLAN" [label="yes"];
  "Vague / risky?" -> "Dispatch lane to Sonnet/Haiku" [label="no"];
  "INTERVIEW or PLAN" -> "Opus reviews plan, gates";
  "Opus reviews plan, gates" -> "Dispatch lane to Sonnet/Haiku";
  "Dispatch lane to Sonnet/Haiku" -> "Worker returns context";
  "Worker returns context" -> "sensors --run (computational gate)";
  "sensors --run (computational gate)" -> "Opus reads context + gate (inferential)";
  "Opus reads context + gate (inferential)" -> "Pass?";
  "Pass?" -> "Next lane in chain" [label="yes"];
  "Pass?" -> "Re-dispatch with specific feedback" [label="no"];
  "Re-dispatch with specific feedback" -> "Worker returns context";
}
```

Two-layer verification on every lane:
- **Computational** (cheap, deterministic): `sensors --run` — tests/lint/typecheck/build.
- **Inferential** (Opus reads returned context): does the work match the spec? Is the
  evidence real (files exist, tests actually ran), not claimed?

## Story packets — verifiable work units (ported from repository-harness)

The strongest anti-hallucination unit isn't a task description, it's a task with an
**executable acceptance gate**. A *story* is what Opus assigns and a cheap worker closes:

```
maestro story add --id US-1 --lane normal --contract "<behavior>" --accept "<criteria>" --verify "<shell cmd>" --predicted "<expected impact>"
maestro story verify US-1            # runs verify cmd; records pass/fail + timestamp; exits 1 on fail
maestro story close US-1 --actual "<measured>"   # pre-close gate
```

- **`verifyCommand`** is a shell command that proves the story is done (e.g. the exact pytest
  selection). "Done" is the command exiting 0 — not the worker's word. A worker may not mark a
  story closed until `story verify` passes.
- **Pre-close gate** (`story close`): WARN (advisory, non-blocking) if verify never passed, or if
  a `--predicted` was set but no `--actual` recorded. The commander reads the WARN and decides.
- **Calibration loop**: `--predicted` at add vs `--actual` at close lets Opus see where its
  estimates drift — the predicted-vs-actual feedback that lets the harness learn from itself.
- **Lanes** mirror risk: `tiny` (trivial, skip ceremony), `normal`, `high-risk` (needs a plan +
  human go/no-go before implementation).

## Audit — drift/entropy score at session boundaries

`maestro audit` scans story state and returns a single 0-100 entropy score:
unverified-implemented stories (×5), open predictions with no actual (×2), stale >30d stories (×3),
stories missing acceptance criteria (×4). Bands: 0 perfect · 1-25 healthy · 26-50 attention ·
51-100 action-required. Run it before opening new work — a rising score means verification or
calibration debt is accumulating and the workflow is drifting.

## Anti-hallucination checklist (the commander enforces)

- [ ] Worker was dispatched with a `brief` contract (allowed-files scope + acceptance criteria + lessons).
- [ ] Worker returned concrete evidence (paths, command output) — not prose claims.
- [ ] Worker used the structured return shape; a reply missing evidence or referencing a
      non-existent path is rejected and re-dispatched.
- [ ] `sensors --run` is PASS, or failures were fixed and re-run.
- [ ] Author and review are separate passes (writer never self-approves).
- [ ] For risky/destructive actions, confirmed before executing.
- [ ] Root cause fixed, not symptom (DEBUG lane) — after 3 failed fixes, question the architecture.

## Worker contracts (stop cheap models from hallucinating)

Every Sonnet/Haiku dispatch goes out as a **contract**, not a vague instruction. Generate it
with `maestro brief --lane L --task "..." --files "..." --accept "..."`. The contract hard-codes
six rules that close the common cheap-model failure modes:

1. **Ground before writing** — read referenced files first; never invent APIs/paths/flags.
2. **Evidence, not claims** — return file paths touched + verbatim command output.
3. **BLOCKED instead of guess** — `{"status":"BLOCKED","need":"..."}` is a *valid, encouraged*
   answer when a fact is missing. Abstaining beats fabricating.
4. **Run the gate** — paste `sensors --run` PASS/FAIL tail before claiming done.
5. **Stay in scope** — only the allowed files; anything more → BLOCKED.
6. **No speculative extras** — nothing beyond the acceptance criteria.

The worker must answer in the structured return shape (status / filesTouched / commandsRun /
gate / summary / need). **Opus rejects any reply that omits evidence or cites a path that
doesn't exist**, and re-dispatches with the specific gap named. This is the inferential gate.

## Memory — never repeat a past mistake (retrieval-before-action)

Cheap models repeat known failures unless reminded. Maestro keeps a small, high-signal
lessons store at `.omc/maestro/lessons.json`.

- **Before** dispatching a lane, the commander runs `maestro lessons relevant <LANE>` and the
  matching rules are injected into the `brief` automatically.
- **After** a failure (gate tripped, retry ≥2, or worker returned BLOCKED on something
  avoidable), record it: `maestro lessons add --lane L --rule "<do this>" --why "<incident>"`.
- The store self-bounds: duplicates bump a hit counter instead of duplicating; cap 50,
  lowest-hit oldest evicted. **Write only durable lessons** — skip one-off infra flakes,
  restatements of existing context, or anything containing secrets.

## Self-eval — the harness measures itself and tunes

A harness without eval dies silently in one failure mode. After each lane attempt, record:
`maestro eval record --lane L --outcome pass|fail|blocked --retries N --gate pass|fail --sig "<normalized error>"`.

`maestro eval report` then gives the harness-coverage signals:
- **per-lane failure rate** — which lanes need a PLAN gate before dispatch.
- **avg retries-to-green** — high means the first brief was under-specified (add criteria/scope).
- **gate-trip rate** — and the alarm: *if a lane's sensors NEVER trip over many runs, that's
  either genuine quality or inadequate detection* — verify the sensor actually runs.
- **recurring error signatures** — any error seen ≥2× becomes a prompt to write a lesson.

The `selfTuningHints` array turns these into concrete next actions the commander applies,
so the workflow adapts instead of dying in the same spot repeatedly.

## Commander reliability — plans that don't induce downstream hallucination

When authoring in the PLAN lane, Opus must:
- **Decompose into verifiable units, not goals.** Each task = "produce file Y passing test/criteria Z",
  never "implement X". If a step has no falsification test, it's under-determined — re-scope it.
- **Run a critic pass with a *different* model.** After Opus plans, dispatch a **Sonnet** critic:
  "find the 3 cheapest ways this plan produces the wrong artifact; name the step + the missing test."
  (Same-model self-review has a large blind spot; a cross-model critic is cheap insurance.)
- **Right-size handoffs.** Over-broad tasks are the #1 cause of worker hallucination. One cohesive,
  scoped unit per dispatch; bundle only when genuinely cohesive.

## The DEBUG → FIX handoff (why Opus must NOT self-fix)

**The failure you hit:** Opus runs the DEBUG lane, reads the logs, finds the root cause — and
because the fix now feels "obvious and small," it just edits the file itself. That is the single
most expensive anti-pattern in this harness. Two reasons it happens, and the structural fix:

- **Why it happens (1) — sunk context.** Opus already loaded the logs + the suspect code to
  diagnose, so the fix is "one step away." The model takes the cheap-feeling local step, not the
  cost-correct one. But an Opus edit + re-read + self-verify costs far more than handing a
  3-line contract to Sonnet.
- **Why it happens (2) — no barrier.** DEBUG used to chain straight to VERIFY, so there was no
  lane that *names* the fix as separate work. Diagnosis and repair blurred into one Opus turn.

**The fix (structural, not advice):** DEBUG is now **diagnosis-only** and **hands off to a
separate FIX lane**. The CLI enforces it:
- `route` on any debug request returns `"lane":"DEBUG"`, `"commanderMayEdit":false`,
  `"handoffTo":"FIX"`, and a note: *"the result is a HANDOFF to the FIX lane — do NOT fold the
  fix into this lane."*
- DEBUG's deliverable is a **root-cause + exact fix location**, returned as context. No edit.
- Opus then dispatches FIX to a **Sonnet** worker via `brief --lane FIX` (the diagnosis becomes
  the task + allowed-files scope), reviews the returned diff, and runs the gate.

`commanderMayEdit` is `false` on every lane today. The only place Opus produces artifacts is the
PLAN lane (it authors a plan, not code). If you ever catch Opus editing in DEBUG/FIX/BUILD/QA,
that's the cost leak — stop and re-dispatch to Sonnet.

> Rule of thumb: **diagnosis is reasoning (could be Opus-reviewed), the edit is execution
> (always Sonnet/Haiku).** A "small obvious fix" is still execution. Cost discipline doesn't
> bend for small fixes — that's exactly where the leak hides.

## Commander operating procedure

1. **Route.** Run `route "<request>"`. Honor `commanderGate`, `handoffTo`, and `suggestedChain`.
   If `commanderMayEdit` is false (every lane except none today), Opus does not touch files.
2. **Gate vague/risky work into PLAN or INTERVIEW first.** Never send a vague request
   straight to ralph/autopilot — author a consensus plan, review it, then dispatch.
3. **Dispatch to the exec tier.** Invoke the lane's skill, or spawn the agent with
   `model=sonnet` (standard) / `model=haiku` (mechanical). Reserve `model=opus` for
   the PLAN author/critic role only.
4. **Honor handoffs.** When a lane has `handoffTo` (DEBUG → FIX), the lane's output is a
   handoff package, not the finished work. Open the named lane and dispatch it to a worker —
   do NOT collapse the handoff into the current Opus turn.
5. **Make workers return context, not just "done".** Require: files touched, commands
   run, gate output, and a 3-5 line summary. Opus reviews *that*.
6. **Run computational sensors** before trusting any build/QA/fix claim. Feed FAIL
   `tail` text straight back to the executor for self-correction.
7. **Trust but verify** (project history: executors have reported "done" with no file).
   Confirm with `ls`/`grep`/test before accepting.
8. **Persist run-state** with `state set` so a resumed session knows the active lane.
9. **Chain forward** only after the gate passes. Stop at lane boundaries that need a
   human decision (scope, oversight level, external API design).

## Anti-hallucination checklist (the commander enforces)

- [ ] Worker returned concrete evidence (paths, command output) — not prose claims.
- [ ] `sensors --run` is PASS, or failures were fixed and re-run.
- [ ] Author and review are separate passes (writer never self-approves).
- [ ] For risky/destructive actions, confirmed before executing.
- [ ] Root cause fixed, not symptom (DEBUG lane) — after 3 failed fixes, question the architecture.

## Success criteria

- Every non-trivial task starts with a `route` call and ends with a passing gate.
- Opus token spend stays in control/review; Sonnet+Haiku carry execution.
- No lane is marked complete without computational + inferential evidence.

## Pitfalls

- Don't let Opus "just fix it real quick" — that breaks cost discipline and the
  separation between authoring and review.
- Don't skip `sensors --run` because "it looks right". Looks-right is exactly the
  failure mode harnesses exist to catch.
- The `route` regexes are heuristics; if the lane looks wrong, override it — the CLI
  informs the commander, it doesn't bind it.
