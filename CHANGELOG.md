# Changelog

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
