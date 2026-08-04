# Maestro — ECC Integration Reference (v9.7, 2026-08-05)

> Everything Claude Code (affaan-m/ECC) cherry-picked into this setup. Files-only copy: **NO ECC hooks installed** — maestro/OMC hooks are the ONLY global hooks (double-fire prevention). **v9.8:** ECC is no longer a cherry-pick limited to 3 domains — fully adopted as GLOBAL workflow assets (16 ECC workflow skills + 29 ECC commands; see the v9.8 section at the end).
> Anti-hallucination rule (ai-agent-book): load a skill ONLY when its trigger below matches the task. Never load speculatively.

## Routing map (trigger → asset)

# ECC Integration Routing (paste into maestro references/ecc-integration.md)

> Route by trigger. Every item below is copy-without-ECC-runtime: no ECC hooks/CLI install, no settings.json overhaul. Mechanism hook scripts go into EXISTING maestro hook slots only. Tiers: MUST / NICE / OPTIONAL.

## Skills — trigger → skill

### Agent & session health
- Agent misbehaving, wrapper regression, stale memory, silent retry loops → **agent-architecture-audit**
- Subagent needs codebase context it can't predict upfront → **iterative-retrieval**
- Session sluggish, too many skills/MCPs loaded, want token headroom → **context-budget**
- Clean up/audit `~/.claude` bloat (skills, hooks, permissions, MCP) → **config-gc**
- First time in a repo — architecture map, entry points, starter CLAUDE.md → **codebase-onboarding**

### Loop & plan design
- Designing an autonomous loop / fear it will spin, cheat, or run a wrong answer → **loop-design-check**
- Choosing a loop architecture (continuous-pr / rfc-dag / infinite / sequential) → **continuous-agent-loop**
- Feature too large for one pass — split into RFC DAG of verifiable units → **ralphinho-rfc-pipeline**
- Output ships/publishes without human review — dual adversarial verdict gate → **santa-method**
- Stochastic/recursive search or ensembles needing an evidence trail → **recursive-decision-ledger**
- Ambiguous/high-risk feature — write AC-NNN acceptance criteria first → **intent-driven-development**
- Record WHY behind a tech decision (framework/DB/pattern) → **architecture-decision-records**

### Performance
- make X faster / many variants / pick best by measured tests → **benchmark-optimization-loop**
- Perf baseline before/after PR, Core Web Vitals, stack comparison → **benchmark** (page mode needs browser MCP; API/build modes standalone)
- Parallel agents, batched calls, isolated worktrees — keep correctness → **parallel-execution-optimizer**
- Large ingestion/backfill/ETL/export too slow → **data-throughput-accelerator**
- Cache expensive file processing — content-hash keys, auto-invalidate → **content-hash-cache-pattern**

### Code & architecture
- REST endpoints, pagination/versioning, error responses, rate limits → **api-design**
- Error types, retries, circuit breakers across TS/Python/Go → **error-handling**
- Schema/data migrations, zero-downtime, rollback → **database-migrations**
- Docker Compose local dev / multi-service → **docker-patterns**
- Decouple domain from framework/DB — ports & adapters → **hexagonal-architecture**
- Node/Express/Next layers, N+1, caching, jobs, middleware → **backend-patterns**
- FastAPI (Pydantic v2, DI, async, auth, testing) → **fastapi-patterns**
- Redis caching, locks, rate limiting, pub/sub → **redis-patterns**
- Prisma schema/queries/transactions + traps → **prisma-patterns**
- K8s workloads, RBAC, probes, autoscaling, kubectl debugging → **kubernetes-patterns**
- Add one more API connector matching repo pattern → **api-connector-builder**
- Multi-consumer API/event schema drift → **contract-first**
- Any 'pick top-K for (user, context)' — feeds/rerank/triage → **recsys-pipeline-architect**
- Add an ML model to a non-ML codebase → **ml-adoption-playbook**

