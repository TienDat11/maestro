# Routing Fix Plan — Explicit `model:` Parameter on Every Agent Spawn

**Date:** 2026-07-04
**Lane:** DEBUG_DIAG → plan file (no edits)
**Bug class:** cost leak (Opus ran every dispatched subagent because the `model` param was omitted and Claude Code inherited the main session model).
**Severity:** High — recent session misallocated ~144k Opus tokens across 5 misrouted spawns (60% saving missed).

---

## Section 1 — Root-cause evidence

Findings from reading the harness. Each is a citation, not a paraphrase.

### 1.1 `references/lanes.md` — no spawn-time model directive
- L1–25 (the v5.1 lane table): column header is "Executor" (a name like "Opus", "Haiku", "Sonnet"), not a spawn directive. The reader must infer the JSON `model:` value.
- L42–49 (ARCHITECT_PLAN): "Exec tier: Opus (in own context, not main — writes plan file …)". No statement of `Agent(model:"opus", …)`.
- L59–67 (IMPLEMENT): "Exec tier: sonnet (haiku for trivial items in the wave)". No spawn directive.
- L120–126 (CODE_REVIEW): "Exec tier: Sonnet". No spawn directive.
- L155–161 (DISCOVERY): "Exec tier: Haiku (subagent)". No spawn directive.
- L163–168 (RELEASE), L170–174 (MECHANICAL), L176–189 (HEAVY): same pattern — exec tier listed as a name, never as an explicit `model:` param the commander must pass.
- **Verdict:** lanes.md tells Opus *who* does the work, never *what string to pass*. A model-omitting spawner (e.g. `Agent({ subagent_type: "general-purpose" })`) silently inherits the main session.

### 1.2 `references/cost-policy.md` — no spawn-time model directive
- L37–45 (tier table): maps tier slot to alias and role. Does not name the `Agent(model:)` contract.
- L68–79 (Dispatch rules of thumb): maps signal → tier as a string ("sonnet", "haiku", "opus"). No `model:` keyword.
- L97–116 (Hard-block hooks for Opus, v3): the `Agent` whitelist says **DENY if `input.model === "opus"`** (L112) — this is the *only* spawn-time model guard, and it only catches opus-spawning-opus. It does NOT catch opus-spawning-anything-without-a-model (which falls through to inherited main session = opus).
- **Verdict:** cost-policy has the *consequence* (deny opus subagent) but not the *cause* (no rule that `model:` is required, and no default hint).

### 1.3 `references/request-economy.md` — no model-routing-drift warning
- L1–63: scoped entirely to Opus MAIN context volume, subagent final-answer caps, and per-flow gate counts. No mention of which model alias the subagent should be spawned as.
- L65–73 (budget-by-complexity): "Sonnet worker executes the whole unit in one dispatch" — no `model:` directive.
- L75–82 (self-check checklist): items are about Opus context size, not about explicit `model:` on spawn.
- **Verdict:** request-economy has zero protection against a misrouted spawn. The doc treats the subagent's model as orthogonal to cost, but in practice the model is THE cost driver (a Sonnet worker on opus is the worst case).

### 1.4 `SKILL.md` "Quy tắc VÀNG" Opus section — no spawn checklist
- L219–226 (Opus Quy tắc VÀNG checklist):
  - L222: "KHÔNG BAO GIỜ viết code (hard rule — PreToolUse hook block)"
  - L225: "Chỉ spawn subagents cho execution; structured-pack final answer ≤ 500 tokens"
  - **Missing:** no line says "When you call the Agent tool, ALWAYS pass `model:` matching the lane tier".
- L252–262 ("Model Routing (for Agent spawns)" — the closest existing rule): defines the EXECUTE→haiku, VERIFY→sonnet, PLAN→opus mapping. Two failures:
  1. The text says "EXECUTE/IMPLEMENT/BUILD" — this is the v5.0 vocabulary, but SKILL.md L74–88 is the v5.1 lane table (IMPLEMENT, DEBUG_DIAG, FIX, CODE_REVIEW are sonnet; DISCOVERY, DEEP_RESEARCH, HEAVY, MECHANICAL, WRITE_TESTS are haiku). The mapping in L257–259 is INCOMPLETE: it omits DEBUG_DIAG, FIX, DISCOVERY, DEEP_RESEARCH, HEAVY, MECHANICAL, WRITE_TESTS, CODE_REVIEW, ARCHITECT_PLAN, PLAN_GATE, VERIFY_BATCH_GATE, LESSON_WRITE.
  2. The format is not a `model:` directive the commander copies — it is a paragraph. Nothing forces it into the spawn prompt.
