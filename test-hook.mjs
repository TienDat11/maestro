// test-hook.mjs — smoke test for hooks/PreToolUse.mjs evaluate
import { evaluate } from './hooks/PreToolUse.mjs';

const cases = [
  { name: 'opus read allowed', call: { tool: 'Read', model: 'opus', input: { path: '/any' } }, want: 'allow' },
  { name: 'opus edit denied', call: { tool: 'Edit', model: 'opus', input: { path: '/src/foo.ts' } }, want: 'deny', reasonMatch: /dispatch to a worker/i },
  { name: 'opus bash git status allowed', call: { tool: 'Bash', model: 'opus', input: { command: 'git status' } }, want: 'allow' },
  { name: 'opus bash npm install denied', call: { tool: 'Bash', model: 'opus', input: { command: 'npm install' } }, want: 'deny' },
  { name: 'opus spawn opus denied', call: { tool: 'Agent', model: 'opus', input: { model: 'opus' } }, want: 'deny', reasonMatch: /opus-spawning-opus/i },
  { name: 'opus spawn sonnet allowed', call: { tool: 'Agent', model: 'opus', input: { model: 'sonnet' } }, want: 'allow' },
  { name: 'opus edit override allowed + logged', call: { tool: 'Edit', model: 'opus', input: { path: '/tmp/x' }, __maestro_allow_override: true }, want: 'allow' },
  { name: 'sonnet read (non-opus) allowed', call: { tool: 'Read', model: 'sonnet', input: { path: '/any' } }, want: 'allow' },
];

let failed = 0;
for (const { name, call, want, reasonMatch } of cases) {
  const r = evaluate(call);
  const ok = r.decision === want && (!reasonMatch || reasonMatch.test(r.reason));
  console.log((ok ? 'OK  ' : 'FAIL') + ' ' + name + ' -> ' + JSON.stringify(r));
  if (!ok) failed++;
}
if (failed > 0) { console.error(failed + ' failed'); process.exit(1); }
console.log('ALL OK');
