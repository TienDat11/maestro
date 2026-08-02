// LLM-output layer grader: node grader.mjs <artifactPath>
// The artifact (the agent's produced fix/patch) must contain the required fix marker.
const [artifact] = process.argv.slice(2);
const fs = require('fs');
if (!artifact || !fs.existsSync(artifact)) { console.log('FAIL: artifact missing'); process.exit(1); }
const body = fs.readFileSync(artifact, 'utf8');
const ok = /recount|flyway|phantom|partition/i.test(body);
process.exitCode = ok ? 0 : 1;
console.log(ok ? 'PASS: artifact references the phantom-table fix' : 'FAIL: artifact missing fix markers');