- **Verdict:** the rule exists in prose, is incomplete, and is not in the VÀNG checklist that Opus is supposed to run before every dispatch.

### 1.5 `scripts/maestro.mjs` CLI — partial guard exists, but bypassable
- L3113–3190 (`safeSpawnSpec` / `preflightSpawn` / `logSpawn`): there IS a built-in safe-spawn spec. `preflightSpawn` checks env vars and the tier chain. `logSpawn` audits every spawn into `state.json.__spawns`. Good.
- L3192–3204 (`spawnCmd`): `node maestro.mjs spawn --lane L --reason "..."` prints `safeSpawnSpec(...)` for the commander to copy. Good.
- L341–350 (MODELS comment): explicitly says "Agent tool's `model` param only accepts a TIER ALIAS" and that omitting it falls back to whatever the spawner is. Good explanation, but the warning is buried in a code comment, not surfaced to the commander.
- L3050–3103 (`emitAgentModel`): the deterministic resolver that picks the tier. Good.
- **Gap A:** `spawnCmd` exists but is **not** in the help text or the CLI summary at the top of the file. A new commander won't know it exists.
- **Gap B:** the `preflight` runs inside `safeSpawnSpec`, but it does NOT block the spawn — the commander has to actually call `spawnCmd` first, then pass the result into `Agent()`. If the commander forgets, the misroute is silent.
- **Gap C:** `safeSpawnSpec` is not referenced from any other command. `routeCmd` (L1279) and `costCmd` (L2007) do not include `safeSpawnSpec` in their output. So the commander has to remember to call `spawn` separately.
- **Verdict:** the deterministic layer is in place but undiscoverable. The bug was caused by a commander that bypassed `spawnCmd` and passed a hand-written `Agent(...)` call.

### 1.6 Cost leak summary
- `cost-policy.md` L105–113 defines a hook that **denies** opus-spawning-opus, but does not deny opus-spawning-no-model. The spawn-without-model is the actual leak.
- `references/hooks-engine.md` L26–76 confirms the hook only checks `matcher: "model=opus"` (L37) — single-condition matcher, no fallback for missing `model`.

---

## Section 2 — Fix plan (3 layers + 1 optional)

### Layer A — Documentation (required)

**Goal:** make the `model:` directive unmissable in the four docs Opus reads on every dispatch.

A1. **`references/lanes.md` — add a "Spawn directive" column to the v5.1 lane table (L10–25)**. For each row, append the literal `Agent(model:"…")` snippet. Example:
```
| IMPLEMENT       | Sonnet  | code per plan       | `Agent(model:"sonnet", …)` |
| DISCOVERY       | Haiku   | scan codebase       | `Agent(model:"haiku",  …)` |
```
Add a callout box under the table: "Every Agent() call from Opus main MUST pass `model:` matching this column. Omitting it falls back to the main session model (opus-4.8) and burns the Opus budget. Use `node maestro.mjs spawn --lane L` to derive the directive."

A2. **`references/cost-policy.md` — replace the bare tier names with spawn directives**:
- L43–45 (tier table): add a column "Spawn as" with the literal `model:"<tier>"` token.
- L68–79 (dispatch rules of thumb): change the tier value from a bare word to the literal `model:"<tier>"`.
- L97–116 (Opus hook): add a new row `Agent / Task | REQUIRE model param; DENY if missing`. Update the matcher pattern to also match `model` being absent.

