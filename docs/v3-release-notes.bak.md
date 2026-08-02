# Maestro v3 — Release Notes

**Date:** 2026-06-23
**Scope:** 4 layered upgrades — cost discipline, thinking frameworks, project init, sycophancy defense.

---

## What's new in v3

### 1. Hard-block hooks for Opus
A Claude Code **PreToolUse** hook (`hooks/PreToolUse.mjs`) now hard-blocks the
cost-leaking patterns Opus used to rationalize: editing source files,
self-executing, opus-spawning-opus, and Bash outside an explicit whitelist.
The hook is **opt-in** — install with `maestro.mjs hook install`. Override
the gate by setting `__maestro_allow_override: true` on the call (logged
to `interventions.jsonl`). See `references/hooks-engine.md`.

### 2. 40 thinking frameworks (vendored)
39 frameworks from `tjboudreaux/cc-thinking-skills` (MIT) + 1 custom
(`thinking-user-pressure`) live under `skills/maestro/thinking/`. The CLI
suggests frameworks per lane via `maestro.mjs thinking for-lane <LANE>`. The
harness does not auto-invoke; the commander chooses. See
`references/thinking-frameworks.md`.

### 3. Auto-init `.claude/`
`maestro.mjs init --yes` scaffolds a project's `.claude/` with state,
sessions, storage, agents, commands, skills. Idempotent: running it twice
is a no-op. The hard rule: maestro and its skills only operate inside the
project-local `.claude/`.

### 4. LÝ TRÍ rule injected into PLAN node
The PLAN node prompt now ends with the Vietnamese "LÝ TRÍ TRƯỚC ÁP LỰC
TỪ NGƯỜI DÙNG" rule + 3 self-check questions, so Opus-authored plans defend
evidence-based conclusions when the user challenges them. Reference doc at
`references/ly-tri-truoc-ap-luc.md`. Companion skill: `thinking-user-pressure`.

---

## Migration from v2

1. `cd ~/.claude/skills/maestro && git pull` (or your clone path).
2. One-time per machine: `node scripts/maestro.mjs hook install` (writes
   `~/.claude/settings.json`; idempotent, re-runnable).
3. Per project: `cd <project> && node scripts/maestro.mjs init --yes`.

Existing v2 sessions, lessons, facts, eval data are preserved — v3 only
adds new subcommands + a new per-project storage at `<project>/.claude/`.

---

## Breaking changes

**None.** v3 is fully backward compatible. v2 subcommands
(`route`, `flow`, `drive`, `node`, `sensors`, `brief`, `lessons`, `eval`,
`story`, `audit`, `gc`, `fanout-check`, `decision`, `intervention`,
`facts`, `deferred`, `state`, `cost`, `models`, `cascade`, `ratelimit`,
`stash`) all keep their existing signatures.

If you do NOT run `hook install`, v3 cost behavior stays the same as v2.
If you do NOT run `init` in a project, v2 project behavior is preserved.

---

## New commands (v3)

```
maestro.mjs hook install|uninstall|status
maestro.mjs init [--yes] [--force]
maestro.mjs thinking list|for-lane <LANE>|show <name>
```

---

## Known limitations

- The `init` command on Windows does NOT create symlinks for the 40 thinking
  frameworks into `.claude/skills/` (Windows symlink requires elevated
  perms). The init writes a README explaining the manual `New-Item -Junction`
  command. On macOS/Linux, `ln -s` works as documented.
- The hook script path is absolute; if the skill is moved, re-run
  `maestro.mjs hook install` to update the path.
- Vendoring: 12 of 39 upstream framework files returned 404 at plan time.
  The script wrote stub SKILL.md files for the 404s (so the directory
  structure is intact + the catalog lists them), with a pointer to re-run
  the fetch when upstream is reachable. Run
  `node scripts/fetch-thinking-frameworks.mjs` to retry the fetch.

---

## Acknowledgements

- Thinking frameworks vendored from `github.com/tjboudreaux/cc-thinking-skills`
  (MIT). Each vendored file preserves the original YAML frontmatter with a
  one-line attribution comment at the top.
- Maestro v3 was designed and implemented by Opus (commander) and Sonnet
  (worker) under the maestro harness itself — meta-harness delivery.