# Maestro v5.1 — Opus-Main + Subagent-Isolation Architecture

**Date:** 2026-07-04
**Status:** Draft (awaiting user approval)
**Supersedes:** v5.0 (Haiku-first executor + Sonnet-verify)

---

## 1. Problem

Pricing reality changed: Opus billing moved from per-request to per-token. v5.0 was
optimized for "minimize Opus request count" — that is no longer the bottleneck. The new
bottleneck is **Opus main-context token volume**.

Anthropic docs (code.claude.com, 2026-07-04) confirm subagent final text returns ~isolated
from main context:

> "Only the subagent's final text response comes back to your context, plus a small
> metadata trailer with token counts and duration."
> — code.claude.com/docs/en/context-window

> "Delegate these to subagents so the verbose output stays in the subagent's context
> while only a summary returns to your main conversation."
> — code.claude.com/docs/en/costs

Implication: **Opus should be the main session** (smartest model, owns spawning), and rely
on subagents to keep Opus main context lean. No need for file checkpoint tricks — the
subagent boundary *is* the boundary.

## 2. Goal

- Opus stays the commander, but it now runs in MAIN, not as a subagent itself.
- Spawn subagents aggressively; subagents absorb verbose work.
- Opus main context holds only: dispatch instructions + aggregated summaries + decision.
- Two Opus gates per flow: gate-after-plan, gate-after-verify-batch.
- Sonnet moves from "verifier only" to "code owner" (writes code, runs reviews).
- Haiku is the cheapest exec/research/web-search worker.

## 3. Non-goals

- Not rewriting maestro.mjs CLI commands (those are good as-is).
- Not changing storage layout (facts.json, sourcemap.json, lessons.json all stay).
- Not removing per-lane gates (sensors --run still mandatory before accept).
- Not introducing new file formats or schemas.

## 4. Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│ MAIN SESSION — Opus                                                  │
│  • Reads user request                                                 │
│  • Spawns subagents (Sonnet / Haiku) for all non-commander work      │
│  • Receives ONLY subagent final summary text + metadata trailer      │
│  • Holds routing / lane decision / 2 gates (plan + verify-batch)    │
│  • Context stays small: subagent heavy lifting stays in subagent     │
└─────────────────────────────────────────────────────────────────────┘
          │                                                  ▲
          │ spawn (model: haiku | sonnet)                   │ final summary
          ▼                                                  │
┌─────────────────────────────────────────────────────────────────────┐
│ SUBAGENT POOL                                                        │
│  • Haiku  → research, scan, mechanical edits, web/exa search          │
│  • Sonnet → implement, debug diagnose, code review, UI synthesis      │
│  • Each subagent owns its own context; main never sees it            │
│  • Subagent final answer MUST be terse: ≤ 500 tokens, structured       │
└─────────────────────────────────────────────────────────────────────┘
```

### 4.1 Subagent final answer contract

Every subagent returns a single structured pack, e.g.:

```
STATUS: PASS | FAIL | BLOCKED
LANE: IMPLEMENT | DISCOVERY | DEEP_RESEARCH | CODE_REVIEW | ...
ARTIFACTS: [list of files created/edited]
EVIDENCE:
  - file:line for each material claim
  - sensor output tail (if ran gate)
  - 1-3 line rationale per decision
