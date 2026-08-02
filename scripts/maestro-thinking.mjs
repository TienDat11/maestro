// scripts/maestro-thinking.mjs — handler for `maestro.mjs thinking <list|for-lane|show>`.

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const SKILL_ROOT = resolve(SCRIPT_DIR, '..');
const THINKING_DIR = join(SKILL_ROOT, 'skills', 'maestro', 'thinking');

// Lane → recommended frameworks. v5.1 lane names are canonical; v5.0 lane names
// remain as aliases that return the same list as their v5.1 equivalent so
// `thinking for-lane BUILD` and `thinking for-lane IMPLEMENT` resolve identically.
const LANE_RECOMMENDS = {
  // v5.1 canonical lanes (single source of truth).
  ARCHITECT_PLAN: ['pre-mortem', 'reversibility', 'user-pressure', 'first-principles'],
  DISCOVERY:      ['systems-thinking', 'bayesian-updating', 'analogical-reasoning'],
  DEEP_RESEARCH:  ['systems-thinking', 'bayesian-updating', 'analogical-reasoning'],
  IMPLEMENT:      ['pareto-principle', 'bottlenecks', 'critical-path', 'reductionism'],
  DEBUG_DIAG:     ['5-whys-plus', 'ooda-loop', 'root-cause', 'rubber-duck-debugging'],
  FIX:            ['first-principles', 'rubber-duck-debugging', 'root-cause', 'reductionism'],
  CODE_REVIEW:    ['bayesian-updating', 'confirmation-bias', 'inversion', 'adversarial'],
  WRITE_TESTS:    ['inversion', 'pareto-principle', 'critical-path'],
  VERIFY_BATCH_GATE: ['pre-mortem', 'second-order-thinking', 'inversion'],
  PLAN_GATE:      ['pre-mortem', 'inversion', 'user-pressure'],
  LESSON_WRITE:   ['first-principles', 'comparative-advantage'],

  // Aliases for older node names used by flows and worker prompts. Each alias
  // returns the same list as its v5.1 equivalent.
  PLAN:           ['pre-mortem', 'reversibility', 'user-pressure', 'first-principles'],
  BUILD:          ['pareto-principle', 'bottlenecks', 'critical-path', 'reductionism'],
  BUILD_PERSIST:  ['pareto-principle', 'bottlenecks', 'critical-path'],
  BUILD_AUTO:     ['pareto-principle', 'first-principles', 'critical-path'],
  DEBUG:          ['5-whys-plus', 'ooda-loop', 'root-cause', 'rubber-duck-debugging'],
  REVIEW_CODE:    ['bayesian-updating', 'confirmation-bias', 'inversion', 'adversarial'],
  REVIEW_PLAN:    ['pre-mortem', 'inversion', 'user-pressure'],
  QA:             ['bayesian-updating', 'inversion'],
  VERIFY:         ['bayesian-updating', 'inversion', 'verification-before-completion'],
  INTERVIEW:      ['inversion', 'comparative-advantage', 'first-principles'],
  RESEARCH:       ['systems-thinking', 'bayesian-updating', 'analogical-reasoning'],
  GO_NOGO:        ['pre-mortem', 'second-order-thinking', 'reversibility'],
  RELEASE:        ['pre-mortem', 'second-order-thinking'],
  HEAVY:          ['pareto-principle', 'leverage-points'],
  MECHANICAL:     [],
};

export function listThinkingFrameworks() {
  if (!existsSync(THINKING_DIR)) return [];
  return readdirSync(THINKING_DIR, { withFileTypes: true })
    .filter((e) => e.isDirectory() && existsSync(join(THINKING_DIR, e.name, 'SKILL.md')))
    .map((e) => e.name)
    .sort();
}

export function thinkingForLane(lane) {
  return LANE_RECOMMENDS[String(lane || '').toUpperCase()] || [];
}

function showFramework(name) {
  const p = join(THINKING_DIR, name, 'SKILL.md');
  if (!existsSync(p)) return { error: `framework not found: ${name}` };
  return { name, body: readFileSync(p, 'utf8') };
}

function print(o) { process.stdout.write(JSON.stringify(o, null, 2) + '\n'); }

export function thinkingCmd(args) {
  const sub = args[0];
  switch (sub) {
    case 'list':
      print(listThinkingFrameworks());
      break;
    case 'for-lane':
      print(thinkingForLane(args[1]));
      break;
    case 'show':
      print(showFramework(args[1]));
      break;
    default:
      print({
        usage: 'maestro.mjs thinking <list|for-lane <LANE>|show <name>>',
        canonicalLanes: Object.keys(LANE_RECOMMENDS).filter((k) =>
          ['ARCHITECT_PLAN','DISCOVERY','DEEP_RESEARCH','IMPLEMENT','DEBUG_DIAG','FIX','CODE_REVIEW','WRITE_TESTS','VERIFY_BATCH_GATE','PLAN_GATE','LESSON_WRITE','HEAVY','MECHANICAL'].includes(k)
        ),
        aliasLanes: Object.keys(LANE_RECOMMENDS).filter((k) =>
          !['ARCHITECT_PLAN','DISCOVERY','DEEP_RESEARCH','IMPLEMENT','DEBUG_DIAG','FIX','CODE_REVIEW','WRITE_TESTS','VERIFY_BATCH_GATE','PLAN_GATE','LESSON_WRITE','HEAVY','MECHANICAL'].includes(k)
        ),
      });
  }
}