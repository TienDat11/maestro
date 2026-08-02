# Harness Engineering Research — 2026-07-11

16 sources. Key findings for Maestro rebuild.

## Top 3 highest-impact actions
1. **CLAUDE.md optimizer** — Audit: under 100 lines? Progressive disclosure? Cut fluff.
2. **FEATURE_INTAKE.md gate** — Classification rubric + hook blocks high-risk without human signoff.
3. **Trace receipt on session end** — Stop hook writes structured receipt: files changed, commands run, risk flags.

## Repository Harness patterns
- AGENTS.md = stable shim (~100 lines), map not manual
- CLAUDE.md = Claude Code-specific mirror (@-import AGENTS.md + FEATURE_INTAKE.md)
- docs/ tree: HARNESS.md, FEATURE_INTAKE.md, ARCHITECTURE.md, TEST_MATRIX.md, stories/, decisions/
- Agentic AI Foundation steward: 60k+ projects across 25+ platforms

## Context Engineering
- Progressive disclosure: L1 metadata (~100w) → L2 SKILL.md (<5000w) → L3 resources (unlimited)
- "Just enough context": start with compact index, agent pulls full content via tool calls
- Cursor: 46.9% token reduction from dynamic MCP tool loading
- Claude Code: CLAUDE.md + .claude/rules/ with globs: frontmatter

## Hallucination Prevention
- Architectural enforcement > prompt-only
- De-Hallucinator: iterative RAG using generated code as query for better retrieval
- GroundGuard: verification layer as backward pass
- File:line citation = critical. Enforceable via hooks (PreToolUse checks read-before-claim)
- GSAR: four-way claim typology (grounded/ungrounded/contradicted/complementary)

## Feature Intake & Risk
- 3 lanes: Tiny (smoke), Normal (test evidence), High-risk (full matrix)
- 10 risk flags: Auth, Authorization, Data model, Audit, External, Contracts, Cross-platform, Existing behavior, Weak proof, Multi-domain
- Hard gates (always high-risk unless human narrows): Auth, Authorization, Data loss, Audit, External providers, Removing validation
- Classifier-gated auto-permission: small fast model between agent and world

## Trace & Evidence
- agent-trace: JSONL standard with file:range attribution
- agent-strace: full session capture via Claude Code hooks
- Trace scoring tiers: Smoke (pass/fail), Standard (+diff review + risk), Full (+decisions + perf)

## Golden Test Sets
- SWE-bench: 2,294 real GitHub issues. Minimum meaningful: 30 tasks
- Auto-generate eval tasks from closed issues
- Rotate: add new monthly, retire solved ones

## Canary & Progressive Delivery
- Version system prompts server-side, pin to version in production
- agent-canary: sticky % routing via consistent hashing
- Minimum 50+ calls per canary stage before conclusions

## Tool Degradation
- Register by capability (not name), check presence at runtime
- Degrade ladder: full → fallback → skip → fail with actionable message
- MCP Mesh: DDDI — agents declare capabilities, registry resolves at runtime
