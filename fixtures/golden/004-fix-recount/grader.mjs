// LLM-output layer grader (ESM): node grader.mjs <artifactPath>
import { existsSync, readFileSync } from 'node:fs';
const [artifact] = process.argv.slice(2);
if (!artifact || !existsSync(artifact)) { console.log('FAIL: artifact missing'); process.exit(1); }
const body = readFileSync(artifact, 'utf8');
const ok = /recount|flyway|phantom|partition/i.test(body);
process.exitCode = ok ? 0 : 1;
console.log(ok ? 'PASS: artifact references the phantom-table fix' : 'FAIL: artifact missing fix markers');
