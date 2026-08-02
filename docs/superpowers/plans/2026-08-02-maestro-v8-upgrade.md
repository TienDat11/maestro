# Maestro v8 Upgrade — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Nâng cấp skill `maestro` từ "docs đẹp / runtime một phần" thành hệ điều phối agents thực sự tự-load, học có đánh giá, có harness đo được, và có code-graph thật (gitnexus + graphify) + MCP AI Box cho vision/search.

**Architecture:** 4 trụ chính:
1. **Fix foundation** — cài hooks vào `~/.claude/settings.json` (Claude Code không đọc `.claude/settings.json` nội bộ skill), fix 2 bug CLI, sửa model-string drift.
2. **Rewire learning layer** — từ "lesson = prose hy vọng" sang "Executable Experience" 3 lớp: trajectory (bất biến) → lesson (có đánh giá + decay + curation) → constraint (compiled, ENFORCED bởi PreToolUse hook + test).
3. **Make harness real** — golden fixtures + grader + `harness run|trend|compare` + baseline + regression gates.
4. **Real code graph** — sourcemap.json có `nodes/edges`, tích hợp gitnexus MCP + graphify; cài aibox MCP (vision e2e + google_search deep search).

**Tech Stack:** Node.js (ESM `.mjs`, đã có), Claude Code hooks (`~/.claude/settings.json`), MCP (aibox + gitnexus), git, Windows bash (mọi lệnh phải chạy trên bash Git).

## Global Constraints

- **Windows + bash**: mọi path dùng `/c/...` hoặc forward-slash; không script `sh`-only; `cmd /c npx` cho MCP trên Windows.
- **Agent tool model values**: chỉ nhận `sonnet | opus | haiku | fable` — mọi chuỗi model khác trong SKILL.md/references/spawn-contract là bug cần sửa hoặc chú thích là gateway alias.
- **Runtime wins**: `scripts/maestro.mjs` là source of truth; SKILL.md/references phải mirror runtime. Khi bất đồng, sửa doc theo runtime (không ngược lại).
- **Hooks đích thật**: chỉ `~/.claude/settings.json` (hoặc `$CLAUDE_CONFIG_DIR/settings.json`) mới được Claude Code đọc. Skill-local settings không được đọc.
- **TDD**: mọi task mở đầu bằng test fail → implement → test pass.
- **KHÔNG phá hooks/cấu hình user có sẵn**: merge idempotent, giữ nguyên hooks khác, backup trước khi ghi.
- **MCP aibox key**: user đã có key AI Box (`sk-...`). Key đi qua env `AIBOX_API_KEY` cho skill — KHÔNG hardcode key vào file skill.
- **Phạm vi lesson khi retrieval**: lesson `scope: project` chỉ inject trong đúng project đó; `scope: global` mới inject mọi nơi. Lesson rỗng/meaningless bị curator xóa.

---

## Tóm tắt chẩn đoán (bằng chứng đã thu thập)

| Khu vực | Verdict | Bằng chứng |
|---|---|---|
| Auto-load | **FAIL** | `doctor` → `hook: fail`; `~/.claude/settings.json` không có key `hooks`; hooks nằm ở `.claude/settings.json` nội bộ skill (Claude Code không đọc) |
| Harness | **VAPOR** | `harness` chỉ nhận `scaffold`; 6-layer eval + regression gates + canary trong `references/harness.md` không có code; không golden dataset/grader/baseline |
| Loop | **PARTIAL** | `PLAN_GATE_MAX_ROUNDS`/`VERIFY_BATCH_GATE_MAX_ROUNDS` = const thật (dòng 91-92); `LOOP_POLICIES` có; nhưng không baseline số liệu loop thực |
| Graph | **VAPOR** | sourcemap.json chỉ metadata (`projectId, stack, gates...`), KHÔNG có `nodes/edges/imports/symbols`; grep `gitnexus|graphify` trong code = 0 |
| Reflection/Lessons | **PARTIAL→FAIL ngầm** | 50 lessons, **35/50 zero-hit**; L036 rule rỗng `graph_ppr_lock_async_contract`; L051 project-specific (Flyway 39/43/47) bị inject vào MỌI brief; lessons chỉ prose, không compiled thành constraint; injection dựa vào hook (đang FAIL); `lessons relevant --lane X` trả `lane:"--LANE"` (bug parse) |
| Spawn contract | **PARTIAL** | PreToolUse chặn opus-spawn-opus + path rules — nhưng hook chưa cài nên không hoạt động; không chặn Agent() thiếu `model:` |
| Policy (NOT RL) | **SOLID** | `loadQTable()`/`policyBestAction()` CÓ read-path (dòng 2434, 2770, 3767); Q-table 3 episodes / 9 states |
| Brief injection | **WORKS** | dòng 2594 filter lessons → render vào brief; nhưng vướng noise (L036/L051) + template bug dòng 2660 `${s => s.required...}` |
| Tests | **B** | `doctor` = B (1 lỗi: hook); test suite có nhưng chưa phủ lesson-enforcement |

**Root-cause bài toán "lesson viết rồi vẫn tái phạm"** (theo ai-agent-book ch8): lesson hiện tại = *summarization*, không phải *evaluation*. "Reflection itself is not evidence." Lesson chưa được verify chống lại kết quả môi trường, chưa cross-trajectory, chưa được nén thành ràng buộc thực thi — nên nó là lời khuyên prose mà model có thể bỏ qua. Plan này giải quyết đúng gốc: lesson phải (1) được verify, (2) được curation (decay/dedup/scope), (3) **compile thành constraint mà PreToolUse hook + test ENFORCE** — chứ không chỉ "nhắc nhở".

---

## File Structure

```
C:\Users\ADMIN\.claude\skills\maestro\
├── SKILL.md                                  [MODIFY] frontmatter + docs đúng runtime + bảng External Tools (aibox, gitnexus, graphify)
├── references\
│   ├── harness.md                            [MODIFY] mirror lệnh harness thật
│   ├── learning.md                           [REWRITE] Executable Experience 3 lớp
│   └── spawn-contract.md                     [MODIFY] model values chuẩn + constraint injection
├── scripts\
│   ├── maestro.mjs                           [MODIFY] fix bug, thêm cmd lesson verify/compile/curator, graph build, harness run/trend/compare, brief scope-aware
│   └── maestro.test.mjs                      [MODIFY] thêm test cho mọi thay đổi
├── hooks\
│   ├── install.mjs                           [MODIFY] verify idempotent + backup + scope-aware
│   ├── SessionStart.mjs                      [MODIFY] inject top VERIFIED lessons (lọc verified)
│   └── PreToolUse.mjs                        [MODIFY] đọc constraints.json + BLOCK vi phạm lesson compiled
├── constraints\
│   └── constraints.json                      [NEW] ràng buộc compiled (lesson → rule → action pattern) — nguồn cho PreToolUse
├── fixtures\
│   └── golden\
│       ├── 001-route-parse\spec.md           [NEW]
│       ├── 001-route-parse\task.txt          [NEW]
│       ├── 001-route-parse\grader.mjs        [NEW]
│       └── ... (≥5 golden ban đầu)
├── .omc\maestro\
│   ├── lessons.json                          [MODIFY-schema] +verified/lastUsed/activationRate/scope/constraintId
│   ├── constraints.json                      [NEW] snapshot compiled
│   ├── baseline.json                         [NEW] harness baseline
│   ├── trajectories\{flowId}.jsonl           [NEW] raw trajectory bất biến
│   └── graph\graph.json                      [NEW] code graph từ gitnexus
└── docs\superpowers\plans\2026-08-02-maestro-v8-upgrade.md   [THIS PLAN]
```

---

## Task 1: Auto-load — fix `doctor` matcher mismatch + backup + chạy install

> ⚠️ **Sửa từ self-review:** `hooks/install.mjs` ĐÃ tồn tại và đúng (export `install/uninstall/status`, idempotent, matcher `tool_name=Read|Glob|...`). Test "v3 hook install is idempotent" đã có (line 454). **KHÔNG viết lại module.** Hai việc thật:
> 1. **Bug `doctor`**: dòng 5332 kiểm tra `e.matcher === 'model=opus*'` nhưng install.mjs ghi matcher `tool_name=...` → doctor LUÔN báo `hook: fail` dù cài thành công. Unify matcher qua 1 constant.
> 2. **install.mjs chưa có backup** → thêm backup trước khi ghi.
> 3. Auto-install (line 5235-5257) tồn tại nhưng `~/.claude/settings.json` hiện `hooks: {}` — auto-install đã không chạy được. Chạy thủ công 1 lần: `node scripts/maestro.mjs hook install`.

**Files:**
- Modify: `scripts/maestro.mjs` (dòng 5332 doctor check + line 5235-5257 auto-install)
- Modify: `hooks/install.mjs` (thêm backup; export `MAESTRO_MATCHER` để doctor dùng chung)
- Test: `scripts/maestro.test.mjs`

**Interfaces:**
- Consumes: `hooks/install.mjs` (tồn tại) — `install()`, `status()`.
- Produces: export const `MAESTRO_MATCHER` từ install.mjs; doctor dùng nó; install() có backup trước khi ghi.

- [ ] **Step 1: Viết test fail**

```js
// trong maestro.test.mjs — test install có backup + doctor matcher khớp.
// ⚠️ KHÔNG import MAESTRO_MATCHER trong test (import named-export chưa tồn tại → cả file test 804 dòng crash ở module-load).
// Dùng matcher literal. Cần mở rộng runWith để truyền CLAUDE_CONFIG_DIR (doctor đọc settings thật nếu không).

// Mở rộng helper runWith (sửa trong maestro.test.mjs, dòng ~30):
//   function runWith(stateDir, args, extraEnv = {}) {
//     const r = spawnSync(process.execPath, [MAESTRO, ...args], {
//       env: { ...process.env, MAESTRO_STATE_DIR: stateDir, ...extraEnv }, encoding: "utf8" });
//     return { stdout: r.stdout || "", stderr: r.stderr || "", code: r.status };
//   }

const MAESTRO_MATCHER_LITERAL = 'tool_name=Read|Glob|Grep|Bash|Agent|Task|Edit|Write|MultiEdit|NotebookEdit';

test("doctor hook check uses the same matcher install writes", () => {
  const cfg = mkdtempSync(join(tmpdir(), "maestro-doctor-"));
  try {
    writeFileSync(join(cfg, "settings.json"), JSON.stringify({ hooks: { PreToolUse: [{ matcher: MAESTRO_MATCHER_LITERAL, hooks: [{ type: "command", command: "node x" }] }] } }));
    const stateDir = freshStateDir(); // chỉ tạo state tạm, không chạy doctor với môi trường thật
    const r = runWith(stateDir, ["doctor"], { CLAUDE_CONFIG_DIR: cfg });
    const out = JSON.parse(r.stdout);
    const hookCheck = out.checks.find((c) => c.name === "hook");
    assert.equal(hookCheck.ok, true, `doctor should recognize installed hook, got: ${JSON.stringify(hookCheck)}`);
  } finally { rmSync(cfg, { recursive: true, force: true }); }
});

test("install writes a backup of prior settings.json", () => {
  const cfg = mkdtempSync(join(tmpdir(), "maestro-bak-"));
  try {
    writeFileSync(join(cfg, "settings.json"), JSON.stringify({ env: { X: "1" } }));
    // ⚠️ KHÔNG chạy runFresh(["hook","install"]) — không có CLAUDE_CONFIG_DIR sẽ ghi vào settings.json THẬT.
    // Chỉ gọi runWith với CLAUDE_CONFIG_DIR trỏ cfg.
    const { stateDir } = runFresh(["doctor"]); // stateDir tạm bất kỳ (không chạy hook)
    runWith(stateDir, ["hook", "install"], { CLAUDE_CONFIG_DIR: cfg });
    const files = readdirSync(cfg).filter((f) => f.includes(".maestro-bak"));
    assert.ok(files.length >= 1, "backup file must be created");
  } finally { rmSync(cfg, { recursive: true, force: true }); }
});
```

> Implementer: `readdirSync` chưa import trong test file (thêm vào import fs). Test backup cũng cần `git` không liên quan — không cần. Cả 2 test dùng `CLAUDE_CONFIG_DIR` trỏ thư mục tạm để KHÔNG đụng settings.json thật của user.

- [ ] **Step 2: Chạy — phải FAIL** (doctor check `model=opus*` không khớp; install chưa backup).

Run: `cd 'C:/Users/ADMIN/.claude/skills/maestro' && node --test scripts/maestro.test.mjs 2>&1 | grep -E "doctor|backup|pass |fail "`

- [ ] **Step 3: Implement**

`hooks/install.mjs` — thêm backup + export matcher:

```js
// export matcher để doctor dùng chung (tránh drift)
export const MAESTRO_MATCHER = 'tool_name=Read|Glob|Grep|Bash|Agent|Task|Edit|Write|MultiEdit|NotebookEdit';
// bỏ const trùng ở dòng 43, thay bằng export

// thêm backup trong writeSettings (hoặc trong install trước khi ghi):
import { copyFileSync } from 'node:fs';
function backupSettings(p) {
  if (!existsSync(p)) return null;
  const bak = `${p}.maestro-bak-${Date.now()}`;
  copyFileSync(p, bak);
  return bak;
}
// trong install(): const backupPath = backupSettings(getSettingsPath()); trả kèm { backupPath }.
```

`scripts/maestro.mjs` — doctor check (dòng ~5331):

```js
// import MAESTRO_MATCHER từ install.mjs ở đầu file (đã import status? thêm)
import { MAESTRO_MATCHER } from "../hooks/install.mjs"; // nếu chưa import
// doctor:
const hookOk = settings?.hooks?.PreToolUse?.some(e => e?.matcher === MAESTRO_MATCHER);
```

`scripts/maestro.mjs` — auto-install (line 5235-5257): sau khi `install()` thành công, in `[maestro] hook installed (matcher: tool_name=...)`. Giữ `catch { /* best-effort */ }` nhưng in `[maestro] hook auto-install failed: <err>` để không nuốt lỗi im lặng.

- [ ] **Step 4: Chạy — PASS** + chạy thật

Run: `cd 'C:/Users/ADMIN/.claude/skills/maestro' && node scripts/maestro.mjs hook install`
Expected: `{"installed":true,"preToolUse":".../PreToolUse.mjs",...,"backupPath":"..."}` — và `~/.claude/settings.json` giờ có `hooks.PreToolUse/PreCompact/SessionStart`.
Run: `node scripts/maestro.mjs doctor`
Expected: `{"name":"hook","ok":true,...}` → `grade: A`.

- [ ] **Step 5: Commit**

```bash
cd 'C:/Users/ADMIN/.claude/skills/maestro' && git add hooks/install.mjs scripts/maestro.mjs scripts/maestro.test.mjs && git commit -m "fix(hooks): unify MAESTRO_MATCHER so doctor reflects reality; add backup on install"
```

---

## Task 2: Fix `lessons relevant` parse flag + model-string drift

> **Helper dùng chung cho mọi test trong plan này** (test file đã có `runFresh`/`runWith`, KHÔNG có `runCli`). Thêm 1 lần ở đầu `scripts/maestro.test.mjs`:

```js
// shim — parse stdout JSON từ runWith/runFresh.
// ⚠️ QUAN TRỌNG: phải truyền stateDir khi seed dữ liệu trước đó (đọc/write cùng store).
// runCli(args) tạo stateDir MỚI mỗi lần → test seed vào {stateDir} rồi đọc bằng runCli() sẽ thấy store RỖNG.
// Đúng: const { stateDir } = runFresh(args1); seedState(stateDir); const out = runCli(args2, stateDir);
function runCli(args, stateDir) {
  const r = stateDir ? runWith(stateDir, args) : runFresh(args);
  let parsed = r.stdout;
  try { parsed = JSON.parse(r.stdout); } catch { /* raw text */ }
  return parsed;
}
```

**Files:**
- Modify: `scripts/maestro.mjs` (vùng `lessons relevant`, ~dòng 2534-2548)
- Modify: `references/spawn-contract.md`, `SKILL.md` (model strings)
- Test: `scripts/maestro.test.mjs`

**Interfaces:**
- Consumes: `parseFlags(args)` (đã có), `loadLessons()/saveLessons()` (đã có).
- Produces: `lessons relevant --lane X` trả `{lane:"X", lessons:[...]}`; `LANE_MODEL` map chỉ chứa `haiku|sonnet|opus`.

- [ ] **Step 1: Viết test fail**

```js
// trong maestro.test.mjs
test("lessons relevant parses --lane flag (not positional)", () => {
  const out = runCli(["lessons", "relevant", "--lane", "IMPLEMENT"]);
  assert.equal(out.lane, "IMPLEMENT", `got ${out.lane}`);
});

test("spawn-contract model values are valid Agent tool literals", () => {
  const c = runCli(["spawn-contract"]);
  // shape thật: { contract, source, lanes: [{lane, model, reason}] }
  // ⚠️ Từ audit: spawnContractCmd ĐÃ emit model: def.execTier = literal haiku|sonnet|opus (dòng 3528).
  // → test này có thể PASS NGAY từ đầu (không phải test-fail-first). Giữ làm regression guard,
  // nhưng bước TDD của test này là "verify invariant" không phải "watch it fail".
  const invalid = c.lanes.map((l) => l.model).filter((m) => !["haiku", "sonnet", "opus"].includes(m));
  assert.deepEqual([...new Set(invalid)], []);
});
```

