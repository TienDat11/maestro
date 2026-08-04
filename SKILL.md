---
name: maestro
description: "When the user asks to [implement|build|orchestrate|coordinate|debug|fix|research|deploy] [multi-step|multi-file] [feature|system|refactor|bug|task], coordinate specialized agents. Skip if user wants a single-file edit, quick question, or chat."
triggers:
  - maestro
---

# Maestro v6 — Sonnet-Main + Opus-Escalation Architecture

> **Core invariant (v6): Sonnet is the MAIN commander session; Haiku is the lead executor; Opus is escalation-only.**

## 1. Scope/Activation

Maestro orchestrates multi-step, multi-file work: build features, fix bugs, research architectures, refactor codebases, verify outcomes. Skip for: single-file edit, chat, quick question.

### Domain focus (v9.7, 2026-08-05)

This operator works primarily in THREE domains. Route and load skills accordingly:

| Domain | Detection | Lead skills / reference |
|--------|-----------|--------------------------|
| **Mobile / Flutter** | `flutter`, `dart`, `android`, `ios`, `mobile`, `widget`, `pubspec` | `flutter-dev-pro` (router) → flutter-* / dart-* skills. See `references/flutter-mobile.md`. E2E via `mobile-mcp` + `dart-mcp-server` + aibox vision. |
| **MLOps** | `mlops`, `pipeline`, `training`, `registry`, `serving`, `wandb`, `mlflow` | `mlops-toolkit`. uv-only Python, experiment tracking, metric gates. |
| **AI / NLP** | `nlp`, `llm`, `embedding`, `rerank`, `rag`, `fine-tune`, `inference` | `ai-nlp-toolkit`. aibox embeddings + local HF models, RAG blueprint. |

The `ML` domain is first-class in `SKILL_CATALOG` and `DOMAIN_RULES` (detectDomains).
Flutter MCP stack is WIRED: official `dart-mcp-server`, `mobile-mcp` (ADB/emulator),
aibox vision. The official `dart-flutter@dart-flutter` plugin is installed. Everything
reproduces on a fresh machine via `npx -y github:TienDat11/maestro` + `/maestro:setup`.

## 2. Architecture

### Tam nhin kien truc v6

MAIN SESSION — Sonnet (glm-5.2)

```
MAIN SESSION — Sonnet (glm-5.2)
  • Reads user request, decides lane, dispatches subagents.
  • Authors plans, gates, and reviews inline — no subagent needed for commander judgment.
  • Runs PLAN_GATE and VERIFY_BATCH_GATE as inline decisions.
  • Only escalates to Opus on low confidence (`--escalated true` on `drive done`).
  • Context stays small — executor heavy lifting stays in executor context.

EXECUTOR POOL (spawned by Sonnet commander)
  • Haiku (deepseek-v4-flash) → DISCOVERY, DEEP_RESEARCH, IMPLEMENT, FIX, HEAVY, MECHANICAL, WRITE_TESTS.
  • Sonnet → DEBUG_DIAG (judgment analysis), CODE_REVIEW (commander delegate for parallel review).
  • Each executor owns its own context; commander never sees it.
  • Final answer = STATUS / LANE / ARTIFACTS / EVIDENCE / NEXT (≤ 500 tokens; longer output goes to `.omc/maestro/context/{lane}-{flowId}-{ts}.md`).

ESCALATION — Opus (claude-opus-4.8-thinking)
  • Dispatched only when Sonnet commander passes `--escalated true` to `drive done`.
  • Handles architecture decisions, risky go/no-go calls, security audits.
  • Returns judgment to Sonnet commander; flow resumes with Sonnet.
```

## 3. Intake/Risk/Bootstrap

Khi user gui request: doc user request, project README, CLAUDE.md, AGENTS.md, rules, active story/plan.
Auto-classify high-risk: auth, authorization, security, DB migration, data deletion, external provider, public API, release/deploy.
Stack detection: package.json -> react/next/node, go.mod -> go, Cargo.toml -> rust, pyproject.toml -> python.
Run `maestro harness scaffold [--force]` de sinh AGENTS.md + CLAUDE.md + .claude/rules/ + settings.json + block-rm.sh.

When no facts.json exists for project, chay tu dong: detect stack + versions, run sensors --detect-only, scan src/ directory, detect auth patterns, extract lint/typecheck rules, write facts.json + sourcemap.json. DISCOVERY reads these files instead of re-detecting.

## 4. Canonical flow (Vong lap cot loi v6)

User request

```
User request
  ↓
Sonnet: route + classify + decide lane
  ↓
Haiku: DISCOVERY / DEEP_RESEARCH (nếu cần)
  ↓
[Sonnet commander inline]: ARCHITECT PLAN + PLAN GATE
  ↓
Haiku: IMPLEMENT code theo plan (lead executor)
  ↓
[Sonnet commander inline]: CODE_REVIEW
  ↓ (loop ≤ 3)
Haiku: FIX từ Sonnet review
  ↓
[Sonnet commander inline]: VERIFY_BATCH_GATE
  ↓ (escalate to Opus nếu low confidence)
Sonnet: LESSON_WRITE + learning policy (NOT RL) auto-ingests the trajectory on `drive done`/`abort` (query with `node maestro.mjs policy best --flow <FLOW>`)
  ↓
Done
```

## CLI Commands (deterministic core)

