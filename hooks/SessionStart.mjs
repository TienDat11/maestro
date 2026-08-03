#!/usr/bin/env node
// hooks/SessionStart.mjs — restore maestro state AFTER compaction (or a fresh session).
// Protocol (Claude Code v2.1.195): SessionStart fires with source="compact" or "startup".
// On compact source, we read the PreCompact snapshot and emit additional_context so the
// resumed session re-onboards: active flow, cursor, top lessons — one line, not a re-derivation.
import { existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const SKILL_ROOT = join(SCRIPT_DIR, '..');
function resolveStateRoot() {
  if (process.env.MAESTRO_STATE_DIR) return process.env.MAESTRO_STATE_DIR;
  return join(SKILL_ROOT, '.omc', 'maestro');
}
const SNAP_FILE = join(resolveStateRoot(), 'compact-snapshot.json');

let buf = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (c) => (buf += c));
process.stdin.on('end', () => {
  let call = {};
  try { call = JSON.parse(buf || '{}'); } catch { call = {}; }
  const source = call.source || call.startup || 'startup';
  const fromCompact = source === 'compact' || !!call.resume;
  const lines = [];
  // v9 (E20): verified lessons are injected on STARTUP too — not only after compact.
  // Read the store directly (PreCompact snapshot only carries {count, top}).
  try {
    const lessonsPath = join(resolveStateRoot(), 'lessons.json');
    if (existsSync(lessonsPath)) {
      const all = JSON.parse(readFileSync(lessonsPath, 'utf8'));
      const arr = Array.isArray(all) ? all : [];
      const verified = arr.filter((l) => l.verified === true).slice(0, 8);
      if (verified.length) {
        lines.push(`Verified constraints in effect: ${verified.map((l) => `[${l.id}] ${l.rule}`).join(' | ')}`);
      }
    }
  } catch { /* store not ready */ }
  // Compact-resume context: restore the run-card so the resumed session re-onboards.
  if (fromCompact) {
    if (!existsSync(SNAP_FILE)) {
      process.stdout.write(JSON.stringify(lines.length ? { additionalContext: lines.join('\n') } : {}) + '\n');
      process.exit(0);
    }
    let snap = {};
    try { snap = JSON.parse(readFileSync(SNAP_FILE, 'utf8')); } catch {
      process.stdout.write(JSON.stringify(lines.length ? { additionalContext: lines.join('\n') } : {}) + '\n');
      process.exit(0);
    }
    const d = snap.state?.__drive;
    if (snap.activeFlow) lines.push(`Active maestro flow: ${snap.activeFlow}${snap.cursor != null ? ` (cursor at node ${snap.cursor + 1})` : ''}.`);
    if (d?.nodeStatus) {
      const done = d.nodeStatus.filter((s) => s === 'done').length;
      lines.push(`Progress: ${done}/${d.nodeStatus.length} nodes done. Run \`maestro drive status\` for the run-card.`);
    }
    // v9.4: the NEXT undone action — "việc chưa làm" survives the compact, so the
    // resumed session knows exactly what to dispatch next (no context re-derivation).
    if (snap.nextAction && snap.nextAction.node && snap.nextAction.node !== 'DONE') {
      const done = snap.nextAction.done ?? d?.nodeStatus?.filter((s) => s === 'done').length ?? '?';
      const total = d?.nodeStatus?.length ?? '?';
      lines.push(`Next action: node "${snap.nextAction.node}" (${done}/${total} done) — dispatch the ${snap.nextAction.node} step.`);
    }
    // v9.3: step-quality reflection — name the weakest step so the resumed session
    // knows exactly what to re-run before advancing (PRM analog, surfaces step grades).
    if (snap.stepSummary && snap.stepSummary.weakest && snap.stepSummary.avgScore != null) {
      const w = snap.stepSummary.weakest;
      lines.push(`Step quality: avg ${snap.stepSummary.avgScore}/5 — weakest step "${w.node}" (${w.verdict}, ${w.score}/5): ${(w.reasons || []).join(', ')}. Re-run focusing on it.`);
    }
  }
  const ctx = lines.length
    ? `MAESTRO CONTEXT — ${lines.join(' ')}`
    : null;
  process.stdout.write(JSON.stringify(ctx ? { additionalContext: ctx } : {}) + '\n');
  process.exit(0);
});
