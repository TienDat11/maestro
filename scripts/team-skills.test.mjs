// maestro team-skills — unit + integration tests (node:test).
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import os from "node:os";

import {
  slugify,
  parseCommitLog,
  computeCoChanges,
  rankAuthors,
  validateSkillFrontmatter,
  redactSecrets,
  looksLikeSecretDump,
  teamSkillsCmd,
} from "./team-skills.mjs";

// ---------------------------------------------------------------------------
// slugify
// ---------------------------------------------------------------------------

test("slugify normalizes names to kebab-case", () => {
  assert.equal(slugify("My Awesome Repo"), "my-awesome-repo");
  assert.equal(slugify("Foo_bar  Baz"), "foo-bar-baz");
  assert.equal(slugify("  Leading Trailing  "), "leading-trailing");
  assert.equal(slugify("Tôi  đang  làm"), "toi-ang-lam"); // unicode → hyphens (NFKD strips only combining marks)
  assert.equal(slugify("X-->Y"), "x-y");
  assert.equal(slugify("  --  "), ""); // degenerate → empty
  assert.equal(slugify("maestro"), "maestro");
});

// ---------------------------------------------------------------------------
// parseCommitLog
// ---------------------------------------------------------------------------

test("parseCommitLog splits a synthetic 3-commit log", () => {
  const LOG = [
    "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\tAlice\talice@example.com\t2026-01-01\tfeat: add parser",
    "",
    "src/parser.js",
    "test/parser.test.js",
    "",
    "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb\tBob\tbob@example.com\t2026-01-02\tfix: crash on empty input",
    "",
    "src/parser.js",
    "",
    "cccccccccccccccccccccccccccccccccccccccc\tAlice\talice@example.com\t2026-01-03\tchore: bump deps",
    "",
    "package.json",
    "",
  ].join("\n");
  const commits = parseCommitLog(LOG);
  assert.equal(commits.length, 3);
  assert.equal(commits[0].hash, "a".repeat(40));
  assert.equal(commits[0].author, "Alice");
  assert.equal(commits[0].email, "alice@example.com");
  assert.equal(commits[0].date, "2026-01-01");
  assert.equal(commits[0].subject, "feat: add parser");
  assert.deepEqual(commits[0].files, ["src/parser.js", "test/parser.test.js"]);
  assert.equal(commits[1].author, "Bob");
  assert.deepEqual(commits[1].files, ["src/parser.js"]);
  assert.deepEqual(commits[2].files, ["package.json"]);
  assert.deepEqual(parseCommitLog(""), []);
  assert.deepEqual(parseCommitLog("no headers here\njust text\n"), []);
});

// ---------------------------------------------------------------------------
// computeCoChanges
// ---------------------------------------------------------------------------

test("computeCoChanges counts pairs, applies minCount, skips generated paths", () => {
  const lists = [
    ["src/a.js", "src/b.js"],
    ["src/a.js", "src/b.js"],
    ["src/a.js", "src/c.js"],
    ["src/a.js", "node_modules/x/index.js"],
    ["src/a.js", "package-lock.json"],
    ["src/a.js", "dist/bundle.js", "src/b.js"],
  ];
  const res = computeCoChanges(lists, { minCount: 2, top: 15 });
  // node_modules/package-lock/dist dropped → only (a,b) survives with count 3
  assert.deepEqual(res, [{ pair: ["src/a.js", "src/b.js"], count: 3 }]);
});

test("computeCoChanges minCount filter + top cap", () => {
  const lists = [
    ["f1", "f2"],
    ["f1", "f2"],
    ["f1", "f3"],
    ["f2", "f3"],
    ["f2", "f3"],
  ];
  const res = computeCoChanges(lists, { minCount: 3, top: 1 });
  assert.deepEqual(res, []); // f1-f2=2, f1-f3=1, f2-f3=2 — none reaches minCount 3
  assert.equal(computeCoChanges(lists, { minCount: 2, top: 1 }).length, 1);
});

// ---------------------------------------------------------------------------
// rankAuthors
// ---------------------------------------------------------------------------

test("rankAuthors orders by seniorScore with bounds 0-100", () => {
  const stats = [
    { author: "A", commits: 10, distinctFiles: 50, mergesAuthored: 5 },
    { author: "B", commits: 5, distinctFiles: 10, mergesAuthored: 1 },
    { author: "C", commits: 2, distinctFiles: 5, mergesAuthored: 0 },
  ];
  const ranked = rankAuthors(stats);
  assert.deepEqual(ranked.map((r) => r.author), ["A", "B", "C"]);
  assert.equal(ranked[0].seniorScore, 100); // 45*1 + 35*1 + 20*1
  for (const r of ranked) {
    assert.ok(r.seniorScore >= 0 && r.seniorScore <= 100, `score ${r.seniorScore} in bounds`);
  }
  assert.ok(ranked[0].seniorScore > ranked[1].seniorScore);
  assert.ok(ranked[1].seniorScore > ranked[2].seniorScore);
});

test("rankAuthors handles empty + zero-scale inputs", () => {
  assert.deepEqual(rankAuthors([]), []);
  const zero = rankAuthors([{ author: "X", commits: 0, distinctFiles: 0, mergesAuthored: 0 }]);
  assert.equal(zero.length, 1);
  assert.equal(zero[0].seniorScore, 0);
});

