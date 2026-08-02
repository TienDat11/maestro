# Maestro v5.1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development (recommended) or superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax for tracking.
>
> **Goal:** Upgrade `~/.claude/skills/maestro` from v5.0 (Opus-subagent + Sonnet-verify) to v5.1 (Opus-main + subagent-isolation) architecture per the approved design at `docs/superpowers/specs/2026-07-04-maestro-v5-1-design.md`. This is a **documentation + hook-update + alias-mapping** migration. No new file formats, no schema changes, no CLI signature changes.

**Architecture:** Opus now runs in MAIN, not as a subagent. Subagents (Sonnet/Haiku) absorb verbose work; only their terse final summaries return to Opus main context. Hard 500-token subagent output cap; file-based handoff for longer output. Two Opus gates per flow: `PLAN_GATE` and `VERIFY_BATCH_GATE`. "Sonnet commander" term is removed everywhere. Lane aliases in `scripts/maestro.mjs` are kept backward-compatible.

**Tech Stack:** Node.js ≥18 (ESM, zero-dep), Windows PowerShell + bash, Claude Code PreToolUse hooks (JSON config), Markdown docs.

---

## Global Constraints

- **Zero new files except this plan.** No new file formats, no new storage layouts. `facts.json`, `sourcemap.json`, `lessons.json`, `state.json` stay unchanged.
- **Backward compatible CLI.** All v5.0 subcommands (`route`, `sensors`, `drive`, `state`, `bootstrap`, `sourcemap`, `facts`, `pattern`, `thinking`, `lessons`, `audit`, `doctor`, `tiers`) keep their existing signatures.
- **Lane alias mapping.** New v5.1 lane names appear in docs; the `LANES` table in `scripts/maestro.mjs` keeps old names that map to new names via an alias table (no behavioral change for callers).
- **Cross-platform.** All falsification shell commands use `node` invocations that work on Windows PowerShell + bash. Where grep/ripgrep is invoked, use `grep -c` (present on git-bash, WSL, macOS, Linux); for Windows PowerShell fallback, use `Select-String` equivalent instructions in command notes.
- **No opus-spawning-opus.** The hook still blocks `Agent` / `Task` to opus regardless of v5.1 architecture change.
- **Determinism.** All edits are pure text replacements; no reformatting of unchanged regions.

---

## File Structure

### Modified files

| Path | Change |
|------|--------|
| `SKILL.md` | Rewrite head section to v5.1 (Opus-main + subagent-isolation), update lane table, update loop boundaries, update "Quy tắc VÀNG". |
| `references/lanes.md` | Replace lane list with v5.1 table from design §5; preserve header format. |
| `references/cost-policy.md` | Remove "Sonnet commander" mention; add "Subagent context isolation" section with citations. |
| `references/request-economy.md` | Replace "Rule 1 — Minimize the COUNT of Opus requests" with "Rule 1 — Minimize Opus MAIN context"; update "What this changes vs the old cost-policy" table. |
| `README.md` | Update banner, "Quick start", and §3 "Mental model" to v5.1. |
| `CHANGELOG.md` | Add new `## v5.1.0 (2026-07-04)` block at top. |
| `hooks/PreToolUse.mjs` | Update default Edit/Write deny message to v5.1; gate Edit/Write by file path (allow `.omc/maestro/context/plan-*.md`, `.omc/maestro/lessons.json`, `.omc/maestro/state.json`; deny other source writes). |
| `scripts/maestro.mjs` | Add `LANE_ALIASES` map and a backward-compat resolution helper; no removal of old lane entries. |

### Untouched (regression-test surface)

`scripts/maestro.mjs` subcommands `route`, `sensors`, `drive`, `state`, `bootstrap`, `sourcemap`, `facts`, `pattern`, `thinking`, `lessons`, `audit`, `doctor`, `tiers` — all must keep working.

`facts.json`, `sourcemap.json`, `lessons.json`, `state.json`, `interventions.jsonl` — no schema change.

