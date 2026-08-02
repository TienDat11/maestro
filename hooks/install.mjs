// hooks/install.mjs — install/uninstall/status the maestro PreToolUse hook.
// Touches only ~/.claude/settings.json. Idempotent. Preserves other hooks.

import { existsSync, readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const SKILL_ROOT = resolve(SCRIPT_DIR, '..');
const HOOK_PATH = join(SKILL_ROOT, 'hooks', 'PreToolUse.mjs');

function getSettingsPath() {
  if (process.env.CLAUDE_CONFIG_DIR) return join(process.env.CLAUDE_CONFIG_DIR, 'settings.json');
  return join(homedir(), '.claude', 'settings.json');
}

function readSettings() {
  const p = getSettingsPath();
  if (!existsSync(p)) return {};
  try {
    const parsed = JSON.parse(readFileSync(p, 'utf8'));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('settings must be object');
    return parsed;
  } catch (error) {
    throw new Error(`invalid Claude settings at ${p}: ${error.message}`);
  }
}

// A lifecycle entry stores its command at e.hooks[].command, NOT e.command.
// Matching on the top-level e.command silently fails (undefined), which used to
// break dedupe on install and removal on uninstall. Match on the nested command.
// Commands are slash-normalized so a forward-slash write matches a backslash
// probe (FIX 2026-08-03: install now writes C:/… paths to dodge shell mangling).
function hasLifecycleCommand(e, path) {
  const wanted = `node ${slashPath(path)}`;
  return Array.isArray(e?.hooks) && e.hooks.some((h) => slashPath(h.command || '') === wanted);
}

function writeSettings(obj) {
  const p = getSettingsPath();
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, JSON.stringify(obj, null, 2), 'utf8');
}

// Backup the settings file before any write so a bad merge can be rolled back.
function backupSettings() {
  const p = getSettingsPath();
  if (!existsSync(p)) return null;
  const bak = `${p}.maestro-bak-${Date.now()}`;
  copyFileSync(p, bak);
  return bak;
}

// The single source of truth for the PreToolUse matcher — doctor reads this too,
// so it cannot drift from what install actually writes.
// v9.3: clean exact-string form (docs: letters/digits/_/-/space/,/| = exact list).
// The old "tool_name=Read|…" prefix was evaluated as a regex and matched extra tools
// (e.g. TodoWrite via "Write"); the bare list matches exactly the tools we gate.
export const MAESTRO_MATCHER = 'Read|Glob|Grep|Bash|Agent|Task|Edit|Write|MultiEdit|NotebookEdit';
// v9.3: the pre-v9.3 matcher had a "tool_name=" prefix (evaluated as a regex that
// over-matched). install() must purge it too, or migration leaves a stale duplicate.
const LEGACY_MAESTRO_MATCHER = 'tool_name=Read|Glob|Grep|Bash|Agent|Task|Edit|Write|MultiEdit|NotebookEdit';
const PRECOMPACT_PATH = join(SKILL_ROOT, 'hooks', 'PreCompact.mjs');
const SESSIONSTART_PATH = join(SKILL_ROOT, 'hooks', 'SessionStart.mjs');
const POSTTOOLUSE_PATH = join(SKILL_ROOT, 'hooks', 'PostToolUse.mjs');
// PostToolUse is a no-op gate (never blocks) — it only records reads + tool-log.
const POSTTOOLUSE_MATCHER = 'Bash|Read|Write|Edit|MultiEdit|NotebookEdit';

// FIX (2026-08-03): write hook command paths with FORWARD slashes. The harness
// shell layer on Windows was observed stripping backslashes out of a hook command
// path ("C:\...\PreCompact.mjs" → "...\UsersADMIN.claudeskillsmaestrohooksPreCompact.mjs"),
// which made PreCompact fail with MODULE_NOT_FOUND. Node resolves C:/… paths fine.
function slashPath(p) {
  return String(p).replace(/\\/g, '/');
}

function maestroHookEntry() {
  return {
    matcher: MAESTRO_MATCHER,
    hooks: [
      {
        type: 'command',
        command: `node ${slashPath(HOOK_PATH)}`,
        timeout: 5,
      },
    ],
  };
}

function lifecycleHookEntry(hookPath) {
  return {
    matcher: '',  // lifecycle hooks (PreCompact/SessionStart) match on event, not tool
    hooks: [
      {
        type: 'command',
        command: `node ${slashPath(hookPath)}`,
        timeout: 10,
      },
    ],
  };
}

function toolHookEntry(matcher, hookPath, timeout) {
  return {
    matcher,
    hooks: [
      {
        type: 'command',
        command: `node ${slashPath(hookPath)}`,
        timeout: timeout ?? 5,
      },
    ],
  };
}