- [ ] **Step 2: Chạy — phải FAIL**

Run: `node --test scripts/maestro.test.mjs 2>&1 | grep -E "pass|fail|--LANE|spawn-contract"`
Expected: FAIL — `got --LANE` (hoặc `"--LANE"`), và spawn-contract chứa model như `glm-5.2`/`deepseek-v4-flash`.

- [ ] **Step 3: Implement**

```js
// lessons relevant — dùng parseFlags thay vì rest[0]
if (op === "relevant") {
  const f = parseFlags(rest);
  const lane = (f.lane || "").toUpperCase();
  if (!lane) { print({ error: "lessons relevant requires --lane <LANE>" }); process.exitCode = 2; return; }
  const rel = lessons
    .filter((l) => l.lane === lane || l.lane === "ANY")
    .filter((l) => l.scope !== "project" || l.scopeProject === currentProjectId()) // scope-aware
    .sort((a, b) => (b.hits || 0) - (a.hits || 0))
    .slice(0, 8);
  for (const l of rel) { const t = lessons.find((x) => x.id === l.id); if (t) t.hits = (t.hits || 0) + 1; }
  saveLessons(lessons);
  print({ lane, lessons: rel.map(({ id, trigger, rule, why }) => ({ id, trigger, rule, why })) });
  return;
}
```

Thêm helper (cạnh `loadLessons`):

```js
function currentProjectId() {
  // sha256 hash của cwd — tái dùng logic bootstrap hiện có nếu có; đây là bản độc lập.
  // LƯU Ý ESM: không dùng require — createHash đã import từ "node:crypto" ở đầu maestro.mjs.
  return createHash("sha256").update(process.cwd()).digest("hex").slice(0, 16);
}
```

Model strings: trong `references/spawn-contract.md` + `SKILL.md`, thay mọi chuỗi `glm-5.2` → `sonnet`, `deepseek-v4-flash` → `haiku`, `MiniMax-M3` → `haiku` (với chú thích "gateway alias → Agent tool literal"), `claude-opus-4.8-thinking` → `opus`. Bảng spawn-contract ở dòng cấu hình `LANE_MODEL`/`spawn-contract` trong `maestro.mjs` đổi giá trị về literal `haiku|sonnet|opus` (alias vẫn tồn tại trong `~/.claude/settings.json` env — nhưng Agent tool nhận literal).

- [ ] **Step 4: Chạy — PASS**

Run: `node --test scripts/maestro.test.mjs 2>&1 | grep -E "pass|fail"`
Expected: 2 test mới PASS.

- [ ] **Step 5: Commit**

```bash
cd 'C:/Users/ADMIN/.claude/skills/maestro' && git add scripts/maestro.mjs scripts/maestro.test.mjs references/spawn-contract.md SKILL.md && git commit -m "fix(cli): parse --lane flag in lessons relevant; fix model-string drift to Agent literals"
```

---

## Task 3: Fix template-literal bug trong brief + chỉ inject lesson VERIFIED

**Files:**
- Modify: `scripts/maestro.mjs` (dòng ~2594 `lessons` filter + dòng ~2660 template bug)
- Test: `scripts/maestro.test.mjs`

**Interfaces:**
- Consumes: `loadLessons()` (sẽ có field `verified` từ Task 4).
- Produces: brief chỉ chứa lessons `verified !== false`; template bug biến mất.

- [ ] **Step 1: Test fail**

```js
test("brief renders REQUIRED not a raw arrow function", () => {
  const out = runCli(["brief", "--lane", "IMPLEMENT", "--task", "t"]);
  const text = typeof out === "string" ? out : JSON.stringify(out);
  assert.ok(!text.includes("s => s.required"), "arrow function leaked into prompt");
  assert.ok(text.includes("REQUIRED"), "REQUIRED literal must appear");
});

test("brief injects only verified lessons", () => {
  const { stateDir } = runFresh(["brief", "--lane", "IMPLEMENT", "--task", "t"]); // chốt stateDir
  // seed lesson UNVERIFIED vào store tạm (STATE_DIR = {stateDir}; LESSONS_FILE = {stateDir}/lessons.json)
  const lessonsPath = join(stateDir, "lessons.json");
  const before = JSON.parse(readFileSync(lessonsPath, "utf8"));
  writeFileSync(lessonsPath, JSON.stringify([...before, { id: "L_TEST", lane: "IMPLEMENT", rule: "DO NOT USE THIS", why: "x", hits: 0, verified: false }]));
  // ĐỌC BẰNG CÙNG stateDir (không phải runCli() tạo stateDir mới)
  const out2 = runWith(stateDir, ["brief", "--lane", "IMPLEMENT", "--task", "t"]);
  assert.ok(!out2.stdout.includes("DO NOT USE THIS"), "unverified lesson leaked into brief");
});
```

> Implementer: `join`, `readFileSync`, `writeFileSync` đã import trong test file. Mọi `LESSONS_FILE` trong plan này = `join(stateDir, "lessons.json")` với `stateDir = runFresh([...]).stateDir`. Không bao giờ đụng `.omc/maestro/lessons.json` thật trong test.

- [ ] **Step 2: Chạy — FAIL** (REQUIRED hiện render sai + unverified vẫn vào).

- [ ] **Step 3: Implement**

```js
// dòng ~2594 — chỉ lesson verified, có scope hợp lệ
const lessons = loadLessons()
  .filter((x) => (x.lane === lane || x.lane === "ANY"))
  .filter((x) => x.verified !== false)
  .filter((x) => x.scope !== "project" || x.scopeProject === currentProjectId())
  .sort((a, b) => (b.activationRate ?? b.hits ?? 0) - (a.activationRate ?? a.hits ?? 0))
  .slice(0, 8);

// dòng ~2660 — thay template bug bằng IIFE đúng
      const requiredLabel = s.required ? "REQUIRED" : "optional";
      ...).join("\n") + `\n\n**INSTRUCTION**: Invoke the ${requiredLabel} skill(s) via the Skill tool BEFORE execution. After the run, include in your structured pack: \`loadedSkills: [...]\`...`;
```

(Chi tiết: di chuyển dòng `const requiredLabel = skillsReq.ordered.map(...)` ra ngoài template literal — hiện nó bị nhét thẳng vào template.)

- [ ] **Step 4: Chạy — PASS** + kiểm tra `brief` không còn `s => s.required`.

- [ ] **Step 5: Commit**

```bash
cd 'C:/Users/ADMIN/.claude/skills/maestro' && git add scripts/maestro.mjs scripts/maestro.test.mjs && git commit -m "fix(brief): render REQUIRED correctly; only inject verified lessons"
```

---

## Task 4: Lớp lõi — lesson có đánh giá (verify) + schema mới

> Trọng tâm bài toán user. Theo ai-agent-book ch8: "reflection itself is not evidence". Lesson chỉ được formalize sau khi có bằng chứng môi trường.

**Files:**
- Modify: `scripts/maestro.mjs` — `lessons add` + thêm `lessons verify|promote|demote`; schema upgrade
- Modify: `.omc/maestro/lessons.json` — migration 1 lần (add fields, không xóa)
- Test: `scripts/maestro.test.mjs`

**Interfaces:**
- Consumes: `loadLessons/saveLessons` (đã có).
- Produces: lesson schema `{ id, lane, trigger, rule, why, hits, addedAt, verified:false|true, verifiedAt?, evidence?:{type, ref}, scope:"global"|"project", scopeProject?, activationRate?, lastUsed?, constraintId? }`. New CLI: `lessons verify --id L0XX --evidence <ref>`.

- [ ] **Step 1: Test fail**

> Helper `seedLessons` dùng chung (thêm cạnh `runCli` shim ở Task 2):

```js
function seedLessons(stateDir, arr) {
  const p = join(stateDir, "lessons.json");
  writeFileSync(p, JSON.stringify(arr, null, 2), "utf8");
}
```

```js
test("new lesson is unverified by default", () => {
  const { stateDir } = runFresh(["lessons", "list"]);
  seedLessons(stateDir, [{ id: "L_NEW", lane: "FIX", rule: "r", why: "w", hits: 0 }]);
  const out = runCli(["lessons", "list"], stateDir); // cùng stateDir
  const l = Array.isArray(out) ? out.find((x) => x.id === "L_NEW") : null;
  assert.ok(l, "L_NEW must exist");
  assert.equal(l.verified, false);
});

test("lessons verify requires evidence", () => {
  const out = runCli(["lessons", "verify", "--id", "L008"]); // không evidence; không cần seed
  assert.ok(out.error && out.error.includes("evidence"), `expected evidence error, got ${JSON.stringify(out)}`);
});

test("lessons verify promotes with evidence", () => {
  const { stateDir } = runFresh(["lessons", "list"]);
  seedLessons(stateDir, [{ id: "L008", lane: "ANY", rule: "x", why: "y", hits: 5, verified: false }]);
  runCli(["lessons", "verify", "--id", "L008", "--evidence", "tests/lesson-L008-enforced.test.mjs"], stateDir);
  const l = runCli(["lessons", "list"], stateDir).find((x) => x.id === "L008");
  assert.equal(l.verified, true);
  assert.ok(l.verifiedAt);
});
```

- [ ] **Step 2: Chạy — FAIL.**

- [ ] **Step 3: Implement**

```js
// MIGRATION khi loadLessons: thêm field mặc định
function loadLessons() {
  if (!existsSync(LESSONS_FILE)) return [];
  try {
    const d = JSON.parse(readFileSync(LESSONS_FILE, "utf8"));
    const arr = Array.isArray(d) ? d : [];
    let changed = false;
    for (const l of arr) {
      if (l.verified === undefined) { l.verified = false; changed = true; }
      if (l.scope === undefined) { l.scope = "global"; changed = true; }
      if (l.activationRate === undefined) { l.activationRate = 0; changed = true; }
      if (l.hits === undefined) { l.hits = 0; changed = true; }
    }
    if (changed) saveLessons(arr);
    return arr;
  } catch { return []; }
}

// trong lessons op dispatch, thêm:
if (op === "verify") {
  const f = parseFlags(rest);
  const id = f.id;
  if (!id || !f.evidence) { print({ error: "verify requires --id and --evidence <ref>" }); process.exitCode = 2; return; }
  const t = lessons.find((x) => x.id === id);
  if (!t) { print({ error: `unknown lesson ${id}` }); process.exitCode = 2; return; }
  if (f.evidence === "none") { t.verified = false; } else { t.verified = true; t.verifiedAt = new Date().toISOString(); t.evidence = { type: f.evidenceType || "test", ref: f.evidence }; }
  saveLessons(lessons);
  print({ ok: true, id, verified: t.verified });
  return;
}
```

- [ ] **Step 4: Chạy — PASS.** Chạy migration: `node scripts/maestro.mjs lessons list` (tự thêm field) → `git add .omc/maestro/lessons.json`.

- [ ] **Step 5: Commit**

```bash
cd 'C:/Users/ADMIN/.claude/skills/maestro' && git add scripts/maestro.mjs scripts/maestro.test.mjs .omc/maestro/lessons.json && git commit -m "feat(lessons): verified flag + lessons verify command (evidence-gated promotion)"
```

---

## Task 5: Curator — decay, dedup, scope, prune (chống noise L036/L051)

**Files:**
- Modify: `scripts/maestro.mjs` — thêm `lessons curator`
- Test: `scripts/maestro.test.mjs`

**Interfaces:**
- Consumes: lessons schema mới (Task 4).
- Produces: `lessons curator [--dry-run]` → archive/dedup/prune; trả `{archived[], deduped[], pruned[]}`.

- [ ] **Step 1: Test fail**

```js
test("curator prunes empty-rule lessons", () => {
  const { stateDir } = runFresh(["lessons", "curator"]);
  seedLessons(stateDir, [{ id: "L_EMPTY", lane: "ANY", rule: "   ", why: "x", hits: 0, verified: false, addedAt: new Date(Date.now() - 20 * 864e5).toISOString() }]);
  const out = runCli(["lessons", "curator"], stateDir);
  assert.ok(out.pruned.some((x) => x.id === "L_EMPTY"));
});

test("curator dedups identical rule text", () => {
  const { stateDir } = runFresh(["lessons", "curator"]);
  seedLessons(stateDir, [
    { id: "L_A", lane: "FIX", rule: "always read before write", why: "1", hits: 3, verified: true },
    { id: "L_B", lane: "FIX", rule: "always read before write", why: "2", hits: 0, verified: false },
  ]);
  const out = runCli(["lessons", "curator"], stateDir);
  assert.ok(out.deduped.some((x) => x.id === "L_B"));
});
```

- [ ] **Step 2: Chạy — FAIL.**

- [ ] **Step 3: Implement**

```js
if (op === "curator") {
  const f = parseFlags(rest);
  const dryRun = f["dry-run"] === "true" || f["dry-run"] === true;
  const now = Date.now();
  const DAY = 864e5;
  const pruned = [], archived = [], deduped = [];
  const seen = new Map(); // rule-hash -> id
  const keep = [];
  for (const l of lessons) {
    const ruleTxt = String(l.rule || "").trim();
    // prune: rule rỗng, hoặc unverified + zero-hit + quá 14 ngày
    if (!ruleTxt || (l.verified === false && (l.hits || 0) === 0 && now - Date.parse(l.addedAt) > 14 * DAY)) { pruned.push({ id: l.id, reason: ruleTxt ? "unverified-inactive" : "empty-rule" }); continue; }
    // dedup: cùng rule text
    const h = ruleTxt.toLowerCase().replace(/\s+/g, " ");
    if (seen.has(h)) { deduped.push({ id: l.id, dupOf: seen.get(h) }); continue; }
    seen.set(h, l.id);
    // activationRate: hits / (độ tuổi ngày), decay 30 ngày
    const ageDays = Math.max(1, (now - Date.parse(l.addedAt)) / DAY);
    l.activationRate = Math.min(1, (l.hits || 0) / ageDays);
    l.lastUsed = l.lastUsed || l.addedAt;
    keep.push(l);
  }
  if (!dryRun) saveLessons(keep);
  print({ dryRun, archived, deduped, pruned, kept: keep.length });
  return;
}
```

- [ ] **Step 4: Chạy — PASS.** Chạy thật `node scripts/maestro.mjs lessons curator` → kiểm tra L036 (rule rỗng) và L051 (project-specific) được xử lý: L036 prune, L051 được gắn `scope:"project"` + `scopeProject`.

  L051 dùng cơ chế scope thủ công 1 lần: sửa record L051 trong lessons.json → `{... scope:"project", scopeProject:"<projectId của dự án Flyway>"}` (xem lại sourcemap projectId của project đó).

- [ ] **Step 5: Commit**

```bash
cd 'C:/Users/ADMIN/.claude/skills/maestro' && git add scripts/maestro.mjs scripts/maestro.test.mjs .omc/maestro/lessons.json && git commit -m "feat(lessons): curator command — decay, dedup, scope, prune noise"
```

---

## Task 6: LESSONS THÀNH CONSTRAINT — compile + ENFORCE qua PreToolUse + test

> Đây là bước biến "lời khuyên prose" thành "ràng buộc thực thi". Lesson verified + activation cao → compile thành constraint → PreToolUse BLOCK vi phạm → test regression khẳng định vi phạm bị chặn.

**Files:**
- Create: `constraints/constraints.json` (schema)
- Modify: `scripts/maestro.mjs` — `lessons compile`
- Modify: `hooks/PreToolUse.mjs` — đọc `constraints.json` + block
- Modify: `scripts/maestro.test.mjs`
- Modify: `hooks/install.mjs` — sync constraints vào skill root (PreToolUse cần path tuyệt đối)

**Interfaces:**
- Consumes: lessons `verified:true` + `activationRate` (Task 4-5).
- Produces: `constraints/constraints.json` = `[{id, lane, rule, test:"regex|path|cmd", match: {...}, blockReason}]`; `lessons compile` trả `{written, skipped}`.

Constraint schema — dạng rule hóa mẫu:

```json
{
  "id": "C008",
  "sourceLesson": "L008",
  "lane": "ANY",
  "rule": "Only write under the allowlisted override path.",
  "check": { "tool": ["Edit", "Write"], "pattern": "D:/Projects/allowlisted/", "negate": true },
  "blockReason": "L008: override path is allowlisted — only Read/Glob/Grep/Bash(maestro CLI) allowed.",
  "enabled": true
}
```

**Semantics (thống nhất, không mập mờ):**
- `negate: true` → `pattern` là **allowlist**: BLOCK nếu subject KHÔNG match pattern.
- `negate: false` (hoặc undefined) → `pattern` là **deny-list**: BLOCK nếu subject match pattern.
- Chỉ có 1 pattern semantics duy nhất — không trộn lẫn. `requireReadFirst` là check riêng, độc lập với pattern.

- [ ] **Step 1: Test fail**

```js
test("lessons compile writes constraints.json for verified high-activation lessons", () => {
  const { stateDir } = runFresh(["lessons", "compile"]);
  seedLessons(stateDir, [{ id: "L008", lane: "ANY", rule: "read before write", why: "x", hits: 30, verified: true, activationRate: 0.9 }]);
  const out = runCli(["lessons", "compile"], stateDir);
  assert.equal(out.written.length, 1);
  const c = JSON.parse(readFileSync(join(stateDir, "constraints", "constraints.json"), "utf8"));
  assert.ok(c.some((x) => x.sourceLesson === "L008" && x.enabled));
});
```

- [ ] **Step 2: Chạy — FAIL** (`lessons compile` chưa tồn tại, `CONSTRAINTS_FILE` chưa có).

- [ ] **Step 3: Implement `lessons compile` trong maestro.mjs**

```js
```js
// LƯU Ý cô lập test: khi MAESTRO_STATE_DIR được set (test), ghi constraints vào STATE_DIR;
// khi chạy thật (production), ghi vào skill root/constraints.
const CONSTRAINTS_FILE = process.env.MAESTRO_STATE_DIR
  ? join(STATE_DIR, "constraints", "constraints.json")
  : join(SKILL_ROOT, "constraints", "constraints.json");

// pattern mẫu để chuyển 1 lesson thành check regex
function lessonToConstraint(l) {
  const lower = l.rule.toLowerCase();
  let check = null;
  if (/write|edit/.test(lower)) check = { tool: ["Edit", "Write"], pattern: "MAESTRO_FILL_ME", negate: false };
  if (/read before/.test(lower)) check = { tool: ["Edit", "Write"], requireReadFirst: true };
  if (check) return { id: `C${l.id.replace("L", "")}`, sourceLesson: l.id, lane: l.lane, rule: l.rule, check, blockReason: `${l.id}: ${l.rule}`, enabled: true };
  return null; // lesson không compiled được → giữ prose, không ép
}

if (op === "compile") {
  const candidates = lessons.filter((l) => l.verified === true && (l.activationRate ?? 0) >= 0.15);
  const written = [], skipped = [];
  let existing = [];
  if (existsSync(CONSTRAINTS_FILE)) { try { existing = JSON.parse(readFileSync(CONSTRAINTS_FILE, "utf8")); } catch { existing = []; } }
  for (const l of candidates) {
    const c = lessonToConstraint(l);
    if (!c) { skipped.push({ id: l.id, reason: "not-expressible-as-check" }); continue; }
    if (c.check.pattern === "MAESTRO_FILL_ME") { skipped.push({ id: l.id, reason: "pattern-requires-author" }); continue; } // cần author viết regex
    const idx = existing.findIndex((x) => x.sourceLesson === l.id);
    if (idx >= 0) existing[idx] = c; else existing.push(c);
    written.push(l.id);
  }
  mkdirSync(dirname(CONSTRAINTS_FILE), { recursive: true });
  writeFileSync(CONSTRAINTS_FILE, JSON.stringify(existing, null, 2), "utf8");
  print({ ok: true, written, skipped });
  return;
}
```

