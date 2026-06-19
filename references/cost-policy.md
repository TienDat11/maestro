# Maestro Cost Policy — Opus as commander, Sonnet/Haiku as execution

The goal: maximum quality per dollar. Opus reasoning is expensive; Sonnet and Haiku
execution is cheap. So Opus does the *thinking that prevents waste* and reviews
*work already done* — it does not redo execution.

## Tier responsibilities

### Opus — commander (control + review only)
- Classify the request and pick the lane (assisted by `maestro route`).
- Gate vague/risky work into PLAN or INTERVIEW before any build.
- **Author** consensus plans (PLAN lane is the single exception where Opus writes).
- Read the **context workers return** and judge it against the lane gate.
- Decide accept → next lane, or reject → re-dispatch with specific, actionable feedback.
- Make the go/no-go call on risky/destructive/release actions.

**Opus must NOT:** bulk-write feature code, run test loops, do mechanical edits, grind
a ralph/QA loop turn-by-turn. If you catch Opus doing this, stop and re-delegate.

### Sonnet — default execution tier
- Implementation (BUILD, BUILD_PERSIST, BUILD_AUTO executors).
- QA cycling, verification, debugging, research stages.
- Anything cognitively non-trivial but not architectural.

### Haiku — mechanical / IO-bound
- File lookups, grep-the-codebase, directory mapping.
- Renames, formatting, comment-only edits (MECHANICAL lane).
- Release plumbing, log scans, status checks.

## Why this saves money without losing quality

"Cheap oversight" — Opus reviews a **summary of completed work** (files touched,
commands run, gate output, 3-5 line rationale) instead of re-executing. One Opus
review pass over a Sonnet result costs a fraction of Opus doing the work itself, and
the deterministic `sensors` gate catches the failures that pure reasoning would miss.

The anti-hallucination guarantee comes from the **gate**, not from Opus re-doing work:
1. Computational gate (`maestro sensors --run`): tests/lint/typecheck/build — deterministic.
2. Inferential gate (Opus reads returned context): does it match spec? Is evidence real?

A worker can hallucinate "done"; it cannot hallucinate a passing test suite that
didn't run, because the commander runs the sensor itself.

## Dispatch rules of thumb

| Signal | Tier |
|--------|------|
| "design the approach / architecture / consensus plan" | opus (PLAN author) |
| "implement / refactor / fix / build / wire up" | sonnet |
| "make tests pass / debug / verify / research" | sonnet |
| "rename / reformat / typo / find file / scan logs / bump version" | haiku |
| "is this risky? should we ship?" (judgment) | opus (review only) |

## Enforcement hooks (the commander applies these)
- Require workers to return evidence, not claims (paths + command output).
- Run `maestro sensors --run` before accepting any build/QA/fix.
- Keep authoring and review in separate passes (writer never self-approves).
- After 3 failed fixes on the same problem → escalate to Opus for an architecture
  question, don't keep burning Sonnet turns.
- Trust-but-verify: this project's executors have reported "done" with no file on disk.
  Confirm with `ls`/`grep`/test before marking a lane complete.

## Budget knobs
- Persist `activeLane` and a turn counter via `maestro state` so a resumed session
  doesn't re-pay Opus to re-derive context.
- Prefer one bundled plan over many tiny plans when the work is cohesive (less Opus
  planning overhead).
- For loops (ralph/ultraqa/sciomc AUTO), set explicit max iterations so cost is bounded.
