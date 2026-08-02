#!/usr/bin/env node
// hooks/PreCompact.mjs — flush maestro state to a compact snapshot BEFORE context compaction.
// Protocol (Claude Code v2.1.195): stdin = JSON {session_id, transcript_path, cwd, hook_event_name,...};
// stdout = JSON {decision:"approve", ...}; exit 0 = non-blocking, exit 2 = blocking stderr.
//
// Why: compaction wipes the in-context maestro run-card. The .omc/maestro/state.json already
// survives on disk, but a compact snapshot captures the live cursor + last evidence so the
// resumed session re-onboards in one line instead of re-deriving position from memory.
import { existsSync, readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const SKILL_ROOT = join(SCRIPT_DIR, '..');
function resolveStateRoot() {
  if (process.env.MAESTRO_STATE_DIR) return process.env.MAESTRO_STATE_DIR;
  return join(SKILL_ROOT, '.omc', 'maestro');
}
const STATE_DIR = resolveStateRoot();

function snapshot() {
  const snap = { at: new Date().toISOString(), source: 'PreCompact.mjs' };
  // state.json — the drive checkpoint (active flow, cursor, opusSpent, nodeStatus)
  const stateFile = join(STATE_DIR, 'state.json');
  if (existsSync(stateFile)) {
    try { snap.state = JSON.parse(readFileSync(stateFile, 'utf8')); } catch { snap.stateError = 'state.json unreadable'; }
  }
  // drive evidence dir — list recent evidence files (name + mtime), don't inline content (size)
  const driveDir = join(STATE_DIR, 'drive');
  if (existsSync(driveDir)) {
    try {
      snap.driveEvidence = readdirSync(driveDir).slice(-10).map((f) => ({ file: f }));
    } catch { /* ignore */ }
  }
  // artifacts — just the manifest summaries, not content
  const artDir = join(STATE_DIR, 'artifacts');
  if (existsSync(artDir)) {
    try {
      snap.artifacts = readdirSync(artDir).filter((f) => f.endsWith('.meta.json')).map((f) => {
        try { return JSON.parse(readFileSync(join(artDir, f), 'utf8')); } catch { return { file: f }; }
      });
    } catch { /* ignore */ }
  }
  // lessons count + top 3 by hits (so the resumed session knows what to re-inject)
  const lessonsFile = join(STATE_DIR, 'lessons.json');
  if (existsSync(lessonsFile)) {
    try {
      const lessons = JSON.parse(readFileSync(lessonsFile, 'utf8'));
      const arr = Array.isArray(lessons) ? lessons : (lessons.rules || []);
      snap.lessons = { count: arr.length, top: [...arr].sort((a, b) => (b.hits||0)-(a.hits||0)).slice(0, 3).map((l) => ({ lane: l.lane, rule: (l.rule||'').slice(0,120), hits: l.hits||0 })) };
    } catch { /* ignore */ }
  }
  // active lane (from state.__drive or top-level activeLane)
  const d = snap.state?.__drive;
  snap.activeFlow = d?.flow || snap.state?.activeLane || null;
  snap.cursor = d?.cursor ?? null;
  return snap;
}

let buf = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (c) => (buf += c));
process.stdin.on('end', () => {
  let call = {};
  try { call = JSON.parse(buf || '{}'); } catch { call = {}; }
  try {
    mkdirSync(STATE_DIR, { recursive: true });
    const snap = snapshot();
    const file = join(STATE_DIR, 'compact-snapshot.json');
    writeFileSync(file, JSON.stringify(snap, null, 2), 'utf8');
    process.stdout.write(JSON.stringify({
      decision: 'approve',
      reason: `maestro state snapshotted to ${file} (activeFlow=${snap.activeFlow}, cursor=${snap.cursor}, lessons=${snap.lessons?.count||0})`,
      suppressOutput: true,
    }) + '\n');
  } catch (e) {
    // Never block compaction on a snapshot failure — compaction must proceed.
    process.stdout.write(JSON.stringify({ decision: 'approve', reason: `maestro snapshot failed (non-blocking): ${e.message}` }) + '\n');
  }
  process.exit(0);
});
