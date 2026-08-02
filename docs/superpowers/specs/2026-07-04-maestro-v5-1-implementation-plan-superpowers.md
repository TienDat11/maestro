# Maestro v5.1 Implementation Plan — Opus-Main + Subagent-Isolation Architecture

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refactor maestro from v5.0 "Haiku-first executor + Sonnet-verify" to v5.1 "Opus-main + subagent-isolation" per design spec at `C:\Users\ADMIN\.claude\skills\maestro\docs\superpowers\specs\2026-07-04-maestro-v5-1-design.md`.

**Architecture:** Opus becomes the main-session commander (instead of a subagent). Sonnet is the code owner (implements + reviews). Haiku is the cheapest exec/research/web worker. Two Opus gates per flow (PLAN_GATE, VERIFY_BATCH_GATE). Subagent final answer is hard-capped at 500 tokens + structured pack contract. No new file formats; `maestro.mjs` subcommands preserved.

**Tech Stack:** Node.js ≥ 18, ESM, Markdown skill files, Claude Code PreToolUse hook (`hooks/PreToolUse.mjs`).

## Global Constraints

- Skill root (all paths relative): `C:\Users\ADMIN\.claude\skills\maestro\`
- Bash commands use forward-slash paths inside the script (POSIX). Use absolute paths for tools.
- Keep `maestro.mjs route`, `sensors`, `drive`, `state`, `bootstrap`, `sourcemap`, `facts`, `pattern`, `thinking`, `lessons`, `audit`, `doctor`, `tiers`, `cost`, `help` all functional after edits.
- Do NOT change storage layout (facts.json, sourcemap.json, lessons.json stay).
- Do NOT introduce new file formats or schemas.
- All falsification tests must be shell commands the implementer can run from skill root.
- Each task must end with a passing verify command before moving on.

---

## Task 1: Update CHANGELOG.md to v5.1

**Files:**
- Modify: `C:\Users\ADMIN\.claude\skills\maestro\CHANGELOG.md`

**Interfaces:**
- Consumes: existing v4.3.0 entry as template.
- Produces: v5.1.0 entry at top, v4.3.0 preserved below.

- [ ] **Step 1: Prepend v5.1.0 entry**

Add the following block at the very top of `CHANGELOG.md` (before the existing `## v4.3.0 (2026-06-29)` heading):

```markdown
## v5.1.0 (2026-07-04)

### Architecture shift — Opus-main + subagent-isolation
- Opus is now the main-session commander (not a subagent). Two Opus gates per flow: PLAN_GATE (after ARCHITECT_PLAN), VERIFY_BATCH_GATE (after CODE_REVIEW + sensors).
- Sonnet moves from "verifier only" to "code owner" — writes IMPLEMENT/FIX code and runs CODE_REVIEW.
- Haiku is the cheapest exec/research/web-search worker (DISCOVERY, DEEP_RESEARCH, HEAVY, MECHANICAL, WRITE_TESTS).
- Subagent final answer hard cap: 500 tokens + structured pack (STATUS / LANE / ARTIFACTS / EVIDENCE / NEXT).

### Documentation
- SKILL.md rewritten for v5.1 architecture.
- references/lanes.md updated to v5.1 lane table (ARCHITECT_PLAN, DISCOVERY, DEEP_RESEARCH, IMPLEMENT, DEBUG_DIAG, FIX, CODE_REVIEW, WRITE_TESTS, VERIFY_BATCH_GATE, PLAN_GATE, LESSON_WRITE, HEAVY, MECHANICAL).
- references/cost-policy.md: removed "Sonnet commander" reference; added subagent-context-isolation guidance with citations to code.claude.com.
- references/request-economy.md: rule changed from "minimize Opus REQUEST count" to "minimize Opus MAIN context".

### Hooks
- hooks/PreToolUse.mjs: Opus Edit/Write now ALLOWED only on `.omc/maestro/context/plan-*.md`, `.omc/maestro/lessons.json`, `.omc/maestro/state.json`. Anything else = BLOCK.
- Sonnet restricted to its lane's allowed scope; Haiku blocked from editing test files.

### CLI
- scripts/maestro.mjs `LANES` table extended with v5.1 lane names (DEBUG_DIAG, CODE_REVIEW, etc.). v5.0 names kept as aliases (VERIFY_CODE → CODE_REVIEW, DEBUG → DEBUG_DIAG, etc.).

```

- [ ] **Step 2: Verify changelog entry exists**

Run (PowerShell):
```powershell
Select-String -Path "C:\Users\ADMIN\.claude\skills\maestro\CHANGELOG.md" -Pattern "## v5\.1\.0 \(2026-07-04\)"
```
Expected: exactly 1 match.

Run (POSIX):
```bash
grep -c "^## v5\.1\.0 (2026-07-04)$" "C:/Users/ADMIN/.claude/skills/maestro/CHANGELOG.md"
```
Expected: `1`

---

## Task 2: Rewrite SKILL.md for v5.1 architecture

**Files:**
- Modify: `C:\Users\ADMIN\.claude\skills\maestro\SKILL.md`

**Interfaces:**
- Consumes: design spec §1–§10 (architecture, lanes, gates, output policy).
- Produces: SKILL.md that names Opus as main-session commander and references v5.1 lanes.

- [ ] **Step 1: Replace the v5.0 banner with v5.1**