A3. **`SKILL.md` Quy tắc VÀNG Opus section (L219–226)** — add a new checkbox at the top:
```
- [ ] Khi gọi Agent tool, BẮT BUỘC truyền `model: "haiku"|"sonnet"|"opus"` khớp với lane tier.
      Dùng `node maestro.mjs spawn --lane <LANE>` để derive. KHÔNG BAO GIỜ để trống `model`.
```
And replace the L252–262 "Model Routing" block with a 12-row v5.1 lane → `model:` mapping table (currently it lists only 3 of 13 v5.1 lanes).

A4. **`SKILL.md` Lane definitions table (L74–88)** — append a "Spawn as" column with the literal `model:"<tier>"` token to every row. (Same fix as A1 for the SKILL.md duplicate of the table.)

A5. **`references/request-economy.md`** — add a new section "Rule 3 — Spawn the right model tier" at the top of the rules. Cross-link to `references/spawn-contract.md` (Layer B).

### Layer B — Schema contract (required)

**Goal:** make the lane→model mapping a single, testable, file-checked contract.

B1. **Create `references/spawn-contract.md`** as a JSON-schema document. Each entry is a lane name + the required `model:` value + the rationale. Example:
```yaml
ARCHITECT_PLAN:     { model: "opus",   reason: "consensus plan authoring" }
PLAN_GATE:          { model: "opus",   reason: "Opus gate in main session" }
VERIFY_BATCH_GATE:  { model: "opus",   reason: "Opus gate in main session" }
LESSON_WRITE:       { model: "opus",   reason: "writes to lessons.json in main" }
INTERVIEW:          { model: "sonnet", reason: "Socratic disambiguation rounds" }
GOAL:               { model: "sonnet", reason: "durable goal ledger authoring" }
IMPLEMENT:          { model: "sonnet", reason: "code owner writes code" }
DEBUG_DIAG:         { model: "sonnet", reason: "root-cause analysis, no edit" }
FIX:                { model: "sonnet", reason: "applies the diagnosed fix" }
CODE_REVIEW:        { model: "sonnet", reason: "Sonnet code-owner review" }
DISCOVERY:          { model: "haiku",  reason: "codebase map (1M ctx, vision, web)" }
DEEP_RESEARCH:      { model: "haiku",  reason: "multi-source research (1M ctx, web)" }
WRITE_TESTS:        { model: "haiku",  reason: "red phase test authoring" }
HEAVY:              { model: "haiku",  reason: "bulk plan-following on cheap 1M tier" }
MECHANICAL:         { model: "haiku",  reason: "typo/rename/format (V5-R007)" }
```

B2. **Add `node maestro.mjs spawn-contract`** to the CLI (reuses the existing `LANES` table at L122–297). It prints the contract as JSON for grep-ability and for the Layer C `spawn-hint` command.

B3. **Embed the contract in every dispatch prompt** that Opus authors. The mandatory spawn instruction template:
```text
SPAWN CONTRACT (DO NOT FORGET):
  Lane:     <LANE>
  model:    "<haiku|sonnet|opus>"   ← required, MUST match the contract
  reason:   <one-line>
  verify:   `node maestro.mjs spawn --lane <LANE>` returns the same `model` value
```
Opus must include this block in every Agent() dispatch prompt. Add the same template to `SKILL.md` and `references/hooks-engine.md`.

### Layer C — CLI guard (required)

**Goal:** make `spawnHint` impossible to bypass.

C1. **Expose `node maestro.mjs spawn --lane L`** at the top of the help text (L1–11 of maestro.mjs). It already exists at L3192–3204. Make it discoverable.

C2. **Add `node maestro.mjs spawn-hint <lane>`** as an alias / shortcut. It MUST print:
```text
model:    "haiku" | "sonnet" | "opus"
copy/paste:
  Agent(
    subagent_type: "<role>",
    model:         "<tier>",
    prompt:        "<dispatch prompt>"
  )
verify:   node maestro.mjs spawn --lane <LANE> returns the same `model`
```

C3. **Modify `routeCmd` (L1279) and `costCmd` (L2007)** to include `safeSpawnSpec(lane, complexity, reason)` in their JSON output. Today they return `{lane, complexity, opusBudget, suggestedChain, …}` but not the model. Adding it means the commander is one tool-call away from the correct `model:` value.

C4. **Add a `--model-only` flag** to `routeCmd` for a one-token response (`{"model":"sonnet"}`). This is what Opus should literally insert into the Agent() call when inlining.