```
node maestro.mjs route "<request>"        # lane + complexity + request budget + spawn model
node maestro.mjs spawn --lane <L>        # derive Agent(model:...) directive for a lane
node maestro.mjs spawn-hint --lane <L>   # print the literal Agent() JSON to copy-paste
node maestro.mjs spawn-contract          # JSON dump of the lane->model contract
node maestro.mjs spawns                  # audit the last 20 __spawns entries
node maestro.mjs workflow new|list [--task T] [--mode pipeline|fanout|adversarial] [--items 'a|b|c']   # v9.4: sinh Workflow script (Claude Code Workflow tool) — main agent nhỏ fan-out discovery→impl→adversarial verify
node maestro.mjs plan new "<prompt>"     # Tạo ARCHITECT PLAN (commander inline)
node maestro.mjs plan review "<file>"    # Sonnet review plan
node maestro.mjs implement "<plan>"      # v9.5: alias → spawn spec (Haiku implements via Agent(model:"haiku"))
node maestro.mjs verify "<file>"         # Sonnet verify
node maestro.mjs bootstrap [--force]      # First engagement: build facts.json + sourcemap.json
node maestro.mjs sourcemap [--check|force|view]  # Check/update project source map
node maestro.mjs facts [get|set|merge|stale]     # Project facts CRUD
node maestro.mjs pattern record <flow-id>           # Record success metrics
node maestro.mjs policy suggest|best|ingest|table|reward|clear  # learning policy (NOT RL)
node maestro.mjs pattern suggest <flow-type>         # Get calibrated hints
node maestro.mjs thinking list|for-lane <lane>|show <name>  # Thinking frameworks
node maestro.mjs loop stall|status|land            # v9: stall detection + escalation ladder + budget landing
node maestro.mjs tiers                  # v9.5: alias → spawn spec for IMPLEMENT (role definitions via `models list`/`spawn-contract`)
node maestro.mjs lessons add|verify|relevant|curator|compile|list   # v9: auto-gate verify, curator, lesson→constraint
node maestro.mjs knowledge record|distill|suggest|list|index|ingest-web   # v9.3: cross-project reuse + google fallback (suggest stale/empty → MANDATORY google_search → ingest-web)
node maestro.mjs team-skills mine|validate|list   # v9.8: git-history mining → project-level team skills (ECC skill-create superset)
node maestro.mjs trajectory record|show --flow <id>   # v9: immutable trajectory WAL
node maestro.mjs step grade|grades [--flow <id>]   # v9.2: AUTO per-step grade (PRM analog) + reflection — chấm điểm từng bước drive, nhìn yếu/khỏe nhất
node maestro.mjs plan new|review "<file>"          # v9: spec-kit plan gates (constitution + user stories)
node maestro.mjs verify "<report>"                 # v9: iron-law + red-green process check
node maestro.mjs git ensure --cwd <repo> --name feat/x   # v9: branch/team-rule discovery
node maestro.mjs graph build --provider scan|all --cwd <repo>  # v9: code graph
node maestro.mjs audit
node maestro.mjs doctor
```

> **v9 (ai-agent-book + research 2026):** (1) **Agent Status Bar** — brief luôn kết bằng block `## Agent Status` do CODE render (context distillation: model yếu +40-54pp). (2) **Knowledge Reuse Layer** — `knowledge record` sau mỗi flow thành công, `knowledge suggest` tái dùng task/bug từ MỌI project qua pipeline **BM25 → dense embedding (aibox `text-embedding-v4`) → rerank (aibox `qwen3-rerank`, cùng key; fallback local `bge-reranker-v2-m3`)**. (3) **Lesson → Constraint** — `lessons verify` auto-gate (test thật), `lessons curator` dọn nhiễu, `lessons compile` thành constraint mà PreToolUse hook ENFORCE. (4) **Harness đo LLM-output thật** (`harness eval` chấm artifact) + Pass^k + std-error. (5) **Adversarial review** (`review adversarial/verdict`) + **two-axis review** (`review twoaxis`) + **SF-6 semantic bash danger** (chặn `find -exec rm`, `curl -o /etc`). (6) **Model reality**: mọi tier resolve về `deepseek-v4-flash` — skill thiết kế để haiku-tier điều phối được (context = ceiling, ch1/ch2). Model embedding/rerank đổi 1 chỗ tại `scripts/maestro-config.mjs`.

> **v9.2 (bug-fix pass 2026-08-03):** (1) **AUTO step-grade** — mỗi bước (`drive done`/`block`/retry) được chấm điểm tự động `{score 0-5, verdict EXCELLENT→FAIL, reasons}` (Process-Reward-Model analog, deterministic) và lưu vào history → `step grades` hiện reflection: step yếu nhất/khỏe nhất + lí do, không cần gọi eval thủ công. (2) **Fix hooks/settings** — hook command path dùng forward-slash (chống backslash bị nuốt gây MODULE_NOT_FOUND khi chạy PreCompact qua shell harness); `recordRead` giờ chạy cho MỌI model (trước opus-only → main session không bao giờ Edit được file cũ); Agent/Task cho phép `subagent_type` (API mới — trước bị chặn vì thiếu `model`); root `maestro.mjs` launcher để `node maestro.mjs doctor` chạy từ skill root.

