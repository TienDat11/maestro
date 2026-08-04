# Changelog

## v9.8 (2026-08-05) — Full ECC adoption: superpowers & OMC replaced, team-skills git mining

### superpowers / OMC → ECC (affaan-m/ECC) — complete replacement
- Every `LANES[*].skill` field in `scripts/maestro.mjs` now maps to ECC skills:
  `council` (INTERVIEW), `blueprint` (+`plan-orchestrate`) (PLAN/ARCHITECT_PLAN/GOAL/BUILD_AUTO),
  `deep-research`+`research-ops` (RESEARCH/DEEP_RESEARCH), `team-agent-orchestration` (BUILD),
  `dynamic-workflow-mode` (HEAVY/IMPLEMENT), `tdd-workflow` (BUILD_PERSIST/QA/FIX/WRITE_TESTS),
  `verification-loop` (VERIFY/RELEASE/PLAN_GATE/VERIFY_BATCH_GATE), `agent-introspection-debugging`
  (DEBUG/DEBUG_DIAG), `continuous-learning-v2` (LESSON_WRITE), CODE_REVIEW → ECC commands
  `/code-review`+`/review-pr` (Flutter: `flutter-dart-code-review`).
- `SKILL_CATALOG.CROSS` swapped to 10 ECC workflow skills (blueprint, plan-orchestrate, council,
  tdd-workflow, agent-introspection-debugging, verification-loop, team-agent-orchestration,
  dynamic-workflow-mode, skill-scout, strategic-compact).
- Plan-lane `dispatchPromptForLane` MANDATORY block now loads `blueprint/SKILL.md` +
  `plan-orchestrate/SKILL.md` (was superpowers/writing-plans + mattpocock branding dropped;
  plan-adherence RULES kept).
- `skill` audit subcommand now checks the 12 ECC core workflow skills (was OMC skill set).
- 13 superpowers-*/omc-* skill dirs moved to `~/.claude/skills/.deprecated-20260805/` (reversible).
- `discovery/*.md` legacy design docs got SUPERSEDED banners.

### New ECC assets installed (16 skills + 29 commands)
- Skills: council, blueprint, plan-orchestrate, plan-canvas, dynamic-workflow-mode,
  team-agent-orchestration, agent-introspection-debugging, deep-research, ecc-guide,
  continuous-learning-v2, skill-scout, unified-memory, strategic-compact, dmux-workflows,
  inherit-legacy-style, research-ops.
- Commands: skill-create, skill-health, evolve, learn, plan-canvas, update-codemaps, instinct-*,
  code-review, pr, project-init, orch-* (6), multi-* (5), prp-* (4), flutter-build, flutter-review.
- Files-only; NO ECC hooks installed (maestro hooks remain the only global hooks).

### team-skills — git-history mining → project-level senior-pattern skills
- `node maestro.mjs team-skills mine --repo <path> [--commits 200] [--json]` — deterministic
  mining: per-author stats, `seniorScore = 45·norm(commits) + 35·norm(distinctFiles) +
  20·norm(mergesAuthored)`, commit conventions, co-change pairs, hot files, PR/merge style guess.
  Emits `{ok, reportPath, briefPath, report}`; artifacts in `<STATE_DIR>/team-skills/`.
- `team-skills validate --file <SKILL.md>` — guardrail gate (slug name, "Use when" description);
  `team-skills list` — existing reports.
- `commands/team-skills.md` (`/maestro:team-skills`) + `references/team-skills.md` (playbook).
- Brief directs a subagent to author `<repo>/.claude/skills/<slug>-senior-patterns/SKILL.md`
  under ECC `/skill-create` guardrails, grounded in senior diffs + `inherit-legacy-style`.
- Tests: `scripts/team-skills.test.mjs` 13/13 (incl. temp-repo integration test).

### Verification
- maestro 128/128 tests pass; team-skills 13/13; `doctor` MAESTRO READY; routes ECC-correct.
- Independent supervisor review: PASS_WITH_FIXES — 6 findings fixed (skill-subcommand ECC audit,
  discovery banners, docs-vs-CLI contract, skill-scout type, legacy residual cleanup).
- E2E: `team-skills mine` on maestro repo (60 commits) live-verified.

## v9.7 (2026-08-05) — Flutter/mobile + MLOps + AI/NLP focus, ECC integration, one-command packaging

### Domain focus
- Operator focus narrowed to 3 domains: **mobile Flutter**, **MLOps**, **AI/NLP**.
- `SKILL_CATALOG.MOBILE` reordered Flutter-first; new router entrypoint `flutter-dev-pro`
  (top-5 auto-load cap now serves flutter-apply-architecture / flutter-api-master /
  flutter-testing-pro / flutter-add-integration-test instead of react-native-guidelines).
- New first-class **ML domain** in `DOMAIN_RULES` + `SKILL_CATALOG` (mlops/nlp/llm/pytorch/
  embeddings/rag/... regex) with `mlops-toolkit` + `ai-nlp-toolkit` + `python-ml` lead skills.
- `skills inject` stack table: flutter row expanded; mlops/nlp rows added.

### Flutter/mobile wiring (references/flutter-mobile.md)
- Flutter SDK upgraded 3.22.3 → 3.44.8 (Dart 3.12.2); AVD `Pixel_API35` created + tuned
  (4GB RAM / 4 cores / 8GB disk).