C5. **Surface `__spawns` forensics** — `preflightSpawn` already logs every call to `state.json.__spawns` (L3152). Add `node maestro.mjs spawns` that prints the last 20 entries with `{ts, targetTier, resolvedModel, chainMatch, ok}`. This is the after-the-fact audit that catches a future misroute.

### Layer D — Hook automation (optional, defer to Layer C if unsupported)

D1. **Extend the Opus PreToolUse hook** in `references/hooks-engine.md` (current matcher at L37 is just `model=opus`). Add a second matcher `matcher: "model=missing"` that fires when the Agent/Task tool is called without any `model` param. The hook **DENIES** with reason "spawn without `model:` falls back to main session (opus). Use `node maestro.mjs spawn-hint <lane>` to derive." Same `__maestro_allow_override` escape hatch as the existing rule (L115).

D2. **If Claude Code does not support empty-string matchers**, fall back to a PostToolUse hook that warns (does not block) when an Agent call is detected without `model` in the params. The warning is logged to `state.json.__spawns` for the audit.

D3. **Mark as optional** — if the harness team decides hook support is unreliable, Layer C alone is sufficient. Hooks are belt-and-suspenders.

---

## Section 3 — Acceptance criteria (falsification tests)

Each test is a command that must succeed for the layer to be considered "in place".

### Layer A — Documentation

```bash
# A1: every v5.1 lane row in lanes.md has a literal "Agent(model:" token
grep -c 'Agent(model:' "C:\Users\ADMIN\.claude\skills\maestro\references\lanes.md" \
  | awk '{ if ($1 < 13) { print "FAIL: " $1 " rows (need 13)"; exit 1 } else { print "PASS: " $1 " rows" } }'

# A2: cost-policy.md tier table has the Spawn as column
grep -E 'Spawn as|model:"(sonnet|haiku|opus)"' "C:\Users\ADMIN\.claude\skills\maestro\references\cost-policy.md" \
  | wc -l | awk '{ if ($1 < 4) { print "FAIL: " $1 " hits"; exit 1 } else { print "PASS" } }'

# A3: SKILL.md Quy tắc VÀNG Opus section mentions "model" in a checklist line
grep -B1 -A1 'BẮT BUỘC truyền `model' "C:\Users\ADMIN\.claude\skills\maestro\SKILL.md" \
  || { echo "FAIL: VÀNG checklist missing model: mandate"; exit 1; }

# A4: SKILL.md Lane definitions table now has all 13 lanes with model: tokens
grep -c 'model:"' "C:\Users\ADMIN\.claude\skills\maestro\SKILL.md" \
  | awk '{ if ($1 < 13) { print "FAIL: " $1 " lanes (need 13)"; exit 1 } else { print "PASS: " $1 } }'

# A5: request-economy.md has Rule 3 — Spawn the right model tier
grep -A1 'Rule 3' "C:\Users\ADMIN\.claude\skills\maestro\references\request-economy.md" \
  || { echo "FAIL: Rule 3 missing"; exit 1; }
```

### Layer B — Schema contract

```bash
# B1: the contract file exists
test -f "C:\Users\ADMIN\.claude\skills\maestro\references\spawn-contract.md" \
  && grep -c '^ARCHITECT_PLAN:\|^PLAN_GATE:\|^VERIFY_BATCH_GATE:\|^LESSON_WRITE:\|^IMPLEMENT:\|^DEBUG_DIAG:\|^FIX:\|^CODE_REVIEW:\|^DISCOVERY:\|^DEEP_RESEARCH:\|^WRITE_TESTS:\|^HEAVY:\|^MECHANICAL:' "C:\Users\ADMIN\.claude\skills\maestro\references\spawn-contract.md" \
  | awk '{ if ($1 < 13) { print "FAIL: " $1 " lanes (need 13)"; exit 1 } else { print "PASS" } }' \
  || { echo "FAIL: spawn-contract.md missing"; exit 1; }

# B2: CLI exposes the contract
node "C:\Users\ADMIN\.claude\skills\maestro\scripts\maestro.mjs" spawn-contract \
  | grep -c '"lane"' | awk '{ if ($1 < 13) { print "FAIL"; exit 1 } else { print "PASS" } }'