export function install() {
  const s = readSettings();
  const backupPath = backupSettings();   // G-BACKUP: rollback safety before any settings write
  s.hooks = s.hooks || {};
  // PreToolUse (existing) — purge both the current matcher and the legacy tool_name= form
  s.hooks.PreToolUse = Array.isArray(s.hooks.PreToolUse) ? s.hooks.PreToolUse : [];
  s.hooks.PreToolUse = s.hooks.PreToolUse.filter((e) => e.matcher !== MAESTRO_MATCHER && e.matcher !== LEGACY_MAESTRO_MATCHER);
  s.hooks.PreToolUse.push(maestroHookEntry());
  // PostToolUse — record reads after successful writes (edit-after-write) + tool-log
  s.hooks.PostToolUse = Array.isArray(s.hooks.PostToolUse) ? s.hooks.PostToolUse : [];
  s.hooks.PostToolUse = s.hooks.PostToolUse.filter((e) => e.matcher !== POSTTOOLUSE_MATCHER);
  s.hooks.PostToolUse.push(toolHookEntry(POSTTOOLUSE_MATCHER, POSTTOOLUSE_PATH, 5));
  // PreCompact — flush maestro state before compaction
  s.hooks.PreCompact = Array.isArray(s.hooks.PreCompact) ? s.hooks.PreCompact : [];
  s.hooks.PreCompact = s.hooks.PreCompact.filter((e) => !hasLifecycleCommand(e, PRECOMPACT_PATH));
  s.hooks.PreCompact.push(lifecycleHookEntry(PRECOMPACT_PATH));
  // SessionStart — restore maestro state after compaction / fresh session
  s.hooks.SessionStart = Array.isArray(s.hooks.SessionStart) ? s.hooks.SessionStart : [];
  s.hooks.SessionStart = s.hooks.SessionStart.filter((e) => !hasLifecycleCommand(e, SESSIONSTART_PATH));
  s.hooks.SessionStart.push(lifecycleHookEntry(SESSIONSTART_PATH));
  writeSettings(s);
  return { installed: true, preToolUse: HOOK_PATH, postToolUse: POSTTOOLUSE_PATH, preCompact: PRECOMPACT_PATH, sessionStart: SESSIONSTART_PATH, backupPath };
}

export function uninstall() {
  const s = readSettings();
  let removed = 0;
  if (s.hooks) {
    if (Array.isArray(s.hooks.PreToolUse)) {
      const b1 = s.hooks.PreToolUse.length;
      s.hooks.PreToolUse = s.hooks.PreToolUse.filter((e) => e.matcher !== MAESTRO_MATCHER && e.matcher !== LEGACY_MAESTRO_MATCHER);
      removed += b1 - s.hooks.PreToolUse.length;
    }
    if (Array.isArray(s.hooks.PostToolUse)) {
      const b4 = s.hooks.PostToolUse.length;
      s.hooks.PostToolUse = s.hooks.PostToolUse.filter((e) => e.matcher !== POSTTOOLUSE_MATCHER);
      removed += b4 - s.hooks.PostToolUse.length;
    }
    if (Array.isArray(s.hooks.PreCompact)) {
      const b2 = s.hooks.PreCompact.length;
      s.hooks.PreCompact = s.hooks.PreCompact.filter((e) => !hasLifecycleCommand(e, PRECOMPACT_PATH));
      removed += b2 - s.hooks.PreCompact.length;
    }
    if (Array.isArray(s.hooks.SessionStart)) {
      const b3 = s.hooks.SessionStart.length;
      s.hooks.SessionStart = s.hooks.SessionStart.filter((e) => !hasLifecycleCommand(e, SESSIONSTART_PATH));
      removed += b3 - s.hooks.SessionStart.length;
    }
  }
  writeSettings(s);
  return { removed };
}

export function status() {
  const s = readSettings();
  const preToolUse = (s.hooks && Array.isArray(s.hooks.PreToolUse)) ? s.hooks.PreToolUse.find((e) => e.matcher === MAESTRO_MATCHER) : null;
  const postToolUse = (s.hooks && Array.isArray(s.hooks.PostToolUse)) ? s.hooks.PostToolUse.find((e) => e.matcher === POSTTOOLUSE_MATCHER) : null;
  const preCompact = (s.hooks && Array.isArray(s.hooks.PreCompact)) ? s.hooks.PreCompact.find((e) => hasLifecycleCommand(e, PRECOMPACT_PATH)) : null;
  const sessionStart = (s.hooks && Array.isArray(s.hooks.SessionStart)) ? s.hooks.SessionStart.find((e) => hasLifecycleCommand(e, SESSIONSTART_PATH)) : null;
  return {
    preToolUse: Boolean(preToolUse),
    postToolUse: Boolean(postToolUse),
    preCompact: Boolean(preCompact),
    sessionStart: Boolean(sessionStart),
    version: 'v9.3.0',
  };
}