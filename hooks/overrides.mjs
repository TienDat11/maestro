// hooks/overrides.mjs — manages --allow-override allowlist and intervention audit log.
// Zero deps, ESM. Called from hooks/PreToolUse.mjs and unit tests.

import { appendFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
// STATE_DIR points to the maestro state root (re-uses scripts/maestro.mjs resolution)
function getStateDir() {
  return process.env.MAESTRO_STATE_DIR
    ? process.env.MAESTRO_STATE_DIR
    : join(SCRIPT_DIR, '..', '.omc', 'maestro');
}
export const STATE_DIR = getStateDir();

export function isOverrideAllowed(toolName, _model, callSite) {
  // v4: override path is allowlisted — only safe tools permitted even with flag.
  // Edit/Write/Agent/Task remain hard-blocked to preserve cost discipline.
  if (!callSite || !callSite.__maestro_allow_override) return false;
  const SAFE_TOOLS = new Set(['Read', 'Glob', 'Grep', 'Bash']);
  if (!SAFE_TOOLS.has(toolName)) return false;
  if (toolName === 'Bash') {
    const cmd = String(callSite?.input?.command || callSite?.parameters?.command || '');
    // Override only for PreToolUse bypass; Bash allowed via ALLOW regex
    const SAFE_BASH = [/^node maestro\.mjs /];
    if (!SAFE_BASH.some(re => re.test(cmd))) return false;
  }
  return true;
}

export function recordIntervention(toolName, model, reason) {
  const stateDir = getStateDir();
  const f = join(stateDir, 'interventions.jsonl');
  mkdirSync(stateDir, { recursive: true });
  const entry = {
    ts: new Date().toISOString(),
    tool: toolName,
    model: model,
    reason: String(reason || '').slice(0, 500),
  };
  appendFileSync(f, JSON.stringify(entry) + '\n', 'utf8');
}