# B3: every dispatch prompt template in maestro.mjs NODES includes the SPAWN CONTRACT block
grep -c 'SPAWN CONTRACT' "C:\Users\ADMIN\.claude\skills\maestro\scripts\maestro.mjs" \
  | awk '{ if ($1 < 1) { print "FAIL: SPAWN CONTRACT block not inlined in dispatch templates"; exit 1 } else { print "PASS" } }'
```

### Layer C — CLI guard

```bash
# C1+C2: spawn-hint and spawn return a model field
node "C:\Users\ADMIN\.claude\skills\maestro\scripts\maestro.mjs" spawn --lane IMPLEMENT \
  | grep -q '"model": "sonnet"' && echo "PASS: spawn IMPLEMENT -> sonnet" \
  || { echo "FAIL"; exit 1; }

node "C:\Users\ADMIN\.claude\skills\maestro\scripts\maestro.mjs" spawn --lane HEAVY \
  | grep -q '"model": "haiku"' && echo "PASS: spawn HEAVY -> haiku" \
  || { echo "FAIL"; exit 1; }

node "C:\Users\ADMIN\.claude\skills\maestro\scripts\maestro.mjs" spawn --lane ARCHITECT_PLAN \
  | grep -q '"model": "opus"' && echo "PASS: spawn ARCHITECT_PLAN -> opus" \
  || { echo "FAIL"; exit 1; }

# C3: route now includes the model field
node "C:\Users\ADMIN\.claude\skills\maestro\scripts\maestro.mjs" route "implement a fix" \
  | grep -q '"model"' && echo "PASS: route includes model" \
  || { echo "FAIL: route missing model field"; exit 1; }

# C4: --model-only flag
node "C:\Users\ADMIN\.claude\skills\maestro\scripts\maestro.mjs" route "implement a fix" --model-only \
  | grep -qE '"(sonnet|haiku|opus)"' && echo "PASS: --model-only returns one token" \
  || { echo "FAIL"; exit 1; }

# C5: spawns audit is reachable
node "C:\Users\ADMIN\.claude\skills\maestro\scripts\maestro.mjs" spawns \
  | grep -q '__spawns' && echo "PASS: spawns audit" || echo "FAIL: spawns audit missing"
```

### Layer D — Hook (optional)

```bash
# D1: hooks-engine.md mentions a "model=missing" matcher OR a PostToolUse warning
grep -E 'model=missing|PostToolUse.*Agent|require.*model|forbid.*omit' "C:\Users\ADMIN\.claude\skills\maestro\references\hooks-engine.md" \
  || { echo "DEFER: Layer D optional; not blocking if absent"; }
```

### End-to-end (the "would-this-bug-catch" test)

```bash
# Repro the bug shape: a commander spawns without model. With Layer A+B+C in place, the dispatch
# template includes "SPAWN CONTRACT" and Opus reads `node maestro.mjs spawn --lane L` first.
# The end-to-end test: a new Opus session, given the prompt "spawn an IMPLEMENT lane worker",
# must include `model: "sonnet"` in its Agent() call. We verify by reading the last 5 entries of
# state.json.__spawns (after the test session runs) and confirming the model field is non-null
# and matches the lane.
node "C:\Users\ADMIN\.claude\skills\maestro\scripts\maestro.mjs" spawns | tail -5 \
  | grep -qE '"model": "(sonnet|haiku|opus)"' && echo "PASS: end-to-end" \
  || { echo "FAIL: a recent spawn was missing model"; exit 1; }
```

---

## Section 4 — Cost audit (Opus misallocation, last session)

Reproduced from the bug report. Each row: a spawn the commander intended to be on a cheaper tier, the model that actually ran (all opus), and the Opus-token cost.

| Spawn | Stated lane | Intended model | Actual model ran | Est. Opus tokens used |
|---|---|---|---|---|
| opus-plan-8-gaps | ARCHITECT_PLAN | opus | opus | ~70k (correct tier) |
| haiku-execute-iteration-plan | IMPLEMENT | haiku | opus | ~100k |
| sonnet-code-review | CODE_REVIEW | sonnet | opus | ~50k |
| haiku-fix-2-low | MECHANICAL | haiku | opus | ~22k |
| opus-plan-iteration | ARCHITECT_PLAN | opus | opus | ~70k (correct tier) |
| sonnet-audit | AUDIT | sonnet | opus | ~76k |

**Misrouted spawns (4):** 100k + 50k + 22k + 76k = **~248k Opus tokens** that should have been Haiku or Sonnet.

**Per-tier cost ratio (Anthropic list, rounded):** Opus ≈ 15× Sonnet, ≈ 75× Haiku. Conservatively, assume 60% savings (4× cheaper on average) by routing to the correct tier.

**Missed savings:** ~248k × 0.60 = **~149k Opus-equivalent tokens wasted**. This is the smoking gun for the next Maestro release note: "v5.1.1 — required `model:` on every Agent() spawn. Spawns without `model:` silently inherit opus-4.8 and cost 60% more than necessary."

**Why this plan is the right fix:** the bug is not a model-quality issue (the workers did the work correctly); it is a routing-metadata issue. The fix lives at the LLM↔tool boundary (the Agent() call shape) and at the documentation that shapes the LLM's decision. Layers A+B+C are the smallest possible change with the largest possible cost-saving.

---

## Execution order (when the plan is approved)

1. **A1–A4** — documentation fixes. One pass per file. ~30 min total. Done by the writer lane.
2. **B1** — write `references/spawn-contract.md`. ~10 min. Done by the writer lane (haiku).
3. **B2** — add `node maestro.mjs spawn-contract` subcommand. ~5 min. Done by the executor lane (sonnet).
4. **B3** — inline the `SPAWN CONTRACT` block in every dispatch prompt. ~15 min. Done by the executor lane (sonnet).
5. **C1–C4** — surface `spawn` and `spawn-hint`; add `model` to `route` and `cost` outputs; add `--model-only` flag. ~20 min. Done by the executor lane (sonnet).
6. **C5** — `node maestro.mjs spawns` audit view. ~5 min. Done by the executor lane (sonnet).
7. **D1–D2** — hook extension. Optional; defer if Claude Code hook matcher syntax doesn't support it. ~10 min. Done by the executor lane (sonnet).
8. **Verification** — re-run the Section 3 acceptance tests. All must PASS. Done by the verifier lane (sonnet).
9. **Commit** — single commit with message "fix: require explicit `model:` on every Agent() spawn (closes #routing-drift)".

Total time: ~1.5h. Total Opus token spend (the executor/verifier/writer are all non-Opus): ~0 Opus tokens. Opus only does the PLAN_GATE (1 request) and VERIFY_BATCH_GATE (1 request) at the end.

---

## File map (for the executor)

| File | Action | Lane |
|---|---|---|
| `references/lanes.md` | edit: add "Spawn as" column to v5.1 table; add callout box | A1 — writer (haiku) |
| `references/cost-policy.md` | edit: add "Spawn as" column; add hook rule for missing model | A2 — writer (haiku) |
| `SKILL.md` | edit: add VÀNG checklist item; expand Model Routing to all 13 lanes; add "Spawn as" column to Lane definitions table | A3, A4 — writer (haiku) |
| `references/request-economy.md` | edit: add Rule 3 | A5 — writer (haiku) |
| `references/spawn-contract.md` | new file: YAML contract for all 13 lanes | B1 — writer (haiku) |
| `scripts/maestro.mjs` | edit: add `spawnContractCmd`; inline `SPAWN CONTRACT` in NODES; surface `spawn` in help; add `--model-only` flag to `routeCmd`; add `spawnsCmd`; expand help text | B2, B3, C1–C5 — executor (sonnet) |
| `references/hooks-engine.md` | edit: add `model=missing` matcher (Layer D, optional) | D1, D2 — executor (sonnet) |

---

**STATUS: PASS — plan complete. Ready for Opus to PLAN_GATE this and dispatch the executor lane (with `model: "sonnet"`!) to implement Layers A–C, then the verifier lane (with `model: "sonnet"`!) to run the Section 3 tests.**