// ---------------------------------------------------------------------------
// validateSkillFrontmatter
// ---------------------------------------------------------------------------

test("validateSkillFrontmatter accepts a good SKILL.md", () => {
  const text = "---\nname: my-skill\ndescription: Use when you need to do the thing\n---\n\n# body";
  assert.deepEqual(validateSkillFrontmatter(text), { ok: true, errors: [] });
});

test("validateSkillFrontmatter rejects a bad name", () => {
  const text = "---\nname: My Skill\ndescription: Use when X\n---";
  const r = validateSkillFrontmatter(text);
  assert.equal(r.ok, false);
  assert.ok(r.errors.some((e) => /invalid name/.test(e)));
});

test("validateSkillFrontmatter rejects description not starting with 'Use when'", () => {
  const text = "---\nname: my-skill\ndescription: For the thing\n---";
  const r = validateSkillFrontmatter(text);
  assert.equal(r.ok, false);
  assert.ok(r.errors.some((e) => /Use when/.test(e)));
});

test("validateSkillFrontmatter rejects missing frontmatter", () => {
  const r = validateSkillFrontmatter("# just a markdown file\nno frontmatter");
  assert.equal(r.ok, false);
  assert.ok(r.errors.some((e) => /frontmatter/.test(e)));
  assert.equal(validateSkillFrontmatter("").ok, false);
});

// ---------------------------------------------------------------------------
// redactSecrets
// ---------------------------------------------------------------------------

test("redactSecrets replaces secret values", () => {
  assert.equal(redactSecrets("token=abc123"), "token=[REDACTED]");
  assert.equal(redactSecrets("api_key=superSecretValue"), "api_key=[REDACTED]");
  assert.equal(redactSecrets("password: hunter2"), "password:[REDACTED]");
  assert.equal(redactSecrets("Authorization: Bearer xyz123"), "Authorization:[REDACTED]");
  assert.equal(redactSecrets("secret = s3cret"), "secret =[REDACTED]");
  assert.equal(redactSecrets("just a normal line with no secrets"), "just a normal line with no secrets");
  assert.equal(redactSecrets(""), "");
  assert.equal(redactSecrets(null), null);
});

test("looksLikeSecretDump flags subjects with >=3 secret patterns", () => {
  assert.equal(looksLikeSecretDump("token=a secret=b password=c"), 3);
  assert.equal(looksLikeSecretDump("clean commit message"), 0);
  assert.equal(looksLikeSecretDump("token=one token=two"), 2);
});

// ---------------------------------------------------------------------------
// Integration: mine on a real temp git repo
// ---------------------------------------------------------------------------

test("mine on a temp git repo produces a report + brief with 2 authors", { timeout: 60000 }, async () => {
  const gitCheck = spawnSync("git", ["--version"], { encoding: "utf8" });
  if (gitCheck.status !== 0) {
    console.log("SKIP: git not available in this environment");
    return;
  }
  const tmp = mkdtempSync(join(os.tmpdir(), "team-skills-"));
  const state = join(tmp, "state");
  const gitRun = (args) => {
    const res = spawnSync("git", args, { cwd: tmp, encoding: "utf8" });
    if (res.status !== 0) throw new Error(`git ${args.join(" ")} failed: ${res.stderr}`);
    return res;
  };
  try {
    gitRun(["init", "-b", "main"]);
    writeFileSync(join(tmp, "a.txt"), "hello\n");
    gitRun(["-c", "user.name=Alice", "-c", "user.email=alice@example.com", "-c", "commit.gpgsign=false", "add", "-A"]);
    gitRun(["-c", "user.name=Alice", "-c", "user.email=alice@example.com", "-c", "commit.gpgsign=false", "commit", "-m", "feat: add a.txt"]);
    writeFileSync(join(tmp, "a.txt"), "hello2\n");
    writeFileSync(join(tmp, "b.txt"), "world\n");
    gitRun(["-c", "user.name=Bob", "-c", "user.email=bob@example.com", "-c", "commit.gpgsign=false", "add", "-A"]);
    gitRun(["-c", "user.name=Bob", "-c", "user.email=bob@example.com", "-c", "commit.gpgsign=false", "commit", "-m", "fix: update a and add b"]);

    const prev = process.env.MAESTRO_STATE_DIR;
    process.env.MAESTRO_STATE_DIR = state;
    let report;
    try {
      report = await teamSkillsCmd(["mine", "--repo", tmp, "--json"]);
    } finally {
      if (prev === undefined) delete process.env.MAESTRO_STATE_DIR;
      else process.env.MAESTRO_STATE_DIR = prev;
    }

    assert.ok(report, "mine should return the report object");
    assert.equal(report.authors.length, 2, `expected 2 authors, got ${report.authors.length}`);
    assert.equal(report.analyzedCommits, 2);
    assert.ok(report.authors.some((a) => a.author === "Alice"));
    assert.ok(report.authors.some((a) => a.author === "Bob"));

    const reportPath = join(state, "team-skills", `${report.repoSlug}-report.md`);
    const briefPath = join(state, "team-skills", `${report.repoSlug}-brief.md`);
    assert.ok(existsSync(reportPath), `report file should exist: ${reportPath}`);
    assert.ok(existsSync(briefPath), `brief file should exist: ${briefPath}`);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});
