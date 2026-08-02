// Grader: node grader.mjs <lane> <confidence> — exit 0 = pass
const [lane, conf] = process.argv.slice(2);
const want = "MECHANICAL";
const okLane = (lane || "").toUpperCase() === want;
const okConf = Number(conf || 0) >= 0.2;
process.exitCode = okLane && okConf ? 0 : 1;
console.log(okLane && okConf ? "PASS" : `FAIL: lane=${lane} want=${want} conf=${conf}`);