- MCP stack wired global: official **dart-mcp-server** (bundled Dart, FLUTTER_SDK pinned —
  live-verified 13 baseline tools; run_tests/launch_app are CLI territory), **mobile-mcp**
  (@mobilenext/mobile-mcp v1.0.0, 23 ADB tools, ANDROID_HOME parameterized), Context7 +
  DeepWiki promoted from project scope, aibox/playwright retained.
- Official **dart-flutter@dart-flutter** plugin installed (flutter/agent-plugins marketplace:
  12 dart-* + 10 flutter-* official skills + opt-in Stop hooks).
- Layered E2E strategy: widget test → integration_test on emulator → mobile-mcp screenshot +
  aibox analyze_image (VISION_VERIFY lane). ONE primary screenshot channel rule.

### ECC integration (references/ecc-integration.md)
- affaan-m/ECC (67 agents / 281 skills / 94 commands) curated by deep-selection workflow:
  40 skills + 18 agents + 21 commands copied (0 collisions), **files-only, NO ECC hooks**
  (maestro/OMC hooks remain the only global hooks — double-fire prevention).
- Mechanisms copied reference-only to ~/.claude/ecc-mechanisms/ (plan-canvas, gateguard,
  session-memory-lifecycle, mcp-health-check, cost-tracker, project-stack-mappings).
- Anti-hallucination load rule documented: trigger-matched loading only (ai-agent-book).

### Packaging — one-command environment reproduction
- `package.json` + `bin/install.mjs` → `npx -y github:TienDat11/maestro`.
- `scripts/setup.mjs`: idempotent additive merge (settings.json env+hooks, ~/.claude.json
  mcpServers), Flutter/Android SDK autodiscovery, AVD creation, official plugin install,
  secrets-only prompts (AIBOX_API_KEY required; HF/W&B/gateway optional).
- `scripts/setup-verify.mjs`: pass/fail gate (hooks, MCPs, dart-mcp handshake, AVD, doctor).
  Reference machine: **14 passed, 0 failed**.
- Claude Code plugin metadata (`.claude-plugin/plugin.json` + `marketplace.json`) and
  `/maestro:setup` command (`commands/setup.md`).

### Tests
- 128/128 green; `setup-verify` 14/0; doctor MAESTRO READY.

## v5.1.0 (2026-07-04)

### Architecture shift — Opus-main + subagent-isolation
- Opus is now the main-session commander (not a subagent). Two Opus gates per flow: PLAN_GATE (after ARCHITECT_PLAN), VERIFY_BATCH_GATE (after CODE_REVIEW + sensors).
- Sonnet moves from "verifier only" to "code owner" — writes IMPLEMENT/FIX code and runs CODE_REVIEW.
- Haiku is the cheapest exec/research/web-search worker (DISCOVERY, DEEP_RESEARCH, HEAVY, MECHANICAL, WRITE_TESTS).
- Subagent final answer hard cap: 500 tokens + structured pack (STATUS / LANE / ARTIFACTS / EVIDENCE / NEXT).

### Skill provider swap — superpowers replaces OMC
- All OMC skill references (`/oh-my-claudecode:ralplan`, `/oh-my-claudecode:debug`, `/oh-my-claudecode:verify`, etc.) replaced with the superpowers equivalent (`superpowers:writing-plans`, `superpowers:systematic-debugging`, `superpowers:verification-before-completion`, etc.) — the result of a benchmark comparing `oh-my-claudecode:ralplan` vs `superpowers:writing-plans` showed superpowers is the better skill provider for `/maestro`.
- OMC-only tiers (ralplan/ralph/autopilot/team/ultraqa/ultrawork/ultragoal/deep-dive/deep-interview/deepinit/ccg) removed; their behavior covered through brainstorming / writing-plans / test-driven-development / subagent-driven-development / verification-before-completion.
- "OMC Harness" → "Superpowers Harness"; `omc skill install/list` → `superpowers skill install/list`.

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

## v4.3.0 (2026-06-29)

### Đồng bộ tài liệu
- Chốt version duy nhất v4.3.0 trên toàn bộ file (README.md banner, SKILL.md head, hooks/install.mjs status)
- Tái cấu trúc "What's new" section: loại bỏ "v3 release notes" cũ
- Thêm "What's not installed" section vào README.md (hook, skill OMC, thinking frameworks, init)

### Cost discipline
- hooks/PreToolUse.mjs: matcher chuẩn hóa model=opus*, Bash whitelist mở rộng (cd,pwd,head,tail,wc,stat)
- hooks/overrides.mjs: override allowlist siết chặt, chỉ cho node maestro.mjs
- Thêm chặn backtick và backslash continuation

### Skill tooling
- Thêm maestro skill check/install/fallbacks subcommands
- Thêm maestro doctor [--fix] subcommand
- Thêm maestro workflow run bridge

### Self learning
- DEBUG→FIX handoff contract chuẩn: DEBUG returns {rootCause, evidence[], fixLocation, rejectedHypotheses[]}
- auto-lesson: sensors FAIL tự sinh lesson entry
- maestro audit --grade trả A/B/C

### UX
- maestro drive status in nextAction cụ thể
- SessionStart.mjs in nextAction luôn
- sensors --json, sensors --detect-only
- Story verifyCommand mở rộng: bun/deno/swift/mix/dotnet test