Find the line in SKILL.md starting with `# Maestro v5.0 — HAIKU-FIRST EXECUTOR` and replace everything from that line through the next heading `# ## Tầng nhìn kiến trúc v5` (exclusive) with:

```markdown
# Maestro v5.1 — Opus-Main + Subagent-Isolation Architecture

> **Core invariant (v5.1): Opus is the MAIN session; subagents absorb verbose work.**
> Opus owns dispatch + 2 gates (PLAN_GATE, VERIFY_BATCH_GATE). Sonnet owns code (implements + reviews). Haiku owns cheap exec/research/web-search. Subagent final answer ≤ 500 tokens + structured pack. Opus main context stays small.

```

- [ ] **Step 2: Replace the "Tầng nhìn kiến trúc v5" architecture diagram with v5.1 ASCII**

Replace the existing ASCII block (starting at line `\`\`\`` with the `Opus (Commander — NUNCA VIẾT CODE)` header and ending at the closing `\`\`\``) with the following v5.1 block:

```markdown
MAIN SESSION — Opus
  • Reads user request, decides lane, dispatches subagents.
  • Holds routing / 2 gates (PLAN_GATE after ARCHITECT_PLAN; VERIFY_BATCH_GATE after CODE_REVIEW + sensors).
  • Receives ONLY subagent final summary text + structured pack.
  • Context stays small — subagent heavy lifting stays in subagent context.

SUBAGENT POOL (spawned by Opus main)
  • Haiku  → DISCOVERY, DEEP_RESEARCH, HEAVY, MECHANICAL, WRITE_TESTS.
  • Sonnet → IMPLEMENT, DEBUG_DIAG, FIX, CODE_REVIEW.
  • Each subagent owns its own context; main never sees it.
  • Final answer = STATUS / LANE / ARTIFACTS / EVIDENCE / NEXT (≤ 500 tokens; longer output goes to `.omc/maestro/context/{lane}-{flowId}-{ts}.md`).
```

- [ ] **Step 3: Replace the "Lane definitions" table with v5.1 lanes**

Find the section starting with `## Lane definitions` and the Markdown table that follows. Replace the entire table (preserving the heading) with:

```markdown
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
```

- [ ] **Step 4: Add the two-gate loop and subagent-output policy sections after the lane table**

Insert these two new sub-sections (use the existing `### ...` heading style in the file) right after the lane table and before the existing `## Thinking Mode Router` heading:

```markdown
### Two Opus gates per flow

| Gate | When | Input to Opus | Output decision |
|---|---|---|---|
| **PLAN_GATE** | after ARCHITECT_PLAN lane finishes | plan file (`.omc/maestro/context/plan-{id}.md`) | APPROVE / REVISE (loop ≤ 2) / REJECT |
| **VERIFY_BATCH_GATE** | after CODE_REVIEW + sensors run | review pack + sensor tail | ACCEPT / BOUNCE-TO-FIX (loop ≤ 3) / ESCALATE |

Both gates are FAT opus requests — packed with full file content, all worker outputs, and the decision criteria. Opus never re-reads raw code.

### Subagent output policy (v5.1)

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
Hard cap on inline text: 500 tokens. Subagents that ramble waste Opus main context.
```

- [ ] **Step 5: Verify SKILL.md no longer contains v5.0 architecture vocabulary**

Run (POSIX):
```bash
grep -c "HAIKU-FIRST EXECUTOR" "C:/Users/ADMIN/.claude/skills/maestro/SKILL.md"
```
Expected: `0`

Run (POSIX):
```bash
grep -c "Opus-Main + Subagent-Isolation" "C:/Users/ADMIN/.claude/skills/maestro/SKILL.md"
```
Expected: `1`

Run (POSIX):
```bash
grep -c "VERIFY_BATCH_GATE" "C:/Users/ADMIN/.claude/skills/maestro/SKILL.md"
```
Expected: `≥ 1`

---

## Task 3: Update references/lanes.md to v5.1 lane table

**Files:**
- Modify: `C:\Users\ADMIN\.claude\skills\maestro\references\lanes.md`

**Interfaces:**
- Consumes: design spec §5 (Lane definitions).
- Produces: a lane reference doc that lists v5.1 lanes with executor tier.

- [ ] **Step 1: Prepend v5.1 section**

Find the line `# Maestro Lanes — full reference` (line 1). Keep it. Append the following v5.1 banner directly after line 5 (the "The commander (Opus) picks a lane..." paragraph) — find that paragraph and add after its closing line:

```markdown

> **v5.1 lane vocabulary** — the table below maps each v5.1 lane name to its executor tier, role, and contract. The CLAUDE.md / skill front-matter still references the older v5.0 lane names (BUILD, BUILD_PERSIST, BUILD_AUTO, PLAN, RESEARCH, QA, VERIFY, DEBUG, FIX, RELEASE, HEAVY, MECHANICAL) and routes them through the alias table in `scripts/maestro.mjs`. v5.1 introduces new explicit names: ARCHITECT_PLAN, DISCOVERY, DEEP_RESEARCH, IMPLEMENT, DEBUG_DIAG, FIX, CODE_REVIEW, WRITE_TESTS, VERIFY_BATCH_GATE, PLAN_GATE, LESSON_WRITE, HEAVY, MECHANICAL.

### v5.1 lane table (single source of truth)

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
```

