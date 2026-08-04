#!/usr/bin/env node
// scripts/setup.mjs — Maestro full-environment setup (idempotent).
// Reproduces the reference machine: env vars, hooks, MCP servers, toolchain
// checks, AVD creation, official dart-flutter plugin. Only secrets are asked.
//
// Usage:
//   node scripts/setup.mjs                 # interactive (prompts for keys)
//   node scripts/setup.mjs --in-session    # same as --no-interactive; intended for
//                                          # /maestro:setup where the session pre-collects
//                                          # keys as env vars before invoking
//   node scripts/setup.mjs --no-interactive # use env vars only, never prompt
//
// Env vars honored (pre-set = no prompt): AIBOX_API_KEY, ANTHROPIC_BASE_URL,
// ANTHROPIC_AUTH_TOKEN, HF_TOKEN, WANDB_API_KEY, FLUTTER_SDK, ANDROID_HOME.

import { existsSync, readFileSync, writeFileSync, renameSync, mkdirSync, copyFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { homedir, platform } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync, execSync } from 'node:child_process';
import readline from 'node:readline';

const SKILL_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const HOME = homedir();
const WIN = platform() === 'win32';
const CLAUDE_DIR = process.env.CLAUDE_CONFIG_DIR ? join(process.env.CLAUDE_CONFIG_DIR) : join(HOME, '.claude');
const SETTINGS_PATH = join(CLAUDE_DIR, 'settings.json');
const CLAUDE_JSON = join(HOME, '.claude.json');
const FLAGS = process.argv.slice(2);
const IN_SESSION = FLAGS.includes('--in-session');
const NON_INTERACTIVE = FLAGS.includes('--no-interactive') || IN_SESSION;

const log = (m) => console.log(m);
const ok = (m) => console.log(`  ✓ ${m}`);
const warn = (m) => console.log(`  ! ${m}`);
const fail = (m) => console.log(`  ✗ ${m}`);

// ---------------------------------------------------------------- utils
function atomicWrite(path, obj) {
  if (existsSync(path)) { try { copyFileSync(path, `${path}.maestro.bak`); } catch { /* best effort */ } }
  const tmp = `${path}.maestro-tmp-${process.pid}`;
  writeFileSync(tmp, JSON.stringify(obj, null, 2));
  renameSync(tmp, path);
}
function readJson(path, fallback) {
  if (!existsSync(path)) return fallback;
  // exists but unparseable = REFUSE, never clobber user state (review C2)
  return JSON.parse(readFileSync(path, 'utf8'));
}
const isPlain = (o) => o && typeof o === 'object' && !Array.isArray(o);
// Additive deep-merge: never delete/overwrite existing user keys.
function mergeInto(target, patch) {
  for (const k of Object.keys(patch)) {
    if (isPlain(patch[k]) && isPlain(target[k])) mergeInto(target[k], patch[k]);
    else if (Array.isArray(patch[k]) && k !== '__hooks__') {
      target[k] = target[k] || [];
      for (const e of patch[k]) if (!target[k].some((x) => JSON.stringify(x) === JSON.stringify(e))) target[k].push(e);
    } else if (!(k in target)) target[k] = patch[k];
  }
  return target;
}
// Hook arrays dedupe by matcher + inner (type,command) — survives timeout drift,
// key reordering and reinstalls without double-firing (review C3).
function mergeHooks(settingsHooks, patch) {
  for (const [event, entries] of Object.entries(patch)) {
    settingsHooks[event] = settingsHooks[event] || [];
    for (const entry of entries) {
      const i = settingsHooks[event].findIndex((x) => x && x.matcher === entry.matcher);
      if (i < 0) { settingsHooks[event].push(entry); continue; }
      const inner = settingsHooks[event][i].hooks || [];
      for (const h of entry.hooks || []) if (!inner.some((y) => y && y.type === h.type && y.command === h.command)) inner.push(h);
      settingsHooks[event][i].hooks = inner;
    }
  }
}
async function ask(rl, q, def, required) {
  if (NON_INTERACTIVE) return def ?? '';
  const suffix = def ? ` [${def}]` : required ? ' (required)' : ' (optional, Enter to skip)';
  const a = (await new Promise((res) => rl.question(q + suffix + ': ', res))).trim();
  return a || def || '';
}
function tryRun(cmd, opts = {}) {
  try { return execSync(cmd, { stdio: 'pipe', encoding: 'utf8', timeout: 60000, ...opts }).trim(); } catch { return null; }
}

// ---------------------------------------------------------------- toolchain discovery
function findFlutterSdk() {
  const norm = (p) => p && p.replace(/\\/g, '/').replace(/\/+$/, '');
  if (process.env.FLUTTER_SDK && existsSync(join(process.env.FLUTTER_SDK, 'bin'))) return norm(process.env.FLUTTER_SDK);
  const exe = WIN ? 'flutter.bat' : 'flutter';
  const onPath = tryRun(WIN ? 'where flutter' : 'which flutter');
  if (onPath) { const p = onPath.split(/\r?\n/)[0]; const d = resolve(dirname(p), '..'); if (existsSync(join(d, 'bin', exe))) return norm(d); }
  const guesses = WIN
    ? ['D:/Flutter/FlutterSDK', 'D:/flutter/FlutterSDK', 'C:/flutter', 'C:/src/flutter', join(HOME, 'flutter')]
    : [join(HOME, 'flutter'), '/opt/flutter', '/usr/local/flutter'];
  for (const g of guesses) if (existsSync(join(g, 'bin', exe))) return norm(g);
  return null;
}
function findAndroidSdk() {
  const norm = (p) => p.replace(/\\/g, '/').replace(/\/+$/, '');
  if (process.env.ANDROID_HOME && existsSync(process.env.ANDROID_HOME)) return norm(process.env.ANDROID_HOME);
  const g = WIN ? join(HOME, 'AppData/Local/Android/Sdk') : join(HOME, 'Android/Sdk');
  return existsSync(g) ? norm(g) : null;
}

// ---------------------------------------------------------------- main
async function main() {
  log('== Maestro setup ==');
  log(`skill root : ${SKILL_ROOT}`);
  log(`claude dir : ${CLAUDE_DIR}`);
  log(`platform   : ${platform()} ${WIN ? '(hooks use forward-slash paths — enforced below)' : ''}`);

  // 0) Node gate
  const nodeMajor = Number(process.versions.node.split('.')[0]);
  if (nodeMajor < 20) { fail(`Node >= 20 required (found ${process.versions.node}). Install Node LTS first.`); process.exit(1); }
  ok(`node ${process.versions.node}`);

  const FLUTTER_SDK = findFlutterSdk();
  const ANDROID_SDK = findAndroidSdk();
  log(`flutter sdk: ${FLUTTER_SDK || 'NOT FOUND (flutter features degrade gracefully)'}`);
  log(`android sdk: ${ANDROID_SDK || 'NOT FOUND (mobile-mcp/emulator unavailable)'}`);

  // 1) Secrets
  const rl = NON_INTERACTIVE ? null : readline.createInterface({ input: process.stdin, output: process.stdout });
  log('\n[1/6] API keys (blank = skip that integration; existing settings values are preserved)');
  const AIBOX_KEY = process.env.AIBOX_API_KEY || await ask(rl, 'aibox API key (image gen/vision + google_search MCP)', '', true);
  const BASE_URL = process.env.ANTHROPIC_BASE_URL || await ask(rl, 'ANTHROPIC_BASE_URL (model gateway)', 'https://api.ai-box.vn', false);
  const AUTH_TOKEN = process.env.ANTHROPIC_AUTH_TOKEN || await ask(rl, 'ANTHROPIC_AUTH_TOKEN (gateway token)', '', false);
  const HF_TOKEN = process.env.HF_TOKEN || await ask(rl, 'HuggingFace token (huggingface MCP)', '', false);
  const WANDB_KEY = process.env.WANDB_API_KEY || await ask(rl, 'W&B API key (wandb MCP)', '', false);
  if (rl) rl.close();
  if (!AIBOX_KEY) warn('no aibox key — aibox MCP (vision/embeddings/google_search) will NOT be wired');

  // 2) settings.json — env + hooks (additive)
  log('\n[2/6] settings.json merge (env + hooks, additive, never overwrites)');
  const settings = readJson(SETTINGS_PATH, {});
  settings.env = settings.env || {};
  const envPatch = {
    CLAUDE_CODE_MAX_CONTEXT_TOKENS: '198000',
    CLAUDE_AUTOCOMPACT_PCT_OVERRIDE: '75',
    ANTHROPIC_DEFAULT_HAIKU_MODEL: 'deepseek-v4-flash',
    ANTHROPIC_DEFAULT_SONNET_MODEL: 'deepseek-v4-flash',
    ANTHROPIC_DEFAULT_OPUS_MODEL: 'qwen3.8-max',
    ANTHROPIC_DEFAULT_FABLE_MODEL: 'qwen3.8-max',
  };
  if (BASE_URL) envPatch.ANTHROPIC_BASE_URL = BASE_URL;
  if (AUTH_TOKEN) envPatch.ANTHROPIC_AUTH_TOKEN = AUTH_TOKEN;
  for (const [k, v] of Object.entries(envPatch)) if (!(k in settings.env)) settings.env[k] = v;
  const hookRoot = SKILL_ROOT.replace(/\\/g, '/'); // forward-slash: Windows backslash paths get mangled
  const hookCmd = (file) => `node "${hookRoot}/hooks/${file}"`; // quoted: home paths with spaces (review C1)
  const hookEntry = (file, timeout) => ({ matcher: '', hooks: [{ type: 'command', command: hookCmd(file), timeout }] });
  settings.hooks = settings.hooks || {};
  mergeHooks(settings.hooks, {
    PreToolUse: [{ matcher: 'Read|Glob|Grep|Bash|Agent|Task|Edit|Write|MultiEdit|NotebookEdit', hooks: [{ type: 'command', command: hookCmd('PreToolUse.mjs'), timeout: 5 }] }],
    PostToolUse: [{ matcher: 'Bash|Read|Write|Edit|MultiEdit|NotebookEdit', hooks: [{ type: 'command', command: hookCmd('PostToolUse.mjs'), timeout: 5 }] }],
    PreCompact: [hookEntry('PreCompact.mjs', 10)],
    SessionStart: [hookEntry('SessionStart.mjs', 10)],
  });
  mkdirSync(CLAUDE_DIR, { recursive: true });
  atomicWrite(SETTINGS_PATH, settings);
  ok(`settings.json updated (hooks root: ${hookRoot})`);

  // 3) MCP servers — ~/.claude.json user scope (additive per server name)
  log('\n[3/6] MCP servers (~/.claude.json user scope)');
  const cj = readJson(CLAUDE_JSON, {});
  cj.mcpServers = cj.mcpServers || {};
  const want = {};
  if (AIBOX_KEY) want.aibox = { type: 'stdio', command: 'cmd', args: ['/c', 'npx', 'aibox-image-search@latest', AIBOX_KEY], env: {} };
  if (!WIN) { /* posix command shapes */ if (AIBOX_KEY) want.aibox = { type: 'stdio', command: 'npx', args: ['aibox-image-search@latest', AIBOX_KEY], env: {} }; }
  want.playwright = WIN ? { command: 'cmd', args: ['/c', 'npx', '@playwright/mcp@latest'], type: 'stdio' } : { command: 'npx', args: ['@playwright/mcp@latest'], type: 'stdio' };
  if (FLUTTER_SDK) {
    want['dart-mcp-server'] = WIN
      ? { type: 'stdio', command: 'cmd', args: ['/c', `${FLUTTER_SDK}/bin/dart.bat`, 'mcp-server'], env: { FLUTTER_SDK } }
      : { type: 'stdio', command: `${FLUTTER_SDK}/bin/dart`, args: ['mcp-server'], env: { FLUTTER_SDK } };
  }
  if (ANDROID_SDK) {
    want['mobile-mcp'] = { type: 'stdio', command: 'cmd', args: ['/c', 'npx', '-y', '@mobilenext/mobile-mcp@latest'], env: { ANDROID_HOME: ANDROID_SDK } };
    if (!WIN) want['mobile-mcp'] = { type: 'stdio', command: 'npx', args: ['-y', '@mobilenext/mobile-mcp@latest'], env: { ANDROID_HOME: ANDROID_SDK } };
  }
  if (HF_TOKEN) want.huggingface = { type: 'http', url: 'https://huggingface.co/mcp', headers: { Authorization: `Bearer ${HF_TOKEN}` } };
  if (WANDB_KEY) want.wandb = { type: 'http', url: 'https://mcp.withwandb.com/mcp', headers: { Authorization: `Bearer ${WANDB_KEY}` } };
  let added = 0, kept = 0;
  for (const [name, cfg] of Object.entries(want)) {
    if (cj.mcpServers[name]) { kept++; continue; }
    cj.mcpServers[name] = cfg; added++;
  }
  atomicWrite(CLAUDE_JSON, cj);
  ok(`mcpServers: +${added} added, ${kept} already present (Context7/DeepWiki/supabase: add per project or copy from reference machine)`);

  // 4) Official dart-flutter plugin (skills + hooks via plugin system)
  log('\n[4/6] official dart-flutter plugin');
  const claudeCli = tryRun(WIN ? 'where claude' : 'which claude');
  if (claudeCli) {
    let listed = String(tryRun('claude plugin list', 120000) || '');
    if (!listed.includes('dart-flutter')) {
      tryRun('claude plugin marketplace add flutter/agent-plugins', { timeout: 180000 });
      tryRun('claude plugin install dart-flutter@dart-flutter', { timeout: 180000 });
      listed = String(tryRun('claude plugin list', 120000) || '');
    }
    if (listed.includes('dart-flutter')) ok('dart-flutter plugin installed (official Flutter skills + dart MCP)');
    else warn('dart-flutter plugin install did not stick — run `claude plugin install dart-flutter@dart-flutter` manually');
  } else warn('claude CLI not on PATH — run `claude plugin marketplace add flutter/agent-plugins && claude plugin install dart-flutter@dart-flutter` manually');

  // 5) Android toolchain: AVD + licenses
  log('\n[5/6] Android toolchain');
  if (ANDROID_SDK) {
    const emulator = `${ANDROID_SDK}/emulator/emulator${WIN ? '.exe' : ''}`;
    const avds = existsSync(emulator) ? tryRun(`"${emulator}" -list-avds`) : null;
    if (avds !== null && avds.trim()) ok(`AVDs present: ${avds.trim().split(/\r?\n/).join(', ')}`);
    else if (existsSync(emulator)) {
      const sdkmanager = `${ANDROID_SDK}/cmdline-tools/latest/bin/sdkmanager${WIN ? '.bat' : ''}`;
      const avdmanager = `${ANDROID_SDK}/cmdline-tools/latest/bin/avdmanager${WIN ? '.bat' : ''}`;
      if (existsSync(sdkmanager) && existsSync(avdmanager)) {
        log('  creating system image + AVD Pixel_API35 (one-time, can take minutes)...');
        // arg-array spawn + piped 'y' answers the license prompt (review H2/L2)
        const lic = spawnSync(WIN ? 'cmd' : 'sh', WIN ? ['/c', `"${sdkmanager}" --licenses`] : ['-c', `"${sdkmanager}" --licenses`], { input: 'y\ny\ny\ny\ny\n', encoding: 'utf8', timeout: 300000 });
        const img = spawnSync(WIN ? 'cmd' : 'sh', WIN ? ['/c', `"${sdkmanager}" "system-images;android-35;google_apis_playstore;x86_64"`] : ['-c', `"${sdkmanager}" "system-images;android-35;google_apis_playstore;x86_64"`], { input: 'y\n', encoding: 'utf8', timeout: 600000 });
        if (img.status !== 0) warn(`sdkmanager exited ${img.status} — check system image manually`);
        const r = spawnSync(WIN ? 'cmd' : 'sh', WIN ? ['/c', `echo no | "${avdmanager}" create avd -n Pixel_API35 -k "system-images;android-35;google_apis_playstore;x86_64" -d pixel --force`] : ['-c', `echo no | "${avdmanager}" create avd -n Pixel_API35 -k "system-images;android-35;google_apis_playstore;x86_64" -d pixel --force`], { encoding: 'utf8' });
        if (r.status === 0) ok('AVD Pixel_API35 created'); else warn('AVD creation failed — create manually (see references/flutter-mobile.md)');
      } else warn('cmdline-tools missing — install via Android Studio SDK Manager');
    }
  } else warn('no Android SDK — skipping AVD');

  // 6) Verify gate
  log('\n[6/6] verification gate');
  const v = spawnSync(process.execPath, [join(SKILL_ROOT, 'scripts', 'setup-verify.mjs')], { stdio: 'inherit' });
  process.exit(v.status ?? 1);
}

main().catch((e) => { console.error(e); process.exit(1); });
