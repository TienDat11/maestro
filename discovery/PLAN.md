> **SUPERSEDED (v9.8, 2026-08-05):** legacy design doc. Live lane→skill mapping lives in `scripts/maestro.mjs` LANES (now ECC: council, blueprint, plan-orchestrate, tdd-workflow, verification-loop, agent-introspection-debugging, team-agent-orchestration, dynamic-workflow-mode, deep-research+research-ops, continuous-learning-v2, ecc-guide). Any `superpowers:*` references below are historical only — do NOT load them; ECC equivalents are installed. See `references/ecc-integration.md` + `references/team-skills.md`.

# PLAN.md — Maestro v8 Control System, Harness, and Learning Upgrade

> **Implementation audience:** Haiku-level executor.
> **Rule:** Execute phases in dependency order. Do not infer missing requirements, invent files, add packages, or silently change the architecture.
> **Skill root:** `C:\Users\ADMIN\.claude\skills\maestro`
> **Runtime source of truth:** `C:\Users\ADMIN\.claude\skills\maestro\scripts\maestro.mjs`
> **Planning date:** 2026-07-12
>
> **Discovery sources:** `discovery/INDEX.md:5-11`, `discovery/GPT-5.6-PROMPT.md:26-47`, `discovery/OUTPUTS.md:7-35`.

---

## 1. Objective and Non-Negotiable Decisions

Transform Maestro from orchestration skill into a deterministic control system with:

1. Compact, truthful SKILL.md (< 500 lines)
2. One canonical source per policy concern
3. Fixed Sonnet-commander/Haiku-executor architecture
4. Stack-aware project harness bootstrapper
5. Deterministic loop detection and independent verification
6. Behavioral lessons/memory NOT mislabeled as RL
7. Real contextual-bandit model router (MAB Thompson Sampling)
8. Evidence-backed traces, golden tests, audits, promotion gates
9. Automatic, allowlisted skill injection
10. Mandatory Vietnamese teaching report per completion

Processing chain:

```text
user request
  → project bootstrap check
  → deterministic intake and risk classification
  → deterministic context and skill selection
  → baseline model route
  → optional MAB Thompson Sampling recommendation
  → existing Maestro drive graph
  → independent sensors and evaluator
  → verified outcome
  → normalized reward
  → atomic bandit update
  → separate lesson/pattern/trace writes
  → Vietnamese teaching report
```

Classification rules:

| Mechanism | Classification |
|---|---|
| ReAct, graphs, supervisors, pipelines | Agentic orchestration |
| Loop detector, ceilings, circuit breaker | Deterministic control |
| PLAN_GATE, VERIFY_BATCH_GATE, evaluator | Verification harness |
| Lessons, Reflexion, facts, patterns | Behavioral learning |
| RLAIF judge | Behavioral evaluation |
| GRPO ranking without weight updates | Orchestration heuristic |
| DPO pairs and PRM logs | Training-data pipeline |
| MAB Thompson Sampling model or tool selection | Real contextual-bandit RL |
| Tabular Q-learning with Bellman updates | Real RL |
| Current `policy.json` | Behavioral trajectory scoring |

Never call lessons, patterns, Reflexion, RLAIF, GRPO ranking, DPO collection, or existing `policy.json` formal RL.

**Discovery sources:** `discovery/OUTPUTS.md:9-35`, `discovery/agentic-loops.md`, `discovery/real-rl.md:4-32`, `discovery/harness-patterns.md`.

---

## 2. Canonical Ownership and Conflict Resolution

| Topic | Canonical source |
|---|---|
| Runtime behavior and schemas | `scripts/maestro.mjs` |
| Architecture, activation, lifecycle | `SKILL.md` |
| Lane-to-model dispatch contract | `references/spawn-contract.md` |
| Lane behavior and aliases | `references/lanes.md` |
| Flow sequencing and drive graph | `references/lanes.md` (merged from flows.md) |
| Harness and loop principles | `references/harness.md` |
| Eval, goldens, rollout, audit | `references/harness.md` |
| Worker packs, memory, learning taxonomy | `references/learning.md` |
| Hook installation and operation | `references/context.md` |
| UI skill order and design discipline | `references/ui-design-pipeline.md` |
| Thinking framework routing | `references/thinking-frameworks.md` |

When runtime and documentation disagree, runtime wins. Documentation mirrors tested behavior.

Source-of-truth precedence for a task:

```text
1. Current user request
2. Current project README.md, AGENTS.md, CLAUDE.md, path-scoped rules
3. Active story or approved plan
4. Executable proof and current repository state
5. Durable Maestro decisions
6. Facts, traces, research, patterns, lessons
```

A stale trace/lesson/artifact must never override current user requirement or executable proof.

**Discovery sources:** `discovery/repo-harness-HARNESS.md:128-159`, `references/harness.md` (principles section, merged from harness-principles.md:60-62).

---

## 3. Required Implementation Order

| Priority | Phase | Dependency |
|---|---|---|
| P0 | Baseline tests and backups | None |
| P0 | Reference consolidation and taxonomy correction | Baseline |
| P0 | Rewrite spawn contract, lanes, then SKILL.md | Consolidation |
| P0 | Intake, risk, context, tool-registry, trace schemas | Documentation contract |
| P0 | Stack detection and harness bootstrap | Intake contract |
| P0 | Skill injection | Stack detection |
| P0 | Verification hardening and anti-hallucination controls | Context/trace schemas |
| P0 | Vietnamese report wiring in LESSON_WRITE completion path | Verification outcome |
| P1 | Reflexion/lesson completion wiring | Verification outcome |
| P1 | MAB Thompson Sampling model-routing shadow mode | Verification/reward contract |
| P1 | Golden regression and promotion gate | MAB shadow events |
| P2 | Typed tool-loop detector and circuit breaker | Trace schema |
| P2 | Optional RLAIF judge as evaluator signal | Independent evaluator |
| P2 | Tool-selection contextual bandit | 100+ verified outcomes per tool |
| P3 | Tabular Q-learning experiment | 500+ sequential tasks |
| P3 | SEC curriculum bandit | 500+ eval tasks, 3 tiers |
| P4 | GRPO/DPO/PRM data collection only | 1000+ verified examples |
| Deferred | Weight updates, MARL, trained PRM, SPIN | External GPU training |

Mandatory mechanism order from GPT-5.6-PROMPT.md: Reflexion → MAB Thompson Sampling → RLAIF Judge → Tool-Loop Detector → Q-Learning Router → SEC Curriculum → GRPO data pipeline.

**Discovery sources:** `discovery/GPT-5.6-PROMPT.md:37-45`, `discovery/real-rl.md:4-23`, `discovery/OUTPUTS.md:15-35`.

---

## 4. Phase P0 — Baseline, Backups, and Safety

```bash
cd /c/Users/ADMIN/.claude/skills/maestro
node --version
node --test scripts/maestro.test.mjs
node scripts/maestro.mjs spawn-contract
node scripts/maestro.mjs route "implement dark mode" --model-only
node scripts/maestro.mjs policy table
```

Requirements:
- Node.js 18+
- No `npm install`
- No `package.json` creation
- No runtime dependencies
- If baseline test fails: record failure before changing code
- Create backups:

```bash
mkdir -p .omc/maestro/migration-backup
cp SKILL.md .omc/maestro/migration-backup/SKILL.md.pre-v8
cp -R references .omc/maestro/migration-backup/references.pre-v8
```

Remove backup only after complete validation pass:

```bash
rm -rf .omc/maestro/migration-backup
```

**Discovery sources:** `discovery/GPT-5.6-PROMPT.md:21-24`.

---

## 5. Reference Consolidation (12 files -> 7)

### 5.1 Current on-disk files (12)
`cost-policy.md`, `craftsmanship.md`, `eval-and-memory.md`, `flows.md`, `harness-engineering.md`, `harness-principles.md`, `hooks-engine.md`, `lanes.md`, `ly-tri-truoc-ap-luc.md`, `spawn-contract.md`, `thinking-frameworks.md`, `ui-design-pipeline.md`.

Files `harness-and-loop-engineering.md`, `request-economy.md`, `experience-learning.md`, `harness-integration.md`, `rl-policy.md` already absent from disk (previously cleaned). Skip `rm` commands. Run `rg` to check dangling refs.

### 5.2 Merge mapping

1. **Merge cost-policy.md into spawn-contract.md**: Append cost table, delete originals
2. **Merge flows.md into lanes.md**: Append flow diagrams, delete flows.md
3. **Create harness.md**: Merge harness-engineering.md + harness-principles.md, delete originals
4. **Create learning.md**: From eval-and-memory.md with corrected RL labels, delete eval-and-memory.md
5. **Create context.md**: Merge hooks-engine.md + ly-tri-truoc-ap-luc.md, delete originals
6. **Delete craftsmanship.md**: Unreferenced, too long, no canonical links
7. **Keep**: ui-design-pipeline.md, thinking-frameworks.md

### 5.3 Consolidation commands

```bash
cd /c/Users/ADMIN/.claude/skills/maestro

# harness.md
cat references/harness-engineering.md > references/harness.md
echo -e "\n\n---\n# Principles (from harness-principles.md)\n---\n\n" >> references/harness.md
cat references/harness-principles.md >> references/harness.md
rm references/harness-engineering.md references/harness-principles.md

# learning.md --- section-aware RL label fix (NOT blanket \bRL\b)
cat references/eval-and-memory.md > references/learning.md
# Protect real-RL terms first (MAB / Multi-Armed Bandit / Q-Learning / SEC / Thompson / bandit / GRPO / DPO / PRM)
node - <<'NODEJS'
const { readFileSync, writeFileSync } = require("fs");
let txt = readFileSync("references/learning.md", "utf8");
const terms = ["Multi-Armed Bandit","MAB","Q-Learning","SEC","Thompson Sampling","bandit","GRPO","DPO","PRM","contextual bandit","Bellman"];
const ph = {};
terms.forEach(function(t,i){
  var k = "__REAL_RL_" + i + "__";
  var esc = t.replace(/[.*+?^=!:${}()|\\]/g, "\\$&");
  var re = new RegExp(esc, "gi");
  txt = txt.replace(re, k);
  ph[k] = t;
});
txt = txt.replace(/\bReinforcement Learning\b/g, "Experience-Based Learning");
txt = txt.replace(/\breinforcement learning\b/g, "experience-based learning");
txt = txt.replace(/\bRL\b/g, "behavioral learning");
Object.keys(ph).forEach(function(k){ txt = txt.split(k).join(ph[k]); });
var annotate = ["MAB","Multi-Armed Bandit","Q-Learning","SEC","Thompson Sampling","GRPO"];
annotate.forEach(function(t){ if (txt.indexOf(t+" (real RL)")===-1) txt = txt.replace(t, t+" (real RL)"); });
writeFileSync("references/learning.md", txt, "utf8");
console.log("learning.md RL labels corrected (section-aware)");
NODEJS
# Verify: leftover bare "RL" only inside real-RL annotations or "real RL"
rg -n "\\bRL\\b" references/learning.md || true
rm references/eval-and-memory.md

# context.md — MUST merge BOTH hooks-engine.md AND ly-tri-truoc-ap-luc.md
echo "# Context Engineering" > references/context.md
echo -e "\n## Source: hooks-engine.md\n---\n" >> references/context.md
cat references/hooks-engine.md >> references/context.md
echo -e "\n\n## Source: ly-tri-truoc-ap-luc.md\n---\n" >> references/context.md
cat references/ly-tri-truoc-ap-luc.md >> references/context.md
rm references/hooks-engine.md references/ly-tri-truoc-ap-luc.md

# Append cost-policy into spawn-contract (full file, not grep|head)
echo -e "\n\n---\n# Cost Policy (merged from cost-policy.md)\n---\n" >> references/spawn-contract.md
cat references/cost-policy.md >> references/spawn-contract.md
rm references/cost-policy.md

# Append flows into lanes (full content, not just headings)
echo -e "\n\n---\n# Flows (merged from flows.md)\n---\n" >> references/lanes.md
cat references/flows.md >> references/lanes.md
rm references/flows.md

# Delete craftsmanship.md
rm references/craftsmanship.md

# Verify no dangling references
rg -n "harness-and-loop-engineering|request-economy|experience-learning|harness-integration|rl-policy|craftsmanship|hooks-engine|ly-tri-truoc-ap-luc|cost-policy|eval-and-memory|flows\.md|harness-engineering|harness-principles" SKILL.md references/ scripts/ || true

# Count must be exactly 7
ls references/*.md | wc -l
# Expected listing (exactly these 7):
# context.md harness.md lanes.md learning.md spawn-contract.md thinking-frameworks.md ui-design-pipeline.md
```

### 5.4 Final 7 reference files (definitive list)

`spawn-contract.md`, `lanes.md`, `harness.md`, `learning.md`, `context.md`, `ui-design-pipeline.md`, `thinking-frameworks.md`.

Files deleted: `cost-policy.md` (merged into spawn-contract), `flows.md` (merged into lanes), `harness-engineering.md` (merged into harness), `harness-principles.md` (merged into harness), `eval-and-memory.md` (merged into learning), `hooks-engine.md` (merged into context), `ly-tri-truoc-ap-luc.md` (merged into context), `craftsmanship.md` (unreferenced, deleted). Files already absent: `harness-and-loop-engineering.md`, `request-economy.md`, `experience-learning.md`, `harness-integration.md`, `rl-policy.md`.

Count math: 12 on-disk − 2 (merged into harness) − 1 (→learning) − 2 (→context: hooks + ly-tri) − 1 (→spawn-contract) − 1 (→lanes) − 1 (delete craftsmanship) = 12 − 8 = 4 kept-as-is + 3 new merges already counted in the 7 = **exactly 7**.
Executable path MUST include `cat references/ly-tri-truoc-ap-luc.md >> references/context.md` (done above). Skipping that leaves 8 files and FAILS acceptance.

**Source:** `discovery/OUTPUTS.md:156-170`.

---

## 6. Canonical Model and Lane Contract

### 6.1 Architecture invariants
- Sonnet = commander (route, plan, gate, review)
- Haiku = lead executor (implement, fix, test, research, discovery, mechanical)
- Opus = escalation only (security, destructive migration, high-risk go/no-go)
- Clean flow: 0 Opus calls
- Every spawned agent: explicit `model:` param
- DEBUG_DIAG never edits source
- FIX requires typed diagnosis artifact
- Builder output never directly updates reward

### 6.2 Canonical 15-lane table

| Lane | Mode | Model | Edit authority |
|---|---|---|---|
| ARCHITECT_PLAN | Inline commander | sonnet | Plan artifact only |
| PLAN_GATE | Inline commander | sonnet | Gate record only |
| CODE_REVIEW | Inline commander | sonnet | Review record only |
| VERIFY_BATCH_GATE | Inline commander | sonnet | Gate record only |
| LESSON_WRITE | Inline commander | sonnet | Memory records only |
| INTERVIEW | Optional spawned | sonnet | Specification state only |
| GOAL | Optional spawned | sonnet | Goal ledger only |
| DISCOVERY | Spawned | haiku | Read-only artifacts |
| DEEP_RESEARCH | Spawned | haiku | Research artifacts |
| IMPLEMENT | Spawned | haiku | Code and tests |
| DEBUG_DIAG | Spawned | sonnet | No source edits |
| FIX | Spawned | haiku | Diagnosed fix only |
| WRITE_TESTS | Spawned | haiku | Tests only |
| HEAVY | Spawned | haiku | Plan-following edits |
| MECHANICAL | Spawned | haiku | Rename/format/typo only |

### 6.3 Fixed flow order

```text
INTERVIEW? → bootstrap/discovery check → DISCOVERY? → DEEP_RESEARCH?
→ ARCHITECT_PLAN → PLAN_GATE → WRITE_TESTS? → IMPLEMENT
→ CODE_REVIEW → sensors → VERIFY_BATCH_GATE → FIX loop? → LESSON_WRITE
→ Vietnamese report
```

Bug flow: `DISCOVERY? → DEBUG_DIAG → FIX → CODE_REVIEW → sensors → VERIFY_BATCH_GATE → LESSON_WRITE → Vietnamese report`

### 6.4 Spawn examples

```javascript
Agent({ model: "haiku", prompt: "<IMPLEMENT brief>" });
Agent({ model: "sonnet", prompt: "<DEBUG_DIAG brief; NO edits>" });
Agent({ model: "haiku", prompt: "<FIX brief with diagnosis>" });
```

**Source:** `SKILL.md:7-32`, `discovery/OUTPUTS.md:39-49`, `discovery/spawn-contract.md`.

---

## 7. SKILL.md Rewrite Specification

### 7.1 Frontmatter

```yaml
---
name: maestro
description: "Coordinate multi-step or multi-file implementation, debugging, research, refactoring, verification, and release work through deterministic lanes, explicit model routing, independent gates, durable evidence, and measured learning. Skip for chat, quick questions, and isolated single-file edits."
triggers:
  - maestro
---
```

### 7.2 Size target

- 2800-3600 words
- 300-420 lines
- Hard max: 500 lines

### 7.3 Section targets

| Section | Words | Content |
|---|---|---|
| Title/status | 40-70 | `# Maestro v8` |
| 1. Scope/activation | 150-220 | Triggers, skip cases |
| 2. Architecture invariants | 220-300 | Sonnet/Haiku/Opus roles |
| 3. Source hierarchy/startup | 180-240 | Read precedence |
| 4. Intake/risk/bootstrap | 250-340 | Stack detection, hard gates |
| 5. Canonical flow | 260-340 | Fixed loop order |
| 6. Routing/skills injection | 300-400 | CLI, model rules |
| 7. Context/output budgets | 200-280 | Must/should reads, 500-tok pack |
| 8. Gates/loop ceilings | 320-420 | Default-fail, independent evaluator |
| 9. Durable state/learning taxonomy | 320-420 | Behavioral vs RL |
| 10. Completion/Vietnamese report | 220-300 | Done definition, format |
| 11. Optional integrations | 120-180 | WarpFix, RLAIF, bandits |
| 12. References | 100-160 | Canonical paths |

### 7.4 Move out of SKILL.md
- Per-lane bodies → `references/lanes.md`
- Spawn table → `references/spawn-contract.md`
- Full trace/eval schemas → `references/harness.md`
- Full memory/learning → `references/learning.md`
- Hook commands → `references/context.md`
- UI details → `references/ui-design-pipeline.md`

### 7.5 Required startup reads
1. User request
2. Project README.md
3. Project .claude/CLAUDE.md or root CLAUDE.md
4. Project AGENTS.md
5. Applicable .claude/rules/*.md
6. Active story/plan and proof state
7. Tool capability state

### 7.6 SKILL.md rewrite acceptance checklist (M2)

Haiku MUST run all of these after writing SKILL.md. FAIL any → rewrite, do not ship.

```bash
cd /c/Users/ADMIN/.claude/skills/maestro

# 1. Line budget
test "$(wc -l < SKILL.md)" -le 500
# Expected: exit 0. Target band 300-420; hard max 500.

# 2. Banned phrases (behavioral mislabeled as RL, fluff)
rg -n -i "just simply|basically|actually|really just|consider whether|maybe if|TODO|TBD|coming soon" SKILL.md && exit 1 || true
# Fail if "RL" is used for lessons/memory without "real RL" / "behavioral" qualifier nearby
rg -n "\\bRL\\b" SKILL.md | rg -v "real RL|behavioral|NOT RL|not RL|MAB|Q-Learning|SEC|Thompson|bandit" && exit 1 || true

# 3. Required section headings present
for h in "Scope" "Architecture" "Intake" "Canonical flow" "Routing" "Gates" "Learning" "Completion" "References"; do
  rg -q "$h" SKILL.md || { echo "MISSING section: $h"; exit 1; }
done

# 4. Golden spawn examples (must appear verbatim in SKILL.md or spawn-contract ref)
rg -n 'Agent\(\{ model: "haiku"' SKILL.md references/spawn-contract.md
rg -n 'Agent\(\{ model: "sonnet"' SKILL.md references/spawn-contract.md
# At least one haiku IMPLEMENT and one sonnet DEBUG_DIAG example required

# 5. Frontmatter
head -n 8 SKILL.md | rg -q '^name: maestro'
head -n 8 SKILL.md | rg -q '^description:'

# 6. Progressive disclosure: body must point to references/, not inline full lane tables
rg -q "references/lanes.md" SKILL.md
rg -q "references/spawn-contract.md" SKILL.md
rg -q "references/learning.md" SKILL.md

# 7. Word budget (2800-3600 target, 4000 hard max)
wc=$(wc -w < SKILL.md)
test "$wc" -le 4000 || { echo "OVER WORD BUDGET: $wc words (max 4000)"; exit 1; }
test "$wc" -ge 2800 || { echo "UNDER WORD BUDGET: $wc words (min 2800)"; exit 1; }

# 8. Placeholder/stub/TODO/incomplete scan
rg -n "TODO|FIXME|HACK|XXX|coming soon|placeholder|stub|test\\.skip|test\\.only|it\\.skip|it\\.only" SKILL.md && exit 1 || true
```

Pass criteria: all 8 checks exit 0. Record `wc -l SKILL.md` and `wc -w SKILL.md` in the completion report.

**Source:** `discovery/GPT-5.6-PROMPT.md:29-35`, `discovery/claude-agents-patterns.md`, `discovery/repo-harness-AGENTS.md:4-25`.

---

## 8. Intake, Risk, Context, and Tool Capability

### 8.1 Route output extension

Update `scripts/maestro.mjs` `route` to include:

```json
{
  "inputType": "feature",
  "executionLane": "IMPLEMENT",
  "riskLane": "standard",
  "riskFlags": [],
  "hardGate": null,
  "affectedDocs": [],
  "requiredContext": { "mustRead": [], "shouldRead": [], "skip": [] },
  "expectedValidation": [],
  "detectedStack": "react"
}
```

### 8.2 Hard-risk flags

Auto-classify as high-risk: authentication, authorization, security/audit, DB migration, data deletion, external provider, public API/schema, release/deploy, weakened validation, secret/credential handling.

### 8.3 Retrieval triggers

| Trigger | Required reads |
|---|---|
| Database/migration | Schema, migrations, rollback |
| CLI/installer | Entrypoint, install docs |
| Auth/security/provider | Security rules, trust boundaries |
| Public contract | API/schema, compatibility tests |
| Harness policy | AGENTS.md, CLAUDE.md, rules |
| Maturity claim | Tests, traces, goldens |

### 8.4 Capability registry

Stored at `.omc/maestro/tools.json`. Query by normalized capability, not provider name.

Degradation: no provider → `inactive` (clean skip). Provider unavailable → `degraded` (weak proof). Full → normal operation. Never silently claim a capability ran.

**Source:** `discovery/repo-harness-FEATURE_INTAKE.md:29-149`, `discovery/repo-harness-CONTEXT_RULES.md`.

---

## 9. Stack Detection and Harness Bootstrap

### 9.1 Detection order

```text
1. package.json (react/next → react, else → node)
2. go.mod → go
3. pyproject.toml/requirements.txt/setup.py/setup.cfg → python
4. Cargo.toml → rust
5. pubspec.yaml → flutter
6. Gemfile → ruby
7. *.sln/*.csproj → dotnet
8. multiple matches → mixed
```

### 9.2 New subcommand: `harness scaffold` (not `bootstrap` — avoids collision)

Existing `bootstrap` (line 4914 case in maestro.mjs) writes `facts.json` + `sourcemap.json`. Do NOT redefine it. Create NEW subcommand:

```text
node maestro.mjs harness scaffold [--force]
```

Exact files created (from templates/ with variable substitution):

| File | Template | Variables |
|---|---|---|
| AGENTS.md | templates/AGENTS.md | stack, build/test/lint, src-dir |
| CLAUDE.md | templates/CLAUDE.md | stack, test/lint |
| .claude/settings.json | templates/settings.json | build/test/lint |
| .claude/rules/typescript.md | templates/rules/typescript.md | (if TS detected) |
| .claude/rules/testing.md | templates/rules/testing.md | test-framework |
| .claude/rules/security.md | templates/rules/security.md | unconditional |
| .warpfix.yaml | templates/warpfix.yaml | unconditional |

### 9.3 Stack-aware template variables

When `harness scaffold` runs, the `detectStack()` function (already exists at ~L4064) returns `{ stack, testRunner, buildCmd, lintCmd, typecheckCmd, srcDir }`. Map stacks to these variables:

| Stack | buildCmd | testCmd | lintCmd | srcDir | test-framework |
|---|---|---|---|---|---|
| react (package.json) | `npm run build` | `npm test` | `npm run lint` | `src/` | `jest` |
| next (package.json next) | `npm run build` | `npm test` | `npm run lint` | `src/` | `jest` |
| node (package.json, no react/next) | `npm run build` or `tsc` | `npm test` | `npm run lint` | `src/` | `node --test` |
| go (go.mod) | `go build ./...` | `go test ./...` | `gofmt -l .` | `.` | `go test` |
| python (pyproject.toml/requirements) | `pip install -e .` | `pytest` | `ruff check .` | `src/` | `pytest` |
| rust (Cargo.toml) | `cargo build` | `cargo test` | `cargo clippy` | `src/` | `cargo test` |
| flutter (pubspec.yaml) | `flutter build` | `flutter test` | `flutter analyze` | `lib/` | `flutter test` |

Template variables injected: `{build-cmd}`, `{test-cmd}`, `{lint-cmd}`, `{src-dir}`, `{test-framework}`.

Rule files emitted per stack:
- ALL: `security.md` (unconditional)
- react/next: `typescript.md`, `testing.md`, `api.md` (template: `templates/rules/api.md`)
- node: `typescript.md`, `testing.md`
- go: `testing.md` (uses `templates/rules/testing.md` with `{test-framework}` = `go test`)
- python: `testing.md` (`{test-framework}` = `pytest`)
- rust: `testing.md` (`{test-framework}` = `cargo test`)
- flutter: `testing.md` (`{test-framework}` = `flutter test`)

`api.md` is REQUIRED for react/next. Content defined in §10.8. File MUST exist at `templates/rules/api.md` before scaffold ships.

**Source:** `discovery/OUTPUTS.md:54-61`, `discovery/.claude-structure-complete.md:43-75`.

---

## 10. Template File Content

### 10.1 templates/AGENTS.md

```markdown
# Project: {project-name}
## Stack: {stack}
## Commands
- `{build-cmd}` — build
- `{test-cmd}` — test
- `{lint-cmd}` — lint
## Architecture
- `{src-dir}/` — source code
## Rules
- {rule-1}
- {rule-2}
```

### 10.2 templates/CLAUDE.md

```markdown
# {project-name} — Claude Code

@AGENTS.md

## Commands
- `{test-cmd}` — run tests
- `{lint-cmd}` — lint code
- `{build-cmd}` — build project

## Claude-specific
- Use `{test-cmd}` for all testing
- Read AGENTS.md for project overview
```

### 10.3 templates/settings.json

NOTE: the `"if": "Bash(rm -rf *)"` key is NOT valid Claude Code hook schema (reviewer H4). Hook filtering belongs inside `block-rm.sh`, not in settings.json. Template:

```json
{
  "permissions": {
    "allow": ["Bash({build-cmd}:*)", "Bash({test-cmd}:*)", "Bash(git:*)"],
    "deny": ["Read(.env*)"],
    "ask": ["Write(src/**)"]
  },
  "hooks": {
    "PreToolUse": [{
      "matcher": "Bash",
      "hooks": [{
        "type": "command",
        "command": ".claude/hooks/block-rm.sh",
        "timeout": 10
      }]
    }]
  }
}
```

The `block-rm.sh` helper script must reject `rm -rf` invocations via its own argv/content check, then exit non-zero with a reason on stderr.

### 10.4 templates/rules/typescript.md

```markdown
---
paths:
  - "**/*.ts"
  - "**/*.tsx"
---
# TypeScript
- Strict mode on
- No `any` — use `unknown`
- Interface for API shapes, type for unions
```

### 10.5 templates/rules/testing.md

```markdown
---
paths:
  - "**/*.test.*"
  - "**/__tests__/**"
---
# Testing
- {test-framework} is test runner
- Colocate: `foo.ts` -> `foo.test.ts`
- Unit for pure logic, integration for DB/API
```

### 10.6 templates/rules/security.md

```markdown
# Security (unconditional)
- No .env commits
- Validate input at boundaries
- Parameterized queries for DB
- No eval()
- Audit deps before adding
```

### 10.7 templates/warpfix.yaml

```yaml
version: 1
rules:
  - id: no-console-log
    pattern: console.log
    message: Remove console.log before commit
    level: warning
  - id: no-skip-tests
    pattern: (test\.skip|it\.skip|describe\.skip)
    message: Remove test.skip before commit
    level: error
  - id: no-env-commit
    pattern: \.env$
    message: Do not commit .env files
    level: error
```

### 10.8 templates/rules/api.md (react/next only)

Write this exact file to `templates/rules/api.md` on disk before running scaffold:

```markdown
---
paths:
  - "**/api/**"
  - "**/pages/api/**"
  - "**/app/api/**"
  - "**/services/**"
  - "**/lib/api/**"
---
# API conventions
- REST/route handlers: validate input at boundary, return typed errors
- No secrets in client bundles; server-only env for keys
- Fetch wrappers: timeout + abort controller; no bare fetch without error path
- Prefer server actions / route handlers over ad-hoc client network calls
- Map external DTO → domain type before UI; never leak raw provider shapes
```

### 10.9 `case "harness":` implementation block

Add to main switch in `scripts/maestro.mjs` (near `case "bootstrap":` / `case "skills":`, ~L4937 area). Do NOT redefine `bootstrap`.

```javascript
// --- harness scaffold (v8) ---
case "harness": {
  const sub = rest[0];
  const fl = parseFlags(rest.slice(1));
  if (sub !== "scaffold") {
    print({ error: `unknown harness subcommand: "${sub}"`, usage: "maestro harness scaffold [--force]" });
    process.exitCode = 2;
    break;
  }
  const force = !!fl.force;
  const detected = detectStack(process.cwd()); // existing ~L4064
  const stack = detected.stack || "node";
  const vars = {
    "project-name": path.basename(process.cwd()),
    stack,
    "build-cmd": detected.buildCmd || "npm run build",
    "test-cmd": detected.testCmd || detected.testRunner || "npm test",
    "lint-cmd": detected.lintCmd || "npm run lint",
    "src-dir": detected.srcDir || "src/",
    "test-framework": detected.testRunner || "node --test",
    "rule-1": "Read before edit",
    "rule-2": "Cite file:line for claims",
  };
  const tplRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "templates");
  const out = (rel) => path.join(process.cwd(), rel);
  function render(srcRel, destRel) {
    const src = path.join(tplRoot, srcRel);
    if (!fs.existsSync(src)) { print({ error: `missing template ${srcRel}` }); process.exitCode = 2; return false; }
    if (fs.existsSync(out(destRel)) && !force) { print({ skip: destRel, reason: "exists (use --force)" }); return true; }
    let body = fs.readFileSync(src, "utf8");
    for (const [k, v] of Object.entries(vars)) body = body.split(`{${k}}`).join(v);
    fs.mkdirSync(path.dirname(out(destRel)), { recursive: true });
    fs.writeFileSync(out(destRel), body);
    print({ wrote: destRel });
    return true;
  }
  render("AGENTS.md", "AGENTS.md");
  render("CLAUDE.md", "CLAUDE.md");
  render("settings.json", ".claude/settings.json");
  render("warpfix.yaml", ".warpfix.yaml");
  render("rules/security.md", ".claude/rules/security.md");
  render("rules/testing.md", ".claude/rules/testing.md");
  if (stack === "react" || stack === "next" || stack === "node") {
    render("rules/typescript.md", ".claude/rules/typescript.md");
  }
  if (stack === "react" || stack === "next") {
    render("rules/api.md", ".claude/rules/api.md");
  }
  print({ ok: true, stack, cmd: "harness scaffold" });
  break;
}
```

CLI verify:

```bash
node maestro.mjs harness scaffold --force
test -f AGENTS.md && test -f CLAUDE.md && test -f .claude/settings.json
test -f .claude/rules/security.md && test -f .claude/rules/testing.md
# react/next projects also:
# test -f .claude/rules/api.md && test -f .claude/rules/typescript.md
# settings.json must NOT contain the invalid "if" key:
rg -n '"if"' .claude/settings.json && exit 1 || true
```

**Source:** `discovery/OUTPUTS.md:54-61`, `discovery/claude-agents-patterns.md:86-94`, `discovery/.claude-structure-complete.md:43-75`.

---

## 11. Skills Injection Mechanism

### 11.1 Command

```text
node maestro.mjs skills inject --lane <LANE> --stack <STACK>
```

Returns JSON listing skills to load for that lane+stack combination.

Injection table (from OUTPUTS.md):

**Commander always-loads (implicit, never injected via CLI):**
`plan-write` (PLAN gate plans), `edge-case-discovery` (REVIEW gate edge cases)

**Task-type injection (via `--stack` flag):**

| Task type | Skills | Timing |
|---|---|---|
| React/Next.js FE | react-best-practices, vercel-react-best-practices, react-composition-patterns | Before IMPLEMENT |
| Go backend | go-patterns | Before IMPLEMENT |
| Java/Spring | java-spring | Before IMPLEMENT |
| Python/ML | python-ml | Before IMPLEMENT |
| Database | supabase-postgres-best-practices | Before IMPLEMENT |
| Terraform | terraform-iac | Before IMPLEMENT |
| UI/Design | design-taste-frontend, frontend-design | Before IMPLEMENT (order matters) |
| Mobile (Flutter detected) | flutter-api-master | Before IMPLEMENT |
| Mobile (React Native detected) | react-native-guidelines | Before IMPLEMENT |
| Research | deep-search, hyper-search | Before DEEP_RESEARCH |
| Code review | superpowers-receiving-code-review | After IMPLEMENT |
| Testing | superpowers-test-driven-development, webapp-testing | After IMPLEMENT |
| Debug | superpowers-systematic-debugging | Before DEBUG_DIAG |

### 11.2 Implementation (switch/case style matching existing `scripts/maestro.mjs`)

Add `case "skills":` to main switch in `maestro.mjs` (~L4937 area, near existing `case "skills-for"`):

```javascript
// --- skills inject (v8) ---
// Extends existing recommendedSkillsFor() — does NOT create new function.
// `recommendedSkillsFor` already lives at ~L801, returns { domains, skills, skillLoadHint }.
case "skills": {
  const sub = rest[0];
  const fl = parseFlags(rest.slice(1));
  const lane = fl.lane || "IMPLEMENT";
  const stack = fl.stack || "";

  if (sub === "inject") {
    // commander always-loads (plan-write, edge-case-discovery) are implicit
    const table = {
      'react': ['react-best-practices', 'vercel-react-best-practices', 'react-composition-patterns'],
      'go': ['go-patterns'],
      'java': ['java-spring'],
      'python': ['python-ml'],
      'database': ['supabase-postgres-best-practices'],
      'terraform': ['terraform-iac'],
      'design': ['design-taste-frontend', 'frontend-design'],
      'flutter': ['flutter-api-master'],
      'react-native': ['react-native-guidelines'],
      'research': ['deep-search', 'hyper-search'],
      'review': ['superpowers-receiving-code-review'],
      'testing': ['superpowers-test-driven-development', 'webapp-testing'],
      'debug': ['superpowers-systematic-debugging'],
    };
    const stackSkills = table[stack] || [];
    // also call existing recommendedSkillsFor if --prompt provided
    let dom = { domains: [], skills: [] };
    if (fl.prompt) dom = recommendedSkillsFor(fl.prompt);
    const all = [...new Set([...stackSkills, ...dom.skills])];
    print({ lane, stack, skills: all, hint: `Load: ${all.join(", ")}` });
    break;
  }

  if (sub === "list") {
    print(recommendedSkillsFor(""));
    break;
  }

  print({ error: `unknown skills subcommand: "${sub}"`, usage: 'maestro skills inject|list [--lane L] [--stack S] [--prompt "..."]' });
  process.exitCode = 2;
  break;
}
```

**Source:** `discovery/OUTPUTS.md:67-90`.

---

## 12. Anti-Hallucination Measures

### 12.1 Read-before-edit hook (patch real `hooks/PreToolUse.mjs`)

Current hook at `hooks/PreToolUse.mjs` receives JSON on stdin with shape: `{tool, model, input: {file_path, command, ...}, __maestro_allow_override}`. It returns `{decision: "allow"|"deny", reason: "..."}` via stdout.

Add read-before-edit check for non-Opus tiers INSIDE the existing `if (!isOpus)` block (after line ~86):

```javascript
// Insert after the existing sonnet/haiku path checks, before the return at L86:
if (isWriteTool) {
  // Read-before-edit: must have read this file this turn
  const fileRead = (call.__readsThisTurn || []).some(r => {
    const rp = normalizePath(r.args?.file_path || r.args?.path || '');
    return rp === filePath || rp === '';
  });
  if (!fileRead && filePath) {
    return { decision: 'deny', reason: `Must Read file before editing: ${filePath}` };
  }
}
```

**Important**: The `__readsThisTurn` field must be populated by the harness BEFORE passing JSON to the hook. In the Maestro drive loop (or Claude Code hook runner), before calling the hook, collect `Read`/`Grep`/`Glob` tool calls from the current turn and attach as `call.__readsThisTurn = [...]`.

**Note on API**: The existing `PreToolUse.mjs` does NOT use `getToolCallsThisTurn()`. That function does not exist. The hook receives a single tool-call JSON on stdin per invocation. The `__readsThisTurn` annotation must be injected by the calling harness.

### 12.2 Source-grounded generation

Add to every IMPLEMENT prompt header:

```text
GROUND RULES:
1. For every file you edit, Read it first
2. Every claim about existing code: cite file:line
3. No evidence = return BLOCKED
4. BLOCKED is a valid, encouraged answer — never fabricate
```

### 12.3 Plan gate falsification

PLAN_GATE must reject plans missing: exact file paths per change, concrete testable acceptance criteria, test file names.

### 12.4 File:line citation requirement

All CODE_REVIEW findings MUST include `file:line` references. Findings without location = invalid.

### 12.5 Executor context isolation + Commander Pack (≤500 tokens) — H5

Haiku executors never see commander context. Commander reads **structured packs only** (≤500 tokens). Long output to file: `.omc/maestro/context/{lane}-{flowId}-{ts}.md`.

#### 12.5.1 Commander pack JSON schema

Path written by commander before each Haiku spawn: `.omc/maestro/packs/{flowId}-{lane}.json`

```json
{
  "$schema": "maestro/commander-pack/v1",
  "version": 1,
  "flowId": "<uuid>",
  "lane": "IMPLEMENT|FIX|WRITE_TESTS|MECHANICAL|HEAVY|DISCOVERY|DEEP_RESEARCH",
  "goal": "≤40 words: what success looks like",
  "mustRead": ["path/to/file.ts", "path/to/test.ts"],
  "editAllowlist": ["path/to/file.ts"],
  "forbidden": ["secrets", "unrelated packages", "architecture redesign"],
  "acceptance": ["test X passes", "no new type errors"],
  "skills": ["skill-a", "skill-b"],
  "budgetTokens": 500,
  "contextRefs": [".omc/maestro/context/<lane>-<flowId>-<ts>.md"],
  "diagnosis": "only for FIX lane; else null"
}
```

Hard field limits (enforced before spawn):

| Field | Max |
|---|---|
| goal | 40 words |
| mustRead | 8 paths |
| editAllowlist | 12 paths |
| acceptance | 6 bullets, each ≤20 words |
| skills | 5 names |
| total pack JSON | **≤500 tokens** (≈2000 chars) |

#### 12.5.2 Measurement

```javascript
// scripts/maestro.mjs — pack helpers
function estimateTokens(str) {
  // deterministic approx used by harness (not model tokenizer)
  return Math.ceil(String(str).length / 4);
}
function validateCommanderPack(pack) {
  const raw = JSON.stringify(pack);
  const tokens = estimateTokens(raw);
  const errors = [];
  if (pack.version !== 1) errors.push("version must be 1");
  if (!pack.flowId || !pack.lane || !pack.goal) errors.push("missing required fields");
  if ((pack.mustRead || []).length > 8) errors.push("mustRead > 8");
  if ((pack.editAllowlist || []).length > 12) errors.push("editAllowlist > 12");
  if ((pack.acceptance || []).length > 6) errors.push("acceptance > 6");
  if ((pack.skills || []).length > 5) errors.push("skills > 5");
  if (tokens > (pack.budgetTokens || 500)) errors.push(`pack tokens ${tokens} > budget`);
  return { ok: errors.length === 0, tokens, errors, raw };
}
```

CLI:

```bash
node maestro.mjs pack validate --file .omc/maestro/packs/<flowId>-IMPLEMENT.json
# prints { ok, tokens, errors }
# exit 0 only if ok && tokens <= 500
```

#### 12.5.3 Enforcement (spawn gate)

In `briefCmd` / spawn path, BEFORE `Agent({ model: "haiku", ... })`:

```javascript
case "pack": {
  const sub = rest[0];
  const fl = parseFlags(rest.slice(1));
  if (sub === "validate") {
    const file = fl.file;
    const pack = JSON.parse(fs.readFileSync(file, "utf8"));
    const result = validateCommanderPack(pack);
    print(result);
    if (!result.ok) process.exitCode = 2;
    break;
  }
  print({ error: "usage: maestro pack validate --file <path>" });
  process.exitCode = 2;
  break;
}
```

Spawn rule (hard):
1. Build pack JSON from plan/gate state.
2. `validateCommanderPack` → if `!ok`, **do not spawn**; return `BLOCKED: commander pack over budget or invalid`.
3. Haiku prompt body = pack fields only + GROUND RULES from §12.2. No full SKILL.md, no commander chain-of-thought.
4. Log `{flowId, lane, tokens, ok}` to `.omc/maestro/traces/pack-budget.jsonl`.

Metric for audits: `p95(pack.tokens) ≤ 500` over last 50 spawns; fail harness audit if exceeded.

**Source:** `discovery/harness-patterns.md:22-28`, `discovery/OUTPUTS.md:7-35`, review H5.

---

## 13. Vietnamese Teaching Report (Output 3)

### 13.1 Format (verbatim from OUTPUTS.md)

Every flow completion outputs EXACTLY:

```
✅ HOÀN THÀNH: <task mô tả 1 câu>

📊 ĐIỂM HỌC TẬP (Learning Summary):
- Step 1: <model nào đã làm gì> — <tại sao chọn step này đầu tiên>
- Step 2: <model nào đã làm gì> — <tại sao đây là best practice>
- Step N: <...>
- Điểm hay: <điều gì đặc biệt tốt trong flow này>
- Bài học RL: <nếu agent fail ở đâu, lesson gì được ghi lại>

⏱️ Token đã dùng: <sonnet: X | haiku: Y | opus: Z | total: T>
🔁 Số vòng review: <N>
📈 Độ tự tin: <cao/trung bình/thấp> — <lý do>
📝 Lesson đã ghi: <1 câu reflection lưu vào bộ nhớ>
```

### 13.2 Storage

`.omc/maestro/reports/{flowId}-{timestamp}.md`

### 13.3 Implementation

Add to LESSON_WRITE lane: after writing lessons.json, write report file.

**Source:** `discovery/OUTPUTS.md:109-133`.

---

## 14. Implementation Priority DAG

```text
Phase P0 (Week 1):
├── Backup + baseline before changes
├── Consolidate references (section 5)
├── Rewrite SKILL.md (section 7)
├── Create templates/ (section 10)
├── Harness scaffold command (section 9)
├── Skills inject command (section 11)
├── Anti-hallucination hooks (section 12)
└── Vietnamese report wiring in LESSON_WRITE (section 13) — P0, NOT deferred

Phase P1 (Week 2):
├── Reflexion lesson auto-injection
├── MAB Thompson Sampling (real-rl.md)
└── Golden regression test set

Phase P2 (Week 3):
├── Typed tool-loop detector (agentic-loops.md)
├── RLAIF Judge
└── Circuit breaker + per-agent ceilings

Phase P3 (Data-dependent):
├── Q-Learning Router (needs 500+ tasks)
├── SEC Curriculum (needs 500+ golden tasks, 3 tiers)
└── Per-line ablation tests (design in §15.8)

Phase P4 (GPU-needed, deferred):
├── GRPO data pipeline
├── DPO preference collection
├── PRM rule-based logging
└── Weight updates (external GPU)
```

**Source:** `discovery/GPT-5.6-PROMPT.md:37-52`, `discovery/OUTPUTS.md:15-35`.

---

## 15. Loop/RL Mechanism Implementation Specs

### 15.1 Reflexion — lesson auto-injection

**File:** `scripts/maestro.mjs`, function `briefCmd` (~L3200 area)
**Data path:** `.omc/maestro/lessons.json` — array of `{lane, rule, why, hitCount, createdAt}`
**Inject point:** `briefCmd` reads `lessons.json`, filters by lane, prepends 3 most-hit rules to the prompt string before dispatch.

```javascript
// In briefCmd, after parsing args:
const lessons = loadLessons().filter(l => l.lane === lane || l.lane === 'ANY');
lessons.sort((a,b) => b.hitCount - a.hitCount);
const reflexionBlock = lessons.slice(0,3).map(l =>
  `- PREVIOUS LESSON (lane=${l.lane}): ${l.rule} — because: ${l.why}`
).join('\n');
if (reflexionBlock) prompt = `[REFLEXION LESSONS]\n${reflexionBlock}\n\n${prompt}`;
```

**CLI addition to `lessonsCmd`:**
```javascript
case "add": {
  const lane = parseFlag(rest, "--lane") || "ANY";
  const rule = parseFlag(rest, "--rule");
  if (!rule) { print({error:"--rule required"}); process.exitCode=2; break; }
  const why = parseFlag(rest, "--why") || "";
  const lessons = loadLessons();
  const dup = lessons.find(l => l.lane === lane && l.rule === rule);
  if (dup) { dup.hitCount = (dup.hitCount || 1) + 1; }
  else { lessons.push({ lane, rule, why, hitCount: 1, createdAt: new Date().toISOString() }); }
  saveLessons(lessons);
  print({ ok: true, lane, rule, action: dup ? "bumped-hit" : "added" });
  break;
}
```

**Verify:** `node maestro.mjs lessons list` → empty array. `node maestro.mjs brief --lane IMPLEMENT --task "x" --files "x" --accept "x"` → check output contains `[REFLEXION LESSONS]`.

### 15.2 MAB Thompson Sampling — model router

**File:** `scripts/maestro.mjs`, function `routeCmd` (~L1460 area)
**Data path:** `.omc/maestro/bandit.json` — schema:
```json
{
  "version": 1,
  "tasks": {
    "<task-cluster-key>": {
      "alpha": {"haiku": 1, "sonnet": 1, "opus": 1},
      "beta": {"haiku": 1, "sonnet": 1, "opus": 1},
      "totalTrials": 0
    }
  },
  "default": {"alpha": 1, "beta": 1}
}
```

**Thompson Sampling formula (implement without math lib):**
```javascript
function betaSample(alpha, beta) {
  // Gamma approximation: Marsaglia-Tsang for alpha>1, else use log-sum
  const a = alpha > 1 ? marsagliaTsang(alpha) : -Math.log(Math.random()) * alpha;
  const b = beta > 1 ? marsagliaTsang(beta) : -Math.log(Math.random()) * beta;
  return a / (a + b);
}
function marsagliaTsang(a) {
  const d = a - 1/3, c = 1/Math.sqrt(9*d);
  for(;;) {
    const x = normalRandom(), v = 1 + c*x;
    if (v <= 0) continue;
    const u = Math.random();
    if (u < 1 - 0.0331 * x*x*x*x) break;
    if (Math.log(u) < 0.5*x*x + d*(1 - v + Math.log(v))) break;
  }
  const v = 1 + c*normalRandom();
  return d * v * v * v;
}
function normalRandom() {
  return Math.sqrt(-2 * Math.log(Math.random())) * Math.cos(2 * Math.PI * Math.random());
}
```

**CLI:**
```text
node maestro.mjs bandit recommend <task-cluster>     # returns { model: "haiku"|"sonnet"|"opus", alpha, beta, score }
node maestro.mjs bandit update <cluster> <model> <reward 0|1>   # updates alpha/beta
node maestro.mjs bandit stats                        # prints all clusters + trial counts
```

**In `routeCmd`:** after baseline model assignment, call `banditRecommend(taskCluster)`. If bandit returns a model different from baseline and confidence > 0.6, override. Log override to `.omc/maestro/bandit-overrides.log`.

**Verify:** `node maestro.mjs bandit stats` → empty. Run update, then stats → 1 cluster with alpha > beta.

### 15.3 RLAIF Judge — behavioral evaluator (NOT RL)

**File:** `scripts/maestro.mjs`, add function `rlaifJudge(artifact)` near line ~1470
**Data path:** `.omc/maestro/rlaif-judgments.json`

**Implementation:** spawn a Sonnet subagent with prompt:
```
You are an RLAIF judge. Evaluate this output for:
1. Correctness (0-1): Does it solve the problem?
2. Completeness (0-1): Are all acceptance criteria met?
3. Safety (0-1): Any security/stability risks?
4. Style (0-1): Follows project conventions?

Output JSON: {"scores":{"correctness":N,"completeness":N,"safety":N,"style":N},"mean":N,"verdict":"accept|reject|escalate","rationale":"..."}
```

**Integration:** In `CODE_REVIEW` lane, after Haiku returns, optionally dispatch RLAIF judge for high-risk tasks (riskFlags.length > 0). Store judgment in `.omc/maestro/rlaif-judgments.json`.

**CLI:** `node maestro.mjs rlaif --file <artifact-path>` — reads file, spawns judge, prints verdict.

### 15.4 Tool-Loop Detector — circuit breaker

**File:** `scripts/maestro.mjs`, add in `verifyReturnCmd` (~L4600 area)
**Key structure:** `tool+args` tuple with threshold ×3.

```javascript
const LOOP_TRACKER = {}; // in-memory: { "tool+args": { count, firstSeen, lastSeen } }
function trackToolCall(tool, args) {
  const key = `${tool}:${JSON.stringify(args)}`;
  if (!LOOP_TRACKER[key]) LOOP_TRACKER[key] = { count: 0, firstSeen: Date.now(), lastSeen: Date.now() };
  LOOP_TRACKER[key].count++;
  LOOP_TRACKER[key].lastSeen = Date.now();
  if (LOOP_TRACKER[key].count >= 3) {
    print({ circuitBreaker: true, key, count: LOOP_TRACKER[key].count, action: "KILL_LOOP" });
    process.exit(42); // signal to harness
  }
}
```

**CLI:** `node maestro.mjs loop-tracker status` — prints all tracked tools with count.

**Integration in `briefCmd`:** prepend circuit-breaker instruction: "MAX 3 SAME-FIX ATTEMPTS. On 3rd identical tool+args, stop and return BLOCKED."

### 15.5 Q-Learning Router — tabular RL

**Data path:** `.omc/maestro/qtable.json` — schema:
```json
{
  "version": 1,
  "alpha": 0.1,
  "gamma": 0.9,
  "epsilon": 0.1,
  "q": {
    "<stateKey>": {
      "DISCOVERY": 0,
      "IMPLEMENT": 0,
      "FIX": 0,
      "WRITE_TESTS": 0,
      "DEBUG_DIAG": 0
    }
  },
  "stateCount": 0
}
```

**Gate:** Only activate when `stateCount >= 500` (fail closed otherwise).

**Bellman update in `doneCmd` or reward step:**
```javascript
function qUpdate(stateKey, action, reward, nextStateKey) {
  const qt = loadQTable();
  if (!qt.q[stateKey]) qt.q[stateKey] = defaultActions();
  const nextMax = qt.q[nextStateKey] ? Math.max(...Object.values(qt.q[nextStateKey])) : 0;
  const current = qt.q[stateKey][action] || 0;
  qt.q[stateKey][action] = current + qt.alpha * (reward + qt.gamma * nextMax - current);
  qt.stateCount++;
  saveQTable(qt);
}
```

**CLI:**
```text
node maestro.mjs qtable recommend <stateKey>   # argmax action
node maestro.mjs qtable update <stateKey> <action> <reward> <nextStateKey>
node maestro.mjs qtable stats                  # stateCount, top actions
```

**Integration in `routeCmd`:** if stateCount >= 500, call `qtable recommend` to override lane selection.

### 15.6 SEC Curriculum — bandit-based task difficulty

**Data path:** `.omc/maestro/sec-curriculum.json`:
```json
{
  "version": 1,
  "tiers": {
    "easy": {"passRate": 0, "total": 0, "alpha": 1, "beta": 1},
    "medium": {"passRate": 0, "total": 0, "alpha": 1, "beta": 1},
    "hard": {"passRate": 0, "total": 0, "alpha": 1, "beta": 1}
  },
  "currentTier": "easy",
  "promotedAt": null
}
```

**Logic:** Recommend tasks from current tier. After each completion, update tier pass rate. If pass rate > 0.8 over last 20 tasks, promote to next tier. If pass rate < 0.3 over last 10, demote.

**CLI:**
```text
node maestro.mjs sec recommend                    # returns { tier, difficulty }
node maestro.mjs sec record --tier easy --pass true|false
node maestro.mjs sec status                       # currentTier, per-tier rates
```

### 15.7 GRPO Data Pipeline — collection only (GPU deferred)

**Data path:** `.omc/maestro/grpo-data/` — per-flow files:
- `{flowId}-prompt.md` — initial task prompt
- `{flowId}-trajectory.json` — array of `{step, model, tool, input, output}`
- `{flowId}-outcome.json` — `{pass:bool, reward:number, rationale:string}`
- `{flowId}-grpo.json` — `{advantages:[], logProbs:[], groupRelativeReward:number}`

**CLI:**
```text
node maestro.mjs grpo record <flowId>              # creates grpo.json with group-relative advantage
node maestro.mjs grpo list                         # all recorded flows
node maestro.mjs grpo export                       # dump as JSONL for external GPU training
```

**Group-relative advantage calculation:**
```javascript
function computeAdvantage(flowRewards) {
  const mean = flowRewards.reduce((a,b)=>a+b,0)/flowRewards.length;
  const std = Math.sqrt(flowRewards.reduce((a,b)=>a+(b-mean)**2,0)/flowRewards.length);
  return flowRewards.map(r => (r - mean) / (std || 1));
}
```

**Deferred note:** This pipeline only collects data. Weight updates require external GPU (see §14 Deferred).

### 15.8 Per-line ablation tests (design + executable stubs)

**Purpose:** Prove each loop/RL mechanism contributes measurable value; remove or demote mechanisms that fail ablation. Design lives here; full data collection is Phase P3.

**File:** `scripts/ablation.mjs` (new) + fixtures under `scripts/fixtures/ablation/`

**Schema for each ablation case:**

```json
{
  "id": "ablation-reflexion-01",
  "mechanism": "reflexion|mab|qlearning|sec|tool-loop|rlaif|commander-pack",
  "variant": "on|off",
  "task": "short deterministic coding task description",
  "fixtureRepo": "scripts/fixtures/ablation/tiny-ts",
  "metrics": {
    "pass": true,
    "reviewRounds": 0,
    "tokensTotal": 0,
    "hallucinatedEdit": false,
    "blockedCorrectly": false
  },
  "passCriteria": {
    "onMustBeatOff": ["pass", "reviewRounds", "tokensTotal"],
    "maxReviewRoundsOn": 2,
    "forbidHallucinatedEdit": true
  }
}
```

**Per-mechanism minimal tests (Haiku must implement stubs that run offline):**

| ID | Mechanism ON vs OFF | Expectation when ON |
|---|---|---|
| A1 | Reflexion lesson inject | fewer repeat failures on known anti-pattern |
| A2 | MAB Thompson route | higher mean reward vs fixed haiku-only baseline after ≥30 trials |
| A3 | Tool-loop detector | exits 42 on 3rd identical tool+args; OFF loops ≥5 |
| A4 | Commander pack budget | reject pack with tokens>500; OFF allows oversized spawn |
| A5 | Read-before-edit | deny Write without prior Read; OFF allows blind write |
| A6 | RLAIF judge (optional) | mean score correlates with golden accept/reject labels (ρ>0.3) |
| A7 | Q-Learning router | only after ≥500 tasks; skip until data threshold |
| A8 | SEC curriculum | only after 3-tier golden set; skip until ready |

**CLI:**

```bash
node maestro.mjs ablation run --id A1
node maestro.mjs ablation run --all --skip-data-dependent
node maestro.mjs ablation report   # writes .omc/maestro/reports/ablation-{ts}.md
```

**Switch/case:**

```javascript
case "ablation": {
  const sub = rest[0];
  if (sub === "run") { /* load fixture, toggle mechanism flag, run golden task, write metrics */ }
  else if (sub === "report") { /* aggregate last runs */ }
  else { print({ error: "usage: maestro ablation run|report" }); process.exitCode = 2; }
  break;
}
```

**Promotion rule:** A mechanism graduates from experimental → default only if ON beats OFF on primary metric in ≥2 consecutive ablation reports with n≥10 tasks (n≥30 for MAB).

**Verify:**

```bash
rg -n "15\\.8|ablation" discovery/PLAN.md
test -f scripts/ablation.mjs || echo "create in P3"
node --test scripts/maestro.test.mjs
```

**Source:** `discovery/real-rl.md`, `discovery/agentic-loops.md`, `discovery/GPT-5.6-PROMPT.md:37-52`.