> ⚠️ **Quan trọng cho implementer:** constraint regex `pattern` phải do con người/agent review viết đúng cho từng rule. Task này chỉ kết nối cơ chế + seed 1-2 constraint mẫu có regex thật. Không auto-generate regex từ prose tùy tiện (nguy hiểm false-positive). Skip mọi lesson `pattern: "MAESTRO_FILL_ME"` — đó là cơ chế fail-safe.

- [ ] **Step 4: Implement enforcement trong `hooks/PreToolUse.mjs`**

```js
// ⚠️ Đặt checkConstraints ở PREAMBLE CHUNG (sau `const tool/model/input`, TRƯỚC `const isOpus` và `if (!isOpus)`)
// — xem Task 11 Step 3. KHÔNG đặt trong `switch` chỉ-opus: `if (!isOpus) return allow` (dòng 157-175)
// trả sớm ở mọi non-opus model, khiến constraint không bao giờ chạy với haiku.
// Gọi: `const cBlock = checkConstraints(tool, input); if (cBlock) return cBlock;` trong preamble.
import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const HOOK_DIR = dirname(fileURLToPath(import.meta.url));
// cô lập test: MAESTRO_CONSTRAINTS_FILE / MAESTRO_STATE_DIR cho phép hook đọc từ state tạm
const CONSTRAINTS = process.env.MAESTRO_CONSTRAINTS_FILE
  || (process.env.MAESTRO_STATE_DIR ? join(process.env.MAESTRO_STATE_DIR, "constraints", "constraints.json") : join(HOOK_DIR, "..", "constraints", "constraints.json"));

function checkConstraints(tool, input) {
  if (!existsSync(CONSTRAINTS)) return null;
  let list = [];
  try { list = JSON.parse(readFileSync(CONSTRAINTS, "utf8")); } catch { return null; }
  for (const c of list) {
    if (!c.enabled) continue;
    if (!c.check) continue;
    const tools = Array.isArray(c.check.tool) ? c.check.tool : [c.check.tool];
    if (c.check.tool && !tools.includes(tool)) continue;
    if (c.check.requireReadFirst) {
      // dùng state changed-files.jsonl hiện có của hook (đã tracking Read)
      const path = input.filePath || input.path;
      if (path && !wasRead(path)) return { decision: "deny", reason: `CONSTRAINT ${c.id}: ${c.blockReason}` };
    }
    if (c.check.pattern) {
      const subject = input.filePath || input.path || input.command || "";
      const re = new RegExp(c.check.pattern);
      const matches = re.test(subject);
      // Semantics thống nhất (Task 6):
      //   negate:true  → pattern = allowlist → BLOCK khi KHÔNG match
      //   negate:false → pattern = deny-list → BLOCK khi match
      if (c.check.negate && !matches) return { decision: "deny", reason: `CONSTRAINT ${c.id}: ${c.blockReason}` };
      if (!c.check.negate && matches) return { decision: "deny", reason: `CONSTRAINT ${c.id}: ${c.blockReason}` };
    }
  }
  return null;
}

// gọi TRƯỚC các rule hiện có; nếu trả deny → return ngay
const cBlock = checkConstraints(tool, input);
if (cBlock) return cBlock;
```

> Lưu ý implementer: `wasRead(path)` — hook PreToolUse hiện có theo dõi file đã Read (đã thấy ở dòng 170 "cannot edit ... without prior Read"). Tái sử dụng tracking đó; không viết lại.

- [ ] **Step 5: Viết regression test enforcement**

```js
test("PreToolUse blocks Edit violating compiled constraint C008", async () => {
  // evaluate(call) — call = {tool|tool_name, model, input|tool_input}
  // constraints path qua process.env.MAESTRO_CONSTRAINTS_FILE (hook đọc env khi chạy test cùng process)
  const stateDir = freshStateDir();
  const cPath = join(stateDir, "constraints", "constraints.json");
  // allowlist: D:/Projects/app/src (negate:true = deny khi KHÔNG match)
  writeFileSync(cPath, JSON.stringify([{ id: "C008", sourceLesson: "L008", enabled: true, check: { tool: ["Edit", "Write"], pattern: "D:/Projects/app/src", negate: true }, blockReason: "C008 deny outside allowlist" }]));
  const prev = process.env.MAESTRO_CONSTRAINTS_FILE;
  process.env.MAESTRO_CONSTRAINTS_FILE = cPath;
  try {
    // path NGOÀI allowlist → deny C008
    const res = evaluateHook({ tool: "Edit", model: "sonnet", input: { filePath: "D:/Projects/other/x.js" } });
    assert.equal(res.decision, "deny");
    assert.match(res.reason, /C008|CONSTRAINT/);
  } finally { if (prev) process.env.MAESTRO_CONSTRAINTS_FILE = prev; else delete process.env.MAESTRO_CONSTRAINTS_FILE; }
});
```

> Implementer: chữ ký thật là `evaluate(call)` với `call = {tool_name|tool, model, tool_input|input|parameters}` (hooks/PreToolUse.mjs:150). Test file đã import `evaluate as evaluateHook`. Không truyền env như tham số thứ 2. Cảnh báo: `evaluate` trả sớm ở nhánh non-opus (dòng 157-174) — constraint check phải đặt ở **preamble chung** (trước nhánh isOpus), không nằm trong `switch` chỉ-chạy-opus. Model `"sonnet"` trong test đảm bảo đi qua đúng nhánh có constraint.

- [ ] **Step 6: Chạy toàn bộ test — PASS.** Chạy `node scripts/maestro.mjs lessons compile` thật → tạo `constraints/constraints.json` với constraint mẫu C008 có regex thật do implementer review. Chạy `node hooks/install.mjs` (sync lại sau khi PreToolUse đổi).

- [ ] **Step 7: Commit**

```bash
cd 'C:/Users/ADMIN/.claude/skills/maestro' && git add constraints/ hooks/PreToolUse.mjs scripts/maestro.mjs scripts/maestro.test.mjs && git commit -m "feat(constraints): compile verified lessons into enforced PreToolUse constraints + regression tests"
```

---

## Task 7: 3-layer learning — trajectory bất biến + per-run analysis

**Files:**
- Create: `.omc/maestro/trajectories/` (runtime)
- Modify: `scripts/maestro.mjs` — `drive done`/`abort` ghi trajectory; `trajectory` subcommand
- Modify: `references/learning.md` — mirror kiến trúc
- Test: `scripts/maestro.test.mjs`

**Interfaces:**
- Consumes: `drive` state machine hiện có.
- Produces: `trajectory record --flow X --event {type,data}`; `trajectory show --flow X`; mỗi flow ghi `.omc/maestro/trajectories/{flowId}.jsonl` (append-only).

- [ ] **Step 1: Test fail**

```js
test("drive done writes an immutable trajectory log", () => {
  const flowId = "TESTFLOW123";
  const { stateDir } = runFresh(["trajectory", "record", "--flow", flowId, "--event", "gate:verify", "--data", "ACCEPT"]);
  const f = join(stateDir, "trajectories", `${flowId}.jsonl`); // STATE_DIR = {stateDir}
  assert.ok(existsSync(f));
  const lines = readFileSync(f, "utf8").trim().split("\n");
  assert.ok(lines.some((l) => l.includes("gate:verify")));
});
```

- [ ] **Step 2: Chạy — FAIL.**

- [ ] **Step 3: Implement**

```js
const TRAJ_DIR = join(STATE_DIR, "trajectories");
function appendTrajectory(flowId, event) {
  mkdirSync(TRAJ_DIR, { recursive: true });
  const line = JSON.stringify({ ts: Date.now(), flowId, ...event });
  // append-only: read+write không an toàn → appendFileSync
  import("node:fs").then(({ appendFileSync }) => appendFileSync(join(TRAJ_DIR, `${flowId}.jsonl`), line + "\n", "utf8"));
}
```

Rồi trong `drive done`/`abort`, sau khi có verdict, ghi: `appendTrajectory(flowId, { type: "gate", gate: "VERIFY_BATCH_GATE", outcome: verdict })` và khi lesson được viết: `appendTrajectory(flowId, { type: "lesson", lessonId, verified:false })` — trajectory là nguồn cho eval sau này (Task 8).

Thêm subcommand `trajectory record/show` (record = appendTrajectory + in `{ok:true}`, show = đọc file). ⚠️ PHẢI thêm `case "trajectory":` vào switch chính (~dòng 5260-5681) — cùng pattern `case "harness":`.

- [ ] **Step 4: Chạy — PASS.**

- [ ] **Step 5: Cập nhật `references/learning.md`** — thêm phần "Lớp 1: Trajectory (bất biến) / Lớp 2: Lesson (đánh giá) / Lớp 3: Constraint (thực thi)". Chỉ rõ: lesson = summarization + đánh giá; trajectory = bằng chứng; constraint = enforcement. Trích ai-agent-book ch8 (kèm path clone research/ai-agent-book).

- [ ] **Step 6: Commit**

```bash
cd 'C:/Users/ADMIN/.claude/skills/maestro' && git add scripts/maestro.mjs scripts/maestro.test.mjs references/learning.md && git commit -m "feat(learning): 3-layer trajectory/lesson/constraint + immutable trajectory log on drive done"
```

---

## Task 8: HARNESS THẬT — golden fixtures + grader + `harness run|trend|compare`

> Biến `references/harness.md` (602 dòng docs đẹp) thành code chạy được. Không làm 6 layer ngay — làm tối thiểu hoạt động: run trên golden, ghi eval.jsonl, trend theo ngày, compare baseline + regression gates.

**Files:**
- Create: `fixtures/golden/` — ≥5 golden `{spec.md, task.txt, grader.mjs}`
- Modify: `scripts/maestro.mjs` — `harness run|trend|compare|baseline`
- Modify: `references/harness.md` — đổi "sẽ làm" → "đã làm" (mirror runtime)
- Test: `scripts/maestro.test.mjs`

**Interfaces:**
- Consumes: trajectory log (Task 7), lessons store.
- Produces: `harness run [--filter]` → chạy golden qua `route`+`brief` pipeline, chấm bằng grader, append `eval.jsonl`; `harness trend` → tổng hợp theo ngày; `harness compare --baseline <ts>` → diff + regression gates (exit non-zero khi vi phạm); `harness baseline` → snapshot baseline.json.

Golden format (golden 001 — route parse):

```bash
fixtures/golden/001-route-parse/
├── spec.md      # mô tả hành vi mong đợi
├── task.txt     # request đầu vào (1 dòng)
└── grader.mjs   # chấm kết quả, exit 0 = pass
```

`task.txt`: `"investigate why the build keeps breaking"` — đích: `route` phải trả lane `DEBUG`/`DEBUG_DIAG`, không phải `BUILD`.

`grader.mjs`:

```js
// grader.mjs — chạy: node grader.mjs <lane> <confidence>
// exit 0 = pass, 1 = fail. In 1 dòng lý do nếu fail.
const [lane, conf] = process.argv.slice(2);
const want = "DEBUG_DIAG";
const okLane = (lane || "").toUpperCase() === want;
const okConf = Number(conf || 0) >= 0.4;
process.exitCode = okLane && okConf ? 0 : 1;
console.log(okLane && okConf ? "PASS" : `FAIL: lane=${lane} want=${want} conf=${conf}`);
```

- [ ] **Step 1: Test fail**

```js
test("harness run executes golden 001 and appends eval.jsonl", () => {
  const { stateDir } = runFresh(["harness", "run", "--filter", "001-route-parse"]);
  // chạy lại bằng stateDir cố định để đọc eval.jsonl
  const r = runWith(stateDir, ["harness", "run", "--filter", "001-route-parse"]);
  const out = JSON.parse(r.stdout);
  assert.equal(out.passed, 1);
  assert.equal(out.failed, 0);
  const evals = JSON.parse(readFileSync(join(stateDir, "eval.jsonl"), "utf8"));
  assert.ok(evals.some((e) => e.golden === "001-route-parse"));
});
```

- [ ] **Step 2: Chạy — FAIL.**

- [ ] **Step 3: Implement**

```js
const EVAL_FILE = join(STATE_DIR, "eval.jsonl");
const GOLDEN_DIR = join(SKILL_ROOT, "fixtures", "golden");
// đường dẫn tới chính maestro.mjs để spawnSync gọi route — dùng fileURLToPath(import.meta.url)
const MAESTRO_PATH = fileURLToPath(import.meta.url); // fileURLToPath đã import trong test; trong maestro.mjs thêm nếu chưa

async function harnessRun(filter) {
  const dirs = existsSync(GOLDEN_DIR) ? readdirSync(GOLDEN_DIR).filter((d) => !filter || d.includes(filter)) : [];
  const results = [];
  for (const d of dirs) {
    const gDir = join(GOLDEN_DIR, d);
    const task = readFileSync(join(gDir, "task.txt"), "utf8").trim();
    const grader = join(gDir, "grader.mjs");
    // chạy route thật (không spawn agent — chấm routing, không phải LLM).
    // ⚠️ LƯU Ý: maestro.mjs KHÔNG có `cmdRoute` — chỉ có `routeCmd(args)` (dòng 1436).
    // Đơn giản nhất: gọi CLI subprocess bằng spawnSync (đã import ở đầu maestro.mjs? chưa — thêm vào import child_process):
    //   import { spawnSync, execFileSync } from "node:child_process";  // thêm ở đầu file (ESM, không require)
    const routeOut = spawnSync(process.execPath, [MAESTRO_PATH, "route", task, "--model-only"], { encoding: "utf8" });
    let parsed = {};
    try { parsed = JSON.parse(routeOut.stdout); } catch { parsed = { lane: "", confidence: 0 }; }
    const lane = parsed.lane || "";
    const conf = parsed.confidence ?? 0;
    // chạy grader — execFileSync phải import từ "node:child_process" ở đầu file (ESM, không require)
    let pass = false, reason = "";
    try { execFileSync(process.execPath, [grader, lane, String(conf)], { stdio: "pipe" }); pass = true; }
    catch (e) { reason = String(e.stderr || e.message).trim(); }
    const rec = { ts: Date.now(), golden: d, lane, confidence: conf, pass, cost: 0, latencyMs: 0 };
    appendFileSync(EVAL_FILE, JSON.stringify(rec) + "\n", "utf8");
    results.push(rec);
  }
  return { passed: results.filter((r) => r.pass).length, failed: results.filter((r) => !r.pass).length, results };
}

function harnessTrend() {
  if (!existsSync(EVAL_FILE)) return { rows: [] };
  const rows = readFileSync(EVAL_FILE, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l));
  const byDay = new Map();
  for (const r of rows) {
    const day = new Date(r.ts).toISOString().slice(0, 10);
    const a = byDay.get(day) || { day, runs: 0, pass: 0, falseConfidence: 0 };
    a.runs++; if (r.pass) a.pass++; if (r.pass === false && r.confidence >= 0.5) a.falseConfidence++;
    byDay.set(day, a);
  }
  return { rows: [...byDay.values()].sort((a, b) => a.day.localeCompare(b.day)) };
}
```

