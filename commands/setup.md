---
description: "Set up the full Maestro environment on this machine: hooks, MCP servers (aibox/dart/mobile-mcp/playwright), Flutter+Android toolchain checks, AVD creation, verification gate. Only API keys must be provided."
argument-hints: "[--check]"
---

# /maestro:setup — full environment bootstrap

You are executing the Maestro environment setup. The user may pass `--check` to run only the verification gate.

## Steps (execute in order)

1. If the argument is `--check`: run `node ${CLAUDE_PLUGIN_ROOT:-$HOME/.claude/skills/maestro}/scripts/setup-verify.mjs` via Bash, report the checklist result, and STOP.

2. Otherwise run the setup script non-interactively FIRST to see what is missing:
   ```bash
   node $HOME/.claude/skills/maestro/scripts/setup.mjs --no-interactive
   ```
   (On this machine maestro may live at `C:/Users/ADMIN/.claude/skills/maestro` or `$HOME/.claude/skills/maestro` — use whichever exists.)

3. The script reads keys from env vars. For each missing required value, use AskUserQuestion (or a direct question) to collect, in this priority order:
   - **AIBOX_API_KEY** (required — powers aibox MCP: image generation/vision analysis + google_search + embeddings)
   - ANTHROPIC_BASE_URL + ANTHROPIC_AUTH_TOKEN (model gateway; defaults: https://api.ai-box.vn)
   - HF_TOKEN (optional — HuggingFace MCP for MLOps/NLP)
   - WANDB_API_KEY (optional — Weights & Biases MCP)

4. Re-run with the collected keys exported as env vars:
   ```bash
   AIBOX_API_KEY="***" node <maestro>/scripts/setup.mjs --no-interactive
   ```

5. Read the verification gate output. If any REQUIRED check fails, fix it now (re-run setup; install missing tool; re-verify). Advisory (!) items are acceptable gaps — list them for the user.

6. Report in Vietnamese: what was wired (hooks, MCPs, plugins, AVD), what needs manual attention, and the next-command cheatsheet:
   - `node maestro.mjs route "<task>"` — lane routing
   - `node maestro.mjs skills-for --prompt "<task>"` — skill recommendation
   - Flutter E2E: boot emulator `"<SDK>/emulator/emulator.exe" -avd Pixel_API35`, then use mobile-mcp + dart-mcp-server MCP tools.

## Constraints
- NEVER overwrite existing user settings values — setup.mjs is additive by design; if it reports a conflict, investigate before forcing.
- Hook command paths MUST use forward slashes on Windows.
- Do not install ECC hooks (cherry-picked files only) — maestro hooks are the only global hooks (ECC hooks intentionally NOT installed).
