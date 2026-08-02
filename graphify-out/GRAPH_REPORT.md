# Graph Report - maestro  (2026-07-23)

## Corpus Check
- 110 files · ~146,460 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1402 nodes · 1583 edges · 129 communities (87 shown, 42 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 2 edges (avg confidence: 0.65)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- maestro.mjs
- maestro.test.mjs
- Complete `.claude/` Directory Anatomy — From Real GitHub Projects
- Maestro v6 — Sonnet-Main + Opus-Escalation Architecture
- 4. Attack Paths
- Per-Lane Contracts
- The 12 Leverage Points (Low to High)
- Opportunity Cost Thinking
- Reversibility Thinking
- Cost Policy (merged from cost-policy.md)
- PreToolUse.mjs
- Maestro Phase 2 — Project Memory Commands Implementation Plan
- Feedback Loop Analysis
- Maestro Lanes — full reference
- Maestro v3 — Design Spec
- loadState
- Routing Fix Plan — Explicit `model:` Parameter on Every Agent Spawn
- Maestro v5.1 — Superpowers Harness Commander
- Inversion Thinking
- Maestro v5.1 Implementation Plan
- First Principles Reasoning
- Hooks Engine (maestro v8)
- CLAUDE.md — Key Rules
- Task Decomposition (8 tasks)
- Maestro v5.1 — Opus-Main + Subagent-Isolation Architecture
- Pre-Mortem Analysis
- OUTPUTS.md — Maestro Skill v8: Target Architecture
- driveCmd
- parseFlags
- 🔴 Critical Problems
- Maestro Harness Engineering — Agent Eval & Progression System
- Harness
- v4.3.0 (2026-06-29)
- Trace Specification
- Maestro v5.1 Implementation Plan — Opus-Main + Subagent-Isolation Architecture
- Maestro v5.1 Iteration Plan — 8 gaps from 2026-07-04 audit
- Maestro Eval, Memory & Worker Contracts — reference
- Harness Engineering Principles (distilled)
- briefCmd
- Discovery Package — Maestro Skill v8 Architecture Review
- Context Engineering Rules
- Maestro v3 — Release Notes
- Harness Engineering Research — 2026-07-11
- Feature Intake
- Harness Engineering Research — 2026-07-11
- Agentic Loops Research — 2026-07-11
- Read these files in order:
- PLAN.md — Maestro v8 Control System, Harness, and Learning Upgrade
- 10. Template File Content
- Tool Registry
- Repository-Harness Integration Patterns
- Agentic Loops Research — 2026-07-11
- 12. Anti-Hallucination Measures
- 15. Loop/RL Mechanism Implementation Specs
- Architecture
- fetch-thinking-frameworks.mjs
- evalCmd
- storyCmd
- What's new in v4.3
- 7. SKILL.md Rewrite Specification
- Real RL for Multi-Agent Systems — 2026-07-11
- Real RL for Multi-Agent Systems — 2026-07-11
- maestro-feature-review.js
- Project: maestro
- Maestro Spawn Contract (v6)
- PreCompact.mjs
- Thinking Frameworks Catalog (v3)
- UI Design Pipeline — Companion Skills
- autoLesson
- loadTools
- Project: {project-name}
- 5. Reference Consolidation (12 files -> 7)
- 6. Canonical Model and Lane Contract
- 8. Intake, Risk, Context, and Tool Capability
- SessionStart.mjs
- nodeCmd
- LÝ TRÍ TRƯỚC ÁP LỰC TỪ NGƯỜI DÙNG
- maestro — Claude Code
- 13. Vietnamese Teaching Report (Output 3)
- 9. Stack Detection and Harness Bootstrap
- Agent Instructions
- Harness Audit
- Progression Ladder: Agent Seniority Tracking
- artifactCmd
- {project-name} — Claude Code
- maestro-bug-sweep.js
- 13. ECC (Engineering Code Complete) Packaging
- harness.md
- Canary Deployment Pattern
- 5-whys-plus/SKILL.md
- abstraction-ladder/SKILL.md
- analogical-reasoning/SKILL.md
- anchoring/SKILL.md
- availability-heuristic/SKILL.md
- bayesian-updating/SKILL.md
- bottlenecks/SKILL.md
- cognitive-load/SKILL.md
- comparative-advantage/SKILL.md
- conceptual-blending/SKILL.md
- confirmation-bias/SKILL.md
- critical-path/SKILL.md
- deliberate-practice/SKILL.md
- diminishing-returns/SKILL.md
- dunning-kruger/SKILL.md
- flow-state/SKILL.md
- framing-effect/SKILL.md
- fundamental-attribution-error/SKILL.md
- lateral-thinking/SKILL.md
- marginal-thinking/SKILL.md
- mental-models/SKILL.md
- ooda-loop/SKILL.md
- pareto-principle/SKILL.md
- planning-fallacy/SKILL.md
- representativeness/SKILL.md
- root-cause/SKILL.md
- rubber-duck-debugging/SKILL.md
- second-order-thinking/SKILL.md
- sunk-cost-fallacy/SKILL.md
- survivorship-bias/SKILL.md
- systems-thinking/SKILL.md
- working-backwards/SKILL.md
- block-rm.sh
- api.md
- security.md
- testing.md
- typescript.md
- LEARNING_GAMMA
- LEARNING_REWARDS

## God Nodes (most connected - your core abstractions)
1. `parseFlags()` - 28 edges
2. `Maestro Lanes — full reference` - 23 edges
3. `Maestro v6 — Sonnet-Main + Opus-Escalation Architecture` - 21 edges
4. `4. Attack Paths` - 19 edges
5. `driveCmd()` - 17 edges
6. `Per-Lane Contracts` - 17 edges
7. `PLAN.md — Maestro v8 Control System, Harness, and Learning Upgrade` - 16 edges
8. `evaluate()` - 15 edges
9. `routeCmd()` - 15 edges
10. `loadState()` - 15 edges

## Surprising Connections (you probably didn't know these)
- `storyCmd()` --indirect_call--> `status()`  [INFERRED]
  scripts/maestro.mjs → hooks/install.mjs
- `hookCmd()` --calls--> `install()`  [EXTRACTED]
  scripts/maestro-hook.mjs → hooks/install.mjs
- `hookCmd()` --calls--> `uninstall()`  [EXTRACTED]
  scripts/maestro-hook.mjs → hooks/install.mjs
- `hookCmd()` --calls--> `status()`  [EXTRACTED]
  scripts/maestro-hook.mjs → hooks/install.mjs
- `evaluate()` --calls--> `isOverrideAllowed()`  [EXTRACTED]
  hooks/PreToolUse.mjs → hooks/overrides.mjs

## Import Cycles
- None detected.

## Communities (129 total, 42 thin omitted)

### Community 0 - "maestro.mjs"
Cohesion: 0.03
Nodes (53): aliasOf(), ARTIFACT_DIR, BANDIT_FILE, CHAINS, classify(), COMPLEXITY, COMPLEXITY_RULES, CRAFTSMANSHIP_FILE (+45 more)

### Community 1 - "maestro.test.mjs"
Cohesion: 0.07
Nodes (43): getSettingsPath(), hasLifecycleCommand(), HOOK_PATH, install(), lifecycleHookEntry(), maestroHookEntry(), PRECOMPACT_PATH, readSettings() (+35 more)

### Community 2 - "Complete `.claude/` Directory Anatomy — From Real GitHub Projects"
Cohesion: 0.05
Nodes (43): 10. AGENTS.md — Cross-Tool Standard, 11. `.cursor/rules/` — Competitor Pattern (Cursor IDE), 12. Autoload + Auto-Import Mechanics, 1. `.claude/settings.json` + `.claude/settings.local.json`, 2. `.claude/rules/` — Path-Scoped Conventions, 3. `.claude/hooks/` — Lifecycle Automation, 4. `.claude/commands/` — Custom Slash Commands, 5. `.claude/agents/` — Custom Subagent Definitions (+35 more)

### Community 3 - "Maestro v6 — Sonnet-Main + Opus-Escalation Architecture"
Cohesion: 0.05
Nodes (43): 11. Completion and Vietnamese Report, 12. References, 1. Reflexion — Verbal Self-Correction, 1. Scope/Activation, 2. Architecture, 2. Voyager Skill Library (Week 2), 3. 3-Tier Memory System (Week 2), 3. Intake/Risk/Bootstrap (+35 more)

### Community 4 - "4. Attack Paths"
Cohesion: 0.05
Nodes (42): 10. References, 1. Assets, 2. Trust Boundaries, 3. Attacker Profiles, 4.10 Symlink Escape (ATK-10), 4.11 Poisoned Memory / Evidence (ATK-11), 4.12 Stale Evidence / Stale Context (ATK-12), 4.13 Worker Expansion / Agent Sprawl (ATK-13) (+34 more)

### Community 5 - "Per-Lane Contracts"
Cohesion: 0.05
Nodes (38): ARCHITECT_PLAN, Bug, BUGFIX, CODE_REVIEW, DEBUG_DIAG, DEEP_RESEARCH, DEPLOY, DISCOVERY (+30 more)

### Community 6 - "The 12 Leverage Points (Low to High)"
Cohesion: 0.06
Nodes (33): Applying Leverage Points, Common Patterns, Key Questions, Level 10: Stock-and-Flow Structures, Level 11: Buffer Sizes, Level 12: Constants and Parameters (LOWEST LEVERAGE), Level 1: Transcending Paradigms (HIGHEST LEVERAGE), Level 2: Paradigm (Mindset) (+25 more)

### Community 7 - "Opportunity Cost Thinking"
Cohesion: 0.06
Nodes (31): Application Areas, Build vs. Buy, Economic Wisdom, Feature Prioritization, Hiring Decisions, Key Questions, Mental Shortcuts, Opportunity Cost Patterns (+23 more)

### Community 8 - "Reversibility Thinking"
Cohesion: 0.06
Nodes (31): Bezos' Wisdom, Common Reversibility Misclassifications, Decide Immediately (Type 2), Decision Speed Guidance, Full Deliberation, Surface to Owner (Type 1), Hidden Irreversibility, Hidden Reversibility, Key Questions (+23 more)

### Community 9 - "Cost Policy (merged from cost-policy.md)"
Cohesion: 0.06
Nodes (30): Architecture invariants, Budget knobs, Bug flow, Commander self-check, Complexity budgets, Context-rot caveat, Contract (15 supported lanes), Cost Policy (merged from cost-policy.md) (+22 more)

### Community 10 - "PreToolUse.mjs"
Cohesion: 0.12
Nodes (26): getStateDir(), isOverrideAllowed(), recordIntervention(), SCRIPT_DIR, STATE_DIR, ALLOWED_BASH_PATTERNS, allowedWritePath(), ALWAYS_ALLOW_WRITE_PATTERNS (+18 more)

### Community 11 - "Maestro Phase 2 — Project Memory Commands Implementation Plan"
Cohesion: 0.07
Nodes (27): 10. Risk Areas & Mitigations, 11. Order of Implementation (Haiku-Friendly Sequence), 12. Estimated Lines of Code, 1.1 Schema Reconciliation Strategy (facts.json), 1.2 Storage Layout, 1. Architecture Summary, 2. New Constants (insert after line 47, before `normalizeSig`), 3.1 `computeProjectId()` (+19 more)

### Community 12 - "Feedback Loop Analysis"
Cohesion: 0.07
Nodes (27): 1. Reinforcing Loops (Positive Feedback), 2. Balancing Loops (Negative Feedback), 3. Delays, Analyzing a Problematic System, Application Framework, Common System Patterns, Core Concepts, Feedback Loop Analysis (+19 more)

### Community 13 - "Maestro Lanes — full reference"
Cohesion: 0.08
Nodes (23): ARCHITECT_PLAN *(formerly `PLAN`; the only authoring lane Opus runs in its own context)*, BUILD_AUTO *(alias: v5.1 lane `IMPLEMENT`)*, BUILD_PERSIST *(alias: v5.1 lane `IMPLEMENT`)*, CODE_REVIEW *(Sonnet code-owner reviewing IMPLEMENT/FIX diffs vs plan spec)*, DEBUG_DIAG *(formerly `DEBUG`; diagnosis only)*, DEEP_RESEARCH *(formerly `RESEARCH`)*, Default chains (v5.1, from `route`'s suggestedChain), DISCOVERY *(new canonical; alias for v5.0 inline mapping in FEATURE flow)* (+15 more)

### Community 14 - "Maestro v3 — Design Spec"
Cohesion: 0.08
Nodes (23): 10. Open questions for the user, 1. Motivation, 2. Goals & non-goals, 3. Architecture (the 4 layered upgrades), 4. Components, 5. Data flow, 6. Failure modes & how v3 handles them, 7. Testing strategy (+15 more)

### Community 15 - "loadState"
Cohesion: 0.17
Nodes (24): agentModelForOutput(), cascadeCmd(), classifyComplexity(), computeCapabilityHints(), costCmd(), DEEPTHINK_ELIGIBLE_LANES, deepthinkCmd(), emitAgentModel() (+16 more)

### Community 16 - "Routing Fix Plan — Explicit `model:` Parameter on Every Agent Spawn"
Cohesion: 0.09
Nodes (22): 1.1 `references/lanes.md` — no spawn-time model directive, 1.2 `references/cost-policy.md` — no spawn-time model directive, 1.3 `references/request-economy.md` — no model-routing-drift warning, 1.4 `SKILL.md` "Quy tắc VÀNG" Opus section — no spawn checklist, 1.5 `scripts/maestro.mjs` CLI — partial guard exists, but bypassable, 1.6 Cost leak summary, End-to-end (the "would-this-bug-catch" test), Execution order (when the plan is approved) (+14 more)

### Community 17 - "Maestro v5.1 — Superpowers Harness Commander"
Cohesion: 0.09
Nodes (21): 1.1 Quick start (v4.3), 1. Cài đặt, 2. What's not installed (and what to do), 3. Mental model (đọc 30 giây), 4. CLI cheat-sheet, 5. Flows (playbook nhiều node), 6. Cách dùng trong Claude Code, 7. Examples (dễ xài) (+13 more)

### Community 18 - "Inversion Thinking"
Cohesion: 0.09
Nodes (21): Application Patterns, Combining with Pre-Mortem, Common Inversions for Software, For Career/Team Building, For Code Review, For Project Planning, For Technical Design, Inversion Thinking (+13 more)

### Community 19 - "Maestro v5.1 Implementation Plan"
Cohesion: 0.10
Nodes (19): Acceptance Criteria Mapping (design §11 → plan steps), File Structure, Final Regression Test (run after ALL steps), Global Constraints, Maestro v5.1 Implementation Plan, Modified files, Notes for Implementer (subagent Haiku), Out of Scope (per design §14, NOT in this plan) (+11 more)

### Community 20 - "First Principles Reasoning"
Cohesion: 0.10
Nodes (19): Application Examples, Combining with Other Models, Cost Reduction, Feature Development, First Principles Reasoning, Key Questions, Mental Traps to Avoid, Overview (+11 more)

### Community 21 - "Hooks Engine (maestro v8)"
Cohesion: 0.11
Nodes (18): Audit, Bash safety, Companion skill, Context Engineering, Haiku path rules (executor tier), Hooks Engine (maestro v8), Install / uninstall / status, LÝ TRÍ TRƯỚC ÁP LỰC TỪ NGƯỜI DÙNG (+10 more)

### Community 22 - "CLAUDE.md — Key Rules"
Cohesion: 0.11
Nodes (17): Adoption, AGENTS.md — Cross-Tool Standard, Anti-patterns, CLAUDE.md & AGENTS.md — Production Best Practices, CLAUDE.md — Key Rules, Cross-Tool Compatibility, @import mechanics, Loading priority (+9 more)

### Community 23 - "Task Decomposition (8 tasks)"
Cohesion: 0.11
Nodes (17): Execution Handoff, File Structure, Global Constraints, Maestro v3 Implementation Plan, Modified files, New files, Self-review, Task 1: Hook infrastructure — `hooks/PreToolUse.mjs` + overrides (+9 more)

### Community 24 - "Maestro v5.1 — Opus-Main + Subagent-Isolation Architecture"
Cohesion: 0.11
Nodes (17): 10. Cost math (rough estimate), 11. Acceptance criteria, 12. Risk areas, 13. Migration, 14. Out of scope (future versions), 1. Problem, 2. Goal, 3. Non-goals (+9 more)

### Community 25 - "Pre-Mortem Analysis"
Cohesion: 0.11
Nodes (17): Common Failure Categories to Prompt, Execution Tips, Key Questions, Overview, Pre-Mortem Analysis, Pre-Mortem Template, Step 1: Set the Failure Frame, Step 2: Generate Failure Reasons (one prospective-hindsight pass) (+9 more)

### Community 26 - "OUTPUTS.md — Maestro Skill v8: Target Architecture"
Cohesion: 0.12
Nodes (16): 1. LOOP ENGINEERING — Agents self-correct, never repeat mistakes, 2. HARNESS — Measure, don't guess, 3. REINFORCEMENT LEARNING (REAL RL ONLY), Auto-Scaffold Harness for New Projects, Commander always loads:, Constraints, Expected Output Files (After Model Review + Plan), Files to Delete (+8 more)

### Community 27 - "driveCmd"
Cohesion: 0.19
Nodes (17): checkCircuitBreaker(), computeTrajectoryReturns(), driveCmd(), ingestDriveTrajectory(), loadPolicy(), normalizeSig(), parseMaxRounds(), persistBreakerState() (+9 more)

### Community 28 - "parseFlags"
Cohesion: 0.12
Nodes (17): decisionCmd(), deferredCmd(), fanoutCheckCmd(), loadDecisions(), loadDeferred(), loadPatterns(), parseFlags(), patternCmd() (+9 more)

### Community 29 - "🔴 Critical Problems"
Cohesion: 0.12
Nodes (15): 1. SKILL.md quá dài (562 dòng), 2. 17 reference files — chồng chéo nghiêm trọng, 3. Gọi sai tên kỹ thuật, 4. Thiếu điều phối viên project-scaffolding, 5. "Quy tắc VÀNG" section lặp, 6. Thinking Mode Router không dùng đến, 7. UI Skills Integration quá chi tiết cho 1 skill orchestration, 📋 Consolidation Plan (+7 more)

### Community 30 - "Maestro Harness Engineering — Agent Eval & Progression System"
Cohesion: 0.12
Nodes (16): Auto-Grading Agent Outputs, CI/CD for Agent Prompts, Composite Score, Core Concept: What Is Harness Engineering?, Five-Dimension Scoring, Golden Task Format, Maestro Harness Architecture, Maestro Harness Engineering — Agent Eval & Progression System (+8 more)

### Community 31 - "Harness"
Cohesion: 0.13
Nodes (14): Decision Records, Done Definition, Durable Layer, Future Validation Ladder, Growth Rule, Harness, Harness Change Policy, Harness v0 Scope (+6 more)

### Community 32 - "v4.3.0 (2026-06-29)"
Cohesion: 0.14
Nodes (13): Architecture shift — Opus-main + subagent-isolation, Changelog, CLI, Cost discipline, Documentation, Hooks, Self learning, Skill provider swap — superpowers replaces OMC (+5 more)

### Community 33 - "Trace Specification"
Cohesion: 0.14
Nodes (13): Adequate Trace (Standard), Detailed (score: 3), Examples, Field Reference, Friction Capture Protocol, Good Trace (Detailed), Insufficient Trace, Lane Mapping (+5 more)

### Community 34 - "Maestro v5.1 Implementation Plan — Opus-Main + Subagent-Isolation Architecture"
Cohesion: 0.14
Nodes (13): Execution Handoff, Global Constraints, Maestro v5.1 Implementation Plan — Opus-Main + Subagent-Isolation Architecture, Self-Review, Task 1: Update CHANGELOG.md to v5.1, Task 2: Rewrite SKILL.md for v5.1 architecture, Task 3: Update references/lanes.md to v5.1 lane table, Task 4: Update references/cost-policy.md — remove "Sonnet commander", add subagent-context-isolation (+5 more)

### Community 35 - "Maestro v5.1 Iteration Plan — 8 gaps from 2026-07-04 audit"
Cohesion: 0.14
Nodes (13): Acceptance Regression Sweep, Execution Handoff, Global Constraints, Maestro v5.1 Iteration Plan — 8 gaps from 2026-07-04 audit, Self-Review, Task 1 (BLOCKER, axis 3) — Fix Windows path regex bug in `hooks/PreToolUse.mjs`, Task 2 (HIGH, axis 1) — Rewrite `references/flows.md` in v5.1 vocabulary, Task 3 (HIGH, axis 4) — Add v5.1 lanes to `LANE_RECOMMENDS` in `scripts/maestro-thinking.mjs` (+5 more)

### Community 36 - "Maestro Eval, Memory & Worker Contracts — reference"
Cohesion: 0.14
Nodes (13): 1. Worker contracts (`maestro brief`) — anti-hallucination at dispatch, 2. Memory (`maestro lessons` / `maestro facts`) — two stores, two purposes, 2a. Lessons — episodic (failures & rules), 2b. Facts — semantic (durable repo knowledge), 3. Self-eval (`maestro eval`) — harness coverage signals, 3a. `eval stuck --lane L [--window N]` — 3-layer stagnation verdict, 4. Commander reliability (PLAN lane), 5. Learning System Taxonomy — Formal behavioral learning vs Behavioral (+5 more)

### Community 37 - "Harness Engineering Principles (distilled)"
Cohesion: 0.15
Nodes (13): 10. Tailor the harness to the model over time, 11. Loop Engineering, 12. Harness-versus-Loop Distinction, 1. The harness wraps the model — don't rebuild the model loop, 2. Guides (feedforward) and Sensors (feedback), 3. Two classes of control: computational vs inferential, 4. Model tiering is standard practice, not an experiment, 5. Context engineering: additive, minimal, just-in-time (+5 more)

### Community 38 - "briefCmd"
Cohesion: 0.24
Nodes (13): bootstrapCmd(), briefCmd(), computeProjectId(), detectDomains(), detectStack(), factsCmd(), getGitCommit(), loadFacts() (+5 more)

### Community 39 - "Discovery Package — Maestro Skill v8 Architecture Review"
Cohesion: 0.17
Nodes (11): 🔗 Cross-Reference Map, Current Maestro architecture (for reference):, 📊 Current Skill Metrics, Discovery Package — Maestro Skill v8 Architecture Review, 📍 Location, 🗺️ Navigation Map, 🎯 Output Files Expected (after this review completes), repository-harness patterns (8 files, cloned from hoangnb24/repository-harness): (+3 more)

### Community 40 - "Context Engineering Rules"
Cohesion: 0.17
Nodes (11): Additive Behavior, Context Engineering Rules, Context Phases, Implementation Phase, Intake Phase, Planning Phase, Retrieval Triggers, Review Checklist (+3 more)

### Community 41 - "Maestro v3 — Release Notes"
Cohesion: 0.17
Nodes (11): 1. Hard-block hooks for Opus, 2. 40 thinking frameworks (vendored), 3. Auto-init `.claude/`, 4. LÝ TRÍ rule injected into PLAN node, Acknowledgements, Breaking changes, Known limitations, Maestro v3 — Release Notes (+3 more)

### Community 42 - "Harness Engineering Research — 2026-07-11"
Cohesion: 0.18
Nodes (10): Canary & Progressive Delivery, Context Engineering, Feature Intake & Risk, Golden Test Sets, Hallucination Prevention, Harness Engineering Research — 2026-07-11, Repository Harness patterns, Tool Degradation (+2 more)

### Community 43 - "Feature Intake"
Cohesion: 0.18
Nodes (10): Classification, Feature Intake, High-Risk, Input Types, Intake Flow, Lanes, Normal, Output (+2 more)

### Community 44 - "Harness Engineering Research — 2026-07-11"
Cohesion: 0.18
Nodes (10): Canary & Progressive Delivery, Context Engineering, Feature Intake & Risk, Golden Test Sets, Hallucination Prevention, Harness Engineering Research — 2026-07-11, Repository Harness patterns, Tool Degradation (+2 more)

### Community 45 - "Agentic Loops Research — 2026-07-11"
Cohesion: 0.20
Nodes (9): 1. Agentic Loops, 2. Multi-Agent Orchestration, 3. Loop Closure, 4. Verification Gates, 5. Context Window Management, 6. Feedback Loops, 7. Degradation Patterns, 8. Team Coordination (+1 more)

### Community 46 - "Read these files in order:"
Cohesion: 0.20
Nodes (9): Constraints:, Discovery Package Location:, PLAN.md — Implementation Plan for Haiku, Read these files in order:, Step 1: Understand what's needed (3 files, ~5 min), Step 2: Study the research (~30 min), Step 3: Study the reference patterns (~30 min), Step 4: Study the current Maestro source (+1 more)

### Community 47 - "PLAN.md — Maestro v8 Control System, Harness, and Learning Upgrade"
Cohesion: 0.20
Nodes (9): 11.1 Command, 11.2 Implementation (switch/case style matching existing `scripts/maestro.mjs`), 11. Skills Injection Mechanism, 14. Implementation Priority DAG, 1. Objective and Non-Negotiable Decisions, 2. Canonical Ownership and Conflict Resolution, 3. Required Implementation Order, 4. Phase P0 — Baseline, Backups, and Safety (+1 more)

### Community 48 - "10. Template File Content"
Cohesion: 0.20
Nodes (10): 10.1 templates/AGENTS.md, 10.2 templates/CLAUDE.md, 10.3 templates/settings.json, 10.4 templates/rules/typescript.md, 10.5 templates/rules/testing.md, 10.6 templates/rules/security.md, 10.7 templates/warpfix.yaml, 10.8 templates/rules/api.md (react/next only) (+2 more)

### Community 49 - "Tool Registry"
Cohesion: 0.20
Nodes (9): Compiled Harness Commands (Outbound Manifest), Degrade Ladder, Inbound Registry: Check Presence, Inbound Registry: Look Up By Capability, Inbound Registry: Register A Tool, Inspecting The Registry, Recommended Capability Vocabulary, Tool Registry (+1 more)

### Community 50 - "Repository-Harness Integration Patterns"
Cohesion: 0.20
Nodes (10): Durable-State Pattern, Entropy Audit Formula, Friction-to-Backlog Process, Honest Terminology Rule, Intake and Risk Flags, Per-Lane Context Budgets, Repository-Harness Integration Patterns, Story Verification (+2 more)

### Community 51 - "Agentic Loops Research — 2026-07-11"
Cohesion: 0.20
Nodes (9): 1. Agentic Loops, 2. Multi-Agent Orchestration, 3. Loop Closure, 4. Verification Gates, 5. Context Window Management, 6. Feedback Loops, 7. Degradation Patterns, 8. Team Coordination (+1 more)

### Community 52 - "12. Anti-Hallucination Measures"
Cohesion: 0.22
Nodes (9): 12.1 Read-before-edit hook (patch real `hooks/PreToolUse.mjs`), 12.2 Source-grounded generation, 12.3 Plan gate falsification, 12.4 File:line citation requirement, 12.5.1 Commander pack JSON schema, 12.5.2 Measurement, 12.5.3 Enforcement (spawn gate), 12.5 Executor context isolation + Commander Pack (≤500 tokens) — H5 (+1 more)

### Community 53 - "15. Loop/RL Mechanism Implementation Specs"
Cohesion: 0.22
Nodes (9): 15.1 Reflexion — lesson auto-injection, 15.2 MAB Thompson Sampling — model router, 15.3 RLAIF Judge — behavioral evaluator (NOT RL), 15.4 Tool-Loop Detector — circuit breaker, 15.5 Q-Learning Router — tabular RL, 15.6 SEC Curriculum — bandit-based task difficulty, 15.7 GRPO Data Pipeline — collection only (GPU deferred), 15.8 Per-line ablation tests (design + executable stubs) (+1 more)

### Community 54 - "Architecture"
Cohesion: 0.22
Nodes (8): Architecture, Candidate Structure, Command/Query Boundary, Default Layering, Dependency Rule, Discovery Before Shape, Observability Contract, Parse-First Boundary Rule

### Community 55 - "fetch-thinking-frameworks.mjs"
Cohesion: 0.31
Nodes (8): attributionHeader(), fetchOne(), FRAMEWORKS, main(), SCRIPT_DIR, SKILL_ROOT, stubBody(), TARGET_DIR

### Community 56 - "evalCmd"
Cohesion: 0.25
Nodes (9): appendLine(), auditCmd(), buildTuningHints(), computeTrend(), evalCmd(), interventionCmd(), IV_SOURCES, IV_TYPES (+1 more)

### Community 57 - "storyCmd"
Cohesion: 0.28
Nodes (9): gcCmd(), isSafeVerifyCommand(), loadStories(), runShell(), SAFE_VERIFY_PREFIXES, saveStories(), sensorsCmd(), storyCmd() (+1 more)

### Community 58 - "What's new in v4.3"
Cohesion: 0.25
Nodes (7): 1. Đồng bộ tài liệu, 2. Cost discipline (hook hardening), 3. Skill tooling, 4. Self-learning, 5. UX, Maestro v4.3 — Release Notes, What's new in v4.3

### Community 59 - "7. SKILL.md Rewrite Specification"
Cohesion: 0.29
Nodes (7): 7.1 Frontmatter, 7.2 Size target, 7.3 Section targets, 7.4 Move out of SKILL.md, 7.5 Required startup reads, 7.6 SKILL.md rewrite acceptance checklist (M2), 7. SKILL.md Rewrite Specification

### Community 60 - "Real RL for Multi-Agent Systems — 2026-07-11"
Cohesion: 0.29
Nodes (6): Curriculum RL, GRPO insight, Implementable without GPU (do NOW), MAB Thompson Sampling, NOT implementable (need GPU), Real RL for Multi-Agent Systems — 2026-07-11

### Community 61 - "Real RL for Multi-Agent Systems — 2026-07-11"
Cohesion: 0.29
Nodes (6): Curriculum RL, GRPO insight, Implementable without GPU (do NOW), MAB Thompson Sampling, NOT implementable (need GPU), Real RL for Multi-Agent Systems — 2026-07-11

### Community 62 - "maestro-feature-review.js"
Cohesion: 0.29
Nodes (5): contract, DISCOVERY_AREAS, FINDINGS, meta, packs

### Community 63 - "Project: maestro"
Cohesion: 0.33
Nodes (5): Architecture, Commands, Project: maestro, Rules, Stack: node

### Community 64 - "Maestro Spawn Contract (v6)"
Cohesion: 0.33
Nodes (5): Contract (13 v6 lanes), Failure mode this contract prevents, Maestro Spawn Contract (v6), Spawn contract block — paste into every dispatch prompt, Usage

### Community 65 - "PreCompact.mjs"
Cohesion: 0.33
Nodes (3): SCRIPT_DIR, SKILL_ROOT, STATE_DIR

### Community 66 - "Thinking Frameworks Catalog (v3)"
Cohesion: 0.33
Nodes (5): CLI, Full list (40), How to invoke, Lane → recommended framework, Thinking Frameworks Catalog (v3)

### Community 67 - "UI Design Pipeline — Companion Skills"
Cohesion: 0.33
Nodes (5): Executor directive (paste into IMPLEMENT prompts for UI tasks), How they complement, Lane routing, Priority order (load BOTH, apply in this sequence), UI Design Pipeline — Companion Skills

### Community 68 - "autoLesson"
Cohesion: 0.40
Nodes (6): autoLesson(), lessonsCmd(), loadEvidenceTrail(), loadLessons(), saveLessons(), traceCmd()

### Community 69 - "loadTools"
Cohesion: 0.53
Nodes (6): checkTools(), loadTools(), saveTools(), seedTools(), skillPresent(), toolCmd()

### Community 70 - "Project: {project-name}"
Cohesion: 0.33
Nodes (5): Architecture, Commands, Project: {project-name}, Rules, Stack: {stack}

### Community 71 - "5. Reference Consolidation (12 files -> 7)"
Cohesion: 0.40
Nodes (5): 5.1 Current on-disk files (12), 5.2 Merge mapping, 5.3 Consolidation commands, 5.4 Final 7 reference files (definitive list), 5. Reference Consolidation (12 files -> 7)

### Community 72 - "6. Canonical Model and Lane Contract"
Cohesion: 0.40
Nodes (5): 6.1 Architecture invariants, 6.2 Canonical 15-lane table, 6.3 Fixed flow order, 6.4 Spawn examples, 6. Canonical Model and Lane Contract

### Community 73 - "8. Intake, Risk, Context, and Tool Capability"
Cohesion: 0.40
Nodes (5): 8.1 Route output extension, 8.2 Hard-risk flags, 8.3 Retrieval triggers, 8.4 Capability registry, 8. Intake, Risk, Context, and Tool Capability

### Community 74 - "SessionStart.mjs"
Cohesion: 0.40
Nodes (3): SCRIPT_DIR, SKILL_ROOT, SNAP_FILE

### Community 75 - "nodeCmd"
Cohesion: 0.40
Nodes (5): craftsmanshipForNode(), DEEPTHINK_ELIGIBLE_NODES, deepthinkHint(), loadCraftsmanship(), nodeCmd()

### Community 76 - "LÝ TRÍ TRƯỚC ÁP LỰC TỪ NGƯỜI DÙNG"
Cohesion: 0.40
Nodes (4): LÝ TRÍ TRƯỚC ÁP LỰC TỪ NGƯỜI DÙNG, Quy trình xử lý, Self-check (3 câu hỏi bắt buộc trước khi đổi quan điểm), Ví dụ

### Community 77 - "maestro — Claude Code"
Cohesion: 0.50
Nodes (3): Claude-specific, Commands, maestro — Claude Code

### Community 78 - "13. Vietnamese Teaching Report (Output 3)"
Cohesion: 0.50
Nodes (4): 13.1 Format (verbatim from OUTPUTS.md), 13.2 Storage, 13.3 Implementation, 13. Vietnamese Teaching Report (Output 3)

### Community 79 - "9. Stack Detection and Harness Bootstrap"
Cohesion: 0.50
Nodes (4): 9.1 Detection order, 9.2 New subcommand: `harness scaffold` (not `bootstrap` — avoids collision), 9.3 Stack-aware template variables, 9. Stack Detection and Harness Bootstrap

### Community 80 - "Agent Instructions"
Cohesion: 0.50
Nodes (3): Agent Instructions, Harness, Project Skills

### Community 81 - "Harness Audit"
Cohesion: 0.50
Nodes (3): Checks, Harness Audit, Score

### Community 82 - "Progression Ladder: Agent Seniority Tracking"
Cohesion: 0.50
Nodes (4): Agent State File, Gate Matrix, Level Definitions, Progression Ladder: Agent Seniority Tracking

### Community 83 - "artifactCmd"
Cohesion: 0.67
Nodes (4): artifactCmd(), artifactKey(), artifactPath(), safeArtifactSource()

### Community 84 - "{project-name} — Claude Code"
Cohesion: 0.50
Nodes (3): Claude-specific, Commands, {project-name} — Claude Code

### Community 86 - "13. ECC (Engineering Code Complete) Packaging"
Cohesion: 0.67
Nodes (3): 13. ECC (Engineering Code Complete) Packaging, How the principles map to Maestro artifacts, Sources

## Knowledge Gaps
- **923 isolated node(s):** `SCRIPT_DIR`, `SKILL_ROOT`, `STATE_DIR`, `HOOK_DIR`, `SKILL_ROOT` (+918 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **42 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `evaluate()` connect `PreToolUse.mjs` to `maestro.test.mjs`?**
  _High betweenness centrality (0.002) - this node is a cross-community bridge._
- **Why does `PLAN.md — Maestro v8 Control System, Harness, and Learning Upgrade` connect `PLAN.md — Maestro v8 Control System, Harness, and Learning Upgrade` to `5. Reference Consolidation (12 files -> 7)`, `6. Canonical Model and Lane Contract`, `8. Intake, Risk, Context, and Tool Capability`, `13. Vietnamese Teaching Report (Output 3)`, `9. Stack Detection and Harness Bootstrap`, `10. Template File Content`, `12. Anti-Hallucination Measures`, `15. Loop/RL Mechanism Implementation Specs`, `7. SKILL.md Rewrite Specification`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
- **What connects `SCRIPT_DIR`, `SKILL_ROOT`, `STATE_DIR` to the rest of the system?**
  _923 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `maestro.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.02846846846846847 - nodes in this community are weakly interconnected._
- **Should `maestro.test.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.06666666666666667 - nodes in this community are weakly interconnected._
- **Should `Complete `.claude/` Directory Anatomy — From Real GitHub Projects` be split into smaller, more focused modules?**
  _Cohesion score 0.045454545454545456 - nodes in this community are weakly interconnected._
- **Should `Maestro v6 — Sonnet-Main + Opus-Escalation Architecture` be split into smaller, more focused modules?**
  _Cohesion score 0.045454545454545456 - nodes in this community are weakly interconnected._