Thêm subcommand dispatch `harness` — ⚠️ PHẢI thêm `case "harness":` vào switch chính (dispatch ở cuối file, ~dòng 5260-5681). Hiện switch có `case "harness":` chỉ xử lý `scaffold` → mở rộng để vào đây:

```js
case "harness": { // mở rộng case hiện có (hiện chỉ scaffold)
  const sub = rest[0];
  if (sub === "run") { const f = parseFlags(rest); print(await harnessRun(f.filter)); }
  else if (sub === "trend") { print(harnessTrend()); }
  else if (sub === "baseline") {
    const t = harnessTrend();
    writeFileSync(join(STATE_DIR, "baseline.json"), JSON.stringify({ ts: Date.now(), ...t }, null, 2), "utf8");
    print({ ok: true, baseline: t });
  }
  else if (sub === "compare") {
    const f = parseFlags(rest);
    const baseline = JSON.parse(readFileSync(join(STATE_DIR, "baseline.json"), "utf8"));
    const cur = harnessTrend();
    const gates = [];
  const lastB = baseline.rows[baseline.rows.length - 1]; const lastC = cur.rows[cur.rows.length - 1];
  const bRate = lastB ? lastB.pass / lastB.runs : 1; const cRate = lastC ? lastC.pass / lastC.runs : 1;
  if (lastB && lastC && bRate - cRate > 0.05) gates.push({ gate: "completion-rate-drop", value: +(cRate - bRate).toFixed(3), block: true });
  if (lastC && lastC.falseConfidence / Math.max(1, lastC.runs) > 0.02) gates.push({ gate: "false-confidence", value: +(lastC.falseConfidence / Math.max(1, lastC.runs)).toFixed(3), block: true });
  const blocked = gates.filter((g) => g.block).length > 0;
  if (blocked) process.exitCode = 1;
  print({ ok: !blocked, gates });
    }
    else { print({ error: `unknown harness subcommand: "${sub}"`, usage: "maestro harness <run|trend|baseline|compare|scaffold>" }); }
    break;
  }
}
```

> ⚠️ Implementer chú ý: golden 001 grader hiện chỉ chấm routing. `harness run` CHỈ chạy pipeline deterministic (`route`), KHÔNG spawn agent/LLM — nếu không, mỗi lần run tốn tiền + không repeatable. Layer chấm LLM-output (grader đọc artifact) ghi là Phase 2 trong harness.md.

- [ ] **Step 4: Chạy — PASS** + chạy thật

Run: `node --test scripts/maestro.test.mjs 2>&1 | grep -E "pass|fail"`
Run: `cd 'C:/Users/ADMIN/.claude/skills/maestro' && node scripts/maestro.mjs harness run && node scripts/maestro.mjs harness baseline && node scripts/maestro.mjs harness compare`
Expected: `passed:1 failed:0`, baseline snapshot, compare `ok:true`.

- [ ] **Step 5: Cập nhật `references/harness.md`** — gạch phần "sẽ làm", viết phần "đã chạy": lệnh thật + eval.jsonl format + regression gates đã code.

- [ ] **Step 6: Commit**

```bash
cd 'C:/Users/ADMIN/.claude/skills/maestro' && git add fixtures/golden scripts/maestro.mjs scripts/maestro.test.mjs references/harness.md && git commit -m "feat(harness): real golden fixtures + run/trend/baseline/compare with regression gates"
```

---

## Task 9: Code GRAPH thật — kết hợp GRAPHIFY (knowledge layer) + GITNEXUS (code intelligence layer)

> Trả lời feedback user: "skill không xài graphify + gitnexus". Hiện sourcemap.json chỉ metadata. Nâng lên **two-layer code graph**: graphify = background knowledge (design rationale, docs, communities), gitnexus = live code intelligence (impact/blast radius/call chains). Đây là kiến trúc đã được google_search xác nhận là best-practice 2026 (RESEARCH-2026 §5).

**Files:**
- Modify: `scripts/maestro.mjs` — `graph build|check|view` + sourcemap schema
- Modify: `.omc/maestro/sourcemap.json` (schema cũ → cũ + `graph`)
- Create: `references/graph.md` (mới) — two-layer: khi nào graphify, khi nào gitnexus, khi nào scan
- Test: `scripts/maestro.test.mjs`

**Interfaces:**
- Consumes: gitnexus MCP tools (`gitnexus` server — đã cài global `~/.claude.json` + skill `gitnexus-guide`/`gitnexus-exploring`/`gitnexus-impact-analysis` sẵn có); skill `graphify` (`/graphify` — đã cài tại `~/.claude/skills/graphify`, xuất `graphify-out/graph.json` + `GRAPH_REPORT.md` + communities + MCP server).
- Produces: `sourcemap.json.graph = { layers: { knowledge: {provider:"graphify", nodes, edges, communities}, code: {provider:"gitnexus", nodes, edges, impact} }, sources:[trustBoundaries] }`; `maestro graph build --provider graphify|gitnexus|scan`.

### Two-layer graph architecture (kết hợp theo kiến trúc đã research)

```
Layer 1: Knowledge (Graphify) — background, persistent, "why"
  graphify-out/graph.json → nodes + edges (type: import/call/ref/semantically_similar_to)
  communities (Leiden) → god nodes, surprising connections, GRAPH_REPORT.md
  Hỏi: "Tại sao thiết kế thế này?" "Doc nào nhắc concept này?"

Layer 2: Code Intelligence (GitNexus) — live, "what breaks"
  gitnexus impact → blast radius (d=1 WILL BREAK / d=2 LIKELY / d=3 MAY TEST)
  context → symbol 360°, query → execution flows, detect_changes → git diff impact
  Hỏi: "Đổi X thì cái gì vỡ?" "Ai gọi hàm này?"

Agent hỏi cả 2 lớp: gitnexus = WHAT breaks, graphify = WHY built that way,
cùng nhau = HOW to change safely. Giảm 70% tool calls / 59% tokens (discovery tax).
```

- [ ] **Step 1: Test fail**

```js
test("graph build with graphify provider reads graphify-out/graph.json", () => {
  const { stateDir } = runFresh(["graph", "build", "--provider", "graphify", "--cwd", "<tmpRepo>"]);
  const sm = JSON.parse(readFileSync(join(stateDir, "sourcemap.json"), "utf8"));
  assert.ok(sm.graph.layers.knowledge, "knowledge layer missing");
  assert.ok(Array.isArray(sm.graph.layers.knowledge.nodes));
});

test("graph build with gitnexus provider merges impact data", () => {
  const { stateDir } = runFresh(["graph", "build", "--provider", "gitnexus", "--cwd", "<tmpRepo>"]);
  const sm = JSON.parse(readFileSync(join(stateDir, "sourcemap.json"), "utf8"));
  assert.ok(sm.graph.layers.code, "code layer missing");
});
```

> Implementer: `<tmpRepo>` = một fixture repo giả trong test (tạo `graphify-out/graph.json` giả + `.omc/maestro/graph/gitnexus.json` giả). Chạy bằng `runWith(stateDir, [...])` — xem cách test hiện có trong `maestro.test.mjs`.

- [ ] **Step 2: Chạy — FAIL** (chưa có `graph` cmd, sourcemap không có `.graph.layers`).

- [ ] **Step 3: Implement — fallback scanner (provider=scan) trước, rồi 2 provider real**

```js
// graphScan: quét import/require + khai báo hàm/class sơ bộ bằng regex (không cần MCP).
// HELPERS CẦN THÊM (chưa tồn tại trong maestro.mjs): walk(root) và resolveImport(fromFile, spec).
// basename ĐÃ import (dòng 17). appendFileSync/readdirSync thêm vào import fs nếu chưa có.
function graphScan(root) {
  const nodes = [], edges = [];
  const files = walk(root).filter((f) => /\.(js|ts|jsx|tsx|mjs|py|go|rs)$/.test(f));
  for (const f of files) {
    const rel = f.replace(root, "");
    const src = readFileSync(f, "utf8");
    const id = `${rel}`;
    nodes.push({ id, name: basename(f), file: rel, kind: "file" });
    const re = /(?:import\s+[^'"]+from\s*['"]|require\s*\(\s*['"]|from\s+['"])([^'"]+)/g;
    let m;
    while ((m = re.exec(src))) {
      const target = m[1];
      const resolved = resolveImport(f, target); // tương đối → abs; node_modules bỏ qua
      if (resolved) edges.push({ from: rel, to: resolved, type: "import" });
    }
  }
  return { nodes, edges, sources: [], builtAt: new Date().toISOString() };
}
```

`graph build` dispatch — **two-layer merge** (⚠️ PHẢI thêm `case "graph":` vào switch chính, ~dòng 5260-5681, cùng pattern với `case "harness":` đã mở rộng ở Task 8):

```js
if (sub === "build") {
  const f = parseFlags(rest);
  const cwd = f.cwd || process.cwd();
  const provider = f.provider || "all"; // mặc định: gom cả 2 lớp
  const layers = {};

  // LAYER 1 — Knowledge (graphify): đọc graphify-out/graph.json + communities
  if (["all", "graphify"].includes(provider)) {
    const gp = join(cwd, "graphify-out", "graph.json");
    if (existsSync(gp)) {
      const g = JSON.parse(readFileSync(gp, "utf8"));
      layers.knowledge = { provider: "graphify", nodes: g.nodes || [], edges: g.edges || [], communities: g.communities || null, report: existsSync(join(cwd, "graphify-out", "GRAPH_REPORT.md")) };
    }
  }

  // LAYER 2 — Code Intelligence (gitnexus): đọc .omc/maestro/graph/gitnexus.json
  // (file này do DISCOVERY lane viết sau khi gọi MCP gitnexus impact/context trong session Claude)
  if (["all", "gitnexus"].includes(provider)) {
    const nxp = join(STATE_DIR, "graph", "gitnexus.json");
    if (existsSync(nxp)) {
      layers.code = { provider: "gitnexus", ...JSON.parse(readFileSync(nxp, "utf8")) };
    }
  }

  // FALLBACK — scan khi không có graphify-out cũng không có gitnexus data
  if (!layers.knowledge && !layers.code) {
    layers.code = { provider: "scan", ...graphScan(cwd) };
  }

  // merge vào sourcemap.json (giữ metadata cũ)
  const sm = existsSync(SOURCEMAP_FILE) ? JSON.parse(readFileSync(SOURCEMAP_FILE, "utf8")) : {};
  sm.graph = { layers, sources: layers.code?.sources || [], builtAt: new Date().toISOString() };
  writeFileSync(SOURCEMAP_FILE, JSON.stringify(sm, null, 2), "utf8");
  print({ ok: true, provider, layers: Object.keys(layers), nodes: layers.code?.nodes?.length ?? 0, edges: layers.code?.edges?.length ?? 0 });
  return;
}
else if (sub === "view") { const sm = JSON.parse(readFileSync(SOURCEMAP_FILE, "utf8")); print(sm.graph || { error: "no graph yet — run: maestro graph build" }); return; }
```

- [ ] **Step 4: Cập nhật DISCOVERY lane — two-layer directive (SKILL.md + `brief --lane DISCOVERY`)**

Trong SKILL.md mục DISCOVERY + brief DISCOVERY, thêm directive:
- **Layer Knowledge (graphify)**: nếu `graphify-out/graph.json` tồn tại → dùng `graphify query/path/explain` + đọc `GRAPH_REPORT.md` (god nodes, communities, surprising connections). Lưu tóm tắt vào `.omc/maestro/graph/knowledge-summary.md`.
- **Layer Code (gitnexus)**: nếu gitnexus MCP hoạt động (`gitnexus://repo/{name}/context` hoặc `D:/turbo-proxy` project có index) → gọi `impact` (blast radius), `context` (symbol 360°), `detect_changes` (git diff impact) → lưu JSON vào `.omc/maestro/graph/gitnexus.json`.
- Rồi `maestro graph build` (mặc định `--provider all` để gom 2 lớp).
- Ngược lại (không có tool nào) → `--provider scan`.
- DISCOVERY trả về: **2 lớp**: WHAT breaks (gitnexus impact) + WHY built (graphify rationale) + entry points + trust boundaries + evidence[].

- [ ] **Step 5: Tạo `references/graph.md`** — 2 trang ngắn:
  - **Bảng quyết định** (từ RESEARCH-2026 §5):
    | Câu hỏi | Dùng |
    |---|---|
    | "Đổi X vỡ gì?" "Ai gọi hàm?" "Blast radius?" | GitNexus (`impact`, `context`, `query`) |
    | "Vì sao thiết kế thế này?" "Doc nào nhắc concept?" | Graphify (`query`, `explain`, communities) |
    | Cả hai | Chạy cả 2 lớp, cross-reference |
  - **Ghi chú kỹ thuật**: graphify không cần embedding (Leiden trên topology — zero LLM cost cho code-only); gitnexus impact trả bounded results (không tràn context); `gitnexus analyze` sau mỗi thay đổi lớn; `graphify --update` incremental.
  - Gắn path skill `gitnexus-guide`/`gitnexus-impact-analysis`/`graphify`.

- [ ] **Step 6: Chạy — PASS** + chạy thật `node scripts/maestro.mjs graph build --provider all --cwd <project>` trên 1 project có `graphify-out/` → kiểm tra `layers.knowledge.nodes > 0`. Nếu chưa có graphify-out → chạy `/graphify` trên project đó trước (hoặc dùng scan fallback).

- [ ] **Step 7: Commit**

```bash
cd 'C:/Users/ADMIN/.claude/skills/maestro' && git add scripts/maestro.mjs scripts/maestro.test.mjs references/graph.md SKILL.md && git commit -m "feat(graph): two-layer graph — graphify knowledge + gitnexus code intelligence + scan fallback"
```

---

## Task 10: Cài aibox MCP (AI Box) — vision e2e + google_search deep search

**Files:**
- Modify: `SKILL.md` — bảng External Tool Integration + lane mới
- Modify: `references/spawn-contract.md` — lane `VISION_VERIFY` + `DEEP_SEARCH`
- Modify: `scripts/maestro.mjs` — thêm lane vào `LANES` + `spawn-contract`
- (Không cần code hook — MCP tool tự hiện khi có server)

**Interfaces:**
- Consumes: user đã có key AI Box `sk-...`; package `aibox-image-search@1.0.5` trên npm (đã verify).
- Produces: MCP server `aibox` đăng ký global user; lane `VISION_VERIFY` (haiku + `analyze_image`) và `DEEP_SEARCH` (haiku + `google_search`).

- [ ] **Step 1: Test fail (lanes contract)**

```js
test("spawn-contract includes VISION_VERIFY and DEEP_SEARCH lanes", () => {
  const c = runCli(["spawn-contract"]);
  const lanes = c.lanes.map((l) => l.lane);
  assert.ok(lanes.includes("VISION_VERIFY"), "VISION_VERIFY lane missing");
  assert.ok(lanes.includes("DEEP_SEARCH"), "DEEP_SEARCH lane missing");
});
```

- [ ] **Step 2: Cài MCP (thủ công 1 lần, cần key)**

Chạy lệnh này TRONG terminal của bạn (không qua agent — để key không lọt log):

```powershell
# Windows PowerShell:
$env:AIBOX_API_KEY="<sk-của-bạn>"
claude mcp add --scope user aibox cmd /c npx aibox-image-search@latest $env:AIBOX_API_KEY
```

> Nếu `npx` cần bọc thêm trên Windows (theo README của tool): `claude mcp add --scope user aibox cmd /c npx aibox-image-search@latest sk-...`. MCP config được ghi vào `~/.claude.json` (top-level `mcpServers`). Kiểm tra: `claude mcp list`.

> ⚠️ Implementer: KHÔNG hardcode key vào file. Nếu key chưa nằm trong env khi chạy MCP, dùng `AIBOX_API_KEY` env var; hướng dẫn user đặt key trong `~/.claude/settings.json` `env` (cùng chỗ `ANTHROPIC_*` đã có) — skill đọc từ đó.

- [ ] **Step 3: Thêm lane vào maestro.mjs (`LANES` + `spawn-contract`)**

```js
VISION_VERIFY: {
  tier: "haiku", model: "haiku", what: "E2E visual assert: dùng aibox.analyze_image trên screenshot/ảnh, so với spec, trả ACCEPT/REJECT + lý do pixel/OCR.",
  tools: ["aibox_analyze_image", "Read"], returns: "summary + {decision, evidence[]}",
},
DEEP_SEARCH: {
  tier: "haiku", model: "haiku", what: "Deep search qua aibox.google_search (agent_max) — trả câu trả lời + sources[].",
  tools: ["aibox_google_search"], returns: "summary + {answer, sources[]}",
},
```