`references/flows.md`, `references/harness-principles.md`, `references/craftsmanship.md`, `references/eval-and-memory.md` — not in scope of this plan (design §11 doesn't list them).

---

## Step-by-Step Plan

### Step 1 — `SKILL.md` head rewrite

**Path:** `SKILL.md` (lines 8–106)

**Concrete changes:**

1. Replace line 8:
   - **OLD:** `# Maestro v5.0 — HAIKU-FIRST EXECUTOR + SONNET-VERIFY ARCHITECTURE`
   - **NEW:** `# Maestro v5.1 — OPUS-MAIN + SUBAGENT-ISOLATION ARCHITECTURE`

2. Replace lines 10–11 (core invariant block):
   - **OLD:** `> **Core invariant (v5.0): Haiku executes, Sonnet verifies, Opus plans and reviews.** ...`
   - **NEW:** `> **Core invariant (v5.1): Opus is the MAIN session (commander). Subagents (Sonnet/Haiku) absorb verbose work; only their terse final summaries return to Opus main context.** Subagent hard cap: 500 tokens inline; longer output written to file under `.omc/maestro/context/`.`

3. Replace the "Tầng nhìn kiến trúc v5" diagram block (lines 14–43) with the v5.1 ASCII from design §4 (Opus-MAIN at top, Subagent pool below). Keep Vietnamese narrative style but reframe:
   - Opus main: route, dispatch, gate, decide; NEVER bulk-read raw source.
   - Sonnet subagent: implement, debug, code-review, UI synthesis; 500-token final answer.
   - Haiku subagent: research, scan, mechanical edits, web search.

4. Replace "Vòng lặp cốt lỗi v5 — KHÉP KÍN" (lines 46–65) with v5.1 loop:
   - `User → Opus: route → Opus: spawn subagent (lane) → subagent final answer → Opus: PLAN_GATE or VERIFY_BATCH_GATE → next subagent or DONE`.
   - Note: Two Opus gates per flow (PLAN_GATE ≤ 2 rounds, VERIFY_BATCH_GATE ≤ 3 rounds).

5. Replace lane table (lines 90–106) with v5.1 lanes from design §5: ARCHITECT_PLAN (Opus, own ctx), DISCOVERY (Haiku), DEEP_RESEARCH (Haiku), IMPLEMENT (Sonnet), DEBUG_DIAG (Sonnet, no fix), FIX (Sonnet), CODE_REVIEW (Sonnet), WRITE_TESTS (Haiku), VERIFY_BATCH_GATE (Opus gate), PLAN_GATE (Opus gate), LESSON_WRITE (Opus), HEAVY (Haiku), MECHANICAL (Haiku).

6. Update "Loop boundaries" section (lines 239–244) to design §6 numbers:
   - ARCHITECT_PLAN → PLAN_GATE: ≤ 2 rounds
   - IMPLEMENT → CODE_REVIEW → VERIFY_BATCH_GATE: ≤ 3 rounds
   - BOUNCE-TO-FIX → re-verify: ≤ 3 rounds; after 3 fails → ESCALATE
   - 3 hard failures on same pattern → write lesson → stop, ask user

7. Update "Quy tắc VÀNG" Opus section (lines 213–218): add rule "Opus main session does NOT re-read raw source — subagents return file:line evidence in structured packs".

**Backward compat:** All previously documented lane names (`DISCOVERY`, `IMPLEMENT`, `FIX`, `DEBUG`, `VERIFY_CODE`, `VERIFY_PLAN`, `LESSON_WRITE`, `DEEP_RESEARCH`, `WRITE_TESTS`, `QA_TEST`, `UI_SYNTHESIS`, `RELEASE`, `HEAVY`, `MECHANICAL`) keep their entries; new names added beside them.

**Verify command:**

```bash
# All falsification tests below assume cwd = C:\Users\ADMIN\.claude\skills\maestro
grep -c "OPUS-MAIN + SUBAGENT-ISOLATION" SKILL.md
# expected: 1 (banner)
grep -c "v5.1" SKILL.md
# expected: >= 3
grep -c "Sonnet commander" SKILL.md
# expected: 0
grep -c "500-token\|500 token\|≤ 500" SKILL.md
# expected: >= 1
grep -c "PLAN_GATE\|VERIFY_BATCH_GATE" SKILL.md
# expected: >= 2
```

**PowerShell fallback** (when `grep` not on PATH):

```powershell
(Select-String -Path SKILL.md -Pattern "Sonnet commander").Count   # expected: 0
(Select-String -Path SKILL.md -Pattern "OPUS-MAIN \+ SUBAGENT-ISOLATION").Count   # expected: 1
```

---

### Step 2 — `references/lanes.md` lane table update

**Path:** `references/lanes.md` (whole file body, ~134 lines)

**Concrete changes:**

Replace lines 1–5 header block:

- **OLD:** `# Maestro Lanes — full reference ... The commander (Opus) picks a lane via maestro.mjs route, dispatches it, then reviews the returned context against the gate. Opus only authors in the PLAN lane.`
- **NEW:** `# Maestro v5.1 Lanes — full reference ... Each lane = one job-type → one OMC skill → one execution tier → one gate. The Opus MAIN session picks a lane via maestro.mjs route, spawns a subagent, and reviews the subagent's final answer against the gate. Opus also authors in the ARCHITECT_PLAN lane (own context).`

Replace each lane section header to match design §5:

| Old lane section title | New lane section title |
|------------------------|------------------------|
| `## INTERVIEW` | keep `## INTERVIEW` (no change) |
| `## GOAL` | keep `## GOAL` |
| `## PLAN *(the only lane where Opus writes)*` | `## ARCHITECT_PLAN *(Opus authors, own context)*` |
| `## RESEARCH` | `## DEEP_RESEARCH` |
| `## BUILD` | keep `## BUILD` (legacy; new IMPLEMENT lane adds nuance) |
| `## BUILD_PERSIST` | keep |
| `## BUILD_AUTO` | keep |
| `## QA` | keep |
| `## VERIFY` | keep |
| `## DEBUG *(diagnosis only — must hand off the fix)*` | `## DEBUG_DIAG *(Sonnet diagnoses, no fix)*` |
| `## FIX *(apply a diagnosed fix)*` | keep `## FIX` (now Sonnet) |
| `## RELEASE` | keep |
| `## MECHANICAL` | keep |
| `## HEAVY` | keep |

Add new lane sections (place after existing `## HEAVY` block, ~line 123):

- `## IMPLEMENT *(Sonnet, code per plan)*` — purpose: code per plan; exec tier: Sonnet; gate: sensors --run green; returns: summary + artifacts[].
- `## CODE_REVIEW *(Sonnet, review diff vs plan spec)*` — purpose: review diff vs plan spec; exec tier: Sonnet; gate: no Critical/Important findings; returns: summary + {issues[], severity[]}.
- `## WRITE_TESTS *(Haiku, tests from plan spec)*` — purpose: tests from plan spec; exec tier: Haiku; gate: tests cover acceptance criteria; returns: summary + new test files[].
- `## PLAN_GATE *(Opus gate, after ARCHITECT_PLAN)*` — purpose: read plan file; tier: Opus (gate); returns: APPROVE / REVISE (loop ≤ 2) / REJECT.
- `## VERIFY_BATCH_GATE *(Opus gate, after CODE_REVIEW + sensors)*` — purpose: read review pack + sensors; tier: Opus (gate); returns: ACCEPT / BOUNCE-TO-FIX (loop ≤ 3) / ESCALATE.

Update "Default chains" section (lines 124–131) to design §5 chains.

Update section about `DEBUG` to reference `DEBUG_DIAG` (rename), keep `commanderMayEdit: false`, `handoffTo: FIX`.

**Backward compat:** All old lane names still appear as legacy aliases (e.g., `## BUILD` retains text but is cross-referenced to `## IMPLEMENT`).

**Verify command:**

```bash
grep -c "^## ARCHITECT_PLAN" references/lanes.md          # expected: 1
grep -c "^## IMPLEMENT" references/lanes.md               # expected: 1
grep -c "^## CODE_REVIEW" references/lanes.md             # expected: 1
grep -c "^## PLAN_GATE" references/lanes.md               # expected: 1
grep -c "^## VERIFY_BATCH_GATE" references/lanes.md       # expected: 1
grep -c "^## DEBUG_DIAG" references/lanes.md              # expected: 1
grep -c "^## DEBUG\b" references/lanes.md                  # expected: 0 (renamed)
grep -c "Sonnet commander" references/lanes.md            # expected: 0
```

---

### Step 3 — `references/cost-policy.md` remove "Sonnet commander" + add subagent-context-isolation

**Path:** `references/cost-policy.md` (whole file, ~116 lines)

**Concrete changes:**

1. Replace title line 1:
   - **OLD:** `# Maestro Cost Policy — Opus as commander, Sonnet/Haiku as execution`
   - **NEW:** `# Maestro v5.1 Cost Policy — Opus main, subagent context isolation`

2. Replace lines 2–5 intro:
   - **OLD:** `The goal: maximum quality per dollar. Opus reasoning is expensive; Sonnet and Haiku execution is cheap. So Opus does the thinking that prevents waste and reviews work already done — it does not redo execution.`
   - **NEW:** `The goal: maximum quality per dollar. Opus is the MAIN session; subagents (Sonnet/Haiku) absorb the verbose work. Per Anthropic docs (code.claude.com, 2026-07-04), only the subagent's final text response returns to the main context — so Opus main context stays lean and cheap.`

3. Replace `### Opus — commander (control + review only)` (lines 9–18) to clarify: Opus is MAIN, not a subagent. Add bullet: "Opus main session delegates verbose reads/explains to subagents; Opus only sees structured final answers ≤ 500 tokens."

4. Replace `### Sonnet — default execution tier` (lines 20–23) with: `### Sonnet — code owner + verifier (subagent)`. Update bullets: IMPLEMENT, DEBUG_DIAG, FIX, CODE_REVIEW, UI synthesis. Note: **no commander lane; Sonnet never commands.**

5. Replace `### Haiku — mechanical / IO-bound + cheap multimodal executor` (lines 25–34) with: `### Haiku — cheapest subagent (research, scan, mechanical, web)`. Bullets: research, scan, mechanical edits, web search, vision checks, HEAVY bulk.

6. Add new section after line 35 (`## Model tiering`):

```markdown
## Subagent context isolation (v5.1 core invariant)

Per Anthropic docs (2026-07-04):
- "Only the subagent's final text response comes back to your context, plus a small metadata trailer with token counts and duration." — code.claude.com/docs/en/context-window
- "Delegate these to subagents so the verbose output stays in the subagent's context while only a summary returns to your main conversation." — code.claude.com/docs/en/costs

Implication: Opus main context holds ONLY:
1. Dispatch instructions to subagent.
2. Aggregated summaries from subagent final answer.
3. Decision (gate accept/reject).

Subagent output policy:
- Inline text (Opus sees it): short status, sensor PASS/FAIL with tail, decision recommendation, anything ≤ 500 tokens.
- File handoff (Opus reads only if needed): plan ≥ 50 lines, code review with severity, deep research ≥ 3 sources, anything > 500 tokens. File path: `.omc/maestro/context/{lane}-{flowId}-{timestamp}.md`.
```

7. Update "Hard-block hooks for Opus (v3)" section (lines 96–115): add a row to the whitelist table — `Edit`/`Write` for Opus is now ALLOWED only when path matches `^\\.omc/maestro/(context/plan-.*\\.md|lessons\\.json|state\\.json)$`. DENY otherwise.

**Backward compat:** Old "Sonnet as verifier" text replaced; no Sonnet commander lane exists in v5.1.

**Verify command:**

```bash
grep -c "Sonnet commander" references/cost-policy.md                # expected: 0
grep -ci "subagent.context.isolation\|subagent context isolation" references/cost-policy.md   # expected: >= 2
grep -c "code.claude.com/docs/en/context-window" references/cost-policy.md   # expected: 1
grep -c "code.claude.com/docs/en/costs" references/cost-policy.md   # expected: 1
grep -c "500.token\|≤ 500\|hard cap" references/cost-policy.md      # expected: >= 1
```

---

### Step 4 — `references/request-economy.md` rule change

**Path:** `references/request-economy.md` (whole file, ~77 lines)

**Concrete changes:**

1. Replace line 1 title + intro block (lines 1–8):

   - **OLD:** `# Maestro Request Economy — per-request billing model ... The scarce, expensive resource is the COUNT of commander (Opus) requests — not tokens.`
   - **NEW:** `# Maestro v5.1 Request Economy — minimize Opus MAIN context ... The scarce, expensive resource is Opus MAIN context volume (token count of input + subagent return text). Subagent final answers are isolated; main context grows only via summaries and decisions.`

2. Replace `## Rule 1 — Minimize the COUNT of Opus requests` (lines 10–24) with `## Rule 1 — Minimize Opus MAIN context`:

```markdown
## Rule 1 — Minimize Opus MAIN context

- Opus runs in MAIN, not as a subagent. Main context holds: dispatch instructions + aggregated summaries + decision.
- Spawn subagents aggressively. Subagent verbose work stays in subagent's context; only its ≤ 500-token final answer returns.
- Subagents WRITE TO FILE for plans ≥ 50 lines, code reviews with severity, deep research ≥ 3 sources. Opus reads file only when needed.
- Bound loops. ARCHITECT_PLAN → PLAN_GATE ≤ 2 rounds; IMPLEMENT → CODE_REVIEW → VERIFY_BATCH_GATE ≤ 3 rounds.
- Two Opus gates per flow: PLAN_GATE (after ARCHITECT_PLAN) and VERIFY_BATCH_GATE (after CODE_REVIEW + sensors).
```

3. Keep `## Rule 2 — Maximize context PER Opus request` (lines 25–44) but update caveat section to note: "in v5.1 the gate requests stay fat; subagent context absorbs the verbosity".

4. Update `## What this changes vs the old cost-policy` table (lines 46–58):

| Old framing (per-token, v5.0) | New framing (per-main-context, v5.1) |
|-------------------------------|--------------------------------------|
| keep Opus prompts small | keep Opus MAIN context lean; subagents absorb verbosity |
| minimize Opus tokens | minimize Opus MAIN context volume |
| many small cheap reviews | few big batched gates (PLAN_GATE, VERIFY_BATCH_GATE) |
| trim context to save cost | subagent file-handoff for plans, reviews, research |

5. Update "Self-check" checklist (lines 71–77) to v5.1 items:
   - "Did Opus MAIN re-read raw source?" → should have spawned a subagent.
   - "Did a subagent return > 500 tokens inline?" → must write file, return path only.
   - "Did Opus burn a request that could be a deterministic gate?" → use sensors.
   - "Is PLAN_GATE or VERIFY_BATCH_GATE unbounded?" → cap.

**Backward compat:** Heading numbering preserved; only content updated.

**Verify command:**

```bash
grep -c "minimize Opus MAIN context" references/request-economy.md          # expected: >= 1
grep -c "Minimize the COUNT of Opus requests" references/request-economy.md # expected: 0
grep -ci "MINIMIZE THE COUNT" references/request-economy.md                # expected: 0
grep -c "PLAN_GATE\|VERIFY_BATCH_GATE" references/request-economy.md        # expected: >= 2
grep -c "v5.1" references/request-economy.md                                # expected: >= 1
```

---

### Step 5 — `README.md` Quick Start + Mental Model

**Path:** `README.md` (whole file, ~228 lines)

**Concrete changes:**

1. Replace line 1 title:
   - **OLD:** `# Maestro v4.3 — OMC Harness Commander`
   - **NEW:** `# Maestro v5.1 — OMC Harness Commander (Opus-Main + Subagent-Isolation)`

2. Replace line 3 tagline:
   - **OLD:** `> ... Mục tiêu: kết quả chất lượng cao nhất với ít request Opus nhất, bằng cách giữ Opus chỉ làm commander (route, plan, gate, review) và đẩy toàn bộ execution xuống Sonnet + Haiku.`
   - **NEW:** `> ... Mục tiêu: kết quả chất lượng cao nhất với **ít Opus MAIN context nhất**, bằng cách giữ Opus là MAIN session (route, plan, gate, review) và đẩy mọi verbose work xuống subagent (Sonnet/Haiku) — chỉ final answer ≤ 500 tokens quay về main.`

3. Replace "What's new in v4.3" section (lines 49–55) with "What's new in v5.1":

```markdown
## What's new in v5.1

- **Opus-Main + Subagent-Isolation** — Opus runs in MAIN, not as a subagent. Subagents absorb verbose reads; only structured final answers return to main context.
- **Two Opus gates per flow** — `PLAN_GATE` (after ARCHITECT_PLAN, ≤ 2 rounds) and `VERIFY_BATCH_GATE` (after CODE_REVIEW + sensors, ≤ 3 rounds).
- **500-token subagent hard cap** — longer output writes to `.omc/maestro/context/{lane}-{flowId}-{ts}.md`. Opus reads file only when needed.
- **Removed "Sonnet commander"** — Sonnet is code owner + verifier; only Opus commands.
- **Updated lanes** — `DEBUG_DIAG` (Sonnet diagnose, no fix), `IMPLEMENT` (Sonnet), `CODE_REVIEW` (Sonnet), `WRITE_TESTS` (Haiku); new gates `PLAN_GATE` / `VERIFY_BATCH_GATE`.
- **Hook update** — `hooks/PreToolUse.mjs` allows Opus to edit only `.omc/maestro/context/plan-*.md`, `lessons.json`, `state.json`. All other Edit/Write still blocked.
```

4. Update "Quick start (v4.3)" section header to "Quick start (v5.1)" (line 57). Add bullet before step 3:

```markdown
# 2a. Opus main session spawns subagents per lane — see SKILL.md lane table
node ~/.claude/skills/maestro/scripts/maestro.mjs route "add dark mode toggle" --show-subagent-hint
```

5. Update §3 "Mental model" (lines 87–91):

```markdown
- **Billing tính theo token trong Opus MAIN context.** Opus subagent final answer ≈ cô lập khỏi main context (per Anthropic docs). Tài nguyên khan hiếm = **Opus main context volume**, không phải tổng token consumed.
- Hệ quả 1: **giảm Opus main context** — subagent absorb verbose work; subagent file-handoff cho plan ≥ 50 lines, code review, deep research.
- Hệ quả 2: **mỗi gate request "béo"** — PLAN_GATE và VERIFY_BATCH_GATE nhồi full file, log, tất cả subagent output vào một lần. 2 gate per flow.
- **Quy tắc vàng:** Opus main không bao giờ tự viết source code, chạy test loop, hay làm việc cơ học. Opus chỉ: route → spawn subagent → đọc final answer (≤ 500 token inline) hoặc file path → gate → quyết định accept/reject.
```

6. Update §1.1 confirmation note (line 44): add `subagentHint` field reference.

**Backward compat:** Quick-start commands still work; new `--show-subagent-hint` flag is additive (if not implemented in CLI yet, omit).

**Verify command:**

```bash
grep -c "Maestro v5.1" README.md                                       # expected: >= 1
grep -c "Sonnet commander" README.md                                   # expected: 0
grep -c "Opus-Main + Subagent-Isolation" README.md                     # expected: >= 1
grep -c "PLAN_GATE\|VERIFY_BATCH_GATE" README.md                       # expected: >= 2
grep -c "500.token\|≤ 500" README.md                                   # expected: >= 1
grep -c "What.s new in v5.1" README.md                                 # expected: 1
```

---

### Step 6 — `CHANGELOG.md` v5.1 entry

**Path:** `CHANGELOG.md` (top of file, prepend new block)

**Concrete changes:**

Prepend this block at the very top (line 1), keeping the existing v4.3.0 block intact below:

```markdown
## v5.1.0 (2026-07-04)

### Architecture
- **Opus-Main + Subagent-Isolation** — Opus now runs in MAIN, not as a subagent. Subagents (Sonnet/Haiku) absorb verbose work; only their ≤ 500-token final answer returns to main context.
- **Two Opus gates per flow** — `PLAN_GATE` (≤ 2 rounds) and `VERIFY_BATCH_GATE` (≤ 3 rounds).
- **500-token subagent hard cap** — longer output writes to `.omc/maestro/context/{lane}-{flowId}-{ts}.md`.

### Lanes
- New lanes: `ARCHITECT_PLAN` (Opus own ctx), `IMPLEMENT` (Sonnet), `DEBUG_DIAG` (Sonnet, no fix), `CODE_REVIEW` (Sonnet), `WRITE_TESTS` (Haiku), `PLAN_GATE` (Opus), `VERIFY_BATCH_GATE` (Opus).
- Old lane names retained as backward-compat aliases in `scripts/maestro.mjs` LANE_ALIASES.
- Removed "Sonnet commander" terminology everywhere.

### Hook update
- `hooks/PreToolUse.mjs`: Opus may now Edit/Write only `.omc/maestro/context/plan-*.md`, `.omc/maestro/lessons.json`, `.omc/maestro/state.json`. All other Edit/Write paths still DENY.
- Bypass: subagent can set `__maestro_allow_override: true` (already supported).

### Docs
- `SKILL.md` rewritten for v5.1 architecture.
- `references/lanes.md` updated to design §5 lane table.
- `references/cost-policy.md`: removed "Sonnet commander"; added "Subagent context isolation" with Anthropic docs citations.
- `references/request-economy.md`: rule changed from "minimize Opus REQUEST count" to "minimize Opus MAIN context".

### Regression
- All v5.0 subcommands (`route`, `sensors`, `drive`, `state`, `bootstrap`, `sourcemap`, `facts`, `pattern`, `thinking`, `lessons`, `audit`, `doctor`, `tiers`) verified working.

```

**Backward compat:** v4.3.0 block kept; this is a new section above it. No content deleted.

**Verify command:**

```bash
grep -c "## v5.1.0" CHANGELOG.md                                       # expected: 1
grep -c "## v4.3.0" CHANGELOG.md                                       # expected: 1 (preserved)
grep -c "Opus-Main + Subagent-Isolation" CHANGELOG.md                  # expected: 1
grep -c "LANE_ALIASES" CHANGELOG.md                                    # expected: 1
```

---

### Step 7 — `hooks/PreToolUse.mjs` allowed scopes

**Path:** `hooks/PreToolUse.mjs` (whole file, ~117 lines)

**Concrete changes:**

1. Replace line 2 comment:
   - **OLD:** `// hooks/PreToolUse.mjs — Claude Code PreToolUse gate for Opus.`
   - **NEW:** `// hooks/PreToolUse.mjs — Claude Code PreToolUse gate (v5.1: Opus-main + subagent isolation).`

2. Add new constant block after line 8 (after `OPUS_MODELS`):

```javascript
// v5.1: Opus main session may Edit/Write only on its own planning artifacts.
// All other source-code edits must go through a subagent dispatched via maestro.mjs brief.
const OPUS_WRITE_ALLOWLIST = [
  /^\.omc\/maestro\/context\/plan-.*\.md$/,
  /^\.omc\/maestro\/lessons\.json$/,
  /^\.omc\/maestro\/state\.json$/,
];
```

3. Replace the Edit/Write/MultiEdit/NotebookEdit case (lines 84–88):

```javascript
case 'Edit':
case 'Write':
case 'MultiEdit':
case 'NotebookEdit': {
  const filePath = String(input.file_path || input.path || '');
  const allowed = OPUS_WRITE_ALLOWLIST.some((re) => re.test(filePath));
  return allowed
    ? { decision: 'allow', reason: `opus write within v5.1 allowlist: ${filePath}` }
    : { decision: 'deny', reason: `opus cannot edit ${filePath} — dispatch to a worker via maestro.mjs brief (v5.1 subagent-isolation)` };
}
```

**Backward compat:** Existing v4.3 deny behavior preserved for all paths not on the new allowlist. Non-Opus callers still bypass (line 45 unchanged).

**Verify command:**

```bash
# 1) Confirm new allowlist constant exists
grep -c "OPUS_WRITE_ALLOWLIST" hooks/PreToolUse.mjs                 # expected: >= 2

# 2) Confirm new Edit/Write allowlist regex exists
grep -c "plan-.*\\.md\\|plan-.\*\\.md" hooks/PreToolUse.mjs          # expected: >= 1

# 3) Test the hook directly — Opus editing source file must DENY
node -e "
import('./hooks/PreToolUse.mjs').then(m => {
  const r = m.evaluate({tool:'Edit', model:'opus', input:{file_path:'src/foo.ts'}});
  console.log(JSON.stringify(r));
});"
# expected output: {"decision":"deny","reason":"opus cannot edit src/foo.ts — dispatch to a worker via maestro.mjs brief (v5.1 subagent-isolation)"}

# 4) Test Opus editing plan file — must ALLOW
node -e "
import('./hooks/PreToolUse.mjs').then(m => {
  const r = m.evaluate({tool:'Write', model:'opus', input:{file_path:'.omc/maestro/context/plan-abc-1234.md'}});
  console.log(JSON.stringify(r));
});"
# expected output: {"decision":"allow","reason":"opus write within v5.1 allowlist: .omc/maestro/context/plan-abc-1234.md"}

# 5) Test Opus editing lessons.json — must ALLOW
node -e "
import('./hooks/PreToolUse.mjs').then(m => {
  const r = m.evaluate({tool:'Edit', model:'opus', input:{file_path:'.omc/maestro/lessons.json'}});
  console.log(JSON.stringify(r));
});"
# expected output: {"decision":"allow","reason":"opus write within v5.1 allowlist: .omc/maestro/lessons.json"}

# 6) Test Sonnet editing — must ALLOW (not gated)
node -e "
import('./hooks/PreToolUse.mjs').then(m => {
  const r = m.evaluate({tool:'Edit', model:'sonnet', input:{file_path:'src/foo.ts'}});
  console.log(JSON.stringify(r));
});"
# expected output: {"decision":"allow","reason":"non-opus model: not gated"}
```

If ESM dynamic import errors (Windows + `--test` mode), fall back to:

```bash
echo '{"tool":"Edit","model":"opus","input":{"file_path":"src/foo.ts"}}' | node hooks/PreToolUse.mjs
# expected output: {"decision":"deny","reason":"opus cannot edit src/foo.ts — dispatch to a worker via maestro.mjs brief (v5.1 subagent-isolation)"}
```

---

### Step 8 — `scripts/maestro.mjs` LANE_ALIASES mapping

**Path:** `scripts/maestro.mjs` (whole file, ~4355 lines)

**Concrete changes:**

1. Add new constant block right after the existing `const LANES = { ... };` block (after line 182):

```javascript
// ---------------------------------------------------------------------------
// LANE_ALIASES — backward-compat alias mapping (v5.1).
// Old lane names (from v5.0 SKILL.md) still resolve to their v5.1 equivalents
// so existing callers, saved prompts, and lessons references keep working.
// Add a new alias here ONLY when renaming a lane; never remove an alias
// (callers may persist the old name in lessons.json or stories.json).
// ---------------------------------------------------------------------------
const LANE_ALIASES = {
  // v5.0 name -> v5.1 name
  "VERIFY_CODE":   "CODE_REVIEW",
  "VERIFY_PLAN":   "PLAN_GATE",
  "QA_TEST":       "QA",
  "UI_SYNTHESIS":  "IMPLEMENT",       // UI synthesis is a sub-mode of IMPLEMENT
  "INTERVIEW":     "INTERVIEW",       // unchanged (alias for clarity)
  "GOAL":          "GOAL",            // unchanged
  "PLAN":          "ARCHITECT_PLAN",  // v5.0 PLAN was Opus; v5.1 same role, renamed
  "RESEARCH":      "DEEP_RESEARCH",   // renamed
  "DEBUG":         "DEBUG_DIAG",      // renamed; DEBUG in v5.0 = diagnose only
  "WRITE_TESTS":   "WRITE_TESTS",     // unchanged
  "HEAVY":         "HEAVY",           // unchanged
  "MECHANICAL":    "MECHANICAL",      // unchanged
  "BUILD":         "IMPLEMENT",       // v5.0 BUILD = generic; v5.1 = IMPLEMENT (Sonnet)
  "BUILD_PERSIST": "IMPLEMENT",       // v5.0 ralph-driven; v5.1 IMPLEMENT + drive
  "BUILD_AUTO":    "IMPLEMENT",       // v5.0 autopilot; v5.1 IMPLEMENT + drive
  "FIX":           "FIX",             // unchanged (still applies diagnosed fix)
  "RELEASE":       "RELEASE",         // unchanged
};

// resolveLane(name): returns the canonical v5.1 lane name. If `name` is
// already a v5.1 lane, returns as-is. Falls back to input name when neither
// alias nor canonical match exists (lets new lanes pass through).
function resolveLane(name) {
  if (!name || typeof name !== "string") return name;
  return LANE_ALIASES[name] || name;
}
```

2. Modify `classify()` (around line 406) — wrap the returned `lane` field with `resolveLane()`. Specifically, change the return statement at the end of `classify()`:

   - **OLD (approx line 440):** `return { lane: best.lane, reason: ..., matched: ..., confidence: best.confidence, alternatives, ... };`
   - **NEW:** `return { lane: resolveLane(best.lane), reason: ..., matched: ..., confidence: best.confidence, alternatives: alternatives.map(a => ({ ...a, lane: resolveLane(a.lane) })), ... };`

3. Modify the early-return at top of `classify()` (line 409):
   - **OLD:** `return { lane: "INTERVIEW", reason: "empty prompt — clarify intent first", matched: null, confidence: 0, alternatives: [] };`
   - **NEW:** same, but `lane: resolveLane("INTERVIEW")` (no-op for INTERVIEW but consistent).

**Backward compat:**

- All old lane names from v5.0 still resolve to the same intent in `route`.
- `route` JSON output now reports v5.1 canonical lane names; clients reading `lane` field see new names.
- `classify()` internal logic unchanged; only the returned label is normalized.
- No existing CLI signature changes — `route` keeps the same JSON shape (additive: `alternatives[].lane` is now canonical too).

**Verify command:**

```bash
# 1) Confirm LANE_ALIASES constant exists
grep -c "const LANE_ALIASES" scripts/maestro.mjs                       # expected: 1
grep -c "function resolveLane" scripts/maestro.mjs                     # expected: 1

# 2) Confirm old alias names still resolve (acceptance regression test)
node scripts/maestro.mjs route "rename this function"
# expected JSON includes "lane": "IMPLEMENT" (was BUILD in v5.0)

node scripts/maestro.mjs route "make tests pass"
# expected JSON includes "lane": "QA" (was QA_TEST in v5.0, normalized)

node scripts/maestro.mjs route "why does login crash on reload"
# expected JSON includes "lane": "DEBUG_DIAG" (was DEBUG in v5.0)

# 3) Confirm `route` exit code stays 0
node scripts/maestro.mjs route "any text" > /dev/null 2>&1
echo $?
# expected: 0

# 4) Confirm other v5.0 subcommands still work (regression test for acceptance criteria)
node scripts/maestro.mjs sensors --help > /dev/null 2>&1 && echo "sensors OK"   # expected: sensors OK
node scripts/maestro.mjs state list > /dev/null 2>&1 && echo "state OK"        # expected: state OK
node scripts/maestro.mjs bootstrap --help > /dev/null 2>&1 && echo "bootstrap OK"  # expected: bootstrap OK
node scripts/maestro.mjs sourcemap --help > /dev/null 2>&1 && echo "sourcemap OK"   # expected: sourcemap OK
node scripts/maestro.mjs facts --help > /dev/null 2>&1 && echo "facts OK"        # expected: facts OK
node scripts/maestro.mjs pattern --help > /dev/null 2>&1 && echo "pattern OK"    # expected: pattern OK
node scripts/maestro.mjs thinking --help > /dev/null 2>&1 && echo "thinking OK"  # expected: thinking OK
node scripts/maestro.mjs lessons --help > /dev/null 2>&1 && echo "lessons OK"    # expected: lessons OK
node scripts/maestro.mjs audit --help > /dev/null 2>&1 && echo "audit OK"        # expected: audit OK
node scripts/maestro.mjs doctor --help > /dev/null 2>&1 && echo "doctor OK"      # expected: doctor OK
node scripts/maestro.mjs tiers --help > /dev/null 2>&1 && echo "tiers OK"        # expected: tiers OK
node scripts/maestro.mjs drive --help > /dev/null 2>&1 && echo "drive OK"        # expected: drive OK

# 5) Doctor must report hooks + skills still load
node scripts/maestro.mjs doctor
# expected: exit 0, output includes "hooks: OK" and references skills load success
```

**PowerShell fallback** for step 5:

```powershell
node scripts/maestro.mjs doctor
if ($LASTEXITCODE -eq 0) { "doctor OK" } else { "doctor FAIL exit=$LASTEXITCODE" }
```

---

## Acceptance Criteria Mapping (design §11 → plan steps)

| Design §11 criterion | Plan step | Verify command (summary) |
|---|---|---|
| SKILL.md rewritten with v5.1 architecture | Step 1 | `grep -c "OPUS-MAIN + SUBAGENT-ISOLATION" SKILL.md` ≥ 1 |
| references/lanes.md updated to match lane table in §5 | Step 2 | `grep -c "^## ARCHITECT_PLAN\|^## IMPLEMENT\|^## CODE_REVIEW\|^## PLAN_GATE\|^## VERIFY_BATCH_GATE" references/lanes.md` ≥ 5 |
| references/cost-policy.md: remove "Sonnet commander", add subagent-context-isolation | Step 3 | `grep -c "Sonnet commander" references/cost-policy.md` = 0; `grep -c "subagent context isolation" references/cost-policy.md` ≥ 1 |
| references/request-economy.md: rule = "minimize Opus MAIN context" | Step 4 | `grep -c "Minimize the COUNT of Opus requests" references/request-economy.md` = 0; `grep -c "minimize Opus MAIN context" references/request-economy.md` ≥ 1 |
| README.md Quick Start reflects new flow | Step 5 | `grep -c "Opus-Main + Subagent-Isolation" README.md` ≥ 1 |
| CHANGELOG.md bump to v5.1 | Step 6 | `grep -c "## v5.1.0" CHANGELOG.md` = 1 |
| hooks/PreToolUse.mjs updated with new allowed scopes | Step 7 | `node hooks/PreToolUse.mjs` stdin test: source file DENY, plan file ALLOW |
| scripts/maestro.mjs `lane` table updated (alias mapping, backward compat) | Step 8 | `node scripts/maestro.mjs route "rename this function"` returns `lane: "IMPLEMENT"` |
| Run `maestro doctor` and confirm hooks + skills still load | Step 8 final | `node scripts/maestro.mjs doctor` exit 0 |

---

## Final Regression Test (run after ALL steps)

```bash
# Acceptance regression per design §11 (final bullet): maestro doctor + all subcommands working.
# Cwd = C:\Users\ADMIN\.claude\skills\maestro

# 1. Doctor
node scripts/maestro.mjs doctor
echo "doctor exit=$?"

# 2. All v5.0 subcommands still respond
for cmd in route sensors state bootstrap sourcemap facts pattern thinking lessons audit tiers drive; do
  node scripts/maestro.mjs $cmd --help > /dev/null 2>&1
  if [ $? -eq 0 ]; then echo "$cmd OK"; else echo "$cmd FAIL"; fi
done

# 3. Old lane aliases resolve via route
node scripts/maestro.mjs route "verify this code"   | grep -o '"lane":"[^"]*"'   # expect "lane":"CODE_REVIEW"
node scripts/maestro.mjs route "debug this crash"   | grep -o '"lane":"[^"]*"'   # expect "lane":"DEBUG_DIAG"
node scripts/maestro.mjs route "implement dark mode" | grep -o '"lane":"[^"]*"'  # expect "lane":"IMPLEMENT"

# 4. Hook deny + allow tests
echo '{"tool":"Edit","model":"opus","input":{"file_path":"src/foo.ts"}}' | node hooks/PreToolUse.mjs
# expect: {"decision":"deny",...}
echo '{"tool":"Write","model":"opus","input":{"file_path":".omc/maestro/context/plan-abc.md"}}' | node hooks/PreToolUse.mjs
# expect: {"decision":"allow",...}

# 5. Doc falsification
grep -c "Sonnet commander" SKILL.md references/lanes.md references/cost-policy.md references/request-economy.md README.md CHANGELOG.md hooks/PreToolUse.mjs
# expect: 0 on every line (one combined total of 0)
```

**PowerShell combined version:**

```powershell
$files = @("SKILL.md","references/lanes.md","references/cost-policy.md","references/request-economy.md","README.md","CHANGELOG.md","hooks/PreToolUse.mjs")
$totalSonnetCommander = 0
foreach ($f in $files) {
  $count = (Select-String -Path $f -Pattern "Sonnet commander").Count
  $totalSonnetCommander += $count
  Write-Host "$f -> Sonnet commander count: $count"
}
Write-Host "TOTAL Sonnet commander across docs: $totalSonnetCommander (expect 0)"
```

If any of the above fail, re-open the relevant step and fix before reporting completion.

---

## Out of Scope (per design §14, NOT in this plan)

- Multi-Opus parallel plans (currently 1 Opus per ARCHITECT_PLAN).
- Persistent cross-session fact store beyond `.omc/maestro/`.
- Cost dashboard per session (needs token-counting instrumentation).
- Auto-tuner for `pattern suggest` (needs ≥ 3 runs).
- Changes to `references/flows.md`, `references/harness-principles.md`, `references/craftsmanship.md`, `references/eval-and-memory.md`.
- Changes to `scripts/maestro.mjs` NODES prompts (PLAN/SYNTHESIS/REVIEW_CODE/etc.).
- Changes to `references/ly-tri-truoc-ap-luc.md`.

---

## Rollback Plan

If a step's verify command fails:

1. `git checkout HEAD~1 -- <file>` (revert the failing file).
2. Re-run that step's verify command to confirm rollback succeeded.
3. Diagnose root cause before retrying the edit.

If multiple files break: `git stash` and `git checkout main -- <files>` to restore v5.0 baseline; report blocker.

---

## Notes for Implementer (subagent Haiku)

- **Do not** reformat whitespace outside the explicit replace blocks.
- **Do not** introduce new file formats (no `.yaml`, no `.toml`, no new `.json` schema).
- **Do not** add dependencies to `package.json` (none exists anyway; skill stays zero-dep).
- **Order matters** — Step 8 (maestro.mjs LANE_ALIASES) should run AFTER Steps 1–6 (docs) but BEFORE Step 7 (hook) so falsification tests can use the new lane names.
- **PowerShell note** — when the plan says `grep -c`, use `Select-String -Path ... -Pattern ... | Measure-Object`. The `grep -c` form works on git-bash / WSL / macOS / Linux; on native PowerShell without git-bash, use the Select-String fallback.
- **Read the design file first** at `C:\Users\ADMIN\.claude\skills\maestro\docs\superpowers\specs\2026-07-04-maestro-v5-1-design.md` before editing — it has the canonical lane table and citations.
- **Self-check** before claiming done: every `grep -c "..." <file>` in this plan returns the expected count; every `node scripts/maestro.mjs doctor` exits 0; every subcommand responds to `--help`.
