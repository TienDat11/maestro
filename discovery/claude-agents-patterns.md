# CLAUDE.md & AGENTS.md — Production Best Practices

> **Sources**: Anthropic docs, openai-agents-python, Cloudflare agents, 60K+ AGENTS.md repos, community guides.

---

## CLAUDE.md — Key Rules

### Purpose
"CLAUDE.md is the briefing you would give a capable new teammate on their first morning." — Anthropic

### Loading priority
1. Enterprise managed policy
2. `~/.claude/CLAUDE.md` (user, all sessions)
3. `./CLAUDE.md` or `./.claude/CLAUDE.md` (project)
4. Parent directory walk-up (up to filesystem root)
5. `./CLAUDE.local.md` (gitignored personal overflow)
6. Subdirectory CLAUDE.md (lazy-loaded per subtree)
7. `.claude/rules/*.md` (path-scoped, lazy)

### Size limits — HARD
- **200 lines max** per CLAUDE.md file
- **40-80 lines ideal** for most projects
- Community consensus: "Past 200 lines it stops reading the bottom anyway"

### @import mechanics
- Splits for ORGANIZATION only, NOT token savings
- Recursive max: 4 hops (5th silently dropped)
- Both relative + absolute paths supported
- First `@import` = approval dialog, then cached

### Production CLAUDE.md structure (60 lines ideal)
```markdown
# Project: MyApp
## Commands
- `pnpm dev` — start dev server
- `pnpm build` — production build
- `pnpm test` — run vitest
- `pnpm lint` — eslint + prettier

## Architecture
- `src/app/` — Next.js App Router
- `src/lib/` — shared utilities, DB, auth
- `src/components/` — React components

## Rules
- Server components by default. 'use client' only when needed.
- All DB access through `src/server/db/queries/`
- Use `cn()` for conditional classnames
- No barrel exports
- Dates: date-fns, never raw Date

@docs/api-conventions.md
@.claude/rules/testing.md
```

### Anti-patterns
1. **400+ line monolithic CLAUDE.md** → split into rules + skills
2. **Restating framework docs** → wasted tokens
3. **"Write clean code"** → not verifiable; prefer "use 2-space indent"
4. **Dead instructions** → quarterly review mandatory
5. **Contradictory rules** across directories → model picks arbitrarily

### Rule: when to use what
| Convention follows | Use |
|---|---|
| Directory boundary | Subdirectory `CLAUDE.md` |
| File-type pattern | `.claude/rules/*.md` with `paths:` glob |
| Universal team rule | Root `CLAUDE.md` |

---

## AGENTS.md — Cross-Tool Standard

### Specification
Linux Foundation Agentic AI Foundation open standard.

### Adoption
- **60,000+ repos** on GitHub
- **24+ tools** read it natively
- **OpenAI Codex, Google Jules, Cursor, Copilot, Factory AI, Zed, Windsurf, Aider, RooCode**

### Stack-specific Templates (from `Taiizor/agents-md-cookbook`)
Next.js, React-Vite, FastAPI, Django, Rails, Go, Rust, Python, Node, Java-Spring, .NET, React Native, Monorepo, Data/ML.

### Production AGENTS.md (from `agentsmd/agents.md` — 23K stars)
```markdown
# Project Context
## Stack: Next.js 14, TypeScript, Tailwind, Shadcn UI, Drizzle + PostgreSQL, next-auth v5
## Commands: npm run dev, npm run build, npm test -- --run, npm run lint
## Architecture: src/app/, src/components/, src/lib/, src/server/
## Rules: Server components default. TypeScript strict. Zod for validation.
```

---

## Cross-Tool Compatibility

| Tool | Primary File | Scoped Rules | AGENTS.md |
|------|-------------|-------------|-----------|
| Claude Code | `CLAUDE.md` | `.claude/rules/` with `paths:` | Via `@AGENTS.md` |
| Cursor | `.cursorrules` | `.cursor/rules/*.mdc` with `globs:` | ✅ Native |
| GitHub Copilot | `.github/copilot-instructions.md` | `.github/instructions/*.md` with `applyTo:` | ✅ Native |
| OpenAI Codex | `AGENTS.md` | N/A | ✅ Native |
| Google Jules | `AGENTS.md` | N/A | ✅ Native |

### Strategy
- **Multi-tool team**: Author `AGENTS.md` as source of truth → `@AGENTS.md` in `CLAUDE.md`
- **Claude-only**: `CLAUDE.md` + `.claude/rules/` + `.claude/skills/`
- **Cursor-only**: `.cursor/rules/` + `AGENTS.md`
- **OSS**: `AGENTS.md` (portable, agent-agnostic)

---

## The CLAUDE.md Diagnostic
"Ask Claude to summarise your CLAUDE.md in 10 bullet points without looking at the file. If the bullets are vague or miss conventions → file too long."