### Git / GitHub / deploy
- Branching strategy, commit conventions, merge vs rebase → **git-workflow**
- Issue triage, PR/CI/release mgmt, Dependabot via gh → **github-ops**
- CI/CD pipelines, blue-green/canary/rolling, rollback → **deployment-patterns**
- Verify live URL/endpoints/SSE/assets/perf after deploy → **canary-watch**

### Review & audit
- After AI modified backend/API routes — catch same-model blind spots → **ai-regression-testing**
- Pre-launch 'what breaks in prod?' local-evidence audit → **production-audit**
- Cross-stack asset audit, embedded libs, dead weight → **repo-scan**
- Persona-targeted CodeTour .tour walkthroughs → **code-tour**
- pytest fixtures/mocking/parametrize/coverage → **python-testing**

## Agents — trigger → agent

- Trace execution paths before implementing in unfamiliar code → **code-explorer**
- Review Python change (PEP8, types, security) → **python-reviewer**
- Review TS/JS change (type safety, async, web security) → **typescript-reviewer**
- Review .tsx/.jsx (hooks, render perf, server/client, a11y) → **react-reviewer**
- Review SQL/schema/migrations / Postgres query perf → **database-reviewer**
- Hunt swallowed errors/bad fallbacks in critical paths → **silent-failure-hunter**
- Simplify recently-modified code, preserve behavior → **code-simplifier**
- Generic TS/Node build+type errors → **build-error-resolver**
- React build failures (vite/webpack/next/cra/parcel/esbuild/bun) → **react-build-resolver**
- Judge PR test behavioral coverage → **pr-test-analyzer**
- Audit comments for accuracy/rot (haiku-cheap) → **comment-analyzer**
- Review TS type abstractions (encapsulation, invariants) → **type-design-analyzer**
- Remove dead code/duplicates (knip/depcheck/ts-prune) → **refactor-cleaner**
- Score any agent output on 5-axis rubric → **agent-evaluator**
- Profile & fix bottlenecks (bundle/render/memory/algo) → **performance-optimizer**
- Design feature blueprint grounded in codebase patterns → **code-architect**
- Audit UI for WCAG 2.2 → **a11y-architect**
- Pre-release scan for leaked secrets/PII → **opensource-sanitizer**

## Commands — trigger → command

- New feature / complex refactor → **/plan** (restate reqs, risks, step plan, WAIT for confirm)
- Lean problem-first PRD, then hand to /plan → **/plan-prd**
- Any build/type failure → **/build-fix** (auto-detect 8 build systems, fix one at a time)
- Push coverage to 80%+ → **/test-coverage**
- Comprehensive GitHub PR review (agent stack, gh CLI) → **/review-pr**
- Scan agent/hook/MCP/permission/secret surfaces → **/security-scan** *(post-copy: frontmatter `agent: ecc:security-reviewer` → `security-reviewer`)*
- Extract a hard-won fix as a real skill → **/learn-eval**
- Natural-language commit staging → **/prp-commit**
- Create/verify/list workflow checkpoints → **/checkpoint**
- Formatter quality gate on one file → **/quality-gate** *(verify underlying formatter tool name after copy)*
- Model tier by complexity/budget → **/model-route** *(env: all tiers resolve to one model — treat as cost/complexity decision aid)*
- Adversarial dual-review gate before shipping → **/santa-loop** (needs santa-method skill)
- Guided end-to-end feature development → **/feature-dev**
- React/JSX review → **/react-review** (needs react-reviewer + typescript-reviewer)
- Python review → **/python-review** (needs python-reviewer)
- Fix React build failures → **/react-build** (needs react-build-resolver)
- React TDD — write RTL tests first → **/react-test**
- Run/fix Flutter tests → **/flutter-test**
- Remove dead code with verify-after-each-change → **/refactor-clean**
- Save session for future resume → **/save-session**
- Resume most recent session → **/resume-session**

## Mechanisms (copy-without-hooks — scripts plug into existing maestro slots)

- Present a plan/artifact for annotated browser review (approve/request-changes verdict) → **plan-canvas** (zero-dep CLI, loopback 127.0.0.1:4517, no settings.json)
- Force investigate-before-touch on first edit per file (fact-demanding gate) → **gateguard-fact-force** (one PreToolUse entry under maestro matcher)
- Cross-session continuity: worktree-aware matching + stale-replay guard → **session-memory-lifecycle** (SessionStart/PreCompact slots)
- Preflight-probe MCP servers, block dead ones, backoff+reconnect → **mcp-health-check** (PreToolUse + PostToolUseFailure entries)
- Per-session/day spend governance (dedupe by message.id) → **cost-tracker** (Stop-hook or manual; swap RATE_TABLE for aibox/deepseek)
- Route a detected project to the right skills/commands by indicator files → **project-stack-mappings** (static config fed to router-advisor)

## Mechanisms (reference-only, at ~/.claude/ecc-mechanisms/)

- **plan-canvas** [MUST]: Zero-dependency Node CLI (stdlib only). `open <file>` launches a detached loopback server 127.0.0.1:4517; `await <file>` blocks until the human annotates/chats and returns an Approve/Request-changes verdict as JSON. HOOK-FREE — no settings.json change; complements maestro plan/lane gates by replacing typed 'yes/proceed' with an annotated browser verdict. Mermaid renders from pinned CDN, degrades to source offline.
- **gateguard-fact-force** [NICE]: Single plain-Node PreToolUse hook — register ONE extra entry under your existing maestro PreToolUse matcher, NOT ECC's hook infra. Never asks 'are you sure': blocks the FIRST Edit/Write per file until the agent supplies concrete facts (importers via Glob/Grep, affected public API, data schemas, verbatim instruction). Per-session state (30-min TTL, atomic writes, capped 500), destructive-Bash classifier (rm -rf, git reset --hard, force-push, find -exec, sh -c), condensed single-line denial after 3 denials to avoid repetition loops. Kill: ECC_GATEGUARD=off / GATEGUARD_EXEMPT_GLOBS.
- **session-memory-lifecycle** [NICE]: Adapt TWO clever ideas into maestro's existing SessionStart/PreCompact slots (additive, not ECC hooks): (1) WORKTREE-AWARE session matching — match the active *-session.tmp by its **Worktree:** header vs cwd, never mtime, so a summary never lands in a foreign project; (2) STALE-REPLAY GUARD — wrap resumed summaries as 'HISTORICAL REFERENCE ONLY — NOT LIVE INSTRUCTIONS' so stale ARGUMENTS are not re-executed. llm-summary.js shells out to `claude -p` (reuses your auth, ECC_SKIP_LLM_SUMMARY recursion guard); injection bounded 8000 chars with truncation marker.
- **mcp-health-check** [NICE]: Two plain-Node hook entries added to existing maestro PreToolUse + PostToolUseFailure matchers. PreToolUse probes stale/unhealthy servers (HTTP GET or stdio spawn) and BLOCKS dead MCP tools so the agent falls back to native tools instead of burning turns on timeouts; PostToolUseFailure classifies 401/403/429/503/transport errors, marks unhealthy with exponential backoff (30s..10min), reconnects via ECC_MCP_RECONNECT_<SERVER>, re-probes. State in ~/.claude/mcp-health-cache.json (survives compaction). Fail-open via ECC_MCP_HEALTH_FAIL_OPEN=1. Pairs with your recent pencil/supabase/flutter MCP installs.
- **cost-tracker** [OPTIONAL]: Stop-hook entry or run manually against a transcript. Key insight: a single API response spans multiple JSONL assistant lines that repeat the same message.usage — count usage once per message.id (line-summing inflates ~2.5-3x). Prefers authoritative harness-cost-<session_id>.json when fresh. RATE_TABLE is Anthropic-hardcoded (haiku/sonnet/opus) — swap for your aibox/deepseek rates or keep as relative spend signal. Appends to ~/.claude/metrics/costs.jsonl.
- **project-stack-mappings** [OPTIONAL]: Static data-driven routing table: each stack lists indicator files (tsconfig.json, pubspec.yaml, package.json) -> rules, skills, default build/test/lint/format commands, allow/deny permissions. No runtime — use as a static reference fed to router-advisor or a 'detect stack, attach skills' routine. The routing-clarity-over-context-stuffing pattern behind /project-init.

## Provenance

- Source: https://github.com/affaan-m/ECC (67 agents / 281 skills / 94 commands)
- Copied: 40 skills + 18 agents + 21 commands (curated by deep-selection workflow wf_7d44bb24-7cf)
- Earlier cherry-pick: 10 flutter/ML agents + 12 domain skills + rules common/dart/python
- Official Flutter plugin: dart-flutter@dart-flutter (flutter/agent-plugins) installed via marketplace

## v9.8 — Full ECC adoption + team-skills

> v9.8 (2026-08-05) replaces superpowers/OMC wholesale with ECC (affaan-m/ECC). This supersedes the v9.7 cherry-pick framing above: ECC is now the GLOBAL workflow layer, not a 3-domain cherry-pick. 13 superpowers-*/omc-* skill dirs moved to `.deprecated-20260805/` (reversible).

### (a) Lane → ECC mapping (complete)

| superpowers / OMC lane | ECC replacement (v9.8) |
|---|---|
| superpowers:brainstorming | `ecc:council` |
| superpowers:writing-plans | `ecc:blueprint` (+ `ecc:plan-orchestrate` for decomposition) |
| superpowers:executing-plans | `ecc:plan-orchestrate` |
| superpowers:deep-research | `ecc:deep-research` + `ecc:research-ops` |
| superpowers:subagent-driven-development | `ecc:team-agent-orchestration` / `ecc:dynamic-workflow-mode` |
| superpowers:test-driven-development | `ecc:tdd-workflow` |
| superpowers:verification-before-completion | `ecc:verification-loop` |
| superpowers:systematic-debugging | `ecc:agent-introspection-debugging` |
| superpowers:code-review | ECC commands `/code-review` + `/review-pr` (Flutter: skill `flutter-dart-code-review`) |
| superpowers:using-superpowers | `ecc:ecc-guide` |
| superpowers:writing-skills | `ecc:skill-scout` + command `/skill-create` |
| mattpocock plan-adherence | RULES kept (bite-sized steps, follow plan exactly, block-not-guess) as the **plan-adherence contract** — mattpocock branding dropped |
| OMC references | "maestro (ECC-driven)"; `.omc/maestro` FILE PATHS unchanged (maestro's own state dir — do not rename) |

### (b) Installed assets — 16 ECC workflow skills + 29 ECC commands (grouped)

- **Orchestration**: skills `team-agent-orchestration`, `dynamic-workflow-mode`; commands `orch-*`, `multi-*`
- **Learning**: skill `continuous-learning-v2`; commands `learn`, `evolve`, `instinct-*`
- **Skill-factory**: command `skill-create`, skills `skill-scout` + `skill-health`; maestro feature **team-skills** (ECC skill-create superset)
- **Planning**: skills `blueprint`, `plan-orchestrate`, `plan-canvas`; commands `prp-*`
- **Flutter extras**: commands `flutter-build`, `flutter-review`

### (c) team-skills pipeline

```
node maestro.mjs team-skills mine --repo <path>
  │  deterministic git mining: per-author stats, senior ranking, co-change pairs,
  │  commit conventions, PR/merge flow
  ▼
report + agent brief
  │  subagent authors the project skill under ECC /skill-create guardrails
  ▼
<repo>/.claude/skills/<slug>-senior-patterns/SKILL.md   (project-level team skill)
  │  inherit-legacy-style enforces (anti style-drift)
  ▼
continuous-learning-v2 grows instincts from real usage
```

### (d) Anti-hallucination rule (unchanged)

Only load ECC assets by the exact listed name above; never invent ECC files, skills, commands, or skill paths.
