#!/usr/bin/env node
// hooks/PreToolUse.mjs — Claude Code PreToolUse gate for Opus.
// Reads the tool call JSON from stdin, decides allow/deny, prints JSON decision.
// Protocol: stdout = {"decision":"allow|deny","reason":"..."}, exit 0 on either.

import { isOverrideAllowed, recordIntervention } from './overrides.mjs';
import { fileURLToPath } from 'node:url';
import { resolve as pathResolve, dirname, relative, sep, join } from 'node:path';
import { existsSync, readFileSync, writeFileSync, mkdirSync, lstatSync } from 'node:fs';

// v5.1 — Windows path normalization (audit gap 1 / axis 3).
// Hooks receive file_path with backslashes on Windows ("\.omc\\maestro\\context\\plan-x.md").
// Forward-slash-only regexes silently fail to match, blocking Opus from writing
// its own plan files. Normalize once, everywhere a path is regex-tested.
function normalizePath(p) {
  if (!p) return '';
  return String(p).replace(/\\/g, '/');
}

// P0-2: read-before-edit guard. Track read files via session state file.
// Each hook invocation is a fresh process, so in-memory state is impossible.
// Use .omc/maestro/read-trace.json as a session-spanning registry.
// v9.3: honour MAESTRO_STATE_DIR (resolved at CALL time so tests can isolate).
const HOOK_DIR = dirname(fileURLToPath(import.meta.url));
const SKILL_ROOT = pathResolve(HOOK_DIR, '..');
function readTracePath() {
  return process.env.MAESTRO_STATE_DIR
    ? join(process.env.MAESTRO_STATE_DIR, 'read-trace.json')
    : pathResolve(SKILL_ROOT, '.omc', 'maestro', 'read-trace.json');
}

const READ_TRACE_TTL_MS = 24 * 60 * 60 * 1000;

function loadReadTrace() {
  try {
    const f = readTracePath();
    if (existsSync(f)) {
      const raw = readFileSync(f, 'utf8');
      const d = JSON.parse(raw);
      const now = Date.now();
      const reads = Array.isArray(d.reads)
        ? d.reads.filter((entry) => typeof entry === 'string')
        : Object.entries(d.reads || {}).filter(([, at]) => Number.isFinite(at) && now - at <= READ_TRACE_TTL_MS).map(([p]) => p);
      return new Set(reads);
    }
  } catch { /* corrupt file — start fresh */ }
  return new Set();
}

function saveReadTrace(paths) {
  mkdirSync(dirname(readTracePath()), { recursive: true });
  const now = Date.now();
  writeFileSync(readTracePath(), JSON.stringify({ reads: Object.fromEntries([...paths].map((p) => [p, now])) }), 'utf8');
}

// v9.3: absolutize + slash-normalize + lowercase so relative and absolute forms of
// the same file collide in the trace (Read "src/x.ts" then Edit "C:\...\src\x.ts"
// used to be treated as different files → false deny). The hook process cwd is the
// project dir when Claude Code spawns it, so pathResolve(relative) → project file.
function absPath(p) {
  try { return normalizePath(pathResolve(normalizePath(p))).toLowerCase(); } catch { return normalizePath(p).toLowerCase(); }
}

function recordRead(filePath) {
  if (!filePath) return;
  const normalized = absPath(filePath);
  const trace = loadReadTrace();
  trace.add(normalized);
  saveReadTrace(trace);
}

function wasRead(filePath) {
  if (!filePath) return false;
  const normalized = absPath(filePath);
  const trace = loadReadTrace();
  return trace.has(normalized);
}

// P0-2: paths where edit/Write is always allowed regardless of read state
const ALWAYS_ALLOW_WRITE_PATTERNS = [
  /\.omc\/maestro\/context\/plan-.*\.md$/,
  /\.omc\/maestro\/lessons\.json$/,
  /\.omc\/maestro\/state\.json$/,
  /\.omc\/maestro\/read-trace\.json$/,
  /\.omc\/maestro\/reports\/.*\.md$/,
];

const OPUS_MODELS = new Set(['opus', 'opus-commander']);

// ── v9 Task 6 / SF-6: compiled lessons → enforced constraints ──
// Path resolved at CALL time so tests can point MAESTRO_CONSTRAINTS_FILE per-case.
function constraintsPath() {
  return process.env.MAESTRO_CONSTRAINTS_FILE
    || (process.env.MAESTRO_STATE_DIR ? join(process.env.MAESTRO_STATE_DIR, 'constraints', 'constraints.json') : join(SKILL_ROOT, 'constraints', 'constraints.json'));
}

