> **SUPERSEDED (v9.8, 2026-08-05):** legacy design doc. Live lane→skill mapping lives in `scripts/maestro.mjs` LANES (now ECC: council, blueprint, plan-orchestrate, tdd-workflow, verification-loop, agent-introspection-debugging, team-agent-orchestration, dynamic-workflow-mode, deep-research+research-ops, continuous-learning-v2, ecc-guide). Any `superpowers:*` references below are historical only — do NOT load them; ECC equivalents are installed. See `references/ecc-integration.md` + `references/team-skills.md`.

# OUTPUTS.md — Maestro Skill v8: Target Architecture

> **Read this FIRST after INDEX.md.**
> This defines what the user wants — your job is to read `discovery/`, review current source, and write a PLAN that Haiku can implement with zero hallucination.

---

## Problem Statement

Maestro is currently just an orchestration skill — dispatch agents, lane routing, verify.

**Target**: Transform Maestro into a **control system + tool + harness**. Any LLM (haiku/sonnet/opus) that loads this skill becomes smarter every day through **loop engineering + harness + Reinforcement Learning** making models improve each run.

## Three Breakthrough Pillars

### 1. LOOP ENGINEERING — Agents self-correct, never repeat mistakes
- **Reflexion**: agent fails → writes 1-sentence lesson → injected into prompt next time
- **Typed Tool-Loop Detector**: same tool + same args × 3 = kill the loop
- **2 gates per flow**: PLAN_GATE (plan must specify concrete files + concrete tests) + VERIFY_BATCH_GATE (review before claiming done)
- **Generator-Evaluator**: builder agent must NEVER grade its own code
- **Loop ceilings**: PLAN_GATE max 2 cycles, VERIFY_BATCH_GATE max 3 cycles

### 2. HARNESS — Measure, don't guess
- **Trace Scoring**: every agent run records trace (Minimal/Standard/Detailed) with score
- **Friction → Backlog → Improvement**: repeated problems → backlog item → predicted impact → actual outcome measured
- **Golden Test Sets**: 30+ tasks with expected outcomes, run regression before every deploy
- **Six-Layer Eval**: Goldens → Trajectory → Cost/Latency → Safety → Ablation → Continuous
- **Progression Ladder**: L1 Intern → L2 Junior → L3 Mid-Level → L4 Senior → L5 Staff → L6 Principal

### 3. REINFORCEMENT LEARNING (REAL RL ONLY)
- **MAB Thompson Sampling**: choose model (haiku/sonnet/opus) based on per-task-cluster historical performance. 42-48% cost savings.
- **Q-Learning Router**: choose sub-agent (DISCOVERY/IMPLEMENT/FIX...) based on task embedding + outcome reward. Needs ~500 tasks to converge.
- **SEC Curriculum**: bandit-based task difficulty selection. Auto-promotes agent when pass rate > 80%.

**CRITICAL**: Do NOT call behavioral patterns (Reflexion, memory, skill library) "RL". Only MAB + Q-Learning + SEC are real RL.

---

## Sonnet Commander Architecture — Token-Optimized

**Golden rule**: Sonnet (commander) NEVER implements code. Sonnet only: route, plan, gate, review.

| Model | Role | Token Budget % | Does |
|-------|------|---------------|------|
| **Sonnet** (Commander) | Route + Gate | 20% | Read request → decide lane → write plan → PLAN_GATE → review → VERIFY_BATCH_GATE → lesson write. Output ≤ 500 tokens. |
| **Haiku** (Lead Executor) | Execute | 70% | DISCOVERY, DEEP_RESEARCH, IMPLEMENT, FIX, HEAVY, MECHANICAL, WRITE_TESTS. Read codebase, research, write code. Context never enters commander. |
| **Opus** (Escalation Only) | Hard decisions | 10% | Dispatched only when Sonnet has low confidence. Architecture, risky go/no-go, security audit, data migration. NEVER used for implementation. |

**Target**: Clean flows = 0 Opus requests. Sonnet delegates, Haiku executes, Sonnet reviews.

---

## Auto-Scaffold Harness for New Projects