> **v9.3 (hook + google-fallback pass 2026-08-03):** (1) **Fix "tất cả tools bị lỗi"** — root cause: hook input PreToolUse KHÔNG có field `model` (docs chỉ có `session_id, transcript_path, cwd, permission_mode, tool_name, tool_input, tool_use_id`) nên main session về `'unknown'`, nhánh non-opus chỉ trust skill root → Edit/Write ở MỌI project thật bị deny. Giờ **main session (`'unknown'`) KHÔNG bị path containment** (chỉ read-before-edit + safety gates) — Claude Code's permission system lo path; **containment** (`[skill root + cwd]`) + lane-block (haiku/sonnet) **chỉ áp cho lane model thật** vì hook input không phân biệt được main vs subagent. read-before-edit bỏ qua khi `permission_mode` là `bypassPermissions`/`dontAsk`. (2) **PostToolUse hook MỚI** (ai-agent-book: tay chân tốt → đầu làm được nhiều) — sau Write/Edit thành công tự record là "đã Read" (edit-after-write không cần Read lại), ghi tool-log `.omc/maestro/tool-log.jsonl`; không bao giờ block. (3) **PreCompact/SessionStart** — snapshot giờ kèm **step-quality summary** (avg + step yếu nhất) + trajectory tail, prune read-trace cũ; sau resume SessionStart inject reflection "re-run focusing on the weak step". (4) **google_search auto-fallback** — `knowledge suggest` trả `stale:true` + `webQuery` + directive khi rỗng hoặc mọi candidate >90 ngày; bắt buộc chạy google_search MCP (mcp__aibox__google_search/WebSearch) rồi `knowledge ingest-web` ghi record fresh (`source:"web"`) → lần suggest sau hết stale. (5) install/matcher: clean exact-list matcher (bỏ prefix `tool_name=` gây regex over-match), purge legacy khi migrate. (6) **Fix PreToolUse JSON output schema** — top-level `{decision,reason}` là deprecated → Claude Code reject `"Hook JSON output validation failed — (root): Invalid input"` trên mọi tool call. Giờ **deny** wrap trong `hookSpecificOutput.permissionDecision="deny"` + `permissionDecisionReason`; **allow** trả `{}` im lặng (docs: "staying silent doesn't approve it" → normal permission flow, tránh auto-approve bypass quyền user).

> **v9.4 (subagent + workflow + smart-compact pass 2026-08-03):** (1) **Spawn-hint hiện đại** — `spawn-hint --lane L` emit Agent API mới với `subagent_type` tối ưu cho từng lane (ai-agent-book: tay chân tốt → đầu làm được nhiều): read-only lanes → `Explore`/`Plan` (an toàn + rẻ), code lanes → `general-purpose`, review/plan → `supervisor`/`planner`; prompt kèm **plan adherence** spec-kit/mattpocock (FOLLOW THE PLAN EXACTLY, block-not-guess, surface confusion). (2) **`workflow new`** — sinh Claude Code Dynamic-Workflow script (Workflow tool /workflows) cho main agent nhỏ fan-out `pipeline`/`fanout`/`adversarial` qua discovery(Explore/haiku) → impl(general-purpose/haiku) → verify(supervisor/sonnet); deterministic (no Date.now/Math.random). (3) **Thêm lane IMPLEMENT** — SKILL.md ghi IMPLEMENT nhưng runtime LANES thiếu → `spawn-hint --lane IMPLEMENT` fail; giờ có (handoffTo CODE_REVIEW). (4) **Smart auto-compact 200k** — settings.json: `CLAUDE_CODE_MAX_CONTEXT_TOKENS=200000` (không drift lên 1M), `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE=75` (compact ở ~150k trước tường 200k); `drive start` giờ persist `nodes` (tên node) vào state, PreCompact snapshot thêm **`nextAction`** (node chưa làm), SessionStart inject "Next action: node X" — **việc đang làm + việc chưa làm sống sót qua compact**, tránh mất ngữ cảnh → hết hallucination do context nhiễu.
>
> **v9.5 (review-commander fix pass 2026-08-03 — 4 BLOCKER / 8 MAJOR / 8 MINOR từ report):** (1) **P0 verify-return** — gate giờ **case-insensitive** (`PASS`/`Pass`/`green` chạy cùng gate như `pass`; trước "PASS" bypass toàn bộ filesTouched/commandsRun check) + **đọc stdin** (pipe payload, phân biệt no-input vs invalid-JSON; trước bỏ qua stdin). (2) **P0 `drive done`** — **prose evidence BỊ REJECT** (không còn "treat as plain text"), `--evidence-file <path>` phải tồn tại, **`--pass` không default true** (advance cần evidence hợp lệ hoặc `--pass true` explicit); mỗi history entry giờ mang `verified:boolean`. (3) **P0 step-grade + policy** — step done nhưng **unverified → score cap ≤2** + flow flagged `unverified`; `policy ingest`/auto-ingest **từ chối trajectory unverified** (flow fabrication không còn đầu độc Q-table). (4) **P1 Router** — ROUTING_RULES phủ 20 lane + BUILD catch-all, **hỗ trợ tiếng Việt** (sửa lỗi→DEBUG, nghiên cứu→RESEARCH, triển khai→RELEASE, viết test→WRITE_TESTS, tìm hiểu cấu trúc→DISCOVERY), emit `canonicalLane`, DEBUG alias→DEBUG_DIAG/sonnet. *(v9.6 note: IMPLEMENT/VISION_VERIFY vẫn chưa reachable từ `route` — P1 tiếp theo.)* (5) **P1 `spawn` preflight** — fix `BLOCKED: undefined` (note giờ vào result). *(v9.6 note: alias `<tier>-combo` giờ báo `aliasUnverifiable` thay vì false-green ok:true.)* (6) **P1 `knowledge suggest`** — thêm **relevance floor 0.5**: match rác dưới floor → bị drop + stale-fallback google_search vẫn cháy (không suppress). (7) **P1 `plan new`** — tạo user stories + falsifiable tests từ prompt + routing. *(v9.6 note: skeleton chưa điền giờ bị `plan review` REJECT — gate hết self-certify.)* (8) **P1 ghost commands** — `implement`/`tiers`/`memory consolidate`/`policy optimize` alias sang lệnh thật; **`git ensure --force-branch`** checkout branch dù dirty. (9) **P2** — `drive start --flow`/`trajectory show --flow` parse flag; docs drift sửa.
>
> **v9.5b (MANDATORY spec-kit/mattpocock — plan không thể viết tay bỏ qua skills, 2026-08-03):** (1) **`plan new` = đường duy nhất** sinh plan — giờ tạo đúng cấu trúc spec-kit để `plan review` PASS: `User Story N — Priority: P` (mỗi story có Acceptance Scenario + Independent Test), `## Interfaces (Consumes/Produces):`, `## Task N` (bite-sized), `## Falsification` per task, Constitution Check. (2) **`dispatchPromptForLane`/`brief` cho PLAN/ARCHITECT_PLAN** prepend block **MANDATORY**: đọc `superpowers/writing-plans/SKILL.md` (spec-kit) + áp dụng mattpocock plan-adherence, plan chỉ qua `plan new`, gate là `plan review` PASS. (3) **`drive done` node PLAN/ARCHITECT_PLAN KHÔNG cho `--pass true` force** — bắt buộc `--evidence-file <plan.md>` và file phải qua `reviewPlanForResearch` PASS; SYNTHESIS/REVIEW_PLAN (lane PLAN nhưng không phải plan-file checkpoint) được loại trừ bằng node name.
> **v9.8 update:** the MANDATORY plan skills are now ECC blueprint + plan-orchestrate (see v9.8 block); superpowers/mattpocock refs superseded.
>
> **v9.6 (deep-review integrity pass 2026-08-04 — đóng 8 lỗ hổng P0 từ `maestro-review-report-v9.6.md`; 60 findings, 26/26 skeptic verifiers CONFIRMED):** (1) **`validateReturn` default-deny** — chỉ nhận `DONE|BLOCKED|FAIL`; status lạ (`"pass"`, `"banana"`…) = invalid (trước: payload 7 byte `{"status":"pass"}` = verified:true → flow giả hoàn tất 5/5, grade 5/5, đầu độc Q-table). `DONE` bắt buộc `gate=pass|green`; `gate=fail|not-run` là FAIL outcome — không bao giờ là done-evidence. (2) **Evidence whitelist mở rộng** — `pytest`/`go test`/`cargo test`/`make test`/`npx vitest` được nhận (trước chỉ npm/node → repo Python KHÔNG nộp được evidence thật, bị đẩy vào `--pass true`). (3) **`--pass false` hết advance** non-loop node (trước chui qua cả 3 guard của cổng spec-kit PLAN). (4) **Plan gate hết self-certify** — `reviewPlanForResearch` reject `{template}`/`<placeholder>` residue + Constitution checkbox chưa tick; output `plan new` chưa điền → REVISE. (5) **`state set/clear` chặn reserved keys** (`__drive`, `__spawns`, `__rlIngested`, `__deepthink`, `__breaker`) trừ `MAESTRO_STATE_ADMIN=1` — chống "rửa" trajectory giả qua 1 lệnh. (6) **`drive goto` hết nhảy qua gate** — forward jump qua node chưa done bị từ chối; `--skip-ack` ghi node `skipped` và policy KHÔNG học flow có skip. (7) **Preflight trung thực** — alias `<tier>-combo` hết false-green: `ok:false + aliasUnverifiable:true`, KHÔNG block spawn nhưng khuyến nghị omit `model:` (subagent_type carries the contract) — trước đó 5 spawn thật chết vì tuân thủ hint cũ. (8) **Tier alignment v6** — LANES ARCHITECT_PLAN/PLAN_GATE/VERIFY_BATCH_GATE/LESSON_WRITE và mọi playbook node routine (SYNTHESIS/PLAN/REVIEW_PLAN/LESSON_FEEDBACK/TRIAGE/PLAN_SELECT) opus→sonnet; opus chỉ còn GO_NOGO + CONTEXT_STASH + escalation `--escalated true`. **Tests: 128/128 xanh** (8 regression tests mới, suite cũ sửa walkFlow dùng plan điền thật thay vì template). **Còn mở (P1+, xem report §5):** router thiếu IMPLEMENT/VISION_VERIFY (M2), RAG relevance floor arbitrary + dense mượn key thầm (MA-05/06), knowledge docs không được retrieve (MA-07), state global per-skill-root + mất writes khi parallel (N7), auto-install hook ra settings.json toàn cục (M11), lessons-verify existsSync-only (EVAL-05).

> **v9.8 (ECC-full-replacement + team-skills pass 2026-08-05):** (1) **superpowers & OMC fully replaced by ECC (affaan-m/ECC)** — every LANES skill field now ecc:* (council, blueprint, plan-orchestrate, team-agent-orchestration, dynamic-workflow-mode, deep-research+research-ops, tdd-workflow, verification-loop, agent-introspection-debugging, continuous-learning-v2, ecc-guide); CROSS catalog swapped to 10 ECC workflow skills; plan-lane MANDATORY reads = blueprint + plan-orchestrate SKILL.md. 13 superpowers-*/omc-* skill dirs moved to .deprecated-20260805/ (reversible). (2) **16 ECC workflow skills + 29 ECC commands installed** (orch-*, multi-*, prp-*, instinct-*, skill-create, evolve, learn, plan-canvas, update-codemaps, code-review, pr, project-init, flutter-build/review...). (3) **team-skills**: node maestro.mjs team-skills mine --repo <path> — deterministic git mining (per-author stats, senior ranking, co-change pairs, commit conventions, PR/merge flow) → report + agent brief; agent authors project-level skill <repo>/.claude/skills/<slug>-senior-patterns/SKILL.md following ECC /skill-create guardrails + inherit-legacy-style (anti style-drift). See references/team-skills.md.

## Lane definitions

| Lane | Executor | What it does | Returns to Sonnet commander | Spawn directive |
|---|---|---|---|---|
| **ARCHITECT_PLAN** | Sonnet (inline) | Write plan from research + intent | plan file path | Commander inline (opus on escalation) |
| **DISCOVERY** | Haiku | scan codebase, read facts.json/sourcemap.json | summary + evidence[] | `Agent(model:"haiku", …)` |
| **DEEP_RESEARCH** | Haiku (+ exa/web_search) | multi-source research, citations | summary + per-source evidence[] | `Agent(model:"haiku", …)` |
| **IMPLEMENT** | Haiku | code per plan (lead executor) | summary + artifacts[] | `Agent(model:"haiku", …)` |
| **DEBUG_DIAG** | Sonnet | root-cause only, no fix | summary + {rootCause, evidence, fixLocation} | `Agent(model:"sonnet", …)` |
| **FIX** | Haiku | apply diagnosed fix | summary + artifacts[] | `Agent(model:"haiku", …)` |
| **CODE_REVIEW** | Sonnet (inline) | review diff vs plan spec | summary + {issues[], severity[]} | Commander inline |
| **WRITE_TESTS** | Haiku | tests from plan spec | summary + new test files[] | `Agent(model:"haiku", …)` |
| **VERIFY_BATCH_GATE** | Sonnet (inline) | read review pack + sensors | ACCEPT / BOUNCE / ESCALATE | Commander inline (opus on escalation) |
| **PLAN_GATE** | Sonnet (inline) | read plan file | APPROVE / REVISE / REJECT | Commander inline (opus on escalation) |
| **LESSON_WRITE** | Sonnet (inline) | write to lessons.json + learning policy (NOT RL) ingest | confirmation | Commander inline (opus on escalation) |
| **HEAVY** | Haiku | bulk plan-following, big file reads in executor ctx | summary | `Agent(model:"haiku", …)` |
| **MECHANICAL** | Haiku | typo/rename/format | summary | `Agent(model:"haiku", …)` |
| **VISION_VERIFY** | Haiku | E2E visual assert (aibox analyze_image) | summary + {decision, evidence[]} | `Agent(model:"haiku", …)` |
| **DEEP_SEARCH** | Haiku | deep search (aibox google_search) | summary + {answer, sources[]} | `Agent(model:"haiku", …)` |

> **Spawn contract is mandatory.** Every `Agent()` call from the Sonnet commander MUST pass
> `model:` matching this column OR a modern `subagent_type:` (v9.4+ API). Omitting both
> falls back to the main session model (glm-5.2) and burns the commander budget. Use
> `node maestro.mjs spawn --lane <LANE>` / `spawn-hint --lane <LANE>` to derive. Full contract: `references/spawn-contract.md`.

Spawn examples (modern Agent API — derive via `node maestro.mjs spawn-hint --lane <L>`):
```javascript
Agent({ subagent_type: "Explore",         model: "haiku", prompt: "<DISCOVERY brief>" });
Agent({ subagent_type: "Plan",            model: "sonnet", prompt: "<DEBUG_DIAG brief; NO edits>" });
Agent({ subagent_type: "general-purpose", model: "haiku", prompt: "<IMPLEMENT/FIX brief with plan adherence>" });
Agent({ subagent_type: "supervisor",      model: "sonnet", prompt: "<CODE_REVIEW brief>" });
```

### Two commander gates per flow

| Gate | When | Input to commander | Output decision |
|---|---|---|---|
| **PLAN_GATE** | after ARCHITECT_PLAN | plan file (`.omc/maestro/context/plan-{id}.md`) | APPROVE / REVISE (loop ≤ 2) / REJECT |
| **VERIFY_BATCH_GATE** | after CODE_REVIEW + sensors | review pack + sensor tail | ACCEPT / BOUNCE-TO-FIX (loop ≤ 3) / ESCALATE |

Both gates run inline in the Sonnet commander session. On low confidence, pass `--escalated true` to `drive done` for an Opus judgment. The commander never re-reads raw code.

### Executor output policy (v6)

**Write file instead of returning text** when output is:
- Plan ≥ 50 lines
- Debug handoff with multiple evidence sources
- Code review with line refs and severity scoring
- Deep research with ≥ 3 sources
- Anything > 500 tokens

**Return inline text** (Sonnet commander sees it):
- Short status / exit code / 1-line reason
- Sensor PASS/FAIL with tail 20 lines
- Decision recommendation
- Anything ≤ 500 tokens and self-contained

File path convention: `.omc/maestro/context/{lane}-{flowId}-{timestamp}.md`
Hard cap on inline text: 500 tokens. Executors that ramble waste commander context.

## Thinking Mode Router

Moi lane khuyen khich cognitive scaffolds phu hop. Dung `node maestro.mjs thinking for-lane <LANE>` de xem skill recommendations.

## Project Memory System

### facts.json — Semantic Memory
Project facts duoc build boi `maestro bootstrap`: stack, conventions, test runner, build/lint commands, project patterns.
### sourcemap.json — Structural Memory
Directory tree, entry points, trust boundaries. DISCOVERY doc tu file thay vi re-detect.

### Bootstrap Flow (First Engagement)
Chay tu dong khi khong co facts.json: detect stack, run sensors, scan src/, detect auth, write facts+sourcemap.

## Success Patterns

Sau mỗi flow, ghi lại metrics để calibrate routing tiếp theo.

```json
{
  "projectId": "sha256-hash",
  "flowsCompleted": [
    {
      "flowId": "uuid",
      "flowType": "FEATURE",
      "completedAt": "ISO-8601",
      "whatWorked": ["DISCOVERY 4 workers parallel", "PLAN có falsification test"],
      "whatStruggled": [],
      "reviewCodeRounds": 1
    }
  ],
  "hints": {
    "avgReviewCodeRounds": 1.3,
    "typicalFlowType": "FEATURE",
    "suggestedLoopCeiling": 2
  }
}
```

Dùng: `node maestro.mjs pattern suggest FEATURE` để lấy calibrated routing hints.

## Quy tắc VÀNG

### Sonnet (Commander, MAIN session)
- [ ] **Khi gọi Agent tool, BẮT BUỘC truyền `model: "haiku" | "sonnet" | "opus"` khớp lane tier, HOẶC `subagent_type:` (modern API).**
      Dùng `node maestro.mjs spawn --lane <LANE>` hoặc `node maestro.mjs spawn-hint --lane <LANE>` để derive (emit cả 2).
      KHÔNG BAO GIỜ để trống cả hai — omitting falls back to the main session model (glm-5.2) và burn commander budget.
- [ ] KHÔNG implement code — Haiku là lead executor; Sonnet commander viết plan + gate + review inline
- [ ] Plan phải có: file cụ thể, hành vi cụ thể, test cụ thể
- [ ] Dispatch cho executors, không làm execution work; structured-pack final answer ≤ 500 tokens
- [ ] 2 gates per flow (PLAN_GATE, VERIFY_BATCH_GATE) — inline, không spawn subagent
- [ ] MỌI verify → viết lesson; learning policy (NOT RL) tự học trajectory khi `drive done`/`abort` (xem `policy best --flow <FLOW>`)
- [ ] Low confidence → escalate to Opus với `--escalated true`

### Haiku (Lead Executor)
- [ ] Sở hữu: IMPLEMENT, FIX, DISCOVERY, DEEP_RESEARCH, HEAVY, MECHANICAL, WRITE_TESTS
- [ ] MỌI research cần có evidence + source + cited
- [ ] Default model: deepseek-v4-flash. Dùng MiniMax-M3 cho vision/multimodal tasks
- [ ] IMPLEMENT và FIX theo plan của Sonnet commander; sensors --run green gate
- [ ] Final answer = structured pack; > 500 tokens → file `.omc/maestro/context/...`

### Opus (Escalation Only)
- [ ] Chỉ dispatch khi Sonnet commander passes `--escalated true` on `drive done`
- [ ] Handles: architecture decisions, risky go/no-go, security audit
- [ ] MỘT Opus request per escalation; trả judgment về cho Sonnet commander
- [ ] KHÔNG dùng Opus cho implementation, review thường, hay plan routine

## Loop boundaries (deterministic, không tùy ý)

> Loop ceilings are defined as **exported constants** (`PLAN_GATE_MAX_ROUNDS`,
> `VERIFY_BATCH_GATE_MAX_ROUNDS`) in `scripts/maestro.mjs` so this doc and the
> runtime cannot drift apart.

- ARCHITECT_PLAN loop: tối đa `PLAN_GATE_MAX_ROUNDS` vòng review (= 2, exported from `scripts/maestro.mjs`)
- IMPLEMENT → CODE_REVIEW → VERIFY_BATCH_GATE: tối đa `VERIFY_BATCH_GATE_MAX_ROUNDS` vòng fix (= 3, exported from `scripts/maestro.mjs`)
- MỌI vòng: ghi lesson vào store + learning policy (NOT RL) ingest (kể cả thành công)
- Sonnet verify = PASS + gate approve = vòng kết thúc
- Sonnet verify FAIL → ghi lesson → Haiku fix → Sonnet verify lại

## Model Routing (for Agent spawns)

Every `Agent()` call MUST pass EITHER `model:` matching the lane OR a modern
`subagent_type:` (Explore/Plan/general-purpose/supervisor/planner — the current
Claude Code Agent/Task API). Omitting both falls back to the main session model
(glm-5.2) and burns the commander budget. Use `node maestro.mjs spawn --lane <LANE>`
or `node maestro.mjs spawn-hint --lane <LANE>` to derive the literal directive
(both `model:` + `subagent_type` are emitted for copy/paste).

### v6 lane → `model:` mapping (canonical lanes — runtime superset is larger, see `spawn-contract`; BUILD default lane is the catch-all when no specific rule hits)

| Lane | `model:` | Why |
|------|-----------|-----|
| **ARCHITECT_PLAN** | `"sonnet"` (inline) | Sonnet commander authors plan inline; opus on escalation |
| **PLAN_GATE** | `"sonnet"` (inline) | Sonnet commander gates inline; opus on escalation |
| **VERIFY_BATCH_GATE** | `"sonnet"` (inline) | Sonnet commander gates inline; opus on escalation |
| **LESSON_WRITE** | `"sonnet"` (inline) | Sonnet commander writes lesson inline; opus on escalation |
| **IMPLEMENT** | `"haiku"` | lead executor writes code |
| **DEBUG_DIAG** | `"sonnet"` | root-cause analysis, no edit |
| **FIX** | `"haiku"` | lead executor applies diagnosed fix |
| **CODE_REVIEW** | `"sonnet"` (inline) | Sonnet commander reviews inline |
| **DISCOVERY** | `"haiku"` | codebase map (deepseek-v4-flash or MiniMax-M3) |
| **DEEP_RESEARCH** | `"haiku"` | multi-source research |
| **WRITE_TESTS** | `"haiku"` | red phase test authoring |
| **HEAVY** | `"haiku"` | bulk plan-following on cheap tier |
| **MECHANICAL** | `"haiku"` | typo/rename/format |

Full machine-readable contract: `references/spawn-contract.md`. Run
`node maestro.mjs route "<request>"` for the recommended `model:` value, or
`node maestro.mjs route "<request>" --model-only` for a one-token response.
New in v6: `node maestro.mjs policy <suggest|best|ingest|table|reward|clear>` — learning policy (NOT RL) layer for senior moves from drive trajectories.

> ⚠️ **Note trung thực**: Maestro's "policy" system là **experience-based learning (NOT RL)**, không phải formal RL.
> Các cập nhật là behavioral pattern (Reflexion, memory, MAB) — không có gradient update.
> Xem `references/learning.md` giải thích chi tiết cái nào là real RL thật, cái nào không (NOT RL).

## UI Skills Integration

For UI tasks (components, pages, styling, landing pages, redesigns):
- **IMPLEMENT/FIX lanes**: Haiku executor MUST load BOTH skills before coding (order matters):
  1. `design-taste-frontend` (taste-skill) — **foundation**: 1207-line complete design discipline
  2. `frontend-design` — **creative spark**: bold aesthetic vision
- **Hierarchy**: taste-skill provides complete rules (dials, typography, color, layout, motion, pre-flight, AI-tell ban). frontend-design adds the "unforgettable" creative edge.
- **Reference**: `references/ui-design-pipeline.md` for full directive, priority order, conflict resolution
- **PLAN/ARCHITECT_PLAN**: commander consults both skills to plan UI architecture
- **Key**: taste-skill is not "just anti-slop" — it is the most comprehensive frontend skill available. Read its full SKILL.md (1207 lines) before every UI task.

## External Tool Integration (Injection)

Các external tool tích hợp optional — load khi cần, xoá khi không dùng. Maestro không hard dependency.

| Tool | Install | Lane | Trigger | Removal |
|------|---------|------|---------|---------|
| **WarpFix** (CI repair) | GitHub App (CLI Q3 2026) | CI_REPAIR | CI failure | `rm -rf ~/.claude/skills/warpfix` |

Chi tiết: load skill `/warpfix` để xem config, PR flows, agent patterns.

### CI_REPAIR lane (dung WarpFix GitHub App)

WarpFix GitHub App auto-mo PR khi CI fail. Maestro exploit qua `gh` CLI:
- Co PR -> Haiku review diff -> approve/merge hoac bounce
- Khong co PR -> Fallback DISCOVERY -> DEBUG_DIAG -> FIX (manual)
Chi tiet: load skill `/warpfix`.

---

## Experience-Based Learning (v7) — Behavioral (NOT RL)

Day khong phai Reinforcement Learning. Behavioral learning qua structured memory.
Cac ky thuat tuong tu RL trong harness: Q-Learning (policy Q-table, dung de chay) + bandit selection (chay o mode mean, **KHONG phai Thompson Sampling** — `thompsonSample`/`banditDataGate` la dead code trong runtime; `ablation` la 5 stub, `grpo` la reward recorder). Con lai: verbal reflection + memory retrieval.
Xem `references/learning.md`.

### 1. Reflexion — Verbal Self-Correction
On failure, agent writes 1-sentence lesson. On next similar task, inject top 3 most-hit rules.
`node maestro.mjs lessons add|relevant|list`

### 2. Voyager Skill Library (Week 2)
Reusable code templates per lane: `node maestro.mjs skills add|search|list`

### 3. 3-Tier Memory System (Week 2)
Working (turn) -> Episodic (`.omc/memory/episodes/`) -> Semantic (`.omc/memory/semantic/`).
Consolidation every 10 sessions: `node maestro.mjs memory consolidate` (alias → `knowledge distill`)

### 4. MAB Model Selection (Week 3)
Bandit-based tier selection for haiku/sonnet/opus per task type. Note: the runtime uses the **mean**-best arm (`bandit`) — the `thompsonSample`/`banditDataGate` functions are scaffolding, not wired in. Beta(alpha, beta) posterior is a planned upgrade, not shipped.

### 5. RLAIF Judge (Week 3)
VERIFY_BATCH_GATE upgrade: LLM-as-judge qualitative review (0-5 scale).
`>= 3.5 ACCEPT | 2.5-3.5 BOUNCE | < 2.5 ESCALATE`

### 6. SEC Curriculum Learning (Week 4)
Bandit-based task difficulty: easy -> medium -> hard. Agent auto-promotes when pass rate >80% over last 20 tasks. Demotes if pass rate <30% over last 10 tasks. Maximizes learning at p_success=0.5 (Zone of Proximal Development).

### Progression Ladder
L1 Intern (10 tasks) -> L2 Junior (50) -> L3 Mid (200) -> L4 Senior (500) -> L5 Staff (1000) -> L6 Principal (2000)

### Weekly Improvement Loop
`maestro harness run|trend|compare`, `memory consolidate` (= `knowledge distill`), `policy optimize` (= `policy table` coverage), `audit`.

---

## Harness Engineering — Measure Before You Improve

> Deep reference: `references/harness.md` — 6-layer eval, golden datasets, canary deploys, auto-grading.

### Regression Gates (Hard Block)
Completion rate drop >5pp | Cost increase >30% | P95 latency increase >50% | False confidence >2pp | Safety violation >0 — ALL BLOCK.

### Six-Layer Eval: Golden (30+ tasks) -> Trajectory -> Cost/Latency -> Safety -> Ablation -> Continuous.

### Canary Deploy: Shadow (0%) -> Canary (10%) -> Staged (50%) -> Full (100%).

---

---

## WarpFix Exploitation

GitHub App auto-fix, `@warpfix security`, `@warpfix test`, `@warpfix predict-failure`, Dashboard CI Brain for Sonnet. Chi tiet: `/warpfix`.
| API repairs list | Active | `curl https://api.warpfix.org/api/repairs` (with token) |
| CLI (`npx warpfix`) | ⏳ Q3 2026 | `npx warpfix fix-ci` (when shipped) |
| Learning signal (CI -> lesson) | Active | WarpFix CI outcome -> lesson -> policy update

## 11. Completion and Vietnamese Report

Moi flow completion output ket qua bang tieng Viet: cac buoc thuc hien, tai sao chon thu tu do, token tieu thu theo tung model (Sonnet/Haiku/Opus), so vong review, do tu tin, va lesson da ghi. Report duoc luu tai `.omc/maestro/reports/{flowId}-{timestamp}.md`.

Nay giup user hieu qua trinh ra quyet dinh cua AI: Sonnet lap ke hoach, Haiku thuc thi, cac gate dam bao chat luong, lessons tich luy qua thoi gian.

## External Tool Integration (optional)

| Tool | Install | Lane | Trigger |
|------|---------|------|---------|
| WarpFix (CI repair) | GitHub App | CI_REPAIR | CI failure |
| Design skills | Bundled | IMPLEMENT/FIX | UI tasks |
| Thinking frameworks | Bundled | All lanes | `/thinking` |

## 12. References

Maestro content is organized across reference files for progressive disclosure. Read SKILL.md first for architecture and activation, then consult references for detail.

| Topic | File |
|-------|------|
| Lane definitions and flow sequencing | `references/lanes.md` |
| Spawn contract and model dispatch | `references/spawn-contract.md` |
| Memory, learning taxonomy, and RL vs behavioral | `references/learning.md` |
| Harness engineering, eval, and goldens | `references/harness.md` |
| Hook engineering and context management | `references/context.md` |
| UI design pipeline | `references/ui-design-pipeline.md` |
| Thinking frameworks | `references/thinking-frameworks.md` |
| **Opus review-commander prompt** (fair sonnet+maestro vs opus test, full function registry, weakness hunting, RAG hard tasks) | `references/review-commander-prompt.md` |
| **v9.5 fix report** (review report → đã fix: verify-return case/stdin, drive-done evidence gate, step-grade cap + policy, router VI, spawn preflight, knowledge floor, plan new, ghost commands, git force-branch) | `references/review-fix-report-v9.5.md` |
| **Flutter / mobile playbook** (toolchain paths, dart-mcp + mobile-mcp stack, layered E2E, lane wiring, Flutter do-not rules, reproducible setup) | `references/flutter-mobile.md` |
| **ECC integration** (cherry-picked skills/agents/commands routing map, mechanisms, anti-hallucination load rules, provenance) | `references/ecc-integration.md` |
| **team-skills playbook** (git mining → senior-pattern project skills; ECC skill-create superset) | `references/team-skills.md` |
| Threat model | `references/threat-model.md` |

When runtime behavior and documentation disagree, runtime (scripts/maestro.mjs) wins. Documentation mirrors tested behavior. Stale lessons or artifacts never override current user requirements or executable proof.
