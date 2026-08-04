# Maestro — Company Laptop Setup (Windows, 5 phút)

Reproduces the full reference environment on a fresh machine. Only API keys are manual.

## One command

```powershell
npx -y github:TienDat11/maestro
```

(Installs maestro to `%USERPROFILE%\.claude\skills\maestro`, then runs the setup wizard.)

Alternative plugin route:

```
/plugin marketplace add TienDat11/maestro
/plugin install maestro@maestro
/maestro:setup
```

## What setup asks for (manual steps, in order)

1. **AIBOX_API_KEY** (required) — powers aibox MCP: image gen/vision analysis + google_search + embeddings.
2. ANTHROPIC_BASE_URL / ANTHROPIC_AUTH_TOKEN (model gateway; default https://api.ai-box.vn).
3. HF_TOKEN (optional) — HuggingFace MCP for MLOps/NLP.
4. WANDB_API_KEY (optional) — Weights & Biases MCP.

Everything else is automatic and idempotent: env vars + hooks merge (additive, never
overwrites), MCP servers (aibox, playwright, dart-mcp-server, mobile-mcp), official
dart-flutter plugin, AVD creation, verification gate.

## Prereqs the installer CHECKS but does not install

- Node >= 20 (install LTS from nodejs.org)
- Git
- Flutter SDK (setup autodiscovers common paths; else install and set `FLUTTER_SDK`)
- Android SDK + platform-tools + emulator + system image (Android Studio SDK Manager)
- JDK 17

## Verify

```bash
node "%USERPROFILE%\.claude\skills\maestro\scripts\setup-verify.mjs"
```

Pass checklist: hooks x4 registered, aibox/playwright/dart-mcp-server/mobile-mcp present,
dart mcp-server handshake OK, adb present, AVD Pixel_API35 exists. Advisory (!) items are
acceptable gaps (e.g. flutter not on PATH — use full `flutter.bat` path).

## Daily cheatsheet

```bash
# lane routing + spawn directives
node maestro.mjs route "<task>"
node maestro.mjs spawn-hint --lane IMPLEMENT
node maestro.mjs skills-for --prompt "<task>"

# Flutter E2E loop
"C:/Users/<you>/AppData/Local/Android/Sdk/emulator/emulator.exe" -avd Pixel_API35 -no-window -gpu swiftshader_indirect
adb wait-for-device shell getprop sys.boot_completed   # -> 1
# then: mobile-mcp screenshots/taps + dart-mcp-server hot_reload + aibox analyze_image
```

## ECC workflow commands (available after setup)

Setup wires ECC (affaan-m/ECC v9.8) skills + commands alongside maestro. Usable from Claude Code:

```
/skill-create        # scaffold a new skill
/evolve              # improve a skill from usage
/learn               # harvest lessons/instincts into memory
/plan-canvas         # visual plan board
/code-review         # review the current change
orch-*               # orch-build-mvp, orch-add-feature, orch-fix-defect, orch-review, orch-refine-code
```

Maestro's team-skills mining (a superset of `/skill-create`) mines git history per author,
ranks senior contributors, and authors a project-level skill
`<repo>/.claude/skills/<slug>-senior-patterns/SKILL.md`:

```bash
node maestro.mjs team-skills mine --repo <path>
```

## Notes

- Hook paths are forward-slash on Windows (backslash gets mangled) — setup enforces this.
- ECC assets are files-only (no ECC hooks) — maestro hooks are the only global hooks (ECC hooks intentionally NOT installed).
- Two different "maestro"s exist: THIS orchestration skill vs mobile.dev Maestro E2E CLI.
  The mobile.dev CLI is not installed by default; if needed, download from its GitHub
  releases (needs a JVM) — do not confuse with `node maestro.mjs`.