When user enters a new folder and calls `/maestro`:
1. **Detect stack**: package.json → Node/React. go.mod → Go. Cargo.toml → Rust. requirements.txt → Python.
2. **Generate AGENTS.md**: cross-tool standard, stack-specific commands, architecture conventions detected from source
3. **Generate CLAUDE.md**: < 60 lines, @import AGENTS.md, pointers to .claude/rules/
4. **Generate .claude/rules/**: path-scoped conventions (typescript.md, testing.md, api.md, security.md)
5. **Generate .claude/settings.json**: team-shared permissions + hooks
6. **Generate .warpfix.yaml**: if WarpFix Pro available

---

## Skills Injection Strategy

Maestro should auto-load/inject these skills by context:

### Commander always loads:
| Skill | When | Purpose |
|-------|------|---------|
| `plan-write` | PLAN gate | Write concrete plans with files + tests |
| `edge-case-discovery` | REVIEW gate | Find edge cases before approving |

### Haiku auto-loads by task type:
| Task | Skills to load | Order |
|------|---------------|-------|
| React/Next.js FE | `react-best-practices` → `vercel-react-best-practices` → `react-composition-patterns` | Before IMPLEMENT |
| Go backend | `go-patterns` | Before IMPLEMENT |
| Java/Spring | `java-spring` | Before IMPLEMENT |
| Python/ML | `python-ml` | Before IMPLEMENT |
| Database | `supabase-postgres-best-practices` | Before IMPLEMENT |
| Terraform | `terraform-iac` | Before IMPLEMENT |
| UI/Design | `design-taste-frontend` → `frontend-design` | Before IMPLEMENT (order matters) |
| Mobile | `flutter-api-master` or `react-native-guidelines` | Before IMPLEMENT |
| Research | `deep-search` + `hyper-search` | Before DEEP_RESEARCH |
| Code review | `superpowers-receiving-code-review` | After IMPLEMENT |
| Testing | `superpowers-test-driven-development` or `webapp-testing` | After IMPLEMENT |
| Debug | `superpowers-systematic-debugging` | Before DEBUG_DIAG |

---

## What This Model (GPT-5.6) Must Decide

After reading all `discovery/`, decide:

1. **SKILL.md architecture**: Progressive disclosure structure? Which sections in body (< 500 lines), which in references?
2. **Consolidation plan**: 17 reference files → how many? Merge strategy?
3. **Skills injection**: Which skills should be bundled with Maestro? Which are reference-only?
4. **Loop engineering**: Implement Reflexion → MAB → Q-Learning in what priority order?
5. **Harness scaffold**: Template format for AGENTS.md, CLAUDE.md, .claude/rules/?
6. **RL implementation**: Deploy MAB immediately or need data first? Q-Learning data threshold?
7. **Anti-hallucination**: How to prevent Haiku executor from hallucinating during IMPLEMENT?

---

## Output 3: Vietnamese Teaching + Transparency Report

**Every completed task MUST end with a summary in Vietnamese that teaches the user:**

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

This teaches the user:
- Which steps the AI took and WHY (best practices)
- How the AI evaluates its own work (self-assessment like RL)
- What lessons were learned (Reflexion)
- Token cost breakdown per model tier

The user learns from the AI's decision-making process directly — observing how Sonnet plans, how Haiku executes, how gates enforce quality, and how lessons accumulate.

---

## Expected Output Files (After Model Review + Plan)

| File | Content |
|------|---------|
| `SKILL.md` (rewrite) | < 500 lines, progressive disclosure, skill-creator standards |
| `references/spawn-contract.md` | Keep, already good |
| `references/lanes.md` | Merge + compress |
| `references/harness.md` | Merge 4 harness files |
| `references/learning.md` | Merge experience-learning + rl-policy (corrected labels) |
| `references/context.md` | Merge hooks + request-economy |
| `references/ui-design-pipeline.md` | Keep, already good |
| `references/thinking-frameworks.md` | Keep, already good |
| `templates/AGENTS.md` | Cross-tool standard template |
| `templates/CLAUDE.md` | < 60 line map template |
| `templates/rules/*.md` | Path-scoped convention templates |
| `templates/settings.json` | Team-shared defaults |
| `templates/warpfix.yaml` | WarpFix Pro config |
| `PLAN.md` | Implementation plan for Haiku to execute |

## Files to Delete

- `references/cost-policy.md` → merge into spawn-contract
- `references/craftsmanship.md` → too long, unused
- `references/eval-and-memory.md` → merge into learning.md
- `references/flows.md` → merge into lanes.md
- `references/harness-and-loop-engineering.md` → merge into harness.md
- `references/harness-engineering.md` → merge into harness.md
- `references/harness-integration.md` → merge into harness.md
- `references/harness-principles.md` → merge into harness.md
- `references/hooks-engine.md` → merge into context.md
- `references/ly-tri-truoc-ap-luc.md` → merge into context.md
- `references/request-economy.md` → merge into context.md
- `references/rl-policy.md` → merge into learning.md

---

## Constraints

- **Zero hallucination**: Every claim must cite a source. Every code MUST read file before editing.
- **No fluff**: Every line in SKILL.md must carry value. Delete filler text.
- **Skill-creator standard**: Progressive disclosure 3 levels, < 500 lines SKILL.md body.
- **Correct labels**: Do NOT call behavioral learning "RL". Clearly distinguish real RL vs patterns.
- **Skill source is English. User interaction is Vietnamese.**
