# Discovery Package — Maestro Skill v8 Architecture Review

> **Read me first.** Every section is a route to the correct file.
> Token budget: read only what your review task needs.

## 📍 Location

```
C:\Users\ADMIN\.claude\skills\maestro\    ← skill root
C:\Users\ADMIN\.claude\skills\maestro\discovery\  ← you are here
C:\Users\ADMIN\.claude\skills\warpfix\   ← WarpFix injection skill
```

## 🗺️ Navigation Map

### Start with these 3 files:
| File | Lines | What |
|------|-------|------|
| `OUTPUTS.md` | 101 | Target architecture, user goals, constraints, expected deliverables |
| `PROBLEMS.md` | 113 | Anti-pattern analysis of current skill (3 critical, 4 medium) |
| `INDEX.md` | 64 | This file — navigation map and file sizes |

### Research results (40+ sources across 5 files):
| File | Lines | Content |
|------|-------|---------|
| `agentic-loops.md` | 57 | Agentic loops, 4 orchestration patterns, loop closure, verification gates, context management, feedback loops, degradation patterns, team coordination |
| `real-rl.md` | 33 | Implementability matrix: MAB (deploy now), GRPO data pipeline (partial), DPO preferences (collect), MARL (GPU needed). What's real RL vs behavioral |
| `harness-patterns.md` | 53 | Repository harness, progressive disclosure, hallucination prevention, feature intake, trace scoring, golden test sets, canary deploys, tool degradation |
| `.claude-structure-complete.md` | 116 | Full `.claude/` directory anatomy: settings.json, rules/, hooks/, commands/, agents/, workflows/, skills/, memory/, .mcp.json, CLAUDE.md, AGENTS.md. All from real GitHub repos |
| `claude-agents-patterns.md` | 136 | CLAUDE.md best practices (<200 line rule, @import mechanics, loading order), AGENTS.md cross-tool standard (60K repos, 24+ tools), Cursor/Copilot comparison |

### repository-harness patterns (8 files, cloned from hoangnb24/repository-harness):
| File | Lines | Content |
|------|-------|---------|
| `repo-harness-HARNESS.md` | 393 | Human-agent collaboration model, task loop, growth rule, durable layer |
| `repo-harness-FEATURE_INTAKE.md` | 150 | Input types (6), risk checklist (10 flags), 3 lanes, hard gates |
| `repo-harness-CONTEXT_RULES.md` | 136 | Per-lane per-phase Must/Should/Skip reading lists + token budgets |
| `repo-harness-ARCHITECTURE.md` | 133 | Layering, parse-first boundary, dependency rules |
| `repo-harness-TOOL_REGISTRY.md` | 195 | Capability-based registry, degrade ladder, kind detection, validation rules |
| `repo-harness-TRACE_SPEC.md` | 204 | Minimal/Standard/Detailed tiers, friction capture, scoring |
| `repo-harness-HARNESS_AUDIT.md` | 38 | Entropy score, drift categories, scoring formula |
| `repo-harness-AGENTS.md` | 27 | Agent entrypoint with harness links |

### Current Maestro architecture (for reference):
| File | Lines | Content |
|------|-------|---------|
| `lanes.md` | 211 | All 13 lane definitions with detailed behavior |
| `spawn-contract.md` | 59 | Model routing: lane → `model:` mapping |

## 🔗 Cross-Reference Map

| Topic | Primary file | Also in |
|-------|-------------|---------|
| Feature intake + risk | `repo-harness-FEATURE_INTAKE.md` | `harness-patterns.md` §4 |
| Context engineering | `repo-harness-CONTEXT_RULES.md` | `.claude-structure-complete.md` §2 |
| Tool registry + degrade | `repo-harness-TOOL_REGISTRY.md` | `.claude-structure-complete.md` §3 |
| Trace + evidence | `repo-harness-TRACE_SPEC.md` | `harness-patterns.md` §5 |
| Real RL techniques | `real-rl.md` | `harness-patterns.md` (§7 curriculum) |
| Agentic loops | `agentic-loops.md` | `harness-patterns.md` |
| CLAUDE.md optimization | `claude-agents-patterns.md` | — |
| .claude/ directory | `.claude-structure-complete.md` | — |
| Harness audit | `repo-harness-HARNESS_AUDIT.md` | — |

## 📊 Current Skill Metrics

| File | Lines | Status |
|------|-------|--------|
| `../SKILL.md` | 562 | 🔴 Too long (skill-creator recommends <500) |
| `../references/` | 17 files, 2700 lines | 🔴 Too many files, overlap |
| `../scripts/maestro.mjs` | 280K | 🟡 Main code |
| `../hooks/` | 5 files | 🟢 OK |
| `../workflows/` | 2 files | 🟢 OK |

## 📋 Required Work

1. **Rewrite SKILL.md** — < 500 lines per skill-creator standard. Progressive disclosure.
2. **Consolidate references** — 17 files → 5-6 essential files
3. **Add AGENTS.md + CLAUDE.md scaffold** — auto-generate when entering new project
4. **Add `.claude/rules/` template** — path-scoped rules
5. **Add `.claude/settings.json` template** — team-shared defaults
6. **Fix RL labeling** — do NOT call behavioral learning "RL"
7. **Remove fluff** — delete overlapping reference files
8. **Add Output 3** — Vietnamese teaching report after each task

## 🎯 Output Files Expected (after this review completes)

| File | Content |
|------|---------|
| `PLAN.md` | Implementation plan for Haiku (zero hallucination) |
| `../SKILL.md` (rewritten) | < 500 lines, progressive disclosure |
| `references/harness.md` | Consolidated harness reference |
| `references/learning.md` | Consolidated learning reference (correct labels) |
| `references/context.md` | Consolidated context engineering reference |
| `templates/` | AGENTS.md, CLAUDE.md, rules/, settings.json, warpfix.yaml |