- [ ] **Step 2: Verify the new table is present and old DEBUG row no longer mentions Haiku for diagnosis**

Run (POSIX):
```bash
grep -c "ARCHITECT_PLAN" "C:/Users/ADMIN/.claude/skills/maestro/references/lanes.md"
```
Expected: `≥ 1`

Run (POSIX):
```bash
grep -c "VERIFY_BATCH_GATE" "C:/Users/ADMIN/.claude/skills/maestro/references/lanes.md"
```
Expected: `≥ 1`

The existing `## DEBUG` section lower in the file is allowed to remain (it documents the v5.0 lane; the v5.1 alias `DEBUG → DEBUG_DIAG` is handled by maestro.mjs in Task 7). No removal required.

---

## Task 4: Update references/cost-policy.md — remove "Sonnet commander", add subagent-context-isolation

**Files:**
- Modify: `C:\Users\ADMIN\.claude\skills\maestro\references\cost-policy.md`

**Interfaces:**
- Consumes: design spec §1 citations, §8 hook rules.
- Produces: cost-policy.md that drops "Sonnet commander" framing and adds the subagent-context-isolation section.

- [ ] **Step 1: Remove "Sonnet commander" phrasing**

Find every line in `cost-policy.md` that contains the exact phrase `Sonnet commander` (case-insensitive). For each match, edit to remove the phrase:

- Replace `Sonnet commander does` → `Sonnet code owner does`
- Replace `Sonnet COMMANDER does` → `Sonnet code owner does`
- Replace `(was a "Sonnet commander" in v5.0 but v5.1 makes Sonnet the code owner)` if found, with the same replacement.
- Replace any other `Sonnet commander` → `Sonnet code owner`.

Run before edit to enumerate:
```bash
grep -n -i "sonnet commander" "C:/Users/ADMIN/.claude/skills/maestro/references/cost-policy.md"
```

- [ ] **Step 2: Add the Subagent context isolation section**

Append to the end of `cost-policy.md` (after the "Hard-block hooks for Opus (v3)" section):

```markdown

## Subagent context isolation (v5.1)

Opus runs in MAIN, not as a subagent. The expensive resource is now **Opus main-context token volume**, not Opus request count. Anthropic docs confirm subagent final text returns ~isolated from main context:

> "Only the subagent's final text response comes back to your context, plus a small metadata trailer with token counts and duration."
> — code.claude.com/docs/en/context-window

> "Delegate these to subagents so the verbose output stays in the subagent's context while only a summary returns to your main conversation."
> — code.claude.com/docs/en/costs

Implication for cost:
- Spawn subagents aggressively; verbose work stays in subagent context.
- Subagent final answer is hard-capped at 500 tokens + structured pack (STATUS / LANE / ARTIFACTS / EVIDENCE / NEXT).
- If subagent output would exceed 500 tokens, it writes to `.omc/maestro/context/{lane}-{flowId}-{timestamp}.md` and returns only the file path.
- Opus main context holds: dispatch instructions + aggregated summaries + decision — never raw source.
```

- [ ] **Step 3: Verify "Sonnet commander" is gone and new section is present**

Run (POSIX):
```bash
grep -c -i "sonnet commander" "C:/Users/ADMIN/.claude/skills/maestro/references/cost-policy.md"
```
Expected: `0`

Run (POSIX):
```bash
grep -c "Subagent context isolation" "C:/Users/ADMIN/.claude/skills/maestro/references/cost-policy.md"
```
Expected: `1`

Run (POSIX):
```bash
grep -c "code.claude.com/docs/en/costs" "C:/Users/ADMIN/.claude/skills/maestro/references/cost-policy.md"
```
Expected: `1`

---

## Task 5: Update references/request-economy.md — flip the rule to "minimize Opus MAIN context"

**Files:**
- Modify: `C:\Users\ADMIN\.claude\skills\maestro\references\request-economy.md`

**Interfaces:**
- Consumes: design spec §1 (per-token pricing now, not per-request) and §2 (Opus main holds only summaries).
- Produces: request-economy.md whose Rule 1 is "minimize Opus MAIN context" (not REQUEST count).

- [ ] **Step 1: Update the top-of-file billing-reality paragraph**

Find the paragraph starting with `**Billing reality (this user):** charged PER REQUEST` (line 3). Replace the entire paragraph with:

```markdown
**Billing reality (this user):** charged PER TOKEN, not per request. A 1M-token Opus request costs 10× a 100k-token one. So the scarce, expensive resource is **Opus main-context token volume** — Opus still owns the request budget, but the limiter is what we let INTO the main conversation, not how many Opus turns we make.
```

- [ ] **Step 2: Replace Rule 1 heading and body**

Find `## Rule 1 — Minimize the COUNT of Opus requests` and the bullet list that follows. Replace the heading and the next 5 bullet items (through `delegating to a Sonnet worker ADDS a worker request but REMOVES an Opus request ...`) with:

```markdown
## Rule 1 — Minimize Opus MAIN context volume

- **Spawn subagents; subagents absorb verbosity.** Sonnet/Haiku workers keep their verbose reads, diffs, and tool outputs in their OWN context. Opus main only ever sees the subagent's final structured pack (≤ 500 tokens). Per code.claude.com (2026-07-04): only the subagent's final text response returns to your context.
- **Subagent final answer = structured pack.** Every worker returns STATUS / LANE / ARTIFACTS / EVIDENCE / NEXT. No prose dumps into Opus main.
- **Long output goes to a file.** Plans, code reviews, debug handoffs, and deep research with ≥ 3 sources write to `.omc/maestro/context/{lane}-{flowId}-{timestamp}.md` and reference the path. Opus reads the file only on demand, not by default.
- **Two Opus gates per flow, not per step.** PLAN_GATE and VERIFY_BATCH_GATE are the only fat Opus requests; everything else is a subagent dispatch.
- **Push execution down.** Delegating to a Sonnet/Haiku worker keeps the work in subagent context. The user pays for one main-context final summary, not the whole execution transcript.
```

- [ ] **Step 3: Replace Rule 2 heading and body**

Find `## Rule 2 — Maximize context PER Opus request` and replace the heading and the following bullets with:

```markdown
## Rule 2 — When Opus DOES read context, make it the RIGHT context

The two gate requests (PLAN_GATE, VERIFY_BATCH_GATE) DO pull context into Opus main. Pack them with the minimum that supports the decision:

- **Pack the decision file, not the source.** Opus reads the plan file / review pack — never the raw implementation files.
- **Pack ALL worker outputs at once.** The gate request reads every parallel diff + every gate output in a single request, not one diff per request.
- **Front-load discovery.** Have cheap workers gather everything (files, call graphs, configs, test inventory) so the gate has the complete picture and needs no follow-up subagent round.
- **Structure the pack.** Put the question/decision at the top, then evidence in labeled sections, then a short "what to decide" at the bottom. Workers return *structured* packs precisely so the Opus aggregation stays navigable.

### The caveat — context rot

Fat context helps judgment but extremely long contexts can bury the key fact ("lost in the middle"). Mitigate by **structuring** the packed context: the structured-pack contract is the primary defense.
```

- [ ] **Step 4: Replace the "What this changes vs the old cost-policy" table with v5.1 framing**

Find the table starting with `| Old framing (per-token) | New framing (per-request) |` and replace with:

```markdown
| Old framing (v5.0, per-request) | New framing (v5.1, per-token) |
|----------------------------------|-------------------------------|
| minimize Opus REQUEST count | minimize Opus MAIN context volume |
| keep Opus prompts small | keep subagent verbose output in subagent ctx |
| many small cheap reviews | few big batched reviews (2 gates) |
| trim context to save cost | front-load context to avoid subagent round-trips |
```

- [ ] **Step 5: Verify rule flip**

Run (POSIX):
```bash
grep -c "Minimize Opus MAIN context volume" "C:/Users/ADMIN/.claude/skills/maestro/references/request-economy.md"
```
Expected: `1`

Run (POSIX):
```bash
grep -c "minimize Opus REQUEST count" "C:/Users/ADMIN/.claude/skills/maestro/references/request-economy.md"
```
Expected: `0`

Run (POSIX):
```bash
grep -c "minimize Opus MAIN context" "C:/Users/ADMIN/.claude/skills/maestro/references/request-economy.md"
```
Expected: `≥ 1` (in table cell)

---

## Task 6: Update README.md Quick Start to reflect Opus-main + subagent dispatch flow

**Files:**
- Modify: `C:\Users\ADMIN\.claude\skills\maestro\README.md`

**Interfaces:**
- Consumes: design spec §2 (Opus stays the commander, runs in MAIN).
- Produces: README Quick Start whose "Mental model" / "Quick start" sections name Opus as main-session.

- [ ] **Step 1: Update the "Mental model" section**

Find the section `## 3. Mental model (đọc 30 giây)` (around line 88) and replace its three bullet paragraphs with:

```markdown
- **Opus chạy trong MAIN session** — không phải subagent. Opus đọc request, route, dispatch worker (Sonnet/Haiku) bằng `maestro.mjs brief`, rồi đợi structured pack trả về (≤ 500 tokens).
- **Hệ quả 1: minimize Opus MAIN context** — verbose output (full diffs, sensor tails, scan results) ở lại trong subagent context. Opus main chỉ thấy final pack + decision. Subagent output > 500 tokens → ghi file `.omc/maestro/context/...`.
- **Hệ quả 2: 2 Opus gates / flow** — PLAN_GATE (sau ARCHITECT_PLAN) + VERIFY_BATCH_GATE (sau CODE_REVIEW + sensors). Mọi thứ khác là Sonnet/Haiku worker.
- **Quy tắc vàng:** Opus không bao giờ tự viết code, chạy test, hay làm việc cơ học. Opus chỉ: route → dispatch → đọc final pack của worker → gate → quyết định accept/reject/bounce.
```

- [ ] **Step 2: Update "What's new" version line near top**

Find the line `**Cost discipline hardening**` near the top of README.md (in the "What's new in v4.3" section). Add a new `## What's new in v5.1` block immediately above that "What's new in v4.3" heading. The new section:

```markdown
## What's new in v5.1

- **Opus-main + subagent-isolation.** Opus runs in MAIN session, spawns Sonnet/Haiku subagents. Opus main context stays lean; subagent verbose work stays in subagent context.
- **Two Opus gates per flow.** PLAN_GATE (after ARCHITECT_PLAN) and VERIFY_BATCH_GATE (after CODE_REVIEW + sensors). 60% token reduction vs v5.0.
- **Sonnet = code owner.** Sonnet writes IMPLEMENT/FIX and runs CODE_REVIEW (not verifier-only).
- **Subagent output contract.** Hard 500-token cap + structured pack (STATUS / LANE / ARTIFACTS / EVIDENCE / NEXT). Longer output writes to `.omc/maestro/context/{lane}-{flowId}-{ts}.md`.

```