Cập nhật bảng lane trong SKILL.md thêm 2 dòng + bảng "External Tool Integration" thêm aibox:

| Tool | Install | Lane | Trigger | Removal |
|------|---------|------|---------|---------|
| **AI Box MCP** (vision + search) | `claude mcp add --scope user aibox cmd /c npx aibox-image-search@latest <KEY>` | VISION_VERIFY / DEEP_SEARCH / IMPLEMENT | test e2e cần assert ảnh, hay cần tra cứu web sâu | `claude mcp remove --scope user aibox` |

- [ ] **Step 4: Test — PASS** + smoke test MCP

Run: `node --test scripts/maestro.test.mjs 2>&1 | grep -E "pass|fail"`
Run: `claude mcp list 2>&1 | grep -i aibox` → phải thấy `aibox`.
Smoke (nếu có 1 ảnh mẫu): dùng `aibox_analyze_image` qua một lần gọi MCP với `path` ảnh → trả mô tả.

- [ ] **Step 5: Commit**

```bash
cd 'C:/Users/ADMIN/.claude/skills/maestro' && git add scripts/maestro.mjs scripts/maestro.test.mjs SKILL.md references/spawn-contract.md && git commit -m "feat(aibox): VISION_VERIFY + DEEP_SEARCH lanes + MCP install docs"
```

---

## Task 11: SessionStart inject lesson VERIFIED + PreToolUse tinh chỉnh model enforcement

**Files:**
- Modify: `hooks/SessionStart.mjs` — chỉ inject lesson verified, có scope
- Modify: `hooks/PreToolUse.mjs` — model check: nếu `Agent` thiếu `model:` → deny (spawn contract trở thành ràng buộc)
- Test: `scripts/maestro.test.mjs` hoặc test hook

**Interfaces:**
- Consumes: lessons schema (Task 4), constraints (Task 6).
- Produces: SessionStart `additionalContext` chỉ chứa verified lessons + active constraints; PreToolUse deny `Agent` thiếu `model`.

- [ ] **Step 1: Test fail**

```js
test("PreToolUse denies Agent spawn without model", () => {
  // evaluate(call) sync — chữ ký thật: call = {tool|tool_name, model, input|tool_input}
  const res = evaluateHook({ tool: "Agent", model: "unknown", input: { prompt: "x" } }); // no model
  assert.equal(res.decision, "deny");
  assert.match(res.reason, /model/);
});
```

- [ ] **Step 2: Chạy — FAIL** (hiện Agent không chặn thiếu model — trả permissive).

- [ ] **Step 3: Implement — đặt check ở PREAMBLE CHUNG, không nằm trong switch chỉ-opus**

> ⚠️ Quan trọng (từ adversarial review): `evaluate()` trả `allow` sớm ở nhánh non-opus (hooks/PreToolUse.mjs:157-174) TRƯỚC `switch`. Mọi check phải nằm ở **preamble chung** (sau khi tính `tool`/`input`/`model`, trước nhánh isOpus), nếu không test dùng model `"unknown"`/`"haiku"` sẽ về `allow` ở dòng 173 → deny không chạy.

```js
// hooks/PreToolUse.mjs — PREAMBLE (sau const tool/model/input, trước nhánh isOpus):
function evaluate(call) {
  const tool = call.tool_name || call.tool;
  const model = call.model || 'unknown';
  const input = call.tool_input || call.input || call.parameters || {};

  // ── PREAMBLE CHUNG (mọi model) ─────────────────────────────
  // Spawn contract: Agent() PHẢI có model hợp lệ
  if (tool === 'Agent') {
    if (OPUS_MODELS.has(model)) return { decision: 'deny', reason: 'opus-spawning-opus is forbidden (cost leak)' };
    if (!input.model) return { decision: 'deny', reason: 'spawn contract: Agent() MUST pass model: (haiku|sonnet|opus). Use: node maestro.mjs spawn --lane <LANE>' };
    if (!['haiku', 'sonnet', 'opus'].includes(input.model)) return { decision: 'deny', reason: `spawn contract: model "${input.model}" not a valid Agent literal` };
    return { decision: 'allow', reason: `Agent model ${input.model} ok` };
  }
  // AI author cấm trong git commit (mọi model)
  if (tool === 'Bash' && /git commit/.test(input.command || '')) {
    const cmd = input.command || '';
    if (/co-authored-by:\s*(claude|openai|anthropic|codex|gpt)|generated with (claude|openai|anthropic|codex)/i.test(cmd))
      return { decision: 'deny', reason: 'AI author lines forbidden in commits (Co-Authored-By/Generated with). Use the team human sign-off.' };
  }
  // Constraints compiled từ lessons verified (mọi model) — Task 6
  const cBlock = checkConstraints(tool, input);
  if (cBlock) return cBlock;
  // ────────────────────────────────────────────────────────────

  const isOpus = OPUS_MODELS.has(model);
  // ... phần còn lại giữ nguyên (nhánh non-opus → switch opus) ...
}
```

> Ghi chú: `input.model` — Agent tool truyền model ở `call.input.model` hay `call.model`? Hook nhận input của tool call. Nếu model nằm ở `call.model` (không phải `input.model`), dùng `call.model`. Implementer đối chiếu JSON thật của Agent tool call và sửa field tương ứng — test cần khớp. Mẹo: trong test dùng đúng field mà implementer xác nhận từ trace thật.

SessionStart: thay `snap.lessons?.top` — ⚠️ PreCompact hiện chỉ ghi `{count, top}` (không có `.all`). Đọc lại lessons.json trực tiếp để lọc verified:

```js
// SessionStart.mjs — inject verified lessons, đọc thẳng từ store (không dựa vào PreCompact snapshot)
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
// STATE_DIR được PreCompact/SessionStart thống nhất qua env hoặc config — xem file gốc
const LESSONS = join(STATE_DIR, "lessons.json");
let verified = [];
try {
  const all = existsSync(LESSONS) ? JSON.parse(readFileSync(LESSONS, "utf8")) : [];
  verified = all.filter((l) => l.verified === true).slice(0, 8);
} catch { verified = []; }
if (verified.length) {
  lines.push(`Verified constraints in effect: ${verified.map((l) => `[${l.id}] ${l.rule}`).join(" | ")}`);
}
```

> Implementer: xem STATE_DIR được tính thế nào trong SessionStart.mjs hiện tại (có thể qua `MAESTRO_STATE_DIR` env hoặc hardcode path). Đối chiếu trước khi dùng. Nếu SessionStart chạy trong quá trình bình thường (không phải resume), phần `additionalContext` chỉ cần verified lessons.

- [ ] **Step 4: Chạy — PASS** + `node hooks/install.mjs` (sync lại).

- [ ] **Step 5: Commit**

```bash
cd 'C:/Users/ADMIN/.claude/skills/maestro' && git add hooks/PreToolUse.mjs hooks/SessionStart.mjs && git commit -m "fix(hooks): enforce spawn model contract; SessionStart injects only verified lessons"
```

---

## Task 12: Docs cuối — SKILL.md + references đồng bộ runtime + mattpocock conventions

**Files:**
- Modify: `SKILL.md`
- Modify: `references/spawn-contract.md`, `references/harness.md`, `references/learning.md`
- Create: `references/graph.md` (nếu chưa có từ Task 9)

**Interfaces:**
- Consumes: mọi thay đổi Task 1-11.
- Produces: docs khớp runtime; áp dụng convention mattpocock: SKILL.md gọn (activation + 8 quy tắc vàng + bảng lane + pointer tới references), không trùng lặp prose.

- [ ] **Step 1: Đối chiếu (thủ công)**

Dùng bảng checklist này, đối chiếu từng claim trong SKILL.md với runtime:

| Claim cũ trong SKILL.md | Thực tế runtime | Hành động |
|---|---|---|
| "Sonnet là MAIN commander (glm-5.2)" | model string sai → sửa `sonnet` | sửa |
| "Haiku default: deepseek-v4-flash; MiniMax-M3 vision" | Agent tool chỉ nhận `haiku` → thêm chú thích alias | sửa |
| "Opus: claude-opus-4.8-thinking" | → `opus` | sửa |
| "6-layer eval / canary deploy / regression gates" | Task 8 đã code run/trend/compare/baseline + 2 gates | viết lại: "đã cài: run/trend/compare/baseline; Phase 2: golden LLM-eval" |
| "hook install chạy tự động" | cần `node hooks/install.mjs` thủ công 1 lần | ghi rõ bước |
| "lessons inject top 3 most-hit" | → verified + activation | sửa |
| "spawn contract bắt buộc" | Task 11: PreToolUse DENY khi thiếu model | ghi "đã enforce bằng hook" |

- [ ] **Step 2: Áp dụng mattpocock conventions**

Tham chiếu `research/mattpocock-skills/skills/engineering/code-review/SKILL.md` (đã clone) làm mẫu:
- Frontmatter `name` + `description` dài, cụ thể, nêu điều kiện kích hoạt + điều kiện bỏ qua.
- SKILL.md = quy trình từng bước, không phải prose dài.
- Nếu skill quá dài (SKILL.md 388 dòng), tách chi tiết vào `references/`, SKILL.md giữ bản rút gọn activation-first.
- Đánh dấu trong SKILL.md dòng: `> Conventions: theo mattpocock/skills (research/mattpocock-skills/)` để future edits giữ chuẩn.

- [ ] **Step 3: Chạy `doctor` + test full**

Run: `cd 'C:/Users/ADMIN/.claude/skills/maestro' && node scripts/maestro.mjs doctor`
Expected: `grade: A`, tất cả checks `ok:true` (hook, init, thinking, sensors, lessons).
Run: `node --test scripts/maestro.test.mjs 2>&1 | tail -15` — tất cả PASS.

- [ ] **Step 4: Commit**

```bash
cd 'C:/Users/ADMIN/.claude/skills/maestro' && git add SKILL.md references/ && git commit -m "docs: mirror runtime + mattpocock conventions"
```

---

## Task 13: Verification tổng (do verifier riêng, không tự approve)

**Files:** không — chạy và ghi kết quả.

- [ ] **Step 1: Spawn verifier riêng** (model `opus` hoặc `sonnet`, agent type `general-purpose`/`supervisor`)

Prompt: "Verify plan `docs/superpowers/plans/2026-08-02-maestro-v8-upgrade.md` đã được implement đúng chưa. Chạy: (1) `node scripts/maestro.mjs doctor` — grade phải A; (2) `node --test scripts/maestro.test.mjs` — pass; (3) `node scripts/maestro.mjs harness run` — passed ≥1; (4) `node scripts/maestro.mjs lessons curator` — pruned/deduped ≥1; (5) `node scripts/maestro.mjs graph build --provider scan` — nodes ≥1; (6) `claude mcp list | grep aibox` — có. Nếu mục nào fail → trả danh sách fail + file:line, KHÔNG sửa."

- [ ] **Step 2: Chạy driver smoke test end-to-end**

Run: `node scripts/maestro.mjs route "investigate why the build keeps breaking"` → lane `DEBUG_DIAG`, confidence ≥ 0.4.
Run: `node scripts/maestro.mjs brief --lane IMPLEMENT --task t | grep -c "Lessons from past failures"` → ≥ 1.
Run: `node scripts/maestro.mjs lessons relevant --lane IMPLEMENT` → `lane:"IMPLEMENT"` (không còn `--LANE`).

- [ ] **Step 3: Ghi report + đóng plan**

Viết `docs/superpowers/plans/2026-08-02-maestro-v8-upgrade.REPORT.md`: kết quả verifier, số test pass, eval trend, lessons verified/archived, constraints count, graph nodes/edges, aibox status. Đóng mọi task.

---

## Kết quả mong đợi sau implement

1. `/maestro` tự-load: hooks thật trong `~/.claude/settings.json`, `doctor` = A, PreToolUse ENFORCE spawn contract + constraints.
2. Lesson không còn vô dụng: verified/decay/scope/curator; lesson L036 (rỗng) bị xóa, L051 (project-specific) chỉ inject trong đúng project; lesson verified + activation cao → compile thành constraint bị PreToolUse BLOCK vi phạm.
3. Harness đo được: golden fixtures + run/trend/compare + baseline + regression gates.
4. Code graph thật: sourcemap.graph {nodes,edges}; DISCOVERY dùng gitnexus (symbol-level) hoặc graphify (knowledge graph) hoặc scan fallback.
5. MCP aibox cài xong: `analyze_image` (e2e vision assert) + `google_search` (deep search) → lane VISION_VERIFY + DEEP_SEARCH.
6. Docs đồng bộ runtime, theo convention mattpocock (skill gọn, references sâu).

---

# PHẦN 2 — NÂNG CẤP TRI THỨC (RESEARCH-DRIVEN, 4 NODES CHÍNH)

> Tri thức nguồn: `docs/superpowers/plans/RESEARCH.md` (Spec Kit, mattpocock, ai-agent-book ch7/ch10, web research 2025-2026). Các task 14-18 bổ sung/nâng cấp 4 nodes mà user xác định: **PLAN**, **IMPLEMENT**, **TEST/VERIFY**, **GIT**.

---

## Task 14: Nodes PLAN — global constraints + interfaces + falsification (spec-kit/mattpocock parity)

> Mục tiêu: plan của maestro ≥ spec-kit (superpowers-writing-plans) và ≥ mattpocock. Hiện ARCHITECT_PLAN thiếu: Global Constraints block, Interfaces (Consumes/Produces), bite-sized 2-5 phút, falsification test, two-axis review.

**Files:**
- Modify: `scripts/maestro.mjs` — `plan new` + `plan review`
- Modify: `references/lanes.md` — PLAN_GATE spec
- Modify: `scripts/maestro.test.mjs`
- Create: `templates/plan-header.md` — template plan chuẩn (copy từ superpowers-writing-plans, giữ chuẩn agentic-workers)

**Interfaces:**
- Consumes: `plan new` hiện có (đã tạo plan file).
- Produces: `plan review <file>` chấm plan theo checklist: (a) Global Constraints exact-values, (b) mỗi task có Interfaces Consumes/Produces + bite-sized steps, (c) mỗi task có falsification test (test phải FAIL nếu plan sai), (d) no placeholders. Trả `{score, gaps[]}`.

- [ ] **Step 1: Test fail**

```js
test("plan review requires Global Constraints + Interfaces + falsification per task", () => {
  const { stateDir } = runFresh(["plan", "new", "build auth login"]);
  const badPlan = join(stateDir, "plan-no-constraints.md");
  writeFileSync(badPlan, "# Feature\n\n## Task 1\n- [ ] implement login\n- [ ] write tests\n"); // thiếu constraints/interfaces/falsification
  const out = runCli(["plan", "review", badPlan]);
  assert.ok(out.gaps.some((g) => /constraint/i.test(g)), "must flag missing Global Constraints");
  assert.ok(out.gaps.some((g) => /interfaces/i.test(g)), "must flag missing Interfaces");
  assert.ok(out.gaps.some((g) => /falsif/i.test(g)), "must flag missing falsification test");
});

test("plan review approves a fully-specified plan", () => {
  const { stateDir } = runFresh(["plan", "new", "x"]);
  const good = join(stateDir, "plan-good.md");
  writeFileSync(good, [
    "# X Plan", "> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development",
    "**Goal:** X", "**Architecture:** Y", "**Tech Stack:** node",
    "## Global Constraints", "- version floor: node >= 18", "- no Co-Authored-By AI author",
    "## Task 1: Login", "**Files:** - Create: src/login.ts", "**Interfaces:** - Produces: login(email, pwd): Promise<Session>",
    "- [ ] **Step 1** write failing test", "- [ ] **Step 2** run, expect FAIL", "- [ ] **Step 3** minimal impl", "- [ ] **Step 4** run, expect PASS", "- [ ] **Step 5** commit",
    "- [ ] **Falsification:** test fails if login accepts bad password",
  ].join("\n"));
  const out = runCli(["plan", "review", good]);
  assert.equal(out.score, "PASS");
});
```

- [ ] **Step 2: Chạy — FAIL** (`plan review` chưa chấm checklist này).

- [ ] **Step 3: Implement**

Tạo `templates/plan-header.md`:

```md
# {Feature} Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** {one sentence}
**Architecture:** {2-3 sentences}
**Tech Stack:** {libraries}

## Global Constraints

{one line each, exact values verbatim from spec — version floors, dependency limits, naming rules, platform requirements. Every task implicitly includes this section.}

---
```

Trong `maestro.mjs`, thêm vào `plan review`:

```js
function reviewPlanForResearch(file) {
  const src = readFileSync(file, "utf8");
  const gaps = [];
  if (!/For agentic workers/i.test(src)) gaps.push("missing agentic-workers header");
  if (!/Global Constraints/i.test(src)) gaps.push("missing Global Constraints section");
  if (!/Interfaces:/.test(src)) gaps.push("missing Interfaces (Consumes/Produces) block");
  if (!/Falsification:|falsif/i.test(src)) gaps.push("missing falsification test per task");
  if (/\bTBD\b|TODO|implement later|add (appropriate )?error handling|write tests for the above/i.test(src)) gaps.push("placeholder found");
  if (!/## Task \d+/.test(src)) gaps.push("no numbered bite-sized tasks");
  return { score: gaps.length ? "REVISE" : "PASS", gaps };
}
// trong plan review: const r = reviewPlanForResearch(file); print({ ...r, hint: r.score === "PASS" ? "PLAN_GATE APPROVE" : "revise with gaps" });
```

- [ ] **Step 4: Chạy — PASS** + cập nhật `references/lanes.md` PLAN_GATE: "điều kiện APPROVE = plan review score PASS (constraints + interfaces + falsification + no placeholder)".

- [ ] **Step 5: Commit**

```bash
cd 'C:/Users/ADMIN/.claude/skills/maestro' && git add templates/plan-header.md scripts/maestro.mjs scripts/maestro.test.mjs references/lanes.md && git commit -m "feat(plan): spec-kit parity — global constraints, interfaces, falsification, no-placeholder gate"
```

---

## Task 15: Nodes IMPLEMENT — reflection đưa tri thức vào task + step budget + plan-contains-code

> Mục tiêu: implementer (haiku) không lần mò từ đầu, không lặp lỗi, ít bước nhất. 3 cơ chế: (a) brief chứa toàn bộ code (transcribe + test), (b) skill-library tái dùng code đã validated, (c) step budget động theo độ phức tạp (BAVT).

**Files:**
- Modify: `scripts/maestro.mjs` — `brief` + `route` (step budget)
- Modify: `references/lanes.md` — IMPLEMENT spec
- Create: `.omc/maestro/skill-library/` (runtime) + `skills add|search|list` (đã có trong docs, hiện thực)
- Test: `scripts/maestro.test.mjs`

**Interfaces:**
- Consumes: `brief` hiện có (Task 3 đã sửa verify-filter), lessons verified (Task 4-5).
- Produces: `brief --lane IMPLEMENT` có section **Code templates** (skill-library) + **Step budget** `{maxSteps, hint}`; `skills add --file X --lane L` lưu code template validated.

- [ ] **Step 1: Test fail**

```js
test("IMPLEMENT brief includes step budget + skill-library templates", () => {
  const { stateDir } = runFresh(["brief", "--lane", "IMPLEMENT", "--task", "t"]);
  // ⚠️ path skill-library CHỐT: {stateDir}/skills.json (STATE_DIR/skills.json) — đồng bộ File Structure
  writeFileSync(join(stateDir, "skills.json"), JSON.stringify([{ id: "S1", lane: "IMPLEMENT", code: "// template login" }]));
  const out = runCli(["brief", "--lane", "IMPLEMENT", "--task", "t"], stateDir); // CÙNG stateDir (runCli có tham số 2)
  const text = typeof out === "string" ? out : JSON.stringify(out);
  assert.ok(/Step budget/i.test(text));
  assert.ok(/template login/.test(text));
});

test("route assigns smaller step budget to simple tasks", () => {
  const out = runCli(["route", "fix typo in readme"]);
  assert.ok(out.stepBudget && out.stepBudget <= 20, `simple should be ≤20, got ${out.stepBudget}`);
  const out2 = runCli(["route", "migrate auth to OAuth across 12 services"]);
  assert.ok(out2.stepBudget >= 40, `complex should be ≥40, got ${out2.stepBudget}`);
});
```

> Implementer: `loadSkills()` = đọc `{STATE_DIR}/skills.json`, signature `() => [{id, lane, code, hits, validated}]`. Đồng bộ File Structure plan: đổi `.omc/maestro/skill-library/` → `{STATE_DIR}/skills.json`.

- [ ] **Step 2: Chạy — FAIL** (chưa có stepBudget, skills.json chưa đọc).

- [ ] **Step 3: Implement**

Trong `route`, thêm step budget:

```js
// BAVT-style: độ phức tạp càng cao → step budget càng lớn
function stepBudgetFor(complexity) {
  if (complexity === "simple") return 15;
  if (complexity === "medium") return 40;
  return 90; // complex — plan→implement→test→improve
}
```

Trong `brief`, thêm section (sau "Lessons from past failures"):

```js
// skill-library: code validated tái dùng
const skillsLib = loadSkills(); // {id, lane, code, hits}
const templates = skillsLib.filter((s) => s.lane === lane || s.lane === "ANY").sort((a, b) => b.hits - a.hits).slice(0, 5);
if (templates.length) {
  out.push(`## Code templates from past validated work (prefer these over writing fresh)`);
  for (const t of templates) out.push(`- ${t.id}: \`\`\`\n${t.code}\n\`\`\``);
}
out.push(`## Step budget: ${budget} tool-call steps max (spend: plan→implement→test→improve; don't dive straight in)`);
```

Thêm subcommand `skills add|search|list` (đã hứa trong docs, giờ hiện thực). ⚠️ `case "skills":` trong switch chính hiện chỉ có `inject|list` → mở rộng thêm `add|search` (KHÔNG đè case cũ):

```js
if (sub === "skills") {
  const f = parseFlags(rest);
  const op = f._[0] || rest[0];
  if (op === "add") { /* seed: {id, lane, code, hits, validated:true} — chỉ add khi đã pass tests */ }
  else if (op === "search") { /* filter theo lane/keyword */ }
  else if (op === "list") { /* list all */ }
}
```

> ⚠️ Implementer: `skills add` CHỈ nhận code đã qua validation (implementer phải kèm test pass evidence). Đây là Voyager discipline: "with self-reflection but no environmental validation, the skill library accumulates errors" (ch8).

- [ ] **Step 4: Chạy — PASS.**

- [ ] **Step 5: Cập nhật `references/lanes.md` IMPLEMENT** — ghi rõ: "Plan chứa code đầy đủ → implementer = transcription + testing (cheapest tier). Plan prose → mid-tier (turn count beats token price). Step budget: simple 15 / medium 40 / complex 90."

- [ ] **Step 6: Commit**

```bash
cd 'C:/Users/ADMIN/.claude/skills/maestro' && git add scripts/maestro.mjs scripts/maestro.test.mjs references/lanes.md && git commit -m "feat(implement): skill-library templates + BAVT step budget + plan-contains-code tiering"
```

---

## Task 16: Nodes TEST/VERIFY — Iron Law + Red-Green bắt buộc + adversarial reviewer

> Mục tiêu: chống subagent "che dấu nhau", test sơ sài 100% pass, verify nông. 3 lớp: (a) Iron Law verification (bắt buộc chạy lệnh + đọc output trước khi claim), (b) Red-Green bắt buộc (test phải fail khi revert), (c) adversarial reviewer độc lập (sub-agent riêng cố bẻ test/tìm bug).

**Files:**
- Modify: `scripts/maestro.mjs` — `brief` (thêm Iron Law + Red-Green contract), `verify` (process check)
- Modify: `references/lanes.md` — VERIFY_BATCH_GATE spec
- Modify: `scripts/maestro.test.mjs`
- Create: `references/verification.md` — Iron Law + Red-Green + adversarial checklist (copy tinh thần superpowers-verification-before-completion)

**Interfaces:**
- Consumes: WRITE_TESTS / VERIFY_BATCH_GATE lane hiện có.
- Produces: brief TEST/VERIFY có contract "Red-Green bắt buộc" (revert→fail→restore→pass) + "không claim pass nếu chưa chạy lệnh trong message này"; `verify` trả ACCEPT chỉ khi process check pass + adversarial pass.

- [ ] **Step 1: Test fail**

```js
test("brief for WRITE_TESTS mandates red-green evidence", () => {
  const out = runCli(["brief", "--lane", "WRITE_TESTS", "--task", "t"]);
  const text = typeof out === "string" ? out : JSON.stringify(out);
  assert.ok(/red-green|Revert|MUST FAIL|iron law/i.test(text));
});

test("verify rejects a report lacking fresh test output", () => {
  const { stateDir } = runFresh(["verify", "x"]);
  const fakeReport = join(stateDir, "report-no-evidence.md");
  writeFileSync(fakeReport, "tests pass, all good"); // không có command output
  const out = runCli(["verify", fakeReport], stateDir); // cùng stateDir (report nằm trong đó)
  assert.equal(out.decision, "BOUNCE");
  assert.match(out.reason, /evidence|command output/i);
});
```

- [ ] **Step 2: Chạy — FAIL.**

- [ ] **Step 3: Implement**

Tạo `references/verification.md` (tinh thần Iron Law):

```md
# Verification Iron Law (no cheating)

## NO COMPLETION CLAIMS WITHOUT FRESH VERIFICATION EVIDENCE
If you haven't run the verification command IN THIS MESSAGE, you cannot claim it passes.

## Gate function (mỗi claim):
1. IDENTIFY: lệnh nào chứng minh claim này?
2. RUN: chạy FULL lệnh (fresh, complete)
3. READ: full output, exit code, đếm failure
4. VERIFY: output có xác nhận claim?
5. CHỈ SAU ĐÓ mới claim. Bỏ bước nào = lying.

## Red-Green bắt buộc (regression):
Write test → Run (PASS) → REVERT fix → Run (MUST FAIL) → Restore → Run (PASS).
Nếu không xem được fail → test không kiểm tra đúng thứ.

## Agent delegation:
Agent report success ≠ evidence. Check VCS diff + verify changes độc lập.

