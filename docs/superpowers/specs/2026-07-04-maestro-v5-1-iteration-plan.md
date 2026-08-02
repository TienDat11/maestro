# Maestro v5.1 Iteration Plan — 8 gaps from 2026-07-04 audit

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Close the 8 gaps identified in the 2026-07-04 audit against the v5.1 design baseline (`docs/superpowers/specs/2026-07-04-maestro-v5-1-design.md`). Every change is incremental: no new files except this plan; backward compatibility preserved (v5.0 lane names keep resolving via `LANE_ALIASES`).

**Architecture reference:** Opus stays MAIN; two gates per flow (PLAN_GATE, VERIFY_BATCH_GATE). Subagents write a structured pack ≤ 500 tokens. Lane names: ARCHITECT_PLAN / DISCOVERY / DEEP_RESEARCH / IMPLEMENT / DEBUG_DIAG / FIX / CODE_REVIEW / WRITE_TESTS / VERIFY_BATCH_GATE / PLAN_GATE / LESSON_WRITE / HEAVY / MECHANICAL.

**Tech Stack:** Node.js ≥ 18, ESM, Markdown skill files, Claude Code PreToolUse hook.

## Global Constraints

- Skill root (all paths relative unless noted absolute): `C:\Users\ADMIN\.claude\skills\maestro\`
- **No new files except this plan** (the plan is itself a new file, per task brief).
- Keep `maestro.mjs` subcommands `route`, `sensors`, `drive`, `state`, `bootstrap`, `sourcemap`, `facts`, `pattern`, `thinking`, `lessons`, `audit`, `doctor`, `tiers`, `cost`, `help` all functional after edits.
- v5.0 backward compat: every existing v5.0 lane name (`BUILD`, `BUILD_PERSIST`, `BUILD_AUTO`, `PLAN`, `RESEARCH`, `QA`, `VERIFY`, `DEBUG`, `FIX`, `RELEASE`, `GO_NOGO`, `INTERVIEW`, `HEAVY`, `MECHANICAL`, etc.) must continue to resolve correctly via `LANE_ALIASES`.
- All falsification tests must be shell-runnable from skill root.
- Each task ends with a passing verify command before moving on.

---

## Task 1 (BLOCKER, axis 3) — Fix Windows path regex bug in `hooks/PreToolUse.mjs`

**Files:**
- Modify: `C:\Users\ADMIN\.claude\skills\maestro\hooks\PreToolUse.mjs`
  - Add a `normalizePath()` helper at the top (after imports).
  - Apply it inside `evaluate()` at every site that reads `filePath` for the three allow/block lists.

**Interfaces:**
- Consumes: `OPUS_WRITE_ALLOWLIST`, `SONNET_BLOCKED_PATH_PATTERNS`, `HAIKU_BLOCKED_PATH_PATTERNS` (already defined).
- Produces: a helper that normalizes Windows backslashes to forward slashes; all regex tests run against the normalized path.

**Why this matters:** On Windows the harness passes `input.file_path = ".omc\\maestro\\context\\plan-x.md"`. The existing forward-slash regexes (`/\.omc\/maestro\/context\/plan-.*\.md$/`) fail to match, so Opus gets **denied** when it tries to write its own plan file — silently breaking the v5.1 architecture on every Windows machine.

- [ ] **Step 1: Add a `normalizePath()` helper**

Insert immediately after the `import { isOverrideAllowed, recordIntervention } from './overrides.mjs';` line (i.e. just after line 6, before `const OPUS_MODELS`):

```javascript
// v5.1 — Windows path normalization (audit gap 1 / axis 3).
// Hooks receive file_path with backslashes on Windows ("\.omc\\maestro\\context\\plan-x.md").
// Forward-slash-only regexes silently fail to match, blocking Opus from writing
// its own plan files. Normalize once, everywhere a path is regex-tested.
function normalizePath(p) {
  if (!p) return '';
  return String(p).replace(/\\/g, '/');
}
```

- [ ] **Step 2: Apply normalization in the non-Opus branch (line ~67)**

Find this block (currently lines 66–78):
```javascript
  if (!isOpus) {
    const filePath = String(input.file_path || input.path || input.notebook_path || '');
```

Replace it with:
```javascript
  if (!isOpus) {
    const filePath = normalizePath(input.file_path || input.path || input.notebook_path || '');
```

- [ ] **Step 3: Apply normalization in the Opus Edit/Write branch (line ~121)**

Find this block (currently lines 117–127):
```javascript
    case 'Edit':
    case 'Write':
    case 'MultiEdit':
    case 'NotebookEdit': {
      const filePath = String(input.file_path || input.path || input.notebook_path || '');
```

Replace it with:
```javascript
    case 'Edit':
    case 'Write':
    case 'MultiEdit':
    case 'NotebookEdit': {
      const filePath = normalizePath(input.file_path || input.path || input.notebook_path || '');
```

- [ ] **Step 4: Verify the fix on a Windows-path payload**

Run (POSIX):
```bash
echo '{"tool":"Write","model":"opus","input":{"file_path":".omc\\maestro\\context\\plan-flow1-2026.md"}}' | node "C:/Users/ADMIN/.claude/skills/maestro/hooks/PreToolUse.mjs"
```
Expected stdout contains: `"decision":"allow"` and `v5.1-allowed path`.

Run (POSIX) — confirm a non-allowlisted Windows path still denies:
```bash
echo '{"tool":"Write","model":"opus","input":{"file_path":"src\\foo.ts"}}' | node "C:/Users/ADMIN/.claude/skills/maestro/hooks/PreToolUse.mjs"
```
Expected stdout contains: `"decision":"deny"`.

Run (POSIX) — confirm the existing forward-slash payload still passes (regression):
```bash
echo '{"tool":"Write","model":"opus","input":{"file_path":".omc/maestro/lessons.json"}}' | node "C:/Users/ADMIN/.claude/skills/maestro/hooks/PreToolUse.mjs"
```
Expected stdout contains: `"decision":"allow"`.

---

## Task 2 (HIGH, axis 1) — Rewrite `references/flows.md` in v5.1 vocabulary

**Files:**
- Modify: `C:\Users\ADMIN\.claude\skills\maestro\references\flows.md`

**Interfaces:**
- Consumes: v5.0 flow vocabulary (FEATURE / BUGFIX / REFACTOR / DEPLOY / HOTFIX / RESEARCH_ONLY / INSERT) and v5.1 lane table from `references/lanes.md`.
- Produces: a v5.1-aligned flows doc whose canonical flow path is `ARCHITECT_PLAN (Opus) → PLAN_GATE (Opus, loop ≤ 2) → IMPLEMENT (Sonnet) → CODE_REVIEW (Sonnet) → VERIFY_BATCH_GATE (Opus, loop ≤ 3) → LESSON_WRITE (Opus)`. v5.0 flow names remain as labeled aliases that route through the same canonical path.

- [ ] **Step 1: Replace the leading paragraph block**

Find lines 3–6 (the opener that mentions "per-flow Opus request budget — and since billing is per-request..."). Replace that paragraph with:

```markdown
A **flow** is the end-to-end recipe for a class of work. A **node** is one step.
The commander (Opus) only occupies nodes marked `tier: opus`; everything else runs on
Sonnet/Haiku. v5.1 splits Opus work into exactly **two gate nodes per flow**:
PLAN_GATE (after ARCHITECT_PLAN) and VERIFY_BATCH_GATE (after CODE_REVIEW + sensors).
The Opus cost of a flow = the count of these gates (not node-touches).

> **v5.1 lane vocabulary banner.** The canonical flow nodes are
> ARCHITECT_PLAN, PLAN_GATE, IMPLEMENT, CODE_REVIEW, VERIFY_BATCH_GATE, LESSON_WRITE
> (plus lane-specific helpers: DISCOVERY, DEEP_RESEARCH, DEBUG_DIAG, FIX, WRITE_TESTS).
> v5.0 node names (`SYNTHESIS`, `REVIEW_PLAN`, `EXECUTE`, `REVIEW_CODE`, `TEST`,
> `GO_NOGO`, `SELF_CRITIQUE`, etc.) are aliases — the CLI resolution table in
> `scripts/maestro.mjs` maps them to the v5.1 lane automatically.

Get any flow from the CLI: `maestro flow <NAME>` (or `flow list`). Get a node's
best-in-world prompt: `maestro node <NODE>`.
```

- [ ] **Step 2: Replace the "How to pick a flow" Opus-budget cell notes**

Find the table at lines 15–25 (mapping "Signal in the request" → "Flow" → "Opus requests"). Replace every `Opus requests` cell with a v5.1 gate count (e.g. `3` → `2 gates` or `≥1 (VERIFY_BATCH_GATE)`). Concretely: replace column header `Opus requests` with `Opus gates (v5.1)`; replace each numeric budget with a label like `2 gates + 1 LESSON_WRITE`. Use this literal replacement table:

```
| Signal in the request | Flow | Opus gates (v5.1) |
|-----------------------|------|-------------------|
| new feature / non-trivial change | FEATURE | 2 gates + LESSON_WRITE |
| FEATURE on a repo with a green test net | FEATURE_TDD | 2 gates + LESSON_WRITE |
| reported bug, have a symptom | BUGFIX | 1 gate (VERIFY_BATCH_GATE) |
| restructure, behavior unchanged | REFACTOR | 2 gates + LESSON_WRITE |
| ship verified code | DEPLOY | 1 gate (GO_NOGO) |
| prod is down NOW | HOTFIX | 1 gate (GO_NOGO) |
| investigate / compare / report | RESEARCH_ONLY | 1 synthesis (no gate) |
| new ask arrived mid-flow | INSERT | triage only |
| typo/rename/one-liner | (none — just do it) | 0 |
```

- [ ] **Step 3: Rewrite the FEATURE flow body**

Find the FEATURE flow block (the ASCII tree starting with `DISCOVERY    sonnet  parallel ...`). Replace it with the canonical v5.1 path:

```
ARCHITECT_PLAN  Opus (own ctx)   → write plan file at `.omc/maestro/context/plan-{flowId}.md` (≤ 500 tokens inline + file)
PLAN_GATE       Opus  loop ≤2    → APPROVE / REVISE / REJECT on the plan file
IMPLEMENT       Sonnet parallel  → each worker writes a structured pack (≤ 500 tokens); long output to `.omc/maestro/context/...`
CODE_REVIEW     Sonnet           → review pack: issues[] with severity + file:line refs
VERIFY_BATCH_GATE Opus loop ≤3   → ACCEPT / BOUNCE-TO-FIX (loop ≤ 3) / ESCALATE; reads review pack + sensor tail
LESSON_WRITE    Opus             → confirmation; record every rejection and every hard-won insight to lessons.json
```

Replace the prose paragraph below the FEATURE ASCII block (lines 47–56) with:

```markdown
Opus gate cost = **2 gates** plus a terminal LESSON_WRITE. ARCHITECT_PLAN runs in
its **own** Opus context and writes to a file — its verbose thinking never enters
main. PLAN_GATE and VERIFY_BATCH_GATE are the only fat Opus requests that see the
worker's output, and each is bounded (`loop ≤ 2` for plan review, `loop ≤ 3` for
verify-batch) so the budget is deterministic per flow.

**Error-learning:** every CODE_REVIEW rejection emits a lesson signature
(`maestro lessons add`) so the next IMPLEMENT wave doesn't repeat it. Lessons are
written by Opus inside LESSON_WRITE (v5.1), not inline with the worker dispatch.
```

- [ ] **Step 4: Rewrite FEATURE_TDD, BUGFIX, REFACTOR, DEPLOY, HOTFIX, RESEARCH_ONLY, INSERT bodies**

Use the same lane vocabulary. Concretely:

- FEATURE_TDD: insert WRITE_TESTS lane BEFORE IMPLEMENT (Haiku writes the red tests first). Gates unchanged.
- BUGFIX: `DEBUG_DIAG (Sonnet, no fix) → FIX (Sonnet) → VERIFY_BATCH_GATE (Opus, 1 gate)`.
- REFACTOR: `ARCHITECT_PLAN → PLAN_GATE → IMPLEMENT → VERIFY_BATCH_GATE → LESSON_WRITE`.
- DEPLOY: `PREFLIGHT (haiku) → GO_NOGO (Opus, 1 gate) → RELEASE (haiku) → POSTCHECK (Sonnet)`. GO_NOGO remains a 1-gate Opus call.
- HOTFIX: `REPRODUCE (Sonnet) → FIX (Sonnet, loop ≤ 2) → GO_NOGO (Opus, 1 gate)`.
- RESEARCH_ONLY: `DISCOVERY (Haiku, parallel) + DEEP_RESEARCH (Haiku, parallel) → SYNTHESIS (Opus in own ctx, 1 request; writes report file)`. No gates in pure-research flow.
- INSERT: `TRIAGE (Opus, 1 request, no gate)`.

- [ ] **Step 5: Verify (v5.1 vocabulary present; legacy names still mentioned as aliases)**

Run (POSIX):
```bash
grep -c "PLAN_GATE" "C:/Users/ADMIN/.claude/skills/maestro/references/flows.md"
```
Expected: `≥ 1`.

Run (POSIX):
```bash
grep -c "VERIFY_BATCH_GATE" "C:/Users/ADMIN/.claude/skills/maestro/references/flows.md"
```
Expected: `≥ 1`.

Run (POSIX):
```bash
grep -c "ARCHITECT_PLAN" "C:/Users/ADMIN/.claude/skills/maestro/references/flows.md"
```
Expected: `≥ 1`.

---

## Task 3 (HIGH, axis 4) — Add v5.1 lanes to `LANE_RECOMMENDS` in `scripts/maestro-thinking.mjs`

**Files:**
- Modify: `C:\Users\ADMIN\.claude\skills\maestro\scripts\maestro-thinking.mjs`
  - Update the `LANE_RECOMMENDS` object (currently at lines 12–24).
  - Add an alias resolver so `thinking for-lane IMPLEMENT` and `for-lane ARCHITECT_PLAN` both return a non-empty array.

**Interfaces:**
- Consumes: existing `LANE_RECOMMENDS` and `thinkingForLane()`.
- Produces: every v5.1 lane returns a non-empty array; every v5.0 alias maps to the same array as its v5.1 equivalent.

- [ ] **Step 1: Replace `LANE_RECOMMENDS` with the v5.1-aware table**

Replace the existing block (lines 12–24) with:

```javascript
// Lane → recommended frameworks. v5.1 lane names are canonical; v5.0 lane names
// remain as aliases that return the same list as their v5.1 equivalent so
// `thinking for-lane BUILD` and `thinking for-lane IMPLEMENT` resolve identically.
const LANE_RECOMMENDS = {
  // v5.1 canonical lanes (single source of truth).
  ARCHITECT_PLAN: ['pre-mortem', 'reversibility', 'user-pressure', 'first-principles'],
  DISCOVERY:      ['systems-thinking', 'bayesian-updating', 'analogical-reasoning'],
  DEEP_RESEARCH:  ['systems-thinking', 'bayesian-updating', 'analogical-reasoning'],
  IMPLEMENT:      ['pareto-principle', 'bottlenecks', 'critical-path', 'reductionism'],
  DEBUG_DIAG:     ['5-whys-plus', 'ooda-loop', 'root-cause', 'rubber-duck-debugging'],
  FIX:            ['first-principles', 'rubber-duck-debugging', 'root-cause', 'reductionism'],
  CODE_REVIEW:    ['bayesian-updating', 'confirmation-bias', 'inversion', 'adversarial'],
  WRITE_TESTS:    ['inversion', 'pareto-principle', 'critical-path'],
  VERIFY_BATCH_GATE: ['pre-mortem', 'second-order-thinking', 'inversion'],
  PLAN_GATE:      ['pre-mortem', 'inversion', 'user-pressure'],
  LESSON_WRITE:   ['first-principles', 'comparative-advantage'],

  // Aliases for older node names used by flows and worker prompts. Each alias
  // returns the same list as its v5.1 equivalent.
  PLAN:           ['pre-mortem', 'reversibility', 'user-pressure', 'first-principles'],
  BUILD:          ['pareto-principle', 'bottlenecks', 'critical-path', 'reductionism'],
  BUILD_PERSIST:  ['pareto-principle', 'bottlenecks', 'critical-path'],
  BUILD_AUTO:     ['pareto-principle', 'first-principles', 'critical-path'],
  DEBUG:          ['5-whys-plus', 'ooda-loop', 'root-cause', 'rubber-duck-debugging'],
  REVIEW_CODE:    ['bayesian-updating', 'confirmation-bias', 'inversion', 'adversarial'],
  REVIEW_PLAN:    ['pre-mortem', 'inversion', 'user-pressure'],
  QA:             ['bayesian-updating', 'inversion'],
  VERIFY:         ['bayesian-updating', 'inversion', 'verification-before-completion'],
  INTERVIEW:      ['inversion', 'comparative-advantage', 'first-principles'],
  RESEARCH:       ['systems-thinking', 'bayesian-updating', 'analogical-reasoning'],
  GO_NOGO:        ['pre-mortem', 'second-order-thinking', 'reversibility'],
  RELEASE:        ['pre-mortem', 'second-order-thinking'],
  HEAVY:          ['pareto-principle', 'leverage-points'],
  MECHANICAL:     [],
};
```

- [ ] **Step 2: Make `thinkingCmd` list v5.1 names first**

Find the default `case` at the bottom of `thinkingCmd` (currently lines 57–62) that prints `usage` + `lanes`. Update the `lanes` value to surface v5.1 first:

```javascript
      print({
        usage: 'maestro.mjs thinking <list|for-lane <LANE>|show <name>>',
        canonicalLanes: Object.keys(LANE_RECOMMENDS).filter((k) =>
          ['ARCHITECT_PLAN','DISCOVERY','DEEP_RESEARCH','IMPLEMENT','DEBUG_DIAG','FIX','CODE_REVIEW','WRITE_TESTS','VERIFY_BATCH_GATE','PLAN_GATE','LESSON_WRITE','HEAVY','MECHANICAL'].includes(k)
        ),
        aliasLanes: Object.keys(LANE_RECOMMENDS).filter((k) =>
          !['ARCHITECT_PLAN','DISCOVERY','DEEP_RESEARCH','IMPLEMENT','DEBUG_DIAG','FIX','CODE_REVIEW','WRITE_TESTS','VERIFY_BATCH_GATE','PLAN_GATE','LESSON_WRITE','HEAVY','MECHANICAL'].includes(k)
        ),
      });
```

- [ ] **Step 3: Verify the v5.1 names return non-empty lists**

Run (POSIX):
```bash
node -e "import('./C:/Users/ADMIN/.claude/skills/maestro/scripts/maestro-thinking.mjs').then(m => { for (const l of ['ARCHITECT_PLAN','IMPLEMENT','DEBUG_DIAG','CODE_REVIEW','VERIFY_BATCH_GATE','PLAN_GATE','LESSON_WRITE']) { const r = m.thinkingForLane(l); console.log(l + '=' + (r && r.length ? 'OK('+r.length+')' : 'EMPTY')); } })"
```
Expected stdout shows every line ending in `OK(N)` where N ≥ 1.

Run (POSIX) — backward compat:
```bash
node -e "import('./C:/Users/ADMIN/.claude/skills/maestro/scripts/maestro-thinking.mjs').then(m => { const a = m.thinkingForLane('BUILD'); const b = m.thinkingForLane('IMPLEMENT'); console.log(JSON.stringify(a)===JSON.stringify(b) ? 'BUILD=IMPLEMENT_OK' : 'MISMATCH'); })"
```
Expected: `BUILD=IMPLEMENT_OK`.

---

## Task 4 (HIGH, axis 1) — Rewrite `references/lanes.md` body in v5.1 vocabulary

**Files:**
- Modify: `C:\Users\ADMIN\.claude\skills\maestro\references\lanes.md`

**Interfaces:**
- Consumes: existing v5.0 lane sections (INTERVIEW / GOAL / PLAN / RESEARCH / BUILD / BUILD_PERSIST / BUILD_AUTO / QA / VERIFY / DEBUG / FIX / RELEASE / MECHANICAL / HEAVY).
- Produces: a body whose canonical sections are the v5.1 lanes (ARCHITECT_PLAN / DISCOVERY / DEEP_RESEARCH / IMPLEMENT / DEBUG_DIAG / FIX / CODE_REVIEW / WRITE_TESTS / VERIFY_BATCH_GATE / PLAN_GATE / LESSON_WRITE / HEAVY / MECHANICAL). v5.0 sections become short alias boxes.

- [ ] **Step 1: Rewrite the existing `## INTERVIEW` / `## GOAL` / `## PLAN` / `## RESEARCH` / `## BUILD` / `## BUILD_PERSIST` / `## BUILD_AUTO` / `## QA` / `## VERIFY` / `## DEBUG` / `## FIX` / `## RELEASE` / `## MECHANICAL` / `## HEAVY` section bodies**

Replace the body of every existing v5.0 lane section with the v5.1 equivalent while preserving the heading. Each section needs:
- exec tier
- returns-to-Opus-main format (structured pack)
- gate criteria
- falsification shell command
- alias note where applicable

Example transformation (apply this pattern to every v5.0 section; the section shown is for `PLAN → ARCHITECT_PLAN`):

Replace the body of `## PLAN  *(the only lane where Opus writes)*` with:

```markdown
## ARCHITECT_PLAN *(formerly `PLAN`; the only authoring lane Opus runs in its own context)*

- **Skill:** `superpowers:writing-plans` (Planner → Architect → Critic, strictly sequential).
- **When:** any non-trivial or vague build/refactor; risky blast radius; before ralph/autopilot/team.
- **Exec tier:** Opus (in **own** context, not main — writes plan file `.omc/maestro/context/plan-{id}.md`).
- **Returns to Opus main:** the plan file path. NEVER the inline plan text.
- **Gate:** PLAN_GATE (`loop ≤ 2`) — see §"Two Opus gates" below.
- **Falsification:** `node maestro.mjs plan new "<prompt>"` must produce a file under `.omc/maestro/context/plan-*.md` whose first 5 lines contain `## Goal` and at least one falsifiable acceptance criterion.
- **Alias:** v5.0 callers using lane `PLAN` are routed through `aliasOf("PLAN")` in `scripts/maestro.mjs` and resolve to `ARCHITECT_PLAN`.
```

- [ ] **Step 2: Insert canonical v5.1 sections in this exact order after the `## HEAVY` section, before `## Default chains`**

```markdown
## DISCOVERY *(new canonical; alias for v5.0 inline mapping in FEATURE flow)*
- **Skill:** none — direct read of `facts.json` + `sourcemap.json`.
- **When:** every flow starts here unless explicitly skipped.
- **Exec tier:** Haiku (subagent).
- **Returns to Opus main:** structured pack `{summary, evidence:[]}` ≤ 500 tokens; longer output → file.
- **Gate:** none standalone; consumed by ARCHITECT_PLAN.
- **Falsification:** `node maestro.mjs thinking for-lane DISCOVERY` returns a non-empty array.

## DEEP_RESEARCH *(new canonical)*
- **Skill:** `superpowers:deep-research` (citations required).
- **When:** the flow has a question whose answer is "compare approaches / what's the state of the art / benchmark".
- **Exec tier:** Haiku (+ `exa`/`web_search` as available).
- **Returns:** structured pack with per-source `[FINDING] [EVIDENCE] [CONFIDENCE] [SOURCE]` lines.
- **Gate:** cross-validation stage inside `deep-research`.
- **Falsification:** `node maestro.mjs thinking for-lane DEEP_RESEARCH` returns a non-empty array.

## IMPLEMENT *(formerly `BUILD` on sonnet; v5.1 makes Sonnet the code owner)*
- **Skill:** `superpowers:subagent-driven-development`.
- **When:** well-scoped implementation that parallelizes into independent waves.
- **Exec tier:** Sonnet (Haiku for trivial sub-items).
- **Returns:** `{status, artifacts[], evidence}` per worker.
- **Gate:** CODE_REVIEW + VERIFY_BATCH_GATE downstream. `sensors --run` is the live check.
- **Falsification:** `node maestro.mjs thinking for-lane IMPLEMENT` returns a non-empty array; `node maestro.mjs route "implement X"` returns JSON containing `canonicalLane: "IMPLEMENT"`.

## DEBUG_DIAG *(formerly `DEBUG`; diagnosis only)*
- **Skill:** `superpowers:systematic-debugging`.
- **Exec tier:** Sonnet.
- **Returns:** `{rootCause, evidence, fixLocation}` — NO edit performed.
- **Gate:** FIX lane must consume this output before editing source.
- **`commanderMayEdit: false`, `handoffTo: FIX`.** Route enforces this.
- **Falsification:** `node maestro.mjs thinking for-lane DEBUG_DIAG` returns a non-empty array.

## FIX *(apply diagnosed fix only; never auto-trigger without a DEBUG_DIAG output)*
- **Skill:** `superpowers:test-driven-development` (RED-then-GREEN).
- **Exec tier:** Sonnet (Haiku if mechanical).
- **Returns:** `{status, artifacts[], evidence}` per worker.
- **Gate:** VERIFY_BATCH_GATE.
- **Falsification:** `node maestro.mjs thinking for-lane FIX` returns a non-empty array.

## CODE_REVIEW *(Sonnet code-owner reviewing IMPLEMENT/FIX diffs vs plan spec)*
- **Skill:** `superpowers:verification-before-completion` + `superpowers:receiving-code-review`.
- **Exec tier:** Sonnet.
- **Returns:** `{issues[], severity[], file:line refs}`.
- **Gate:** VERIFY_BATCH_GATE reads the review pack.
- **Falsification:** `node maestro.mjs thinking for-lane CODE_REVIEW` returns a non-empty array.

## WRITE_TESTS *(Haiku writes the red tests; promoted before IMPLEMENT in FEATURE_TDD)*
- **Skill:** `superpowers:test-driven-development`.
- **Exec tier:** Haiku.
- **Returns:** `{testFiles[], coverageGaps[]}`.
- **Gate:** `sensors --run` shows red BEFORE IMPLEMENT runs.
- **Falsification:** `node maestro.mjs thinking for-lane WRITE_TESTS` returns a non-empty array.

## VERIFY_BATCH_GATE *(one fat Opus request that reads review pack + sensor tail)*
- **Skill:** none (gate, Opus in main).
- **Exec tier:** Opus (gate, in main session).
- **Returns:** `{decision: ACCEPT | BOUNCE-TO-FIX | ESCALATE, notes}`.
- **Gate:** itself — Opus decides; loop ≤ 3.
- **Falsification:** `node maestro.mjs thinking for-lane VERIFY_BATCH_GATE` returns a non-empty array.

## PLAN_GATE *(one fat Opus request that reads plan file)*
- **Skill:** none (gate).
- **Exec tier:** Opus (gate, in main session).
- **Returns:** `{decision: APPROVE | REVISE | REJECT, feedback}`.
- **Gate:** itself; loop ≤ 2.
- **Falsification:** `node maestro.mjs thinking for-lane PLAN_GATE` returns a non-empty array.

## LESSON_WRITE *(Opus writes lessons.json after every gate decision)*
- **Skill:** `superpowers:remember`.
- **Exec tier:** Opus (in main).
- **Returns:** confirmation.
- **Gate:** none; mandatory at the end of every flow.
- **Falsification:** after any flow, `node maestro.mjs lessons list | grep -c <tag>` returns ≥ 1.
```

- [ ] **Step 3: Replace the v5.0 default-chains section with v5.1 chains**

Find the `## Default chains (from \`route\`'s suggestedChain)` block (currently 7 lines). Replace it with:

```markdown
## Default chains (v5.1, from `route`'s suggestedChain)

Each chain is the v5.1 canonical; v5.0 chain names resolve via the alias table.

- INTERVIEW → ARCHITECT_PLAN → PLAN_GATE → IMPLEMENT → CODE_REVIEW → VERIFY_BATCH_GATE → LESSON_WRITE
- ARCHITECT_PLAN → PLAN_GATE → IMPLEMENT → VERIFY_BATCH_GATE → LESSON_WRITE
- DEEP_RESEARCH → ARCHITECT_PLAN
- IMPLEMENT / IMPLEMENT_PERSIST / IMPLEMENT_AUTO → CODE_REVIEW → VERIFY_BATCH_GATE → LESSON_WRITE
- HEAVY → spot-check → VERIFY_BATCH_GATE → LESSON_WRITE
- DEBUG_DIAG → FIX → CODE_REVIEW → VERIFY_BATCH_GATE → LESSON_WRITE
- VERIFY_BATCH_GATE → RELEASE → LESSON_WRITE
```

- [ ] **Step 4: Verify**

Run (POSIX):
```bash
grep -c "^## ARCHITECT_PLAN" "C:/Users/ADMIN/.claude/skills/maestro/references/lanes.md"
```
Expected: `1`.

Run (POSIX):
```bash
grep -c "^## VERIFY_BATCH_GATE" "C:/Users/ADMIN/.claude/skills/maestro/references/lanes.md"
```
Expected: `1`.

Run (POSIX):
```bash
grep -c "^## DEBUG_DIAG" "C:/Users/ADMIN/.claude/skills/maestro/references/lanes.md"
```
Expected: `1`.

---

## Task 5 (MEDIUM, axis 2) — Extract `PLAN_GATE_MAX_ROUNDS=2` and `VERIFY_BATCH_GATE_MAX_ROUNDS=3` as constants

**Files:**
- Modify: `C:\Users\ADMIN\.claude\skills\maestro\scripts\maestro.mjs`
- Modify: `C:\Users\ADMIN\.claude\skills\maestro\SKILL.md` (replace hardcoded numbers in `Loop boundaries` section)

**Interfaces:**
- Consumes: existing `LANES` const block and the inlined numbers `2` and `3` in SKILL.md.
- Produces: top-level `PLAN_GATE_MAX_ROUNDS` and `VERIFY_BATCH_GATE_MAX_ROUNDS` constants; a `gateLoopCeiling(laneName)` helper.

- [ ] **Step 1: Add constants near the LANES declaration**

Find the `const LANES = {` line (around line 80). Insert the following block **immediately above** it:

```javascript
// ---------------------------------------------------------------------------
// Loop ceilings (deterministic). See design §6 / §4.2. Defined as constants so
// SKILL.md, references/flows.md, and the drive loop reference the same source
// of truth.
// ---------------------------------------------------------------------------
const PLAN_GATE_MAX_ROUNDS         = 2;   // ARCHITECT_PLAN → PLAN_GATE retries
const VERIFY_BATCH_GATE_MAX_ROUNDS = 3;   // IMPLEMENT → CODE_REVIEW → VERIFY_BATCH_GATE retries
function gateLoopCeiling(laneName) {
  if (laneName === 'PLAN_GATE')          return PLAN_GATE_MAX_ROUNDS;
  if (laneName === 'VERIFY_BATCH_GATE')  return VERIFY_BATCH_GATE_MAX_ROUNDS;
  return null;
}
```

- [ ] **Step 2: Export `gateLoopCeiling` (so SKILL.md / tests can introspect it)**

Find the existing `export { ... }` block at the bottom of `maestro.mjs` (look for the line that starts with `export {` near the bottom). Add `gateLoopCeiling` and the two constants to the export set:

```javascript
export { ..., PLAN_GATE_MAX_ROUNDS, VERIFY_BATCH_GATE_MAX_ROUNDS, gateLoopCeiling };
```

If the export pattern uses individual exports (`export function`, `export const`), add:

```javascript
export const PLAN_GATE_MAX_ROUNDS         = PLAN_GATE_MAX_ROUNDS;
export const VERIFY_BATCH_GATE_MAX_ROUNDS = VERIFY_BATCH_GATE_MAX_ROUNDS;
export function gateLoopCeiling(laneName) { ... }
```
(or hoist the const declarations to be `export const` directly in step 1).

- [ ] **Step 3: Update SKILL.md to reference the constants by name**

Find the section under `## Loop boundaries (deterministic, không tùy ý)` (around line 240). Replace:
- `ARCHITECT_PLAN loop: tối đa 3 vòng review` with `ARCHITECT_PLAN loop: tối đa `PLAN_GATE_MAX_ROUNDS` vòng review (= 2, exported from \`scripts/maestro.mjs\`).
- `IMPLEMENT → VERIFY_CODE: tối đa 3 vòng fix` with `IMPLEMENT → CODE_REVIEW → VERIFY_BATCH_GATE: tối đa `VERIFY_BATCH_GATE_MAX_ROUNDS` vòng fix (= 3, exported from \`scripts/maestro.mjs\`).

Also add a one-line note at the top of that section:

```markdown
> Loop ceilings are defined as **exported constants** (`PLAN_GATE_MAX_ROUNDS`,
> `VERIFY_BATCH_GATE_MAX_ROUNDS`) in `scripts/maestro.mjs` so this doc and the
> runtime cannot drift apart.
```

- [ ] **Step 4: Verify**

Run (POSIX):
```bash
node -e "import('./C:/Users/ADMIN/.claude/skills/maestro/scripts/maestro.mjs').then(m => { console.log('PLAN=' + (m.PLAN_GATE_MAX_ROUNDS===2?'OK':'FAIL')); console.log('VERIFY=' + (m.VERIFY_BATCH_GATE_MAX_ROUNDS===3?'OK':'FAIL')); console.log('gate=' + (m.gateLoopCeiling('PLAN_GATE')===2 && m.gateLoopCeiling('VERIFY_BATCH_GATE')===3 && m.gateLoopCeiling('SOMETHING_ELSE')===null ? 'OK':'FAIL')); })"
```
Expected: every line prints `OK`.

Run (POSIX):
```bash
grep -c "PLAN_GATE_MAX_ROUNDS" "C:/Users/ADMIN/.claude/skills/maestro/SKILL.md"
```
Expected: `≥ 1`.

---

## Task 6 (MEDIUM, axis 2) — Add `validateStructuredPack()` to enforce the 500-token subagent cap

**Files:**
- Modify: `C:\Users\ADMIN\.claude\skills\maestro\scripts\maestro.mjs`

**Interfaces:**
- Consumes: documented 500-token cap and required markers (`STATUS`, `LANE`, `ARTIFACTS`, `EVIDENCE`, `NEXT`) from `SKILL.md` §"Subagent output policy".
- Produces: `validateStructuredPack(text)` returning `{ok, tokenCount, missingFields[], warning}`; CLI `node maestro.mjs validate-pack "<text>"`; soft warning in the `drive` loop on > 500-token packs; hard-fail on missing STATUS marker.

- [ ] **Step 1: Add the helper near the top of `maestro.mjs`**

Insert this block **immediately above** the `const LANES = {` declaration (next to where Task 5 placed its constants):

```javascript
// ---------------------------------------------------------------------------
// validateStructuredPack — enforce the v5.1 subagent output contract.
// Per design §4.1: subagent final answer = structured pack STATUS/LANE/ARTIFACTS/
// EVIDENCE/NEXT ≤ 500 tokens. Anything longer or missing required markers is
// rejected so the drive loop can bounce the worker.
// ---------------------------------------------------------------------------
const STRUCTURED_PACK_MAX_TOKENS = 500;
const STRUCTURED_PACK_FIELDS = ['STATUS', 'LANE', 'ARTIFACTS', 'EVIDENCE', 'NEXT'];
function estimateTokens(text) {
  if (!text) return 0;
  // 1 token ≈ 4 chars (OpenAI/Anthropic conservative heuristic).
  return Math.ceil(String(text).length / 4);
}
function validateStructuredPack(text) {
  const body = String(text || '');
  const tokenCount = estimateTokens(body);
  const present = STRUCTURED_PACK_FIELDS.filter((f) =>
    new RegExp(`(^|\\n)\\s*${f}\\s*:`, 'm').test(body)
  );
  const missingFields = STRUCTURED_PACK_FIELDS.filter((f) => !present.includes(f));
  const ok = missingFields.length === 0; // missing required marker = hard fail
  const warning =
    tokenCount > STRUCTURED_PACK_MAX_TOKENS
      ? `over 500-token hard cap (estimated ${tokenCount} tokens)`
      : null;
  return { ok, tokenCount, missingFields, warning };
}
```

- [ ] **Step 2: Wire into the `drive` loop after each lane return**

Find the `drive` function (around line 3388) inside the loop. Immediately after `const retryAdvice = sameErrorStuck ? ... : null;` and before the `print({ ...card(d), retrying: true, ... })` line, insert:

```javascript
        const packValidation = validateStructuredPack(f.evidence || '');
        if (!packValidation.ok) {
          print({ ...card(d), packHardFail: true, missingFields: packValidation.missingFields, reason: 'subagent output missing required structured-pack markers — bounce to worker' });
        }
        if (packValidation.warning) {
          print({ ...card(d), packSoftWarning: true, warning: packValidation.warning });
        }
```

- [ ] **Step 3: Export the validator and add a CLI subcommand**

Find the dispatcher near the bottom of `maestro.mjs` (the `switch`/`case` for subcommands; look for `case "thinking"` and `case "lessons"`). Add:

```javascript
  case "validate-pack": {
    const text = rest.join(' ');
    const result = validateStructuredPack(text);
    print(result);
    if (!result.ok) process.exit(2);  // exit 2 = hard-fail
    if (result.warning) process.exit(3); // exit 3 = soft warning
    process.exit(0);
  }
    break;
```

(Also add `validateStructuredPack` to the export set, like `gateLoopCeiling` in Task 5.)

- [ ] **Step 4: Verify**

Run (POSIX) — well-formed pack passes:
```bash
node "C:/Users/ADMIN/.claude/skills/maestro/scripts/maestro.mjs" validate-pack "$(printf 'STATUS: PASS\nLANE: IMPLEMENT\nARTIFACTS: src/foo.ts\nEVIDENCE: file:line\nNEXT: ship\n')" >/dev/null
echo "exit=$?"
```
Expected: `exit=0`.

Run (POSIX) — missing STATUS hard-fails:
```bash
node "C:/Users/ADMIN/.claude/skills/maestro/scripts/maestro.mjs" validate-pack "LANE: IMPLEMENT" >/dev/null
echo "exit=$?"
```
Expected: `exit=2`.

Run (POSIX) — oversize soft-warns (exit 3):
```bash
node "C:/Users/ADMIN/.claude/skills/maestro/scripts/maestro.mjs" validate-pack "$(printf 'STATUS: PASS\nLANE: IMPLEMENT\nARTIFACTS: a\nEVIDENCE: a\nNEXT: a\n%s' "$(yes x | head -c 4000 | tr -d '\n')")" >/dev/null
echo "exit=$?"
```
Expected: `exit=3`.

---

## Task 7 (MEDIUM, axis 2) — Make `sameErrorStuck` actually auto-escalate

**Files:**
- Modify: `C:\Users\ADMIN\.claude\skills\maestro\scripts\maestro.mjs` around line 3409.

**Interfaces:**
- Consumes: existing `sameErrorStuck` detection and the `attempts` counter.
- Produces: a path where 2× identical failure with `roundCount >= 2` writes a lesson and exits the drive loop with status `ESCALATED`, instead of looping to `maxRounds`.

- [ ] **Step 1: Locate the `sameErrorStuck` detection block**

The current code (lines 3407–3416) looks approximately like:

```javascript
        const sameErrorStuck = recentRetries.length >= 2 && sigNorm && recentRetries.every(h => normalizeSig(h.evidence) === sigNorm);
        const retryAdvice = sameErrorStuck
          ? ...
        print({ ...card(d), retrying: true, attempts: d.attempts[d.cursor], maxRounds, sameErrorStuck, sigNorm: sigNorm?.slice(0, 60) || null, priorFailureContext, advice: retryAdvice });
```

Replace this block with:

```javascript
        const sameErrorStuck = recentRetries.length >= 2 && sigNorm && recentRetries.every(h => normalizeSig(h.evidence) === sigNorm);
        const retryAdvice = sameErrorStuck ? 'bouncing back to plan review — repeated identical failure suggests plan/spec error' : null;

        if (sameErrorStuck && (d.attempts?.[d.cursor] || 0) >= 2) {
          autoLesson(node.lane || "ANY",
            `ESCALATED: same error on ${node.node} ×${d.attempts[d.cursor]}`,
            (f.evidence || "").slice(0, 200),
            'same-error-stuck loop guard');
          d.status = "ESCALATED";
          print({ ...card(d), escalated: true, reason: 'sameErrorStuck=true AND attempts≥2 — wrote lesson + exited', attempts: d.attempts[d.cursor], sigNorm: sigNorm?.slice(0, 60) || null });
          // Persist state + return the ESCALATED run-card.
          if (typeof save === 'function') save();
          return;
        }

        print({ ...card(d), retrying: true, attempts: d.attempts[d.cursor], maxRounds, sameErrorStuck, sigNorm: sigNorm?.slice(0, 60) || null, priorFailureContext, advice: retryAdvice });
```

- [ ] **Step 2: Add an `ESCALATED` entry to the documented run-card status table**

The existing `card(d)` function (called from `print` above) renders a `status` field. After this change, callers can see `status: "ESCALATED"`. Confirm that `card(d)` already passes `d.status` through (search the function body for `d.status`). If not, add it.

- [ ] **Step 3: Verify with a tiny synthetic loop run**

The cleanest e2e check is a synthetic drive run. Since `sameErrorStuck` triggers off real evidence, use this PowerShell helper:

```powershell
$env:OMC_TEST_STUCK = "1"
cd "C:\Users\ADMIN\.claude\skills\maestro"
node scripts/maestro.mjs drive start FEATURE
# Now feed two identical failing evidence dumps to the current cursor:
$json1 = '{"status":"fail","evidence":"Error: ETIMEDOUT connecting to registry"}'
$json2 = '{"status":"fail","evidence":"Error: ETIMEDOUT connecting to registry"}'
node scripts/maestro.mjs drive done --evidence "$json1"
node scripts/maestro.mjs drive done --evidence "$json2"
node scripts/maestro.mjs drive status | tee status.json
```
Expected: `status.json` contains `"status":"ESCALATED"` and at least one `lessons.json` entry with `ESCALATED:` in the rule.

(POSIX equivalent if the harness supports it: substitute the `node` calls.)

If a full drive-loop integration test is unavailable in this sandbox, write a focused unit test by importing the module:

```bash
node -e "
  import('./C:/Users/ADMIN/.claude/skills/maestro/scripts/maestro.mjs').then(m => {
    const v = m.validateStructuredPack('STATUS: FAIL\nLANE: IMPLEMENT\nARTIFACTS: x\nEVIDENCE: Error: ETIMEDOUT\nNEXT: retry');
    console.log('validator exported: ' + (v && v.ok ? 'OK' : 'NO'));
  });
"
```

- [ ] **Step 4: Verify that the drive-loop exit on escalation is observable**

A heuristic check: after Task 7 Step 3, run `node scripts/maestro.mjs drive status` again and grep for `"ESCALATED"`:

```bash
node "C:/Users/ADMIN/.claude/skills/maestro/scripts/maestro.mjs" drive status | grep -c ESCALATED
```
Expected: `≥ 1`.

---

## Task 8 (LOW, axis 1) — Fix `references/ly-tri-truoc-ap-luc.md` stale PLAN reference

**Files:**
- Modify: `C:\Users\ADMIN\.claude\skills\maestro\references\ly-tri-truoc-ap-luc.md`

**Interfaces:**
- Consumes: v5.1 lane canonical name `ARCHITECT_PLAN` and `LANE_ALIASES` in `scripts/maestro.mjs`.
- Produces: a doc whose `Why PLAN only` / `Companion skill` sections name the v5.1 canonical lane.

- [ ] **Step 1: Replace `## Why PLAN only` body**

Find the `## Why PLAN only` section heading and its single body paragraph (lines 29–30). Replace the body paragraph with:

```markdown
Scope decision: the rule is injected into the `ARCHITECT_PLAN` lane (v5.1 canonical; the
v5.0 alias `PLAN` still resolves through `LANE_ALIASES` in `scripts/maestro.mjs`)
because that's where Opus authors and where the cost-of-reversal is highest. Lighter
review nodes (`CODE_REVIEW`, `GO_NOGO`) don't need the explicit injection — they don't
carry the same sycophancy risk profile.
```

- [ ] **Step 2: Update the `## Companion skill` cross-reference if it still mentions `PLAN`**

Find the `## Companion skill` section (around line 32). If the body mentions `PLAN` lane by name, replace with `ARCHITECT_PLAN (v5.1; alias \`PLAN\` still resolves via \`scripts/maestro.mjs\`'s \`LANE_ALIASES\` table)`. If it only mentions the skill file path, no change needed.

- [ ] **Step 3: Verify**

Run (POSIX):
```bash
grep -c "ARCHITECT_PLAN" "C:/Users/ADMIN/.claude/skills/maestro/references/ly-tri-truoc-ap-luc.md"
```
Expected: `≥ 1`.

Run (POSIX):
```bash
grep -E "^\*\*Scope decision.*\binjected into\b.*\bPLAN\b\s*$" "C:/Users/ADMIN/.claude/skills/maestro/references/ly-tri-truoc-ap-luc.md"
```
Expected: no match (the stale phrase is gone).

---

## Acceptance Regression Sweep

After all 8 tasks complete, run this single sweep and confirm every line:

```bash
# Task 1 — Windows path bug fixed.
echo '{"tool":"Write","model":"opus","input":{"file_path":".omc\\maestro\\context\\plan-x.md"}}' | node "C:/Users/ADMIN/.claude/skills/maestro/hooks/PreToolUse.mjs" | grep -c '"decision":"allow"'
# Expected: 1

# Task 2 — flows.md uses v5.1 vocabulary.
grep -c "PLAN_GATE" "C:/Users/ADMIN/.claude/skills/maestro/references/flows.md"
grep -c "VERIFY_BATCH_GATE" "C:/Users/ADMIN/.claude/skills/maestro/references/flows.md"
# Expected: ≥ 1 each.

# Task 3 — thinking returns non-empty for every v5.1 lane.
node -e "import('./C:/Users/ADMIN/.claude/skills/maestro/scripts/maestro-thinking.mjs').then(m => { const lanes = ['ARCHITECT_PLAN','DISCOVERY','DEEP_RESEARCH','IMPLEMENT','DEBUG_DIAG','FIX','CODE_REVIEW','WRITE_TESTS','VERIFY_BATCH_GATE','PLAN_GATE','LESSON_WRITE']; const bad = lanes.filter(l => !(m.thinkingForLane(l) || []).length); console.log(bad.length === 0 ? 'OK' : 'FAIL:' + bad.join(',')); })"

# Task 4 — lanes.md has v5.1 sections.
grep -c "^## ARCHITECT_PLAN" "C:/Users/ADMIN/.claude/skills/maestro/references/lanes.md"
grep -c "^## VERIFY_BATCH_GATE" "C:/Users/ADMIN/.claude/skills/maestro/references/lanes.md"
grep -c "^## DEBUG_DIAG" "C:/Users/ADMIN/.claude/skills/maestro/references/lanes.md"
# Expected: 1 each.

# Task 5 — constants exported.
node -e "import('./C:/Users/ADMIN/.claude/skills/maestro/scripts/maestro.mjs').then(m => console.log(m.PLAN_GATE_MAX_ROUNDS===2 && m.VERIFY_BATCH_GATE_MAX_ROUNDS===3 ? 'OK' : 'FAIL'))"

# Task 6 — validator + CLI.
node "C:/Users/ADMIN/.claude/skills/maestro/scripts/maestro.mjs" validate-pack "STATUS: PASS
LANE: IMPLEMENT
ARTIFACTS: src/foo.ts
EVIDENCE: file:line
NEXT: ship" >/dev/null 2>&1
echo "exit=$?"
# Expected: exit=0

# Task 7 — sameErrorStuck path is reachable (synthetic check below).

# Task 8 — Vietnamese doc updated.
grep -c "ARCHITECT_PLAN" "C:/Users/ADMIN/.claude/skills/maestro/references/ly-tri-truoc-ap-luc.md"
# Expected: ≥ 1

# Regression: existing v5.0 aliases still resolve.
node -e "import('./C:/Users/ADMIN/.claude/skills/maestro/scripts/maestro.mjs').then(m => console.log(typeof m.aliasOf === 'function' && m.aliasOf('VERIFY_CODE') === 'CODE_REVIEW' ? 'OK' : 'FAIL'))"

# Regression: existing CLI subcommands still work.
node "C:/Users/ADMIN/.claude/skills/maestro/scripts/maestro.mjs" help >/dev/null 2>&1; echo "help=$?"
node "C:/Users/ADMIN/.claude/skills/maestro/scripts/maestro.mjs" tiers >/dev/null 2>&1; echo "tiers=$?"
node "C:/Users/ADMIN/.claude/skills/maestro/scripts/maestro.mjs" route "add dark mode" >/dev/null 2>&1; echo "route=$?"
# Expected: each prints exit=0
```

If any line prints `FAIL` or a non-zero `exit=`, re-open that task and re-run its falsification test.

## Self-Review

**1. Axis-by-axis recheck (from the audit verdict):**

| Axis | Gaps touched | Re-check command |
|------|--------------|------------------|
| 3 (correctness) | Gap 1 | Task 1 Step 4 echo-pipe test |
| 1 (documentation/vocabulary) | Gaps 2, 4, 8 | Task 2/4/8 grep counts |
| 4 (completeness) | Gap 3 | Task 3 Step 3 array-check |
| 2 (structure/determinism) | Gaps 5, 6, 7 | Task 5/6/7 node smoke tests |

**2. Design §11 (acceptance criteria) recheck:**

- [ ] SKILL.md references the new constants (Task 5) — does NOT need a rewrite; v5.1 architecture is already in place per the previous plan.
- [ ] references/lanes.md updated (Task 4) — addresses §11 #2.
- [ ] references/flows.md updated (Task 2) — addresses §11 "Flow documentation".
- [ ] hooks/PreToolUse.mjs updated correctly across Windows + POSIX (Task 1) — addresses §11 #7.
- [ ] scripts/maestro.mjs exposes validateStructuredPack, gateLoopCeiling, and the two constants (Tasks 5/6) — addresses §11 #8.
- [ ] No new files except this plan; backward-compat for v5.0 lane names preserved (Tasks 2/3/4 alias notes + aliasOf in maestro.mjs).

**3. Placeholder scan:** No "TBD" / "TODO" / "implement later" in plan steps. Every code step shows literal code or the find/replace target.

**4. Specificity check:** Each task names the exact file path and provides either the literal insertion block or a concrete `find/replace` anchor. A Haiku subagent that has never seen this codebase can execute each step without further clarification.

**5. Token-budget check:** The plan itself fits within Opus output budget for a single ARCHITECT_PLAN lane; tasks are individually < 500 tokens when you count the diff blocks (some 2–3k chars per task including prose). Haiku can ingest this plan in one read.

---

## Execution Handoff

Plan complete and saved to `C:\Users\ADMIN\.claude\skills\maestro\docs\superpowers\specs\2026-07-04-maestro-v5-1-iteration-plan.md`. Two execution options:

1. **Subagent-Driven (recommended)** — dispatch a fresh subagent per task; spot-check Tasks 1, 2, and 6 (highest priority).
2. **Inline Execution** — execute tasks sequentially with review checkpoints.

Both paths end with the **Acceptance Regression Sweep** at the top of this document.