- [ ] **Step 3: Verify README reflects v5.1 flow**

Run (POSIX):
```bash
grep -c "Opus chạy trong MAIN session" "C:/Users/ADMIN/.claude/skills/maestro/README.md"
```
Expected: `1`

Run (POSIX):
```bash
grep -c "PLAN_GATE" "C:/Users/ADMIN/.claude/skills/maestro/README.md"
```
Expected: `≥ 1`

Run (POSIX):
```bash
grep -c "VERIFY_BATCH_GATE" "C:/Users/ADMIN/.claude/skills/maestro/README.md"
```
Expected: `≥ 1`

---

## Task 7: Update scripts/maestro.mjs — add v5.1 lane aliases (no functional break)

**Files:**
- Modify: `C:\Users\ADMIN\.claude\skills\maestro\scripts\maestro.mjs`

**Interfaces:**
- Consumes: existing `LANES` constant (lines ~80–182) and `classify()` function.
- Produces: a new `LANE_ALIASES` map plus a normalization step in `classify()` (or at the top of `LANES` consumers) so old lane names still resolve.

- [ ] **Step 1: Locate the LANES constant**

Open `scripts/maestro.mjs` and find the `const LANES = {` declaration (around line 80). Do NOT modify `LANES` itself; just add a sibling constant immediately after the closing `};` of `LANES` (around line 182, right after the `MECHANICAL:` entry closing brace).

- [ ] **Step 2: Add the alias table**

Add the following block right after the closing `};` of `LANES`:

```javascript

// ---------------------------------------------------------------------------
// LANE_ALIASES — old v5.0 lane names → v5.1 canonical names. Backward-compat:
// `route` / `cost` and any consumer that refers to a lane by name should
// resolve through aliasOf(laneName) before consulting LANES. v5.1 introduces
// new explicit names; v5.0 names continue to work.
// ---------------------------------------------------------------------------
const LANE_ALIASES = {
  VERIFY_CODE:   "CODE_REVIEW",
  VERIFY_PLAN:   "PLAN_GATE",
  DEBUG:         "DEBUG_DIAG",
  UI_SYNTHESIS:  "IMPLEMENT",
  QA_TEST:       "VERIFY_BATCH_GATE",
  LESSON_WRITE:  "LESSON_WRITE",   // unchanged
  // v5.1 canonical names map to themselves (identity).
  ARCHITECT_PLAN: "ARCHITECT_PLAN",
  DISCOVERY:      "DISCOVERY",
  DEEP_RESEARCH:  "DEEP_RESEARCH",
  IMPLEMENT:      "IMPLEMENT",
  DEBUG_DIAG:     "DEBUG_DIAG",
  FIX:            "FIX",
  CODE_REVIEW:    "CODE_REVIEW",
  WRITE_TESTS:    "WRITE_TESTS",
  VERIFY_BATCH_GATE: "VERIFY_BATCH_GATE",
  PLAN_GATE:      "PLAN_GATE",
  LESSON_WRITE:   "LESSON_WRITE",
  HEAVY:          "HEAVY",
  MECHANICAL:     "MECHANICAL",
};

function aliasOf(name) {
  if (!name) return name;
  return LANE_ALIASES[name] || name;
}
```

- [ ] **Step 3: Wire aliasOf() into classify()**

Find the `function classify(prompt) {` declaration (around line 406). The function returns `{ lane, ... }`. Modify the very first `return` statement of `classify()` (the empty-prompt branch) so it returns the aliased lane:

Replace:
```javascript
    return { lane: "INTERVIEW", reason: "empty prompt — clarify intent first", matched: null, confidence: 0, alternatives: [] };
```
With:
```javascript
    return { lane: "INTERVIEW", reason: "empty prompt — clarify intent first", matched: null, confidence: 0, alternatives: [], canonicalLane: aliasOf("INTERVIEW") };
```

And add `canonicalLane: aliasOf(best.lane)` to both other return statements inside `classify()` (the low-confidence INTERVIEW suggestion and the matched branch). The final matched branch becomes:

```javascript
  return { lane: best.lane, reason: `matched /${best.matched}/`, matched: best.matched, confidence: best.confidence, alternatives, canonicalLane: aliasOf(best.lane) };
```

- [ ] **Step 4: Add v5.1 lane names to LANES (with executor tier, purpose, gate)**

Inside the existing `const LANES = {` block (do NOT remove existing v5.0 entries — they remain as aliases to the same shared definitions), add the following NEW entries after `MECHANICAL`:

```javascript
  ARCHITECT_PLAN: {
    skill: "/oh-my-claudecode:ralplan",
    purpose: "Write plan from research + user intent. Opus in own context.",
    execTier: "opus",
    commanderGate: true,
    loop: false,
  },
  DISCOVERY: {
    skill: "(direct, no skill)",
    purpose: "Scan codebase, read facts.json/sourcemap.json. Haiku subagent.",
    execTier: "haiku",
    commanderGate: false,
    loop: false,
  },
  DEEP_RESEARCH: {
    skill: "/oh-my-claudecode:sciomc",
    purpose: "Multi-source research with citations. Haiku subagent + exa/web_search.",
    execTier: "haiku",
    commanderGate: true,
    loop: false,
  },
  DEBUG_DIAG: {
    skill: "/oh-my-claudecode:debug",
    purpose: "Diagnosis only — root cause + exact fix location. Sonnet subagent; handoff to FIX.",
    execTier: "sonnet",
    commanderGate: false,
    commanderMayEdit: false,
    handoffTo: "FIX",
    loop: false,
  },
  CODE_REVIEW: {
    skill: "/oh-my-claudecode:verify",
    purpose: "Review diff vs plan spec. Sonnet code-owner; Opus aggregates at VERIFY_BATCH_GATE.",
    execTier: "sonnet",
    commanderGate: false,
    loop: true,
  },
  WRITE_TESTS: {
    skill: "/oh-my-claudecode:test-driven-development",
    purpose: "Write tests from plan spec. Haiku subagent.",
    execTier: "haiku",
    commanderGate: false,
    loop: false,
  },
  VERIFY_BATCH_GATE: {
    skill: "(gate, no skill)",
    purpose: "Opus gate: read review pack + sensor tail, return ACCEPT / BOUNCE / ESCALATE.",
    execTier: "opus",
    commanderGate: true,
    loop: true,
  },
  PLAN_GATE: {
    skill: "(gate, no skill)",
    purpose: "Opus gate: read plan file, return APPROVE / REVISE / REJECT.",
    execTier: "opus",
    commanderGate: true,
    loop: true,
  },
  LESSON_WRITE: {
    skill: "/oh-my-claudecode:remember",
    purpose: "Write lesson to lessons.json. Opus in own context.",
    execTier: "opus",
    commanderGate: true,
    loop: false,
  },
```

(Note: `IMPLEMENT`, `FIX`, `HEAVY`, `MECHANICAL` already exist in v5.0 LANES — those entries remain. The new entries above are net additions.)

- [ ] **Step 5: Verify regression — all v5.0 CLI subcommands still work**

Run (POSIX):
```bash
node "C:/Users/ADMIN/.claude/skills/maestro/scripts/maestro.mjs" route "add dark mode toggle"
```
Expected: process exits 0 and prints JSON containing at least one of `lane`, `complexity`, `opusBudget`, `suggestedFlow` (existing v5.0 contract).

Run (POSIX):
```bash
node "C:/Users/ADMIN/.claude/skills/maestro/scripts/maestro.mjs" help
```
Expected: exit 0, prints usage.

Run (POSIX):
```bash
node "C:/Users/ADMIN/.claude/skills/maestro/scripts/maestro.mjs" sensors --detect-only
```
Expected: exit 0 OR a non-zero exit with a graceful message (sensor detection is project-dependent; either outcome is acceptable as long as the command runs).

Run (POSIX):
```bash
node "C:/Users/ADMIN/.claude/skills/maestro/scripts/maestro.mjs" tiers
```
Expected: exit 0, prints tier definitions.

Run (POSIX):
```bash
node "C:/Users/ADMIN/.claude/skills/maestro/scripts/maestro.mjs" cost PLAN
```
Expected: exit 0, prints cost recommendation.

Run (POSIX):
```bash
node -e "import('./C:/Users/ADMIN/.claude/skills/maestro/scripts/maestro.mjs').then(m => console.log(m.aliasOf ? 'ALIAS_OK' : 'ALIAS_MISSING')).catch(e => { console.error(e.message); process.exit(1); })"
```
Expected stdout: `ALIAS_OK`

Run (POSIX) — confirm alias resolution:
```bash
node -e "import('./C:/Users/ADMIN/.claude/skills/maestro/scripts/maestro.mjs').then(m => { const a = m.aliasOf('VERIFY_CODE'); console.log(a === 'CODE_REVIEW' ? 'ALIAS_PASS' : 'ALIAS_FAIL'); }).catch(e => { console.error(e.message); process.exit(1); })"
```
Expected stdout: `ALIAS_PASS`

