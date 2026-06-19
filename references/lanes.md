# Maestro Lanes — full reference

Each lane = one job-type → one OMC skill → one execution tier → one gate.
The commander (Opus) picks a lane via `maestro.mjs route`, dispatches it, then
reviews the returned context against the gate. Opus only *authors* in the PLAN lane.

## INTERVIEW
- **Skill:** `/oh-my-claudecode:deep-interview`
- **When:** request is genuinely vague; you cannot write testable acceptance criteria yet.
- **Exec tier:** sonnet (opus only scores ambiguity if needed).
- **State:** `.omc/state/deep-interview-state.json`, `.omc/specs/deep-interview-{slug}.md`.
- **Gate:** ambiguity ≤ threshold (default 0.2); topology locked in Round 0.
- **Returns to commander:** a spec file. Opus reads it and decides PLAN vs direct BUILD.

## GOAL
- **Skill:** `/oh-my-claudecode:ultragoal`
- **When:** durable, multi-session objectives that must survive restarts.
- **Exec tier:** sonnet.
- **State:** `.omc/ultragoal/plans/{planId}/` ledger.
- **Gate:** final story blocked behind deslop + verification + code-review.
- **Loop:** yes (ordered goal ledger).

## PLAN  *(the only lane where Opus writes)*
- **Skill:** `/oh-my-claudecode:ralplan` (= `plan --consensus`).
- **When:** any non-trivial or vague build/refactor; risky blast radius; before ralph/autopilot/team.
- **Exec tier:** **opus authors** (Planner → Architect → Critic, strictly sequential).
- **State:** `.omc/plans/ralplan-*.md`, `.omc/plans/ralplan-state.json`.
- **Gate:** Critic approval; ≥80% claims cite file/line, ≥90% criteria testable.
- **Returns:** consensus plan + RALPLAN-DR summary, status `pending approval`.

## RESEARCH
- **Skill:** `/oh-my-claudecode:sciomc`
- **When:** "investigate / compare approaches / what's the state of the art / benchmark".
- **Exec tier:** sonnet (haiku for LOW, opus for HIGH complexity stages); ≤20 concurrent scientists.
- **State:** `.omc/research/{session-id}/` (`state.json`, `stages/`, `findings/`, `figures/`, `report.md`).
- **Gate:** cross-validation stage; every [FINDING] needs [EVIDENCE] + [CONFIDENCE] + cited source.
- **Loop:** AUTO mode up to 10 iterations.

## BUILD
- **Skill:** `/oh-my-claudecode:ultrawork`
- **When:** well-scoped implementation that parallelizes into independent waves.
- **Exec tier:** sonnet (haiku for trivial items in the wave).
- **State:** none (stateless; rely on `maestro state`).
- **Gate:** build/typecheck/tests pass, no new errors → `maestro sensors --run`.

## BUILD_PERSIST
- **Skill:** `/oh-my-claudecode:ralph`
- **When:** "don't stop until done"; a PRD with many stories to grind through.
- **Exec tier:** sonnet executors; reviewer = architect/critic; mandatory `ai-slop-cleaner` pass.
- **State:** `.omc/state/sessions/{sessionId}/prd.json`, `progress.txt`.
- **Gate:** fresh reviewer verification per story + regression re-verify + deslop.
- **Loop:** yes (boulder; cancel on verified success).

## BUILD_AUTO
- **Skill:** `/oh-my-claudecode:autopilot`
- **When:** idea → working code, full pipeline, minimal human touch.
- **Exec tier:** sonnet executors; opus for analyst/architect phases only.
- **State:** `.omc/autopilot/spec.md`, `.omc/plans/autopilot-impl.md`, `.omc/state/autopilot-state.json`.
- **Gate:** QA ≤5 cycles (3× same error stops); multi-perspective validation (all reviewers approve).
- **Loop:** yes (5 phases: expansion → planning → execution → QA → validation).

## QA
- **Skill:** `/oh-my-claudecode:ultraqa`
- **When:** "make tests pass / fix the build / get to green".
- **Exec tier:** sonnet (qa-tester + executor); opus only for diagnosis on a hard failure.
- **State:** `.omc/ultraqa-state.json` (deleted on completion).
- **Gate:** fresh run each cycle; ≤5 cycles; 3× identical failure = early exit + escalate.
- **Loop:** yes.

## VERIFY
- **Skill:** `/oh-my-claudecode:verify`
- **When:** confirm a fix/feature actually works before accepting or releasing.
- **Exec tier:** sonnet.
- **State:** none.
- **Gate:** existing tests → typecheck/build → narrow commands → manual validation; report passed/failed/unverified.

## DEBUG  *(diagnosis only — must hand off the fix)*
- **Skill:** `/oh-my-claudecode:debug`
- **When:** "why does X fail / crash / regress"; flaky tests; stack traces.
- **Exec tier:** sonnet.
- **State:** reads trace/state/notepad.
- **Gate:** evidence-first — reproduce narrowly, separate symptom from cause, identify the exact fix location.
- **Deliverable:** a root-cause + fix-location package returned as context. **NOT an edit.**
- **`commanderMayEdit: false`, `handoffTo: FIX`.** Opus must NOT apply the fix here even when it
  looks small/obvious — that's the #1 Opus cost leak. The fix is the separate FIX lane, dispatched
  to a Sonnet worker. `route` enforces this in its note.

## FIX  *(apply a diagnosed fix)*
- **Skill:** `/oh-my-claudecode:ultrawork`
- **When:** a DEBUG diagnosis exists and the fix needs to be applied.
- **Exec tier:** sonnet (haiku if the edit is purely mechanical).
- **Input:** the DEBUG root-cause + location → becomes the `brief` task + allowed-files scope.
- **Gate:** `sensors --run` green (and the failing repro now passes). Opus reviews the diff, doesn't write it.
- **Chain:** FIX → QA → VERIFY.

## RELEASE
- **Skill:** `/oh-my-claudecode:release`
- **When:** version bump, tag, push, publish.
- **Exec tier:** haiku (mostly plumbing); opus reviews the go/no-go.
- **State:** `.omc/RELEASE_RULE.md`.
- **Gate:** CI status (`gh run list`), registry check, GitHub release check. Confirm before publishing.

## MECHANICAL
- **Skill:** none — direct edit.
- **When:** typo, rename, comment, reformat (V5-R007 trivial class).
- **Exec tier:** haiku.
- **Gate:** `maestro sensors --run` still green.

## Default chains (from `route`'s suggestedChain)
- INTERVIEW → PLAN → BUILD → VERIFY
- PLAN → BUILD → QA → VERIFY
- RESEARCH → PLAN
- BUILD / BUILD_PERSIST / BUILD_AUTO → QA → VERIFY
- DEBUG → FIX → QA → VERIFY
- VERIFY → RELEASE

Stop at boundaries that need a human decision: scope/prioritization, oversight level,
external API design. Auto-continue deterministic transitions otherwise.
