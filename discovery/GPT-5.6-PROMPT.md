You are reviewing a Claude Code skill called "maestro" — a multi-agent orchestration system. Your job: study the discovery package, review the current source, and produce a PLAN.md that is so precise a Haiku-level model can implement it with zero hallucination.

## Read these files in order:

### Step 1: Understand what's needed (3 files, ~5 min)
Read `discovery/INDEX.md` first — it maps all files.
Read `discovery/OUTPUTS.md` — the user's goals and constraints.
Read `discovery/PROBLEMS.md` — anti-pattern analysis of the current skill.

### Step 2: Study the research (~30 min)
Read these 5 research files:
- `discovery/agentic-loops.md` — modern agentic loop patterns, orchestration, verification, context management
- `discovery/real-rl.md` — what's real RL vs behavioral (MAB, Q-Learning, GRPO, curriculum)
- `discovery/harness-patterns.md` — harness engineering, context engineering, hallucination prevention, trace
- `discovery/.claude-structure-complete.md` — full anatomy of .claude/ directory from real GitHub projects
- `discovery/claude-agents-patterns.md` — CLAUDE.md / AGENTS.md production best practices

### Step 3: Study the reference patterns (~30 min)
Read all `discovery/repo-harness-*.md` files (8 files) — these are from hoangnb24/repository-harness, the gold standard for agent-ready repo structure:
- HARNESS.md, FEATURE_INTAKE.md, ARCHITECTURE.md, CONTEXT_RULES.md, TOOL_REGISTRY.md, TRACE_SPEC.md, HARNESS_AUDIT.md, AGENTS.md

### Step 4: Study the current Maestro source
Read the current skill at `../SKILL.md` (562 lines). This is what needs to be rewritten.
Read `discovery/lanes.md` and `discovery/spawn-contract.md` for the current architecture.
Review all 17 reference files in `../references/`. Identify overlap and consolidation targets.

## What you must produce:

### PLAN.md — Implementation Plan for Haiku

A plan so precise that a Haiku-level model can implement it step-by-step with zero hallucination. The plan must include:

1. **SKILL.md rewrite spec**: Exact sections, exact word count target per section. What stays in body (< 500 lines), what moves to references. YAML frontmatter content.

2. **Reference consolidation**: Exact mapping — which files get merged into which. "Delete X, merge its content into Y, keep Z as-is."

3. **New file creation**: Exact content templates for AGENTS.md, CLAUDE.md, .claude/rules/*.md, .claude/settings.json, .warpfix.yaml. Each template must be stack-aware (auto-detect React/Go/Python/Rust).

4. **Loop engineering implementation order**: Reflexion (P1, week 1) → MAB Thompson Sampling (P1) → RLAIF Judge (P2, week 2) → Tool-Loop Detector (P2) → Q-Learning Router (P3, data-dependent) → SEC Curriculum (P3) → GRPO data pipeline (P4, GPU-needed). For each: exact code changes, what data to collect, what CLI commands to add.

5. **Skills injection mechanism**: How Maestro auto-loads stack-specific skills. The injection table from OUTPUTS.md. Implementation: `node maestro.mjs skills inject --lane IMPLEMENT --stack react` → returns list of skill paths to load.

6. **Harness scaffold**: `node maestro.mjs bootstrap --stack react` must generate AGENTS.md + CLAUDE.md + .claude/rules/ + .claude/settings.json. Provide exact file content templates for each stack.

7. **Anti-hallucination measures**: Read-before-edit hook pattern. File:line citation requirement. Source-grounded generation. Per-line system-prompt ablation for detecting regression.

8. **Output 3 — Teaching Report**: Every task completion must output a Vietnamese teaching summary showing: steps taken, why each step was chosen (best practices), what was learned (lesson recorded), token breakdown per model tier, review rounds, confidence level.

9. **Token optimization**: Sonnet commander context ≤ 500 tokens output. Haiku executor handles 70% of work. Opus only for hard decisions (architecture, security, risky go/no-go). Clean flow = 0 Opus requests.

10. **Implementation priority order**: What to implement first (week 1), second (week 2), third (week 3+). Mark dependencies clearly.

## Constraints:

- Write the plan in English. Code identifiers stay as-is.
- Every section of the plan must reference a specific source file from discovery/ that justifies the decision.
- No abstract recommendations — exact file paths, exact commands, exact data structures.
- The plan must be implementable by Haiku — no ambiguous steps, no "consider whether", no "maybe if".
- Delete instructions must be explicit: "rm references/cost-policy.md" not "consider removing cost-policy.md".
- Label techniques correctly: Reflexion = behavioral pattern (NOT RL). MAB Thompson Sampling = real RL.
- The Vietnamese teaching output format must be preserved exactly as specified in OUTPUTS.md Output 3.

## Discovery Package Location:

All files are at: `C:\Users\ADMIN\.claude\skills\maestro\discovery\`
Current maestro source: `C:\Users\ADMIN\.claude\skills\maestro\`

Start by reading `discovery/INDEX.md` for the full navigation map.
