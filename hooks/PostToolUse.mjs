#!/usr/bin/env node
// hooks/PostToolUse.mjs — context-friendly post-tool bookkeeping (ai-agent-book:
// "tools are the hands/feet of the LLM — good hands let the head do more").
// Runs AFTER a tool succeeds. NEVER blocks. Always exits 0. Fast (no network).
//
// What it does:
//  1. edit-after-write ergonomics — after a successful Write/Edit/MultiEdit the
//     model demonstrably knows the file's contents, so record it as "read" in the
//     same read-trace PreToolUse uses. A follow-up Edit then isn't falsely denied
//     by the read-before-edit guard ("edit the file you just wrote" flow).
//  2. compact session tool-log — appends {ts, tool, target} to
//     .omc/maestro/tool-log.jsonl for `audit` / learning. Truncated to 160 chars
//     so a long command never floods the log. Append-only, cheap.
//
// Protocol: stdin JSON {tool_name, tool_input, tool_response, tool_use_id, cwd, …}.
// PostToolUse returns top-level decision/reason; omitting means "no decision" (the
// tool already ran — we can't block anyway). We always output `{}`.

import { existsSync, readFileSync, writeFileSync, mkdirSync, appendFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const SKILL_ROOT = resolve(SCRIPT_DIR, '..');
function stateDir() {
  return process.env.MAESTRO_STATE_DIR || join(SKILL_ROOT, '.omc', 'maestro');
}
const TOOL_LOG_FILE = join(stateDir(), 'tool-log.jsonl');
function readTracePath() { return join(stateDir(), 'read-trace.json'); }

const READ_TRACE_TTL_MS = 24 * 60 * 60 * 1000;

function normalizePath(p) { return String(p || '').replace(/\\/g, '/'); }
function absPath(p) {
  try { return normalizePath(resolve(normalizePath(p))).toLowerCase(); } catch { return normalizePath(p).toLowerCase(); }
}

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

function recordRead(filePath) {
  if (!filePath) return;
  const normalized = absPath(filePath);
  const trace = loadReadTrace();
  trace.add(normalized);
  saveReadTrace(trace);
}

// PostToolUse receives tool_response; we never block — this function only returns
// a compact "handled" marker for unit tests.
export function handlePostToolUse(call) {
  const tool = call.tool_name || call.tool || '';
  const input = call.tool_input || call.input || call.parameters || {};
  const handled = [];

  // 1) edit-after-write → record as read so the next Edit on the same file is allowed.
  if (['Write', 'Edit', 'MultiEdit', 'NotebookEdit'].includes(tool)) {
    const p = input.file_path || input.path || input.notebook_path || '';
    if (p) { recordRead(p); handled.push('read-recorded'); }
  }

  // 2) compact tool-log (audit / learning). Wrap in try/catch so a full disk or a
  //    locked file never interrupts the turn.
  try {
    mkdirSync(stateDir(), { recursive: true });
    let target = '';
    if (tool === 'Bash') target = String(input.command || '').replace(/\s+/g, ' ').slice(0, 160);
    else target = String(input.file_path || input.path || input.notebook_path || '').slice(0, 160);
    appendFileSync(TOOL_LOG_FILE, JSON.stringify({ ts: Date.now(), t: tool, x: target }) + '\n', 'utf8');
    handled.push('logged');
  } catch { /* never block the turn */ }

  return { handled };
}

// main-module guard so unit tests can import handlePostToolUse without stdin wiring.
function isMainModule() {
  try {
    const entry = process.argv[1];
    if (!entry) return false;
    return fileURLToPath(import.meta.url) === resolve(entry);
  } catch { return false; }
}

if (isMainModule()) {
  let buf = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (c) => (buf += c));
  process.stdin.on('end', () => {
    let call = {};
    try { call = JSON.parse(buf || '{}'); } catch { call = {}; }
    try { handlePostToolUse(call); } catch { /* never block the turn */ }
    // No decision — the tool already ran. `{}` keeps PostToolUse a no-op gate.
    process.stdout.write(JSON.stringify({}) + '\n');
    process.exit(0);
  });
}
