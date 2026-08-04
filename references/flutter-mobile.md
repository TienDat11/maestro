# Maestro — Flutter / Mobile Playbook (v9.7, 2026-08-05)

> Reference for MOBILE-domain flows when the primary framework is **Flutter**.
> Read `SKILL.md` for lane architecture; this file is the Flutter-specific wiring.

## 1. Toolchain (reference machine — Windows)

| Item | Value |
|------|-------|
| Flutter SDK | `D:/Flutter/FlutterSDK` (3.44.x stable, Dart 3.12 bundled) |
| flutter binary | `D:/Flutter/FlutterSDK/bin/flutter.bat` (NOT on PATH) |
| dart (bundled) | `D:/Flutter/FlutterSDK/bin/dart.bat` |
| Android SDK | `C:/Users/ADMIN/AppData/Local/Android/Sdk` |
| adb | `<SDK>/platform-tools/adb.exe` |
| emulator | `<SDK>/emulator/emulator.exe` |
| Canonical AVD | `Pixel_API35` (android-35 google_apis_playstore x86_64) |
| JDK | `D:/Flutter/JDK/...` (17, set via `flutter config --jdk-dir`) |

Flutter is NOT on PATH on the reference machine. Every `flutter`/`dart` command in a
plan MUST use the full `.../bin/flutter.bat` / `.../bin/dart.bat` path, or the plan
will fail. The installer (`scripts/setup.mjs`) parameterizes these per machine.

## 2. MCP stack for Flutter/mobile

| MCP | Purpose | Key tools |
|-----|---------|-----------|
| `dart-mcp-server` (official, bundled Dart) | Dart/Flutter intelligence + live-app control | `pub_dev_search`, `pub`, `roots`, `read_package_uris`, `rip_grep_packages`, `dtd`, `get_runtime_errors`, `hot_reload`, `hot_restart`, `widget_inspector`, `flutter_driver_command` |
| `mobile-mcp` (@mobilenext/mobile-mcp) | ADB device/emulator control + screenshots | `mobile_take_screenshot`, `mobile_list_elements_on_screen`, `mobile_click_on_screen_at_coordinates`, `mobile_swipe_on_screen`, `mobile_type_keys`, `mobile_install_app`, `mobile_launch_app`, `mobile_press_button`, `mobile_open_url`, `mobile_start_screen_recording`, `mobile_list_crashes` |
| `aibox` | Vision assert + image gen + web search | `analyze_image` (VISION_VERIFY), `google_search` (DEEP_SEARCH) |

Rules:
- Official dart-mcp-server exposes NO `run_tests`/`analyze_files`/`launch_app` — run
  those via the `flutter.bat` CLI. Use dart-mcp for package lookup + live-app
  introspection; mobile-mcp for device interaction + screenshots.
- ONE primary screenshot channel per project: mobile-mcp `mobile_take_screenshot`
  for the agent E2E loop; `flutter drive` + onScreenshot only inside tests.
- mobile-mcp `device` param = **AVD name (`Pixel_API35`)**, NOT the adb serial
  (`emulator-5554` is for `flutter -d` / `flutter test integration_test -d`).
  Get it from `mobile_list_available_devices`. Verified live 2026-08-05.
- `mobile_save_screenshot` writes only to cwd/temp (server sandbox) — save to temp
  then read, or use `mobile_take_screenshot` for inline base64.

## 3. Layered E2E strategy (fast → slow)

1. **Fast loop** — `flutter.bat test` (widget/unit). Seconds. Run on every FIX.
2. **Integration** — `flutter.bat test integration_test -d emulator-5554`. On-device,
   in-process, pure Dart selectors. Needs the emulator up.
3. **Visual assert** — boot app on emulator → mobile-mcp screenshot → aibox
   `analyze_image` with the acceptance prompt → PASS/FAIL (VISION_VERIFY lane).

Boot the emulator headless:
```
"C:/Users/ADMIN/AppData/Local/Android/Sdk/emulator/emulator.exe" -avd Pixel_API35 -no-window -gpu swiftshader_indirect
```
Wait for boot: `adb wait-for-device shell getprop sys.boot_completed` → `1`.

## 4. Lane wiring for a Flutter feature flow

```
DISCOVERY (Haiku)        read facts.json, map lib/features/<f>/{data,presentation}
DEEP_RESEARCH (Haiku)    Context7/pub_dev_search for packages, cited
ARCHITECT_PLAN (inline)  plan file with file-level tasks + Falsification
IMPLEMENT (Haiku)        write code; load flutter-dev-pro + flutter-apply-architecture
WRITE_TESTS (Haiku)      widget test first (flutter-add-widget-test skill)
CODE_REVIEW (inline)     flutter-reviewer checklist; NEVER self-approve
VERIFY_BATCH_GATE        flutter analyze && flutter test ZERO issues + integration_test
VISION_VERIFY (Haiku)    mobile-mcp screenshot -> aibox analyze_image -> PASS/FAIL
```

Spawn directives: `node maestro.mjs spawn-hint --lane <LANE>` (v9.4 subagent_type).

## 5. Flutter do-not rules (enforced in review)

- NEVER hand-edit `*.g.dart` / `*.freezed.dart` (build_runner generated) — regenerate.
- No `setState` for bloc/cubit/provider-managed state.
- Check `mounted` after every `await` in a State before using `context`.
- `debugPrint` not `print`. Prefer `const` constructors.
- Feature-first layout: `lib/features/<feature>/{data,domain,presentation}`.
- Done ONLY when `flutter.bat analyze` and `flutter.bat test` report zero issues.

## 6. Skills to load (MOBILE domain, Flutter-first)

Router entrypoint: **flutter-dev-pro** (intent → skill/MCP/command map).
Multi-step dispatch: **flutter-orchestrator**.
Atomic skills: flutter-api-master, flutter-testing-pro, flutter-add-integration-test,
flutter-build-responsive-layout, flutter-fix-layout-issues, flutter-implement-json-serialization,
flutter-setup-declarative-routing, flutter-setup-localization, flutter-runtime-debugging,
flutter-release-ops, code-review-flutter, flutter-mcp-guide.
Official plugin (dart-flutter@dart-flutter) adds 12 dart-* + 10 flutter-* skills.

## 7. Reproducible setup (fresh machine)

One command: `npx -y github:TienDat11/maestro` then `/maestro:setup`.
Only secrets asked: AIBOX_API_KEY (+ optional HF_TOKEN / WANDB_API_KEY / gateway token).
Everything else (hooks, MCPs, Flutter/Android toolchain, AVD, official dart-flutter
plugin) is wired idempotently by `scripts/setup.mjs`, verified by `scripts/setup-verify.mjs`.
