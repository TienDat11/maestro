#!/usr/bin/env node
// scripts/setup-verify.mjs — pass/fail verification gate for the maestro env.
// Exit 0 = ready; exit 1 = at least one required check failed.
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { homedir, platform } from 'node:os';
import { fileURLToPath } from 'node:url';
import { execSync, spawnSync } from 'node:child_process';

const SKILL_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const HOME = homedir();
const WIN = platform() === 'win32';
const CLAUDE_DIR = process.env.CLAUDE_CONFIG_DIR || join(HOME, '.claude');
let failed = 0, passed = 0, warned = 0;
const ok = (m) => { passed++; console.log(`  ✓ ${m}`); };
const bad = (m, required = true) => { if (required) failed++; else warned++; console.log(`  ${required ? '✗' : '!'} ${m}`); };
const tryRun = (cmd, t = 30000) => { try { return execSync(cmd, { stdio: 'pipe', encoding: 'utf8', timeout: t }).trim(); } catch { return null; } };
const readJson = (p) => { try { return JSON.parse(readFileSync(p, 'utf8')); } catch { return {}; } };

console.log('== maestro setup verify ==');

// 1. Node
const major = Number(process.versions.node.split('.')[0]);
major >= 20 ? ok(`node ${process.versions.node}`) : bad(`node ${process.versions.node} < 20`);

// 2. Skill root + runtime
existsSync(join(SKILL_ROOT, 'scripts', 'maestro.mjs')) ? ok('maestro runtime present') : bad('maestro runtime missing');
const doctor = tryRun(`node "${join(SKILL_ROOT, 'scripts', 'maestro.mjs')}" doctor`, 60000);
doctor ? ok('maestro doctor ran') : bad('maestro doctor failed');

// 3. Hooks registered
const settings = readJson(join(CLAUDE_DIR, 'settings.json'));
const hookEvents = Object.keys(settings.hooks || {});
for (const ev of ['PreToolUse', 'PostToolUse', 'PreCompact', 'SessionStart']) {
  hookEvents.includes(ev) ? ok(`hook registered: ${ev}`) : bad(`hook missing: ${ev}`);
}
const flat = JSON.stringify(settings.hooks || {});
if (/\\/.test(flat) && WIN) bad('hook paths contain backslashes (must be forward-slash on Windows)', false);

// 4. MCP servers
const cj = readJson(join(HOME, '.claude.json'));
const mcps = Object.keys(cj.mcpServers || {});
for (const name of ['playwright']) mcps.includes(name) ? ok(`mcp configured: ${name}`) : bad(`mcp missing: ${name}`);
for (const name of ['aibox', 'dart-mcp-server', 'mobile-mcp']) mcps.includes(name) ? ok(`mcp configured: ${name}`) : bad(`mcp missing: ${name} (aibox needs AIBOX_API_KEY; others need Flutter/Android SDK)`, false);

// 5. dart mcp-server handshake (only if configured)
if (mcps.includes('dart-mcp-server')) {
  const cfg = cj.mcpServers['dart-mcp-server'];
  const r = spawnSync(cfg.command, cfg.args || [], {
    env: { ...process.env, ...(cfg.env || {}) }, input: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'verify', version: '1.0' } } }) + '\n',
    encoding: 'utf8', timeout: 30000,
  });
  (r.stdout || '').includes('serverInfo') ? ok('dart mcp-server handshake OK') : bad('dart mcp-server handshake FAILED');
}

// 6. Toolchain (advisory)
const flutter = tryRun(WIN ? 'where flutter' : 'which flutter');
flutter ? ok(`flutter on PATH: ${flutter.split(/\r?\n/)[0]}`) : bad('flutter not on PATH (use full path or add SDK bin to PATH)', false);
const adb = tryRun(WIN ? 'where adb' : 'which adb');
adb ? ok('adb present') : bad('adb missing (Android platform-tools)', false);
const androidBase = (process.env.ANDROID_HOME || (WIN ? join(HOME, 'AppData/Local/Android/Sdk') : join(HOME, 'Android/Sdk'))).replace(/\\/g, '/');
const emulatorExe = join(androidBase, WIN ? 'emulator/emulator.exe' : 'emulator/emulator');
if (existsSync(emulatorExe)) {
  const avds = tryRun(`"${emulatorExe}" -list-avds`);
  avds && avds.trim() ? ok(`AVDs: ${avds.trim().split(/\r?\n/).join(', ')}`) : bad('no AVD created yet (setup creates Pixel_API35)', false);
} else bad('emulator not found', false);

console.log(`\nRESULT: ${passed} passed, ${failed} failed, ${warned} advisory`);
process.exit(failed ? 1 : 0);