NEXT: concrete next-action recommendation for Opus
```

Hard cap: 500 tokens. Subagents that ramble waste Opus main context.
If subagent work needs more output (large plan, long code review), it WRITES TO FILE
and references the file path. Opus can read file in next turn only if needed.

### 4.2 Two Opus gates per flow

| Gate | When | Input to Opus | Output decision |
|---|---|---|---|
| **PLAN_GATE** | after ARCHITECT_PLAN lane finishes | plan file (.omc/maestro/context/plan-{id}.md) | APPROVE / REVISE (loop ≤ 2) / REJECT |
| **VERIFY_BATCH_GATE** | after CODE_REVIEW + sensors run | review pack + sensor tail | ACCEPT / BOUNCE-TO-FIX (loop ≤ 3) / ESCALATE |

Both gates are FAT opus requests — packed with full file content, all worker outputs,
and the decision criteria. Opus never re-reads raw code.

## 5. Lane definitions (v5.1)

| Lane | Executor | What it does | Returns to Opus main |
|---|---|---|---|
| **ARCHITECT_PLAN** | Opus (own context) | Write plan from research + intent | plan file path |
| **DISCOVERY** | Haiku | scan codebase, read facts.json/sourcemap.json | summary + evidence[] |
| **DEEP_RESEARCH** | Haiku (+ exa/web_search) | multi-source research, citations | summary + per-source evidence[] |
| **IMPLEMENT** | Sonnet | code per plan | summary + artifacts[] |
| **DEBUG_DIAG** | Sonnet | root-cause only, no fix | summary + {rootCause, evidence, fixLocation} |
| **FIX** | Sonnet | apply diagnosed fix | summary + artifacts[] |
| **CODE_REVIEW** | Sonnet | review diff vs plan spec | summary + {issues[], severity[]} |
| **WRITE_TESTS** | Haiku | tests from plan spec | summary + new test files[] |
| **VERIFY_BATCH_GATE** | Opus (gate) | read review pack + sensors | ACCEPT / BOUNCE / ESCALATE |
| **PLAN_GATE** | Opus (gate) | read plan file | APPROVE / REVISE / REJECT |
| **LESSON_WRITE** | Opus | write to lessons.json | confirmation |
| **HEAVY** | Haiku | bulk plan-following, big file reads in subagent ctx | summary |
| **MECHANICAL** | Haiku | typo/rename/format | summary |

Removed roles:
- ❌ "Sonnet commander" (was in v5.0 SKILL.md but contradicted lanes.md) — Sonnet no
  longer has any commander lane. Only Opus is commander.

## 6. Loop boundaries (deterministic)

- ARCHITECT_PLAN → PLAN_GATE: ≤ 2 rounds
- IMPLEMENT → CODE_REVIEW → VERIFY_BATCH_GATE: ≤ 3 rounds
- BOUNCE-TO-FIX → re-verify: ≤ 3 rounds; after 3 fails → ESCALATE to user
- 3 hard failures on same pattern → write lesson → stop, ask user

## 7. Subagent output policy

**Write file instead of returning text** when output is:
- Plan ≥ 50 lines
- Debug handoff with multiple evidence sources
- Code review with line refs and severity scoring
- Deep research with ≥ 3 sources
- Anything > 500 tokens

**Return inline text** (Opus main sees it):
- Short status / exit code / 1-line reason
- Sensor PASS/FAIL with tail 20 lines
- Decision recommendation
- Anything ≤ 500 tokens and self-contained

File path convention: `.omc/maestro/context/{lane}-{flowId}-{timestamp}.md`

## 8. Hook updates (PreToolUse.mjs)

- Opus may Edit/Write ONLY: `.omc/maestro/context/plan-*.md`, `.omc/maestro/lessons.json`,
  `.omc/maestro/state.json`. Anything else = BLOCK.
- Sonnet may not Edit any file outside its current lane's allowed scope
  (IMPLEMENT writes src/, CODE_REVIEW writes nothing, etc.)
- Haiku may not Edit test files (Sonnet or Opus owns tests).

Bypass: subagent can set `__maestro_allow_override: true` with reason; logged to
`interventions.jsonl`.

## 9. Skills integration (boomerang pattern)

Maestro wraps existing high-star skills:

| Need | Skill used | When |
|---|---|---|
| Vague request → spec | superpowers:brainstorming | INTERVIEW lane |
| Architecture decision | ultrawork / ralplan | PLAN lane |
| Disciplined debug | superpowers:systematic-debugging | DEBUG_DIAG lane |
| TDD | superpowers:test-driven-development | WRITE_TESTS lane |
| Verify before claim done | superpowers:verification-before-completion | VERIFY_BATCH_GATE |
| Receive code review | superpowers:receiving-code-review | after CODE_REVIEW bounce |

Skills are referenced by name in subagent prompts. Subagent doesn't re-implement the
skill — it invokes it.

## 10. Cost math (rough estimate)

**Before v5.1:**
- Opus tokens per flow ≈ 5-7 opus requests × 50k-200k tokens each = 250k-1.4M tokens

**After v5.1:**
- Opus main context = 2 gates × ~100k fat-packed tokens = 200k tokens
- Subagent Opus (PLAN author) = 1 Opus request × 150k tokens = 150k tokens
- **Total Opus tokens ≈ 350k per flow** = ~60% reduction
- Opus request count drops from 5-7 to 3 (PLAN_ARCHITECT + 2 gates)

Total cost savings depend on mix of subagent usage but should be 40-60% per flow.

## 11. Acceptance criteria

- [ ] SKILL.md rewritten with v5.1 architecture (Opus main, subagent pool)
- [ ] references/lanes.md updated to match lane table in §5
- [ ] references/cost-policy.md updated: remove "Sonnet commander" reference,
      add subagent-context-isolation guidance with citations
- [ ] references/request-economy.md updated: new rule is "minimize Opus MAIN context",
      not "minimize Opus REQUEST count"
- [ ] README.md Quick Start section reflects new flow (Opus main spawns subagents)
- [ ] CHANGELOG.md bump to v5.1
- [ ] hooks/PreToolUse.mjs updated with new allowed scopes
- [ ] scripts/maestro.mjs `lane` table updated (no functional change; alias mapping)
- [ ] Run `maestro doctor` and confirm hooks + skills still load

## 12. Risk areas

| Risk | Mitigation |
|---|---|
| Subagent output too verbose, pollutes Opus main | Hard 500-token cap + structured-pack contract |
| Opus main session still re-reads raw source | Opus Main is restricted to file edits on context/ only (hook blocks source writes) |
| Subagent makes wrong decision in isolation | Each lane has gate; CODE_REVIEW + sensors catch hallucinations |
| Loop unbounded | Loop ceiling 2/3 hard-coded; ESCALATE on 3 identical failures |
| Subagent Opus (ARCHITECT_PLAN) uses too many tokens | Single Opus call with full research dump; output written to file |
| Skills integration drift | Skill list in §9 is single source; new skill → update table |

## 13. Migration

- v5.0 → v5.1 is documentation + hook update; maestro.mjs internals mostly same
  (lane names new but old aliases kept: VERIFY_CODE → CODE_REVIEW, IMPLEMENT → IMPLEMENT, etc.)
- Drop "Sonnet commander" term from anywhere it still appears.
- Old CLAUDE.md user instructions referencing "Sonnet commander" need update
  (this conversation's CLAUDE.md doesn't have it, but check README + any wiki).

## 14. Out of scope (future versions)

- Multi-Opus parallel plans (currently 1 Opus per ARCHITECT_PLAN).
- Persistent cross-session fact store beyond .omc/maestro/.
- Cost dashboard per session (would need token-counting instrumentation).
- Auto-tuner for `pattern suggest` (currently needs ≥ 3 runs before calibrated).
