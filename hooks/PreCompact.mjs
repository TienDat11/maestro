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

// v9.3 — inline mirror of scripts/maestro.mjs stepGrade (keep in sync) so the compact
// snapshot can carry a step-quality summary without spawning the runtime.
function stepGrade(h) {
  const res = h.result;
  let score = 0, reasons = [];
  const hasEvidence = String(h.evidence || '').length > 10;
  if (res === 'done') {
    const a = Number(h.attempts ?? (h.grade ? undefined : 0)) || 0;
    if (a <= 1) { score = 5; reasons.push('clean first-try'); }
    else if (a === 2) { score = 4; reasons.push('done on round 2 (1 retry)'); }
    else { score = 3; reasons.push(`done after ${a} rounds — wasteful`); }
    if (!hasEvidence) { score -= 1; reasons.push('no evidence recorded'); }
    if (h.escalated) { score -= 0.5; reasons.push('escalated'); }
  } else if (res === 'retry') {
    score = 2; reasons.push('round failed — needs rework');
    if (h.nextHint) reasons.push('has next-attempt hint'); else { score -= 0.5; reasons.push('no next hint'); }
  } else if (res === 'escalate') {
    score = 3; reasons.push('escalated for judgment');
    if (h.evidence) reasons.push('escalation carried evidence'); else score -= 0.5;
  } else if (res === 'blocked') {
    score = 1; reasons.push('blocked');
    if (h.need) reasons.push(`need: ${String(h.need).slice(0, 60)}`);
  } else { score = 0; reasons.push(`unknown result '${res}'`); }
  score = Math.max(0, Math.min(5, Math.round(score * 10) / 10));
  const verdict = score >= 4.5 ? 'EXCELLENT' : score >= 3.5 ? 'GOOD' : score >= 2.5 ? 'OK' : score >= 1.5 ? 'WEAK' : 'FAIL';
  return { score, verdict, reasons };
}
function computeStepSummary(history) {
  const graded = (history || []).map((h) => ({ node: h.node, result: h.result, ...stepGrade(h) }));
  if (!graded.length) return null;
  const n = graded.length;
  const avg = graded.reduce((s, g) => s + g.score, 0) / n;
  const weakest = graded.reduce((w, g) => (g.score < w.score ? g : w), graded[0]);
  return { count: n, avgScore: Math.round(avg * 100) / 100, weakest: { node: weakest.node, score: weakest.score, verdict: weakest.verdict, reasons: weakest.reasons } };
}

// Prune read-trace entries older than the TTL so the resumed session doesn't
// re-inject stale "read" state that masks genuinely-new files.
const READ_TRACE_TTL_MS = 24 * 60 * 60 * 1000;
function pruneReadTrace() {
  try {
    const traceFile = join(STATE_DIR, 'read-trace.json');
    if (!existsSync(traceFile)) return 0;
    const raw = JSON.parse(readFileSync(traceFile, 'utf8'));
    const reads = raw.reads || {};
    const now = Date.now();
    const fresh = Object.entries(reads).filter(([, at]) => Number.isFinite(at) && now - at <= READ_TRACE_TTL_MS);
    if (fresh.length !== Object.keys(reads).length) {
      writeFileSync(traceFile, JSON.stringify({ reads: Object.fromEntries(fresh) }), 'utf8');
      return Object.keys(reads).length - fresh.length;
    }
    return 0;
  } catch { return 0; }
}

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
  // v9.3: step-quality summary + trajectory tail so the resumed session knows the
  // weakest step and can re-run focusing on it before advancing.
  snap.stepSummary = computeStepSummary(d?.history || []);
  snap.trajectoryTail = (d?.history || []).slice(-5).map((h) => ({ node: h.node, result: h.result }));
  // v9.4: next ACTION — the first node not yet done ("việc chưa làm" survives the
  // context wipe). The node NAMES are persisted on __drive at `drive start`.
  if (d?.nodes && d?.nodeStatus) {
    const nextIdx = d.nodeStatus.findIndex((s) => s !== "done");
    snap.nextAction = nextIdx >= 0 && d.nodes[nextIdx]
      ? { node: d.nodes[nextIdx], index: nextIdx, done: d.nodeStatus.filter((s) => s === "done").length }
      : (d.complete ? { node: "DONE", done: true } : null);
  }
  snap.readTracePruned = pruneReadTrace();
  return snap;
}

let buf = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (c) => (buf += c));
process.stdin.on('end', () => {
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