function checkConstraints(tool, input) {
  const CONSTRAINTS = constraintsPath();
  if (!existsSync(CONSTRAINTS)) return null;
  let list = [];
  try { list = JSON.parse(readFileSync(CONSTRAINTS, 'utf8')); } catch { return null; }
  for (const c of list) {
    if (!c.enabled || !c.check) continue;
    const tools = Array.isArray(c.check.tool) ? c.check.tool : [c.check.tool];
    if (c.check.tool && !tools.includes(tool)) continue;
    if (c.check.requireReadFirst) {
      const path = input.filePath || input.path || input.notebook_path;
      if (path && !wasRead(path)) return { decision: 'deny', reason: `CONSTRAINT ${c.id}: ${c.blockReason || c.rule}` };
    }
    if (c.check.pattern) {
      const subject = input.filePath || input.path || input.command || input.notebook_path || '';
      const re = new RegExp(c.check.pattern);
      const matches = re.test(subject);
      // Semantics (Task 6): negate:true = allowlist (block when NOT match); negate:false = deny-list (block when match)
      if (c.check.negate && !matches) return { decision: 'deny', reason: `CONSTRAINT ${c.id}: ${c.blockReason || c.rule}` };
      if (!c.check.negate && matches) return { decision: 'deny', reason: `CONSTRAINT ${c.id}: ${c.blockReason || c.rule}` };
    }
  }
  return null;
}

// Canonical path gate. Relative allowlist never accepts traversal, outside-root paths, or symlink components.
// v9.3: the trust set is now "skill root + the current project cwd" (from the hook input).
// FIX (2026-08-03): the PreToolUse hook input has NO `model` field (docs: session_id,
// transcript_path, cwd, permission_mode, hook_event_name, tool_name, tool_input,
// tool_use_id) — so the main session arrives as model='unknown' and used to hit the
// non-opus gate, which only trusted SKILL_ROOT → every Edit/Write in a real project
// was DENIED ("all tools broke"). Trusting the project cwd restores normal editing
// while lane restrictions (haiku/sonnet) and read-before-edit still gate the work.
const TRUSTED_WRITE_ROOTS = [SKILL_ROOT];
function trustedRoots(call) {
  const roots = [SKILL_ROOT];
  const cwdRaw = String(call.cwd || '').trim();
  if (cwdRaw) {
    try {
      const cwdAbs = pathResolve(cwdRaw);
      if (cwdAbs && !roots.some((r) => normalizePath(r) === normalizePath(cwdAbs))) roots.push(cwdAbs);
    } catch { /* ignore unparseable cwd */ }
  }
  return roots;
}
function canonicalWritePath(raw, roots) {
  if (!raw || typeof raw !== 'string') return null;
  const normalized = normalizePath(raw);
  const absolute = pathResolve(normalized);
  const base = roots || TRUSTED_WRITE_ROOTS;
  if (!base.some((root) => absolute === root || absolute.startsWith(root + sep))) return null;
  // symlink guard only inside the skill-root subtree (skill-owned config files)
  if (absolute === SKILL_ROOT || absolute.startsWith(SKILL_ROOT + sep)) {
    let current = absolute;
    while (current !== SKILL_ROOT && current.startsWith(SKILL_ROOT + sep)) {
      try { if (lstatSync(current).isSymbolicLink()) return null; } catch { break; }
      current = dirname(current);
    }
  }
  return absolute;
}
function allowedWritePath(raw, patterns) {
  const absolute = canonicalWritePath(raw, TRUSTED_WRITE_ROOTS);
  if (!absolute) return false;
  const rel = normalizePath(relative(SKILL_ROOT, absolute)).toLowerCase();
  return patterns.some((re) => re.test(rel));
}

// Bash whitelist: maestro CLI + safe read-only + navigation commands
const ALLOWED_BASH_PATTERNS = [
  /^node maestro\.mjs /,
  /^git (log|status|diff|show)\b/,
  /^ls /,
  /^cat /,
  /^grep /,
  /^find /,
  /^cd /,
  /^pwd$/,
  /^head /,
  /^tail /,
  /^wc /,
  /^stat /,
];

