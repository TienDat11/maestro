#!/usr/bin/env node
// bin/install.mjs — npx entrypoint: `npx -y github:TienDat11/maestro`
// Ensures maestro lives at ~/.claude/skills/maestro (the live install path),
// then hands off to scripts/setup.mjs which does the idempotent full setup.
import { existsSync, cpSync, mkdirSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DEST = join(homedir(), '.claude', 'skills', 'maestro');
const COPY_FILTER = (s) => !/[\\/](\.omc|\.git|node_modules)([\\/]|$)/.test(s);

console.log('== Maestro installer ==');
console.log(`source: ${SRC}`);

// If running from an npx temp copy, replicate to the stable skills dir.
if (resolve(SRC) !== resolve(DEST)) {
  if (existsSync(DEST)) {
    console.log(`maestro already present at ${DEST} — updating (full tree, state preserved via filter)`);
    cpSync(SRC, DEST, { recursive: true, force: true, filter: COPY_FILTER });
  } else {
    mkdirSync(dirname(DEST), { recursive: true });
    cpSync(SRC, DEST, { recursive: true, filter: COPY_FILTER });
    console.log(`installed maestro to ${DEST}`);
  }
}

// Hand off to the full setup (interactive key prompts + MCP/hooks merge + verify).
const r = spawnSync(process.execPath, [join(DEST, 'scripts', 'setup.mjs'), ...process.argv.slice(2)], { stdio: 'inherit' });
process.exit(r.status ?? 1);