## Red flags: "should/probably/seems", "Done!" trước verify, tin agent report, partial check.
```

Trong `brief`, khi lane ∈ {WRITE_TESTS, IMPLEMENT, FIX, VERIFY_BATCH_GATE}, thêm:

```js
out.push(`## Verification contract (violating = output rejected)`);
out.push(`- IRON LAW: no completion claim without running the verify command in THIS message and quoting its output.`);
out.push(`- RED-GREEN MANDATORY for regression tests: write → run (PASS) → revert fix → run (MUST FAIL) → restore → run (PASS). Paste all three outputs.`);
out.push(`- Agent delegation: your own 'done' is not evidence; the diff + test output is.`);
```

Trong `verify` (hoặc VERIFY_BATCH_GATE decision), thêm process check:

```js
function verifyProcessCheck(reportText) {
  if (!/(\d+\s*(pass|passed|ok))|exit\s*0|0 failures/i.test(reportText)) return { decision: "BOUNCE", reason: "no fresh test command output in report — iron law violated" };
  if (!/MUST FAIL|red.?green|revert/i.test(reportText)) return { decision: "BOUNCE", reason: "regression tests missing red-green evidence" };
  return { decision: "PASS", reason: "process check ok" };
}
```

- [ ] **Step 4: Implement adversarial reviewer (sub-agent, không inline)**

Trong VERIFY_BATCH_GATE, khi process check PASS → spawn **1 adversarial reviewer** (model sonnet, sub-agent riêng, brief mẫu):

```js
// brief cho adversarial reviewer — cố ý đối nghịch, KHÔNG phải review ngoại giao
Agent({ model: "sonnet", prompt: `You are an ADVERSARIAL reviewer. Goal: BREAK this work, not approve it.
1. Read the diff (file path given) + the tests.
2. Attack the tests: find test cases that are trivial, assert-nothing, or pass regardless of behavior (e.g. test on a mock not real code, or assert the wrong thing). 
3. Attack the code: find a concrete input that crashes / returns wrong result / violates the spec, that the tests MISS.
4. Report: for each finding, (a) concrete failing input, (b) why current tests didn't catch it, (c) severity.
5. If you cannot break it after serious effort, say so with the attacks you tried.
Do NOT say 'looks good' unless you genuinely tried and failed to break it.` });
```

Kết quả: adversarial findings ≠ 0 → BOUNCE (fixer xử lý); = 0 → ACCEPT. Ghi findings vào trajectory + lesson nếu phát hiện pattern lặp.

- [ ] **Step 5: Chạy — PASS** + cập nhật `references/lanes.md` VERIFY_BATCH_GATE: "ACCEPT chỉ khi: (1) process check PASS (iron law + red-green), (2) adversarial reviewer = 0 findings, (3) sensors pass."

- [ ] **Step 6: Commit**

```bash
cd 'C:/Users/ADMIN/.claude/skills/maestro' && git add references/verification.md scripts/maestro.mjs scripts/maestro.test.mjs references/lanes.md && git commit -m "feat(verify): iron-law + red-green mandatory + adversarial reviewer (anti-cheat)"
```

---

## Task 17: Nodes GIT — branch check + team-rule discovery + cấm AI author

> Mục tiêu: mọi flow bắt đầu/hoàn thành đều kiểm tra branch, tạo branch nếu trên main, tuân thủ team rules (khảo sát git log + CONTRIBUTING), commit sạch — CẤM AI author (Co-Authored-By / Generated with Claude/OpenAI).

**Files:**
- Modify: `scripts/maestro.mjs` — `git ensure` subcommand + `drive` flow gọi nó
- Modify: `hooks/PreToolUse.mjs` — chặn commit chứa AI author (pattern)
- Modify: `scripts/maestro.test.mjs`
- Create: `references/git-workflow.md`

**Interfaces:**
- Consumes: `drive` state machine, PreToolUse hook.
- Produces: `git ensure` → `{branch, created, convention, rules[]}`; PreToolUse BLOCK commit có `Co-Authored-By: Claude|OpenAI|Anthropic|Generated with`.

- [ ] **Step 1: Test fail**

> Helper `runGit` cần thêm vào test file (chưa tồn tại):

```js
function runGit(cwd, args) {
  // ⚠️ cần identity: máy user có thể chưa config user.name/email → git commit fail.
  // Chạy với -c override để test không phụ thuộc môi trường.
  const r = spawnSync("git", ["-c", "user.email=test@example.com", "-c", "user.name=test", ...args], { cwd, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`git ${args.join(" ")} failed: ${r.stderr}`);
  return r.stdout.trim();
}
```

```js
test("git ensure creates a feature branch when on main", () => {
  const repo = mkdtempSync(join(tmpdir(), "maestro-git-"));
  try {
    runGit(repo, ["init", "-b", "main"]); runGit(repo, ["commit", "--allow-empty", "-m", "init", "--no-verify"]);
    const out = runCli(["git", "ensure", "--cwd", repo, "--name", "feat/x"]);
    assert.ok(out.branch === "feat/x", `expected feat/x, got ${out.branch}`);
    assert.ok(out.created);
  } finally { rmSync(repo, { recursive: true, force: true }); }
});

test("git ensure discovers team commit convention from git log", () => {
  const repo = mkdtempSync(join(tmpdir(), "maestro-git2-"));
  try {
    runGit(repo, ["init", "-b", "main"]);
    runGit(repo, ["commit", "--allow-empty", "-m", "feat(auth): add login", "--no-verify"]);
    runGit(repo, ["commit", "--allow-empty", "-m", "fix(db): migrate", "--no-verify"]);
    const out = runCli(["git", "ensure", "--cwd", repo]);
    assert.ok(/conventional/i.test(out.commitConvention || ""), `expected conventional, got ${out.commitConvention}`);
  } finally { rmSync(repo, { recursive: true, force: true }); }
});

test("PreToolUse blocks commit with AI author line", () => {
  const res = evaluateHook({ tool: "Bash", model: "haiku", input: { command: 'git commit -m "feat: x" --author "Co-Authored-By: Claude" x' } });
  assert.equal(res.decision, "deny");
  assert.match(res.reason, /AI author/i);
});
```

> Lưu ý: `git init -b` cần git ≥ 2.28; nếu môi trường thấp hơn dùng `git init` + `git checkout -b main`. Test dùng `--no-verify` tránh hook user chặn.

- [ ] **Step 2: Chạy — FAIL.**

- [ ] **Step 3: Implement `git ensure` trong maestro.mjs** (⚠️ thêm `case "git":` vào switch chính ~dòng 5260-5681; `execFileSync` import từ `node:child_process` — ESM, không `require`)

```js
import { execFileSync } from "node:child_process";
function git(cwd, args) { try { return execFileSync("git", args, { cwd, encoding: "utf8" }).trim(); } catch (e) { return ""; } }

function gitEnsure({ cwd = process.cwd(), name }) {
  const branch = git(cwd, ["rev-parse", "--abbrev-ref", "HEAD"]);
  const rules = [];
  // (1) convention branch: khảo sát các nhánh trước
  const branches = git(cwd, ["branch", "-a"]).split("\n").map((b) => b.trim());
  const featLike = branches.filter((b) => /\/(feat|feature|fix|hotfix|chore)\//.test(b));
  const convention = featLike.length ? "slash-prefixed" : "default";
  // (2) convention commit: khảo sát git log
  const log = git(cwd, ["log", "--oneline", "-20"]);
  const conventional = /^[a-z]+\([a-z-]+\):/.test(log);
  // (3) rules team: đọc CONTRIBUTING/AGENTS.md/.github nếu có
  const contr = ["CONTRIBUTING.md", "AGENTS.md", "CLAUDE.md", ".github/pull_request_template.md"];
  const teamRules = contr.filter((f) => existsSync(join(cwd, f))).map((f) => `team file: ${f}`);
  rules.push(`branch-convention: ${convention}`, `commit-convention: ${conventional ? "conventional" : "unknown"}`, ...teamRules);
  // (4) tạo branch nếu đang trên main/master
  let created = false;
  if ((branch === "main" || branch === "master") && name) {
    git(cwd, ["checkout", "-b", name]);
    created = true;
  }
  return { branch: git(cwd, ["rev-parse", "--abbrev-ref", "HEAD"]), created, convention, commitConvention: conventional ? "conventional" : "unknown", rules };
}
```

Gọi `git ensure` ở đầu mỗi flow (trong `drive start` hoặc `route` khi mở flow): nếu đang trên main → tự `checkout -b feat/<flowId-slug>` trừ khi user cấm. Ghi `{branch, convention}` vào flow state để brief IMPLEMENT đưa vào (sub-agent biết commit theo convention).

- [ ] **Step 4: Implement cấm AI author trong PreToolUse — PREAMBLE CHUNG (đã có ở Task 11 Step 3)**

> Check này đã được đưa vào preamble chung tại Task 11 Step 3 (cùng chỗ `tool === 'Bash' && /git commit/`). Không cần `case "Bash"` trong switch. Xem lại Task 11 Step 3 — phần AI author đã nằm sẵn. Nếu implementer làm Task 17 trước Task 11, đặt check ở cùng preamble (sau `const tool/model/input`, trước `if (!isOpus)`).

```js
// (đã viết ở Task 11 Step 3 — preamble chung)
// if (tool === 'Bash' && /git commit/.test(input.command || '')) {
//   if (/co-authored-by:\s*(claude|openai|anthropic|codex|gpt)|generated with (claude|openai|anthropic|codex)/i.test(input.command))
//     return { decision: 'deny', reason: 'AI author lines forbidden in commits' };
// }
```

> ⚠️ Implementer: hook chỉ chặn command TRỰC TIẾP chứa pattern. Sub-agent có thể ghi commit message vào file rồi `--file` — cần thêm rule: `git commit --file` + đọc file → nếu file chứa AI author cũng deny. Đây là Phase 2 — ghi trong references/git-workflow.md. Test Task 17 dùng `model:"haiku"` (hợp lệ, đi qua preamble) — không phải opus.

- [ ] **Step 5: Tạo `references/git-workflow.md`** — tóm tắt: `git ensure` (branch + convention + team rules), flow chuẩn (checkout -b → code → test → commit theo convention → PR), cấm AI author, worktree isolation nếu parallel sub-agents.

- [ ] **Step 6: Chạy — PASS** + `node hooks/install.mjs` (sync hook mới).

- [ ] **Step 7: Commit**

```bash
cd 'C:/Users/ADMIN/.claude/skills/maestro' && git add references/git-workflow.md scripts/maestro.mjs scripts/maestro.test.mjs hooks/PreToolUse.mjs && git commit -m "feat(git): git ensure branch/team-rule discovery + ban AI author in commits"
```

---

## Task 18: Tích hợp 4 nodes vào flow chuẩn + docs cuối

**Files:**
- Modify: `SKILL.md` — canonical flow mới (thêm GIT_ENSURE đầu flow, plan-review checklist, adversarial verify, step budget)
- Modify: `references/lanes.md`, `references/harness.md`, `references/learning.md`, `references/graph.md`, `references/git-workflow.md`, `references/verification.md`

**Interfaces:**
- Consumes: Task 1-17.
- Produces: flow chuẩn v8 = `GIT_ENSURE → ROUTE → DISCOVERY → PLAN (constraints+interfaces+falsification) → PLAN_GATE → IMPLEMENT (step budget + skill templates + verified lessons) → CODE_REVIEW (two-axis) → VERIFY_BATCH_GATE (iron-law + red-green + adversarial) → LESSON → GIT_FINISH`.

- [ ] **Step 1: Cập nhật canonical flow trong SKILL.md**

```
User request
  ↓
[GIT_ENSURE] — branch check + tạo branch nếu main + commit convention (Task 17)
  ↓
Sonnet: route + classify + decide lane (+ step budget theo độ phức tạp, Task 15)
  ↓
Haiku: DISCOVERY / DEEP_RESEARCH (đọc real code graph, Task 9)
  ↓
[Sonnet inline]: ARCHITECT PLAN — Global Constraints + Interfaces + falsification test (Task 14)
  ↓
[PLAN_GATE]: plan review checklist → APPROVE/REVISE (loop ≤2) / REJECT (Task 14)
  ↓
Haiku: IMPLEMENT — step budget + skill-library templates + verified lessons (Task 15)
  ↓
[Sonnet inline]: CODE_REVIEW two-axis (Standards+smell / Spec) — parallel sub-agents (Task 14)
  ↓ (loop ≤ 3)
Haiku: FIX
  ↓
[VERIFY_BATCH_GATE]: iron-law + red-green process check → adversarial reviewer sub-agent (Task 16)
  ↓ (escalate to Opus nếu low confidence)
Sonnet: LESSON_WRITE (verified + evidence-gated, Task 4-5) + trajectory WAL (Task 7)
  ↓
[GIT_FINISH] — commit theo convention team, không AI author (Task 17)
  ↓
Done
```

- [ ] **Step 2: Đối chiếu checklist user (bảng này phải toàn ✓)**

| Yêu cầu user | Node | Task | Trạng thái |
|---|---|---|---|
| Plan ≥ mattpocock/spec-kit | PLAN | 14 | ✓ |
| Reflection đưa tri thức vào implement, ít bước, không lần mò | IMPLEMENT | 15 | ✓ |
| Test/verify nghiêm khắc, chống che dấu, chống 100% pass giả | TEST/VERIFY | 16 | ✓ |
| Branch check đầu/cuối, team rules, cấm AI author | GIT | 17 | ✓ |
| Harness tốt nhất | Harness | 8 | ✓ |
| Loop tốt nhất | Loop | 3, 8 (budget-aware) | ✓ |
| Graph tốt nhất (gitnexus + graphify) | Graph | 9 | ✓ |
| Reflection tốt nhất thế giới | Learning | 4-7 | ✓ |
| Auto-load /maestro | Auto-load | 1 | ✓ |
| aibox MCP vision + search | MCP | 10 | ✓ |
| mattpocock skill format | Docs | 12 | ✓ |
| ai-agent-book tri thức | Research | RESEARCH.md | ✓ |

- [ ] **Step 3: Chạy `doctor` + test full + smoke**

Run: `cd 'C:/Users/ADMIN/.claude/skills/maestro' && node scripts/maestro.mjs doctor` → `grade: A`.
Run: `node --test scripts/maestro.test.mjs 2>&1 | tail -15` — all PASS.
Smoke: `node scripts/maestro.mjs route "investigate why build breaks"` → `DEBUG_DIAG` + stepBudget.

- [ ] **Step 4: Commit**

```bash
cd 'C:/Users/ADMIN/.claude/skills/maestro' && git add SKILL.md references/ && git commit -m "docs: v8 canonical flow with git-enforce + plan-gate + adversarial verify + step budget"
```

---

---

## Task 19: Adopt github/spec-kit PLAN machinery (user stories + Constitution GATE + tasks-by-story)

> Nguồn: **github/spec-kit** (repo chính thức, đã clone tại `research/spec-kit/`). Đây là spec-driven development chuẩn của GitHub. Bổ sung 3 cơ chế còn thiếu trong node PLAN mà cả Spec Kit superpowers local lẫn mattpocock đều không có.

**Files:**
- Modify: `templates/plan-header.md` — thêm Constitution Check GATE + user stories
- Create: `templates/spec-kit-story.md` — user story template (P1/P2/P3 + Independent Test + Acceptance Scenarios Given/When/Then)
- Modify: `scripts/maestro.mjs` — `plan new` đọc template mới; `plan review` chấm thêm 2 gate
- Modify: `scripts/maestro.test.mjs`
- Modify: `references/lanes.md`

**Interfaces:**
- Consumes: `plan new`/`plan review` (Task 14).
- Produces: `plan review` thêm 2 gate: **constitution-check** (GATE bắt buộc trước research) + **user-stories** (mỗi task gắn story P1/P2/P3 + Independent Test).

### Trích tinh túy spec-kit (đã đọc repo)

| Cơ chế | File nguồn | Ý nghĩa |
|---|---|---|
| **User stories prioritized P1/P2/P3**, mỗi story **Independent Test** + **Acceptance Scenarios (Given/When/Then)** | `templates/spec-template.md` | "each user story/journey must be INDEPENDENTLY TESTABLE - if you implement just ONE, you still have a viable MVP" |
| **Constitution Check GATE** (governing principles: code quality, testing standards, UX consistency, performance) — "Must pass before Phase 0 research" | `templates/plan-template.md` | Mỗi feature phải pass Constitution trước khi research/plan |
| **Multi-step refinement** (Phase 0 research → 1 design/data-model/contracts → 2 tasks) | `README.md` Core Philosophy + `spec-driven.md` | Không one-shot code generation; spec là executable |
| **Tasks grouped by user story** + marker `[P]` = parallel | `templates/tasks-template.md` | "Tasks are grouped by user story to enable independent implementation and testing of each story" |
| **Branch convention** trong plan header: `**Branch**: [###-feature-name]` | `templates/plan-template.md` | Kết nối trực tiếp với Task 17 (git ensure) |

- [ ] **Step 1: Test fail**

```js
test("plan review requires constitution gate + user stories", () => {
  const { stateDir } = runFresh(["plan", "new", "x"]);
  const p = join(stateDir, "plan-no-spec.md");
  writeFileSync(p, ["# X", "**Goal:** x", "## Global Constraints", "- node >= 18", "## Task 1", "- [ ] step"].join("\n"));
  const out = runCli(["plan", "review", p]);
  assert.ok(out.gaps.some((g) => /constitution/i.test(g)), "must flag missing constitution");
  assert.ok(out.gaps.some((g) => /user stor|story|US\d/i.test(g)), "must flag missing user stories");
});
```

- [ ] **Step 2: Chạy — FAIL.**

- [ ] **Step 3: Implement template `templates/spec-kit-story.md`**

```md
# User Story Template (spec-kit compatible)

## User Story {N} - {Brief Title} (Priority: {P1|P2|P3})

**Why this priority**: {value}

**Independent Test**: {testable standalone — implement just this story → viable MVP}

**Acceptance Scenarios**:
1. **Given** {state}, **When** {action}, **Then** {outcome}
2. **Given** {state}, **When** {action}, **Then** {outcome}
```

Thêm vào `templates/plan-header.md` (trước Global Constraints):

```md
## Constitution Check (GATE — must pass before research/plan)

- [ ] Code quality standard: {repo rule / fallback}
- [ ] Testing standard: {red-green required? coverage floor?}
- [ ] Performance requirement: {domain-specific, e.g. p95 < 200ms}
- [ ] UX consistency: {design-taste-frontend loaded for UI tasks}
- [ ] Scale/scope: {e.g. 10k users, 1M LOC}
```

- [ ] **Step 4: Implement `plan review` thêm 2 gate**

```js
// bổ sung vào reviewPlanForResearch:
if (!/Constitution Check/i.test(src)) gaps.push("missing Constitution Check GATE");
if (!/User Story \d|Priority: P\d|Acceptance Scenarios/.test(src)) gaps.push("missing user stories with Independent Test + Given/When/Then");
if (!/\[P\]|\[S\]|Story|US\d/.test(src)) gaps.push("tasks not grouped by user story / parallel marker missing");
```

- [ ] **Step 5: Cập nhật `references/lanes.md` ARCHITECT_PLAN** — thêm: "plan phải có Constitution Check GATE + user stories (P1/P2/P3, Independent Test, Given/When/Then) + tasks grouped by story. Branch convention: `feat/<feature>` theo `git ensure` (Task 17)."

- [ ] **Step 6: Chạy — PASS.**

- [ ] **Step 7: Commit**

```bash
cd 'C:/Users/ADMIN/.claude/skills/maestro' && git add templates/spec-kit-story.md templates/plan-header.md scripts/maestro.mjs scripts/maestro.test.mjs references/lanes.md && git commit -m "feat(plan): adopt github/spec-kit — constitution GATE + user stories + tasks-by-story"
```

---

## Task 20: Fix spawn lỗi (tmux/swarm) + chuyển sang Workflow orchestration

> **Triệu chứng**: mọi `Agent` tool call trong session này trả `"To use agent swarms, you need tmux which requires WSL"` hoặc `"Could not determine pane count for swarm window"`.
>
> **Phát hiện sơ bộ**: `~/.claude/settings.json` env có `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1` — cờ Agent Teams mode. Tra cứu xác nhận: Claude Code Agent Teams / swarm mode trên Windows cần tmux (qua WSL). Khi cờ bật mà thiếu tmux, mọi spawn bị chặn. (Để opus-5 review xác nhận — xem `OPUS5-REVIEW-PROMPT.md` Công việc 2.)

**Files:**
- Modify: `~/.claude/settings.json` (env — xóa cờ nếu xác nhận)
- Modify: `SKILL.md` — spawn dùng `Workflow` tool cho fan-out; `Agent` tool chỉ cho spawn 1 sub-agent độc lập
- Modify: `references/spawn-contract.md` — hướng dẫn: khi cần N sub-agents song song → `Workflow` (không cần tmux); khi cần 1 → `Agent`
- Test: `scripts/maestro.test.mjs`

**Interfaces:**
- Consumes: `Workflow` tool (có sẵn trong Claude Code), `Agent` tool.
- Produces: hướng dẫn spawn chống lỗi tmux.

- [ ] **Step 1: Xác nhận + xóa cờ (thủ công 1 lần, cần sự cho phép user)**

```bash
# Backup rồi xóa CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS khỏi ~/.claude/settings.json
# (giữ nguyên mọi env khác — chỉ đụng 1 key)
node -e "
const fs=require('fs'),os=require('os');
const p=os.homedir()+'/.claude/settings.json';
fs.copyFileSync(p, p+'.bak-'+Date.now());
const s=JSON.parse(fs.readFileSync(p,'utf8'));
delete s.env.CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS;
fs.writeFileSync(p, JSON.stringify(s,null,2));
console.log('removed CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS');
"
```

> ⚠️ Implementer/user: chạy lệnh này THỦ CÔNG (cần quyền ghi settings thật). Sau đó restart Claude Code session. Nếu lỗi vẫn còn, nguyên nhân khác (OMC hook?) — xem kết luận opus-5.

- [ ] **Step 2: Test fail (spawn-contract hướng dẫn workflow)**

```js
test("spawn-contract documents Workflow tool for parallel fan-out (no tmux)", () => {
  const c = runCli(["spawn-contract"]);
  const text = JSON.stringify(c);
  assert.ok(/Workflow/i.test(text), "spawn-contract must mention Workflow tool for parallel spawns");
  assert.ok(!/tmux/i.test(text), "spawn-contract must NOT instruct tmux");
});
```

- [ ] **Step 3: Implement**

Sửa `SKILL.md` mục "Spawn examples" + `references/spawn-contract.md`:

```md
## Spawning sub-agents (Windows — không tmux)

- **1 sub-agent độc lập** → `Agent({ model: <literal>, prompt: <brief> })`.
- **N sub-agents song song / pipeline** → dùng **`Workflow` tool** (dynamic orchestration — KHÔNG cần tmux). Workflow fan-out chạy sub-agents qua harness tự động, không phụ thuộc Agent Teams/swarm.
- **KHÔNG bật `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS`** trên Windows nếu không có WSL+tmux — nó chặn mọi spawn.
- Nếu `Agent` tool trả lỗi tmux/swarm → fallback: dùng `Workflow` cho fan-out, hoặc spawn tuần tự qua `Agent`.
```

- [ ] **Step 4: Chạy — PASS** + khởi động lại session để xác nhận spawn hoạt động.

- [ ] **Step 5: Commit**

```bash
cd 'C:/Users/ADMIN/.claude/skills/maestro' && git add SKILL.md references/spawn-contract.md scripts/maestro.test.mjs && git commit -m "fix(spawn): document Workflow tool for parallel spawns; remove tmux dependency"
```

---

## Task 21: Opus-5 (max) review — gate cuối trước khi implement

> User không tin hoàn toàn plan này (kể cả tác giả). Cần model mạnh nhất (claude-opus-5 max) phản biện. Prompt siêu chuẩn đã viết tại `docs/superpowers/plans/OPUS5-REVIEW-PROMPT.md`.

**Files:**
- Input: `docs/superpowers/plans/2026-08-02-maestro-v8-upgrade.md` (plan này) + `RESEARCH.md` + `RESEARCH-2026.md`
- Output: `docs/superpowers/plans/2026-08-02-maestro-v8-upgrade.OPUS5.md` (bản đã sửa) + ERRROR LOG

- [ ] **Step 1: Chạy prompt review (thủ công, cần model opus-5 max)**

Chuẩn bị: mở session mới với model `claude-opus-5` (max). Dán nội dung `OPUS5-REVIEW-PROMPT.md` làm prompt đầu tiên. Prompt tự nó sẽ:
- Đọc plan + RESEARCH.md + RESEARCH-2026.md + SKILL.md + maestro.mjs + references + spec-kit + ai-agent-book + mattpocock.
- Điều tra gốc rễ lỗi spawn (Công việc 2 trong prompt — đã được xác nhận: cờ `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS` đã xóa, spawn đã hoạt động).
- Viết bản plan sửa ra `...OPUS5.md` kèm ERRROR LOG (CRITICAL/MAJOR/MINOR).

> ⚠️ Chi phí: model max rất đắt → prompt đã tối ưu để opus-5 chỉ viết plan sửa (không cần chạy tool nặng). Output ≤900 tokens cho bản tóm tắt; chi tiết trong file. Các task "không cần tư duy" (grep/đọc file để xác minh claim) do session chính làm giúp trước khi giao cho opus-5.

- [ ] **Step 2: Merge bản sửa vào plan chính**

Sau khi opus-5 trả `OPUS5.md`:
- Đọc ERRROR LOG — mọi lỗi CRITICAL phải được phản ánh vào `2026-08-02-maestro-v8-upgrade.md` (hoặc thay thế bằng bản OPUS5 nếu quá khác).
- Mọi lỗi MAJOR → sửa vào task tương ứng hoặc thêm task.
- MINOR → gom vào 1 task cleanup cuối.
- Cập nhật `RESEARCH.md`/`RESEARCH-2026.md` với bất kỳ tri thức mới opus-5 tìm thấy.

- [ ] **Step 3: Gate**

Chỉ bắt đầu implement khi: (a) plan qua chính `plan review` của nó (score PASS), (b) mọi CRITICAL đã đóng, (c) spawn hoạt động (Task 20 đã verify OK), (d) forced-eval + loop hardening (Task 22-23) đã phản ánh vào plan. Nếu chưa → vòng lặp review lại.

---

## Kết quả mong đợi PHẦN 3 (Task 19-21)

1. **PLAN**: áp chuẩn spec-kit GitHub (constitution GATE + user stories + tasks-by-story + Independent Test) → plan không thua kém bất kỳ bộ skill nào.
2. **Spawn**: hết lỗi tmux/swarm (đã xác nhận — cờ xóa, spawn OK); fan-out qua Workflow; document rõ trong spawn-contract.
3. **Chất lượng cuối**: plan đã được claude-opus-5 (max) phản biện — lỗi CRITICAL/MAJOR đã đóng trước khi tốn token implement.

---

## Task 22: Forced-Eval Hook — ép skill activation đúng (2026 best practice)

> Nguồn: RESEARCH-2026 §3 (Scott Spence). Baseline 55% activation → forced-eval hook **100% activation, 0% false positives**. Cơ chế: hook yêu cầu agent ĐÁNH GIÁ mọi skill trước khi hành động, chỉ implement sau khi activation xong.

**Files:**
- Modify: `hooks/PreToolUse.mjs` hoặc `hooks/SessionStart.mjs` — inject forced-eval sequence
- Modify: `SKILL.md` — mô tả cơ chế
- Test: `scripts/maestro.test.mjs`

**Interfaces:**
- Consumes: hooks đã cài (Task 1).
- Produces: mỗi session/task UI+IMPLEMENT yêu cầu: Step1 EVALUATE (mỗi skill → YES/NO + reason) → Step2 ACTIVATE (Use Skill tool) → Step3 IMPLEMENT.

- [ ] **Step 1: Test fail**

```js
test("brief for UI tasks forces design-skill activation sequence", () => {
  const out = runCli(["brief", "--lane", "IMPLEMENT", "--task", "ui", "--domain", "ui"]);
  const text = typeof out === "string" ? out : JSON.stringify(out);
  assert.ok(/EVALUATE.*ACTIVATE.*IMPLEMENT/s.test(text), "must contain forced-eval sequence");
  assert.ok(/design-taste-frontend/.test(text), "must name the required design skill");
});
```

- [ ] **Step 2: Chạy — FAIL.**

- [ ] **Step 3: Implement — thêm forced-eval block vào brief cho lane cần skill**

```js
// trong brief, khi lane cần skill bắt buộc (domain ui → design-taste-frontend + frontend-design):
out.push(`## MANDATORY SKILL ACTIVATION SEQUENCE (forced-eval)`);
out.push(`Step 1 - EVALUATE: for each skill below state: [name] - YES/NO - [reason]`);
out.push(`Step 2 - ACTIVATE: if any YES → Use the Skill tool NOW before coding.`);
out.push(`Step 3 - IMPLEMENT: only after Step 2 completes, start implementation.`);
out.push(`Required skills: ${requiredSkills.map((s) => s.name).join(", ")}`);
out.push(`If a required skill is unavailable, return BLOCKED.`);
```

Map skill bắt buộc theo domain: `ui` → `design-taste-frontend` + `frontend-design`; `verify` → `superpowers:verification-before-completion`; `debug` → `superpowers:systematic-debugging`.

- [ ] **Step 4: Chạy — PASS.**

- [ ] **Step 5: Commit**

```bash
cd 'C:/Users/ADMIN/.claude/skills/maestro' && git add scripts/maestro.mjs scripts/maestro.test.mjs SKILL.md && git commit -m "feat(activate): forced-eval skill activation sequence (100% activation)"
```

---

## Task 23: Loop hardening 2026 — stall detection + escalation ladder + budget landing

> Nguồn: RESEARCH-2026 §4. 4 nâng cấp: (a) stall detection (hash feedback 2 lần giống → escalate), (b) escalation ladder 4 rung, (c) budget landing (hết budget → commit WIP + handoff, không crash), (d) verify = code (đã có Task 16) + convergence test-defined.

**Files:**
- Modify: `scripts/maestro.mjs` — `drive` state machine + VERIFY_BATCH_GATE
- Modify: `references/lanes.md`
- Test: `scripts/maestro.test.mjs`

**Interfaces:**
- Consumes: `LOOP_POLICIES` (đã có), `drive` state.
- Produces: `stallDetect(prevFeedback, curFeedback)`; `escalateLadder(rung)`; `landBudget(flowId)` — commit WIP + viết handoff note.

- [ ] **Step 1: Test fail**

```js
test("stall detection escalates after 2 identical feedbacks", () => {
  const out = runCli(["loop", "stall", "--prev", "E001", "--cur", "E001"]);
  assert.ok(out.escalate);
  assert.equal(out.rung, 2); // fresh context
});

test("budget landing writes handoff note instead of crashing", () => {
  const { stateDir } = runFresh(["drive", "abort", "--budget-hit", "true", "--flow", "F1"]);
  const handoff = join(stateDir, "drive", "F1", "handoff.md");
  assert.ok(existsSync(handoff));
});
```

- [ ] **Step 2: Chạy — FAIL.**

- [ ] **Step 3: Implement**

```js
// stall detection — feedback hash
function stallDetect(prev, cur) {
  if (!prev || !cur) return { escalate: false, rung: 0 };
  const same = hashFeedback(prev) === hashFeedback(cur);
  if (!same) return { escalate: false, rung: 0 };
  return { escalate: true, rung: 2, reason: "identical feedback twice — try fresh context, not retry" };
}
function hashFeedback(text) { return createHash("sha256").update(text.trim()).digest("hex").slice(0, 12); }
```

Escalation ladder 4 rung (thay thế loop hiện tại trong VERIFY_BATCH_GATE):

```js
const ESCALATION_LADDER = [
  { rung: 1, strategy: "retry-with-feedback", cap: 2 },    // append verify output, cùng model
  { rung: 2, strategy: "retry-fresh-context", cap: 2 },    // summarize learned, discard transcript
  { rung: 3, strategy: "retry-new-strategy", cap: 2 },     // plan đề xuất hướng khác
  { rung: 4, strategy: "escalate-human", cap: 1 },         // file issue, post summary, stop
];
// mỗi lần BOUNCE: tăng rung; quá cap rung hiện tại → rung kế. Rung 4 → dừng flow, escalate.
```

Budget landing (trong `drive abort`/`drive done` khi budget-hit):

```js
function landBudget(flowId) {
  // commit WIP nếu có thay đổi
  try { git(["add", "-A"]); git(["commit", "-m", `wip: ${flowId} budget landing`]); } catch {}
  // viết handoff note — dùng hàm đã có sẵn trong maestro.mjs (đừng gọi hàm chưa tồn tại)
  // readNextFromPlan/relevantLessons: KHÔNG có trong code — đọc trực tiếp:
  const plan = existsSync(join(STATE_DIR, "context")) ? readdirSync(join(STATE_DIR, "context")).filter((f) => f.startsWith("plan-")).sort().pop() : null;
  const next = plan ? `see ${plan}` : "re-plan from current state";
  const h = join(STATE_DIR, "drive", flowId, "handoff.md");
  mkdirSync(dirname(h), { recursive: true });
  writeFileSync(h, `# Handoff ${flowId}\n- state: budget-hit\n- next: ${next}\n- lessons: ${loadLessons().filter((l) => l.verified).slice(0, 3).map((l) => l.id).join(", ") || "none"}\n`, "utf8");
  return { landed: true, handoff: h };
}
```

- [ ] **Step 4: Cập nhật `references/lanes.md` VERIFY_BATCH_GATE** — "ACCEPT chỉ khi: process check PASS + adversarial 0 findings + sensors pass + không stall (2 feedback giống nhau). BOUNCE → escalation ladder rung tăng dần, không retry cùng prompt vô hạn."

- [ ] **Step 5: Chạy — PASS** + smoke: `node scripts/maestro.mjs loop-status` (⚠️ `loop-status` là subcommand có thật trong maestro.mjs, nhưng `loop stall` là subcommand MỚI — thêm `case "loop":` vào switch chính cùng pattern). Smoke: `node scripts/maestro.mjs loop-status` vẫn hoạt động + `node scripts/maestro.mjs loop stall --prev E001 --cur E001` trả `{escalate:true}`.

- [ ] **Step 6: Commit**

```bash
cd 'C:/Users/ADMIN/.claude/skills/maestro' && git add scripts/maestro.mjs scripts/maestro.test.mjs references/lanes.md && git commit -m "feat(loop): stall detection + 4-rung escalation ladder + budget landing (2026 hardening)"
```

---

## Task 24: Cập nhật tri thức 2026 vào RESEARCH + gate cuối

**Files:**
- Modify: `docs/superpowers/plans/RESEARCH.md` — thêm pointer tới `RESEARCH-2026.md`
- Modify: `OPUS5-REVIEW-PROMPT.md` — thêm 2 file research mới vào danh sách đọc

- [ ] **Step 1: Cập nhật RESEARCH.md**

Thêm ở đầu: "Bản cập nhật 2026 (google_search MCP): xem `RESEARCH-2026.md` — 5 chủ đề: orchestration native, CoALA memory, skill eval harness + forced-eval hook, loop engineering (stall/escalation/landing), code graph tools. Cải tiến ưu tiên: 14 items ở cuối file đó."

- [ ] **Step 2: Cập nhật OPUS5-REVIEW-PROMPT.md**

Thêm vào danh sách đọc: `research/RESEARCH-2026.md` + yêu cầu opus-5 đối chiếu plan với các best-practice 2026 này (forced-eval, stall detection, escalation ladder, budget landing, CoALA, pass@k/pass^k).

- [ ] **Step 3: Chạy toàn bộ test + doctor**

Run: `cd 'C:/Users/ADMIN/.claude/skills/maestro' && node --test scripts/maestro.test.mjs 2>&1 | tail -10` — all PASS.
Run: `node scripts/maestro.mjs doctor` — grade A (sau Task 1).

- [ ] **Step 4: Commit**

```bash
cd 'C:/Users/ADMIN/.claude/skills/maestro' && git add docs/superpowers/plans/ && git commit -m "docs: 2026 research (google_search) — orchestration/memory/eval/loop/graph best practices"
```

---

## Kết quả mong đợi PHẦN 4 (Task 22-24)

1. **Skill activation** đạt 100% (forced-eval hook) — model nhỏ nhất vẫn nạp đúng skill bắt buộc.
2. **Loop** chống kẹt: stall detection + escalation 4 rung + budget landing (không crash, không retry vô hạn).
3. **Harness** đo pass@k/pass^k (regression pass^k=100%); evals định nghĩa trước code.
4. **Memory/lesson** có provenance + trust tier (chống poisoning); critique local+global reason; CoALA episodic+semantic.
5. **Graph** dùng GitNexus impact làm provider chính (giảm 70% tool calls discovery tax).
6. Plan đã qua opus-5 review với đầy đủ tri thức 2026.

---

# PHẦN 5 — TỰ-REVIEW LOOP (VÒNG 1, 2026-08-02) + ERRROR LOG

> Sau khi viết xong Phần 1-4, plan được review không thiên vị bằng 1 haiku agent độc lập (đối chiếu code thật) + tự review. Kết quả: **15 lỗi tìm thấy, TẤT CẢ đã sửa inline trong các task tương ứng.** Bảng log để opus-5 xác nhận.

| # | Mức | Vị trí | Lỗi | Cách sửa (đã làm) |
|---|---|---|---|---|
| 1 | CRITICAL | Task 2-6,15 | `runCli(args)` tạo stateDir mới mỗi lần → test seed rồi đọc thấy store rỗng, không test nào pass | shim `runCli(args, stateDir?)` + mọi test seed đọc bằng `runCli(args, stateDir)` hoặc `runWith` |
| 2 | CRITICAL | Task 1 | Test import `MAESTRO_MATCHER` chưa export → cả file test 804 dòng crash ở module-load; `runWith` không truyền `CLAUDE_CONFIG_DIR` → doctor đọc settings thật | Test dùng matcher literal + mở rộng `runWith(stateDir, args, extraEnv)` truyền `CLAUDE_CONFIG_DIR` |
| 3 | CRITICAL | Task 11,17 | Check Agent/Bash đặt trong `switch` chỉ-opus nhưng `evaluate` trả `allow` sớm ở nhánh non-opus (dòng 157-175) → deny không chạy | Đưa Agent-model + AI-author + checkConstraints vào **preamble chung** (sau `const tool/model/input`, trước `if (!isOpus)`) |
| 4 | CRITICAL | Task 6 | Semantics `negate` mâu thuẫn: deny-path trong allowlist, regex `MAESTRO_FILL_ME` tự-skip → `written=[]`; test path nằm trong allowlist | Chốt semantics: `negate:true`=allowlist (deny khi KHÔNG match); `negate:false`=deny-list; test dùng path NGOÀI allowlist; rule `read before write` → `requireReadFirst` |
| 5 | CRITICAL | Task 8 | `cmdRoute` không tồn tại (chỉ `routeCmd(args)`); `appendFileSync`/`execFileSync` chưa import | harnessRun gọi CLI subprocess `spawnSync(process.execPath, [MAESTRO_PATH, "route", ...])`; import child_process + fileURLToPath |
| 6 | MAJOR | Task 8,9,7,15,17,23 | Dispatch `case "harness"/"graph"/"trajectory"/"skills"/"git"/"loop"` không chỉ định → implementer dễ bỏ | Mỗi task note "thêm case vào switch chính (~dòng 5260-5681)" + Task 8 có `case "harness": {...}` hoàn chỉnh |
| 7 | MAJOR | Task 11 | SessionStart đọc `snap.lessons.all` không tồn tại (PreCompact chỉ ghi `{count,top}`) | Đọc thẳng `{STATE_DIR}/lessons.json`, filter verified |
| 8 | MAJOR | Task 2 | Premise sai: `spawnContractCmd` ĐÃ emit literal → test model-valid PASS sẵn, mâu thuẫn "phải FAIL" | Note "test này là regression guard, không phải fail-first" |
| 9 | MAJOR | Task 15 | Path skill-library drift (`skills.json` vs `.omc/maestro/skill-library/`); `loadSkills()` chưa định nghĩa | Chốt path `{STATE_DIR}/skills.json` + signature `loadSkills()` |
| 10 | MAJOR | Task 17 | `git commit --allow-empty` fail nếu máy chưa config identity | `runGit` thêm `-c user.email -c user.name` |
| 11 | MINOR | Task 23 | `readNextFromPlan`/`relevantLessons` chưa định nghĩa | `landBudget` đọc trực tiếp plan dir + verified lessons |
| 12 | MINOR | Task 3 | Test "REQUIRED" đã true sẵn (weak) | Giữ, chỉ assert arrow-function (fail-first thật) |
| 13 | MINOR | Task 1,8 | `cd 'C:\Users...'` backslash trong bash | Đổi forward-slash `C:/Users...` |
| 14 | CRITICAL | Task 1 (tự tìm) | Test backup `runFresh(["hook","install"])` KHÔNG có CLAUDE_CONFIG_DIR → ghi vào `~/.claude/settings.json` THẬT của user | Chỉ `runWith(stateDir, [...], {CLAUDE_CONFIG_DIR: cfg})`; `runFresh` chỉ tạo state tạm |
| 15 | CRITICAL | Task 1 (tự tìm) | Test doctor chạy `runFresh(["doctor"])` 2 lần, lần đầu đọc settings thật | Dùng `freshStateDir()` + `runWith` 1 lần |

**Trạng thái sau vòng 1:** tất cả 15 lỗi ĐÃ ĐÓNG inline. Plan còn cần opus-5 review (Task 21) để bắt lỗi tầng cao hơn (kiến trúc, phạm vi tri thức) mà vòng tự-review này không phủ.