(Note: maestro.mjs does not currently `export { aliasOf }`; if the node -e import returns undefined for `m.aliasOf`, see Acceptance Regression below — the alias is verified through `classify()`'s `canonicalLane` field in the `route` JSON output instead.)

Fallback alias verification through route:
```bash
node "C:/Users/ADMIN/.claude/skills/maestro/scripts/maestro.mjs" route "code review"
```
Expected: JSON contains `canonicalLane: "CODE_REVIEW"` (or `canonicalLane` absent only if no matching rule fires; in that case re-run with `node "C:/Users/ADMIN/.claude/skills/maestro/scripts/maestro.mjs" route "verify"` and check `canonicalLane: "CODE_REVIEW"`).

---

## Task 8: Update hooks/PreToolUse.mjs — Opus Edit/Write restricted to v5.1 paths

**Files:**
- Modify: `C:\Users\ADMIN\.claude\skills\maestro\hooks\PreToolUse.mjs`

**Interfaces:**
- Consumes: design spec §8 (Opus allowed paths).
- Produces: hook that ALLOWS Opus Edit/Write only on `.omc/maestro/context/plan-*.md`, `.omc/maestro/lessons.json`, `.omc/maestro/state.json`; BLOCKS everything else; Sonnet restricted to its lane scope; Haiku blocked from test files.

- [ ] **Step 1: Add v5.1 path-allowlist constants**

Find the line `// Deny shell metacharacters AND dangerous combinations (v4.2 hardened)` (around line 26). Insert the following constants immediately ABOVE that line:

```javascript

// v5.1 — Opus may Edit/Write ONLY these paths (design §8).
const OPUS_WRITE_ALLOWLIST = [
  /\.omc\/maestro\/context\/plan-.*\.md$/,
  /\.omc\/maestro\/lessons\.json$/,
  /\.omc\/maestro\/state\.json$/,
];

// v5.1 — Sonnet may Edit/Write files within its lane's scope. The single
// implementation here is permissive-by-default but blocks cross-lane writes
// to `.omc/maestro/context/` (Opus plan files).
const SONNET_BLOCKED_PATH_PATTERNS = [
  /\.omc\/maestro\/context\/plan-.*\.md$/,
  /\.omc\/maestro\/lessons\.json$/,
];

// v5.1 — Haiku may NOT edit test files (Sonnet or Opus owns tests).
const HAIKU_BLOCKED_PATH_PATTERNS = [
  /(^|\/)(tests?|__tests__|spec)\//i,
  /\.(test|spec)\.[a-z]+$/i,
];
```

- [ ] **Step 2: Replace the Edit/Write/NotebookEdit branch in `evaluate()`**

Find the block:
```javascript
    case 'Edit':
    case 'Write':
    case 'MultiEdit':
    case 'NotebookEdit':
      return { decision: 'deny', reason: 'opus cannot edit source files directly — dispatch to a worker via `maestro.mjs brief`' };
```
(in the existing file around lines 84–88)

Replace it with the v5.1 path-aware logic:

```javascript
    case 'Edit':
    case 'Write':
    case 'MultiEdit':
    case 'NotebookEdit': {
      const filePath = String(input.file_path || input.path || input.notebook_path || '');
      // Opus (in main): allow only the v5.1 plan/lessons/state paths.
      if (OPUS_WRITE_ALLOWLIST.some((re) => re.test(filePath))) {
        return { decision: 'allow', reason: `opus write to v5.1-allowed path: ${filePath}` };
      }
      return { decision: 'deny', reason: `opus cannot edit '${filePath || '<no-path>'}' directly (v5.1: only plan-*.md / lessons.json / state.json). Dispatch to a worker via maestro.mjs brief.` };
    }
```

- [ ] **Step 3: Tighten Sonnet / Haiku branches in `evaluate()`**

Find the line `if (!isOpus) return { decision: 'allow', reason: 'non-opus model: not gated' };` (around line 45). Replace it with:

```javascript
  // Non-Opus tiers are gated by lighter path rules (v5.1).
  if (!isOpus) {
    const filePath = String(input.file_path || input.path || input.notebook_path || '');
    const isWriteTool = tool === 'Edit' || tool === 'Write' || tool === 'MultiEdit' || tool === 'NotebookEdit';
    if (isWriteTool) {
      if (model.startsWith('sonnet') && SONNET_BLOCKED_PATH_PATTERNS.some((re) => re.test(filePath))) {
        return { decision: 'deny', reason: `sonnet cannot write opus plan/lessons: ${filePath}` };
      }
      if (model.startsWith('haiku') && HAIKU_BLOCKED_PATH_PATTERNS.some((re) => re.test(filePath))) {
        return { decision: 'deny', reason: `haiku cannot edit test files: ${filePath}` };
      }
    }
    return { decision: 'allow', reason: `non-opus (${model}): v5.1 path rules passed` };
  }
```

- [ ] **Step 4: Verify hook behavior with falsification tests**

Run (POSIX) — Opus allow on plan file:
```bash
echo '{"tool":"Write","model":"opus","input":{"file_path":".omc/maestro/context/plan-flow1-2026.md"}}' | node "C:/Users/ADMIN/.claude/skills/maestro/hooks/PreToolUse.mjs"
```
Expected stdout contains: `"decision":"allow"` and `v5.1-allowed path`.

Run (POSIX) — Opus deny on source file:
```bash
echo '{"tool":"Write","model":"opus","input":{"file_path":"src/foo.ts"}}' | node "C:/Users/ADMIN/.claude/skills/maestro/hooks/PreToolUse.mjs"
```
Expected stdout contains: `"decision":"deny"` and `v5.1: only plan-*.md / lessons.json / state.json`.

Run (POSIX) — Haiku deny on test file:
```bash
echo '{"tool":"Write","model":"haiku","input":{"file_path":"tests/foo.test.ts"}}' | node "C:/Users/ADMIN/.claude/skills/maestro/hooks/PreToolUse.mjs"
```
Expected stdout contains: `"decision":"deny"` and `haiku cannot edit test files`.

Run (POSIX) — Haiku allow on src file:
```bash
echo '{"tool":"Write","model":"haiku","input":{"file_path":"src/foo.ts"}}' | node "C:/Users/ADMIN/.claude/skills/maestro/hooks/PreToolUse.mjs"
```
Expected stdout contains: `"decision":"allow"`.

Run (POSIX) — Sonnet deny on plan file:
```bash
echo '{"tool":"Write","model":"sonnet","input":{"file_path":".omc/maestro/context/plan-flow1-2026.md"}}' | node "C:/Users/ADMIN/.claude/skills/maestro/hooks/PreToolUse.mjs"
```
Expected stdout contains: `"decision":"deny"` and `sonnet cannot write opus plan/lessons`.

Run (POSIX) — Read tool still allowed for Opus (regression):
```bash
echo '{"tool":"Read","model":"opus","input":{"file_path":"src/foo.ts"}}' | node "C:/Users/ADMIN/.claude/skills/maestro/hooks/PreToolUse.mjs"
```
Expected stdout contains: `"decision":"allow"`.

---

## Task 9: Run `maestro doctor` for full acceptance regression

**Files:**
- None modified. Verification only.

**Interfaces:**
- Runs all hooks + skills checks per acceptance criterion #9.

- [ ] **Step 1: Run maestro doctor**

Run (POSIX):
```bash
node "C:/Users/ADMIN/.claude/skills/maestro/scripts/maestro.mjs" doctor
```
Expected: exit 0 (or 0 with warnings). Hooks and skills must be reported as loadable.

- [ ] **Step 2: Run maestro route for several v5.0 prompts to confirm regression**

```bash
node "C:/Users/ADMIN/.claude/skills/maestro/scripts/maestro.mjs" route "thêm dark mode toggle" | head -c 400
```
Expected: JSON output with `lane`, `complexity`, `opusBudget`.

- [ ] **Step 3: Confirm acceptance criteria coverage**

Re-read design spec §11. For each checkbox, confirm at least one grep / run command above has proven it:

| # | Acceptance criterion | Falsified by |
|---|---|---|
| 1 | SKILL.md rewritten with v5.1 | Task 2 Step 5 (grep "HAIKU-FIRST EXECUTOR" → 0) |
| 2 | references/lanes.md updated | Task 3 Step 2 (grep "ARCHITECT_PLAN" → ≥1) |
| 3 | references/cost-policy.md updated | Task 4 Step 3 (grep "Sonnet commander" → 0; grep "Subagent context isolation" → 1) |
| 4 | references/request-economy.md updated | Task 5 Step 5 (grep "minimize Opus MAIN context" → ≥1; grep "minimize Opus REQUEST count" → 0) |
| 5 | README.md Quick Start reflects new flow | Task 6 Step 3 (grep "Opus chạy trong MAIN session" → 1) |
| 6 | CHANGELOG.md bumped to v5.1 | Task 1 Step 2 (grep "## v5.1.0 (2026-07-04)" → 1) |
| 7 | hooks/PreToolUse.mjs updated with new allowed scopes | Task 8 Step 4 (six echo-pipe falsification runs) |
| 8 | scripts/maestro.mjs lane alias mapping | Task 7 Step 5 (route/sensors/help/tiers/cost exit 0) |
| 9 | `maestro doctor` confirms hooks + skills load | Task 9 Step 1 (exit 0) |

- [ ] **Step 4: Final sweep — "Sonnet commander" must not survive anywhere**

Run (POSIX) from the skill root:
```bash
grep -r -l -i "sonnet commander" "C:/Users/ADMIN/.claude/skills/maestro/" --include="*.md" --include="*.mjs"
```
Expected: NO files listed (empty output). If any file matches, revisit Task 4 and Task 6.

---

## Self-Review

**1. Spec coverage (§1–§14):**
- §1 Problem → addressed by request-economy rule flip (Task 5).
- §2 Goal → addressed by SKILL.md rewrite (Task 2), lanes table (Task 3), README update (Task 6).
- §3 Non-goals → no new file formats, no maestro.mjs command removals — verified by Task 7 regression step.
- §4 Architecture diagram → inlined into SKILL.md (Task 2 Step 2).
- §4.1 Subagent final answer contract → covered by SKILL.md subagent-output policy (Task 2 Step 4).
- §4.2 Two Opus gates table → inlined into SKILL.md (Task 2 Step 4).
- §5 Lane definitions → SKILL.md table (Task 2 Step 3) + lanes.md (Task 3 Step 1).
- §6 Loop boundaries → documented in plan-task scopes; not new code change required (constants unchanged in maestro.mjs).
- §7 Subagent output policy → SKILL.md (Task 2 Step 4).
- §8 Hook updates → Task 8 covers all three rules.
- §9 Skills integration → no file change; reference only.
- §10 Cost math → reference only.
- §11 Acceptance criteria → Task 9 Step 3 maps every checkbox to a falsification test.
- §12 Risk areas → mitigations already in code (loop ceiling, hard cap) — no edits needed.
- §13 Migration / backward compat → Task 7 LANE_ALIASES + v5.0 entries preserved.
- §14 Out of scope → no edits.

**2. Placeholder scan:** No "TBD" / "TODO" / "implement later" in plan steps. Every code step shows the literal code to write.

**3. Type consistency:** `aliasOf()` signature `aliasOf(name) → string` is consistent across Tasks 7 and 9. The `canonicalLane` field name is consistent across all three `classify()` returns.

---

## Execution Handoff

Plan complete and saved to `C:\Users\ADMIN\.claude\skills\maestro\docs\superpowers\specs\2026-07-04-maestro-v5-1-implementation-plan-superpowers.md`. Two execution options:

1. **Subagent-Driven (recommended)** — dispatch a fresh subagent per task, review between tasks.
2. **Inline Execution** — execute tasks in this session with checkpoints.

Both paths end with Task 9's full acceptance regression sweep.