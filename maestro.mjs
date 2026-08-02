#!/usr/bin/env node
// Root CLI launcher — delegates to scripts/maestro.mjs.
// FIX (2026-08-03): SKILL.md + the PreToolUse bash allowlist both use `node maestro.mjs`,
// but the real runtime lives in scripts/. A thin launcher here makes `node maestro.mjs <cmd>`
// work from the skill root instead of failing with MODULE_NOT_FOUND.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const target = fileURLToPath(new URL('./scripts/maestro.mjs', import.meta.url));
const res = spawnSync(process.execPath, [target, ...process.argv.slice(2)], { stdio: 'inherit' });
process.exit(res.status === null ? 1 : res.status);