// v5.1 — Opus may Edit/Write ONLY these paths (design §8).
const OPUS_WRITE_ALLOWLIST = [
  /\.omc\/maestro\/context\/plan-.*\.md$/,
  /\.omc\/maestro\/lessons\.json$/,
  /\.omc\/maestro\/state\.json$/,
];

// v5.1 — Sonnet may Edit/Write files within its lane's scope. The single
// implementation here is permissive-by-default but blocks cross-lane writes
// to `.omc/maestro/context/` (Opus plan files).
const SONNET_BLOCKED_PATH_PATTERNS = [
  /\.omc\/maestro\/context\/plan-.*\.md$/,
  /\.omc\/maestro\/lessons\.json$/,
];

// v5.1 — Haiku may NOT edit test files (Sonnet or Opus owns tests).
const HAIKU_BLOCKED_PATH_PATTERNS = [
  /(^|\/)(tests?|__tests__|spec)\//i,
  /\.(test|spec)\.[a-z]+$/i,
];

// Deny shell metacharacters AND dangerous combinations (v4.2 hardened)
const DANGEROUS_BASH_PATTERNS = [
  /[;&|`$<>]/,           // single-char metachars
  /\$\(/,                // $(...) command substitution
  /\b2>&1\b/,            // stderr redirect
  /^\s*\(/,              // leading ( — subshell or arithmetic
  /\|\s*\(/,             // pipe to subshell: | (cmd)
  />\s*\(/,              // process substitution: >(cmd)
  /<\s*\(/,              // process substitution: <(cmd)
  /\\\\/,                // backslash continuation
];

// SF-6 semantic danger detection (ch5:120 — semantic parsing over keyword blacklists):
// catches destructive commands HIDDEN inside otherwise-legitimate shell (find -exec, curl -o).
const SEMANTIC_DANGEROUS = [
  { re: /find\s+[^|&]*?\s*-exec\s+(rm|sh|bash|mkfs|dd|chmod\s+[0-7]{3,4})\b/i, why: 'find -exec hides a destructive command' },
  { re: /(curl|wget)\b[^|&]*?\s+-o\s+(\/etc\/|\.bashrc|\.profile|\.zshrc|\.ssh\/(authorized_keys|config)|crontab)/i, why: 'remote download writing to a system path' },
  { re: /rm\s+-rf\s+\/(?!tmp|var\/tmp)/, why: 'recursive delete near filesystem root' },
  { re: /(sudo\s+)?dd\s+if=.*of=\/dev\/(sda|sdb|sdc|nvme)/i, why: 'dd writing to a raw disk device' },
];

function evaluate(call) {
  const tool = call.tool_name || call.tool;
  const model = call.model || 'unknown';
  const input = call.tool_input || call.input || call.parameters || {};
  // v9.3: main-session context from the hook input — project cwd + permission mode.
  const roots = trustedRoots(call);
  const isBypass = call.permission_mode === 'bypassPermissions' || call.permission_mode === 'dontAsk';

  // ── v9 PREAMBLE CHUNG (every model — NOT the opus-only switch) ─────────────
  // Spawn contract: Agent/Task MUST carry a valid model literal (v6 contract, Task 11),
  // OR use the modern subagent_type routing (current Claude Code Agent/Task API).
  // FIX (2026-08-03): the old Agent({model}) protocol was the only accepted form;
  // the modern Agent tool routes via subagent_type, so strict model-literals-only
  // denied every real Agent/Task call from the main session — that broke all tools.
  if (tool === 'Agent' || tool === 'Task') {
    if (OPUS_MODELS.has(input.model)) return { decision: 'deny', reason: 'opus-spawning-opus is forbidden (cost leak)' };
    if (input.subagent_type) return { decision: 'allow', reason: 'subagent_type routing (modern Agent API)' };
    if (!input.model) return { decision: 'deny', reason: 'spawn contract: Agent() MUST pass model: (haiku|sonnet|opus) or a subagent_type. Use: node maestro.mjs spawn --lane <LANE>' };
    if (!['haiku', 'sonnet', 'opus', 'fable'].includes(input.model)) return { decision: 'deny', reason: `spawn contract: model "${input.model}" not a valid Agent literal` };
  }
  // AI author ban in git commits (Task 17 / user requirement).
  if (tool === 'Bash' && /git commit/.test(input.command || '')) {
    if (/co-authored-by:\s*(claude|openai|anthropic|codex|gpt)|generated with (claude|openai|anthropic|codex)/i.test(input.command))
      return { decision: 'deny', reason: 'AI author lines forbidden in commits (Co-Authored-By/Generated with). Use the team human sign-off.' };
  }
  // Compiled constraints from verified lessons (Task 6 / SF-6).
  const cBlock = checkConstraints(tool, input);
  if (cBlock) return cBlock;
  // SF-6 semantic Bash danger — ALL models (ch5:120): catches hidden destructive commands.
  if (tool === 'Bash') {
    const cmd = String(input.command || '');
    const danger = SEMANTIC_DANGEROUS.find((d) => d.re.test(cmd));
    if (danger) return { decision: 'deny', reason: `bash: ${danger.why}` };
  }
  // ────────────────────────────────────────────────────────────────────────────

  // P0-2: record reads for the read-before-edit guard — ALL models, not opus-only.
  // FIX (2026-08-03): reads were tracked only for opus, but the non-opus branch
  // ALSO checks wasRead() → the main session could never edit an existing file
  // ("without prior Read" no matter how many times it read). Track every tier.
  if (tool === 'Read') {
    const rp = normalizePath(input.file_path || '');
    if (rp) recordRead(rp);
  }

  const isOpus = OPUS_MODELS.has(model);
  // v9.3: the real Claude Code input has no `model` field, so main-session AND
  // subagent tool calls both arrive as model='unknown'. We cannot distinguish them,
  // so path containment must NOT apply to 'unknown' — the main session legitimately
  // edits project files, ~/.claude config, memory, and skills. Claude Code's own
  // permission system guards dangerous paths; the hook's job here is the quality
  // guard (read-before-edit) + the shared safety gates above. Containment and lane
  // blocks only apply when a real lane model (haiku*/sonnet*) is declared.
  const isLaneModel = model.startsWith('haiku') || model.startsWith('sonnet');
  if (!isOpus) {
    const filePath = normalizePath(input.file_path || input.path || input.notebook_path || '');
    const isWriteTool = tool === 'Edit' || tool === 'Write' || tool === 'MultiEdit' || tool === 'NotebookEdit';
    if (isWriteTool) {
      // 1) containment + lane blocks — only for declared lane models.
      if (isLaneModel) {
        const canonical = canonicalWritePath(filePath, roots);
        if (filePath && !canonical) {
          return { decision: 'deny', reason: `${model} cannot write outside trusted roots (maestro skill root or current project cwd): ${filePath}` };
        }
        if (model.startsWith('haiku') && HAIKU_BLOCKED_PATH_PATTERNS.some((re) => re.test(normalizePath(filePath)))) {
          return { decision: 'deny', reason: `haiku cannot edit test files: ${filePath}` };
        }
        if (model.startsWith('sonnet') && SONNET_BLOCKED_PATH_PATTERNS.some((re) => re.test(normalizePath(filePath)))) {
          return { decision: 'deny', reason: `sonnet cannot write opus plan/lessons: ${filePath}` };
        }
        // read-before-edit (lane): canonical is inside the trusted roots.
        if (canonical && existsSync(canonical) && !ALWAYS_ALLOW_WRITE_PATTERNS.some((re) => re.test(normalizePath(filePath))) && !isBypass && !wasRead(canonical)) {
          return { decision: 'deny', reason: `${model} cannot edit '${filePath}' without prior Read. Use Read tool first, then retry.` };
        }
      } else {
        // main session / 'unknown' / non-lane: no path containment (the user's own
        // permission system guards paths). read-before-edit still applies.
        if (filePath && existsSync(filePath) && !ALWAYS_ALLOW_WRITE_PATTERNS.some((re) => re.test(normalizePath(filePath))) && !isBypass && !wasRead(filePath)) {
          return { decision: 'deny', reason: `${model} cannot edit '${filePath}' without prior Read. Use Read tool first, then retry.` };
        }
      }
    }
    return { decision: 'allow', reason: `non-opus (${model}): path rules passed` };
  }

  // Override path — log all override attempts, allow only when authorized
  if (call.__maestro_allow_override) {
    if (isOverrideAllowed(tool, model, call)) {
      recordIntervention(tool, model, `override-allowed: ${JSON.stringify(input).slice(0, 200)}`);
      return { decision: 'allow', reason: 'override allowed; logged to interventions' };
    }
    recordIntervention(tool, model, `override-denied: ${JSON.stringify(input).slice(0, 200)}`);
    return { decision: 'deny', reason: 'override flag present but not authorized; logged' };
  }

  // P0-2: record reads moved to the shared preamble above (all models).

  switch (tool) {
    case 'Read':
    case 'Glob':
    case 'Grep':
      return { decision: 'allow', reason: `${tool} is whitelisted for opus` };

    case 'Bash': {
      const cmd = String(input.command || '');
      // Check dangerous patterns first (security gate)
      const matched = DANGEROUS_BASH_PATTERNS.filter((re) => re.test(cmd));
      if (matched.length) {
        return { decision: 'deny', reason: `bash hits dangerous pattern(s): ${matched.map(r => r.source).slice(0, 3).join(', ')}` };
      }
      const ok = ALLOWED_BASH_PATTERNS.some((re) => re.test(cmd));
      return ok
        ? { decision: 'allow', reason: 'bash on opus whitelist' }
        : { decision: 'deny', reason: `bash command not on opus whitelist: ${cmd.slice(0, 80)}` };
    }

    case 'Agent':
    case 'Task': {
      if (OPUS_MODELS.has(input.model)) {
        return { decision: 'deny', reason: 'opus-spawning-opus is forbidden (cost leak)' };
      }
      return { decision: 'allow', reason: 'subagent to non-opus tier is allowed' };
    }

    case 'Edit':
    case 'Write':
    case 'MultiEdit':
    case 'NotebookEdit': {
      const filePath = normalizePath(input.file_path || input.path || input.notebook_path || '');
      // Opus (in main): allow only the v5.1 plan/lessons/state paths.
      if (allowedWritePath(filePath, OPUS_WRITE_ALLOWLIST)) {
        const canonical = canonicalWritePath(filePath);
        // P0-2: read-before-edit guard — supplemental check after tier rule passes
        if (isOpus && canonical && existsSync(canonical) && !isBypass && !wasRead(canonical) && !allowedWritePath(canonical, ALWAYS_ALLOW_WRITE_PATTERNS)) {
          return { decision: 'deny', reason: `opus cannot edit '${filePath}' without prior Read of that file. Use Read tool first, then retry this Edit.` };
        }
        return { decision: 'allow', reason: `opus write to v5.1-allowed path: ${filePath}` };
      }
      return { decision: 'deny', reason: `opus cannot edit '${filePath || '<no-path>'}' directly (v5.1: only plan-*.md / lessons.json / state.json). Dispatch to a worker via maestro.mjs brief.` };
    }

    default:
      return { decision: 'deny', reason: `unknown tool ${tool}; fail closed` };
  }
}

// v9.3 FIX (2026-08-03): PreToolUse JSON output must use hookSpecificOutput.
// The deprecated top-level {decision, reason} fails Claude Code's schema validation
// → "Hook JSON output validation failed — (root): Invalid input" on EVERY tool call.
//
//   deny  → hookSpecificOutput.permissionDecision="deny" (blocks the tool)
//   allow → return {} — "staying silent doesn't approve it": the tool proceeds
//           through the NORMAL permission flow. Emitting permissionDecision="allow"
//           would auto-approve and silently bypass the user's own permission rules
//           (a permission hole — see lean-ctx#1264).
function toHookOutput(r) {
  if (!r) return {};
  if (r.decision === 'deny') {
    return {
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'deny',
        permissionDecisionReason: String(r.reason || 'blocked by maestro PreToolUse gate'),
      },
    };
  }
  // allow / passthrough / no decision → stay silent; normal permission flow applies.
  return {};
}

// Export for unit tests. Side-effect stdin wiring MUST stay behind a main-module
// guard — importing this file from maestro.test.mjs would otherwise leave an open
// stdin 'data'/'end' listener and prevent node --test from exiting cleanly.
export { evaluate, toHookOutput };
export const __test__ = { evaluate, toHookOutput };

function isMainModule() {
  try {
    const entry = process.argv[1];
    if (!entry) return false;
    return fileURLToPath(import.meta.url) === pathResolve(entry);
  } catch {
    return false;
  }
}

if (isMainModule()) {
  let buf = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (c) => (buf += c));
  process.stdin.on('end', () => {
    let call = {};
    try {
      call = JSON.parse(buf || '{}');
    } catch {
      call = {};
    }
    // For unit tests, allow CLI dispatch via argv
    if (process.argv[2] === '--test') {
      call = JSON.parse(process.argv[3] || '{}');
    }
    const r = evaluate(call);
    process.stdout.write(JSON.stringify(toHookOutput(r)) + '\n');
    process.exit(0);
  });
}
