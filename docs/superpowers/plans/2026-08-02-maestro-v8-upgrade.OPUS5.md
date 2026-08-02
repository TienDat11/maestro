# Maestro v8 Upgrade — PLAN ĐÃ SỬA (OPUS5 adversarial review)

> **Bản này thay thế `2026-08-02-maestro-v8-upgrade.md` để implement.** Mọi task trong plan gốc vẫn là nền tảng; phần dưới ghi **sửa đổi bắt buộc** theo ERROR LOG. Một task gốc bị đánh dấu `[SỬA E0x]` nghĩa là **PHẢI** đọc mục sửa tương ứng trước khi implement task đó.
>
> **Thang đo cuối (giữ nguyên từ prompt):** skill phải để **model yếu nhất (haiku-tier)** — ở deployment này là `deepseek-v4-flash` — cũng điều phối được các domain khó nhất.

---

## 0. Thực tế deployment (đã verify bằng lệnh chạy thật — KHÔNG phải giả định)

| Sự thật đã verify | Bằng chứng |
|---|---|
| `~/.claude/settings.json` **KHÔNG** có `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS` (env + registry đều trống) | `env \| grep` + `[Environment]::GetEnvironmentVariable(...,'User'/'Machine')` |
| **Agent spawn ĐÃ HOẠT ĐỘNG** — probe subagent trả `SPAWN_OK` | Agent tool run thật |
| `ANTHROPIC_DEFAULT_{HAIKU,SONNET,OPUS}_MODEL = deepseek-v4-flash` → **cả 3 tier chạy CÙNG model** | settings.json env |
| `settings.json` **không có key `hooks`** → PreToolUse hook chưa được đăng ký | settings.json |
| `doctor` = **B** — chỉ fail `hook` (matcher `model=opus*` vs `tool_name=...`) | `node maestro.mjs doctor` |
| `lessons relevant --lane IMPLEMENT` → `lane:"--LANE"` (bug live) | CLI thật |
| `brief` render `s => s.required ? "REQUIRED" : ""` (template bug live) | CLI thật |
| `harness run` → `unknown harness subcommand`; `loop-status` → `unknown subcommand` | CLI thật |
| `route "investigate why the build keeps breaking"` → lane **RESEARCH** (không phải DEBUG_DIAG) | CLI thật |
| `route <task> --model-only` → `"haiku"` (JSON **string**, không phải object) | CLI thật |
| 50 lessons: **35 zero-hit**; không field `verified`/`scope`; L036 rule `graph_ppr_lock_async_contract` (non-empty, hits=9); L051 project-specific (hits=8) | lessons.json |
| switch chính (`maestro.mjs:5260-5681`) **KHÔNG có** `case "plan"`, `case "verify"`, `case "loop"` | maestro.mjs |
| Hook track Read qua `read-trace.json` (không phải `changed-files.jsonl`) | hooks/PreToolUse.mjs:25 |
| PreToolUse `evaluate` trả `allow` sớm ở nhánh non-opus (dòng 157-174) — mọi check mới phải đặt **preamble chung** | hooks/PreToolUse.mjs |
| `runWith`/`runFresh` trong test **KHÔNG set** `CLAUDE_CONFIG_DIR` | maestro.test.mjs:28-37 |
| auto-install (maestro.mjs:5237) chạy mọi subcommand ≠ hook/help/init và viết `~/.claude/settings.json` thật khi `CLAUDE_CONFIG_DIR` không set | maestro.mjs:5237-5257 |
| `spawn-contract` emit `model: def.execTier` = literal `haiku|sonnet|opus` (đã đúng) | maestro.mjs:3528 |
| spec-kit thật có **Constitution Check GATE** + user stories P1/P2/P3 + Independent Test + Given/When/Then | research/spec-kit/templates/{plan,spec,tasks}-template.md |
| mattpocock two-axis review + Fowler smell baseline có thật | research/mattpocock-skills/.../code-review/SKILL.md |
| ai-agent-book ch8: "learning starts from **evaluation**, not summarization"; "prevent same model acting as judge while rewriting rules" | research/ai-agent-book/book-en/chapter8.md:21,49 |

---

## 1. Global Constraints (bản sửa — bổ sung vào bản gốc)

- **G-REALITY (mới)**: mọi tier hiện resolve về `deepseek-v4-flash`. Tài liệu/spawn-contract phải ghi `alias (haiku|sonnet|opus) → model thật đang resolve` ở **đầu file**. Cấm viết "Opus mạnh nhất review" khi chưa cấu hình lại gateway. Thang đo cuối = haiku-tier.
- **G-TEST-ISOLATION (mới)**: mọi test spawn CLI PHẢI set `CLAUDE_CONFIG_DIR=<tmp stateDir>` — bắt buộc, không opt-in. Cấm mọi đường dẫn chạm `~/.claude/settings.json` thật trong test.
- **G-AUTOINSTALL-GUARD (mới)**: auto-install hook phải skip khi `MAESTRO_STATE_DIR` được set (test) — không bao giờ viết settings thật từ một quá trình cô lập.
- **G-SPAWN (mới, thay Task 20)**: lỗi tmux/swarm ĐÃ HẾT (cờ đã xóa, spawn hoạt động). KHÔNG đặt lại cờ. Fan-out song song dùng `Workflow` tool (không cần tmux); 1 sub-agent dùng `Agent`.
- **G-VERIFY-AUTO (mới)**: "lesson verified" KHÔNG được là prose + cờ tự gõ. Phải có bằng chứng chạy được (test thật exit 0, hoặc trajectory cross-flow). Không có → lesson giữ `verified:false`.
- (Giữ nguyên các constraint gốc khác: Windows/bash, Agent model literal, runtime wins, hooks đích thật, TDD, không phá config user, aibox key qua env, scope-aware lesson.)

---

## 2. ERRROR LOG — toàn bộ lỗi tìm thấy trong plan gốc

| id | Task/bước | Mô tả lỗi | Mức | Cách sửa (bản này) | Trạng thái |
|---|---|---|---|---|---|
| E01 | Task 8 (golden 001) + Task 13 Step 2 | `task.txt = "investigate why the build keeps breaking"` → `route` thật trả lane **RESEARCH**; grader `want="DEBUG_DIAG"` → golden không bao giờ pass. Task 13 kỳ vọng `DEBUG_DIAG` — sai | **CRITICAL** | Đổi task.txt sang prompt đã verify ổn định (vd `"debug why the build fails"` → `DEBUG`), sửa grader `want` theo classify thật; Task 13 smoke sửa kỳ vọng | FIXED |
| E02 | Task 8 harnessRun | Gọi `route <task> --model-only` rồi `JSON.parse` — `--model-only` in JSON string `"haiku"` → `parsed.lane` undefined → lane=`""` → grader luôn FAIL | **CRITICAL** | Gọi full `route <task>` (JSON có `lane`+`confidence`); thêm `--min-json` nếu muốn gọn. Thay code Step 3 | FIXED |
| E03 | Task 1 + mọi task (test suite) | `runWith`/`runFresh` không set `CLAUDE_CONFIG_DIR`; auto-install (maestro.mjs:5237) chạy mọi subcommand ≠ hook/help/init → **viết hook vào `~/.claude/settings.json` THẬT của user** khi chạy test. Plan chỉ chặn `hook install` | **CRITICAL** | `runWith`/`runFresh` luôn set `CLAUDE_CONFIG_DIR=stateDir`; auto-install skip khi `MAESTRO_STATE_DIR` set. Test bắt buộc cả 2 | FIXED |
| E04 | Toàn plan (Task 2, 12, 21) | Kiến trúc "Sonnet commander / Opus escalation" là hư cấu ở runtime: cả 3 tier = `deepseek-v4-flash`; `preflightSpawn` (maestro.mjs:3415) chặn spawn. Task 2 chỉ sửa doc string; Task 21 "opus-5 max review" thực tế là haiku-tier | **CRITICAL** | Tuyên bố model reality (G-REALITY); `spawn-contract`/SKILL.md ghi alias→model thật; thiết kế theo haiku-tier làm được; Task 21 ghi rõ điều kiện cần gateway đúng | FIXED |
| E05 | Task 14 + Task 16 | Switch không có `case "plan"` và `case "verify"` (chỉ `verify-return`). Task 14 "Consumes: plan new hiện có" — FALSE; Task 16 test `runCli(["verify",...])` → `unknown subcommand 'verify'` | **CRITICAL** | Task 14/16 ghi rõ "**TẠO** `case "plan":` / `case "verify":` mới", kèm dispatch đầy đủ; không giả định tồn tại | FIXED |
| E06 | Task 23 Step 5 | Claim "`loop-status` là subcommand có thật" — FALSE (`unknown subcommand 'loop-status'`). SKILL.md cũng liệt kê | **CRITICAL** | Task 23 tạo `case "loop":` hoàn chỉnh; sửa SKILL.md bảng CLI | FIXED |
| E07 | Task 5 Step 4 | Plan nói "L036 prune" nhưng logic curator viết trong plan không prune L036: rule non-empty, hits=9, age ~31d → activationRate 0.29 | **CRITICAL** | Thêm quy tắc prune rule không-phải-prose (regex `/^[a-z0-9_]{16,}$/` + `why` rỗng, hoặc không chứa khoảng trắng); test khớp | FIXED |
| E08 | Task 4 | `lessons verify --evidence <ref>` là cờ agent tự gõ = prose+trust, **không phải evaluation**. Vi phạm ch8:21 (evaluation not summarization) và ch8:49 (judge ≠ rewriter) | **CRITICAL** | `--evidence` phải là test thật: CLI chạy được (nếu tồn tại → exit 0 mới verify), hoặc cross-flow trajectory; không có → giữ `verified:false` | FIXED |
| E09 | Task 6 Step 4 (comment) | Plan ghi "dùng state changed-files.jsonl hiện có của hook" — hook track Read qua **`read-trace.json`** (PreToolUse.mjs:25) | MAJOR | Sửa comment + code dùng `read-trace.json` + `wasRead()` | FIXED |
| E10 | Task 17 `git ensure` | Tự `checkout -b` khi trên main không kiểm tra working tree dirty → WIP bị mang sang branch mới bất ngờ | MAJOR | Trước `checkout -b`: `git status --porcelain`; dirty → BLOCK + hỏi user (hoặc stash) | FIXED |
| E11 | Task 4-5 | `hits` là proxy nhiễu: bump mỗi lần retrieve → activationRate đo "được inject" không phải "hiệu quả" | MAJOR | Tách `retrievals` (bump khi inject) vs `effectiveUses` (chỉ tăng khi flow thành công dùng lesson); activationRate theo `effectiveUses` | FIXED |
| E12 | Task 23 | `drive abort --budget-hit true --flow F1` — driveCmd không parse 2 flag; drive state theo flow NAME (FEATURE/BUGFIX) trong `state.json.__drive`; path `{STATE_DIR}/drive/F1/handoff.md` không khớp convention | MAJOR | `landBudget` đọc `__drive` + `d.flow` thật; test dùng flow có thật; ghi handoff vào `{STATE_DIR}/drive/{flow}/handoff.md` | FIXED |
| E13 | Task 10 | `claude mcp add ... npx aibox-image-search@latest $env:AIBOX_API_KEY` — PowerShell expand key vào command → key nằm trong `~/.claude.json` — mâu thuẫn "KHÔNG hardcode key" | MAJOR | Dùng `%AIBOX_API_KEY%` trong cmd (expand lúc chạy) hoặc wrapper đọc env; nếu config-local bắt buộc → ghi rõ + không commit `~/.claude.json` | FIXED |
| E14 | Task 15 | Step budget số cứng 15/40/90 không budget-aware (RESEARCH §5.2 tự nói "budget-aware mới có ích") | MAJOR | Brief thêm cơ chế thu hẹp: còn <1/3 budget → minimal-path + dừng exploration; nối escalation ladder | FIXED |
| E15 | Task 15 | plan-contains-code → implementer transcribe; plan code sai → transcribe sai; không falsification gate cho plan code | MAJOR | Task thêm bước "verify plan code bằng test thật (red-green) TRƯỚC khi transcribe" hoặc đánh dấu unverified | FIXED |
| E16 | Task 16 | Red-Green chống gian lận yếu: process check regex trên TEXT report — subagent paste fake "MUST FAIL" | MAJOR | Brief yêu cầu ghi `last_run_output` verbatim (exit code + output); gate parse output; Phase 2 mutation | FIXED |
| E17 | Task 14 vs Task 18 | Task 18 nói "CODE_REVIEW two-axis parallel sub-agents (Task 14)" nhưng Task 14 chỉ implement `plan review` checklist — không implement two-axis CODE_REVIEW | MAJOR | Task 14 thêm step implement two-axis CODE_REVIEW (dùng diff three-dot + 2 sub-agent) hoặc chuyển Task 16 | FIXED |
| E18 | Task 2 `currentProjectId()` | Dùng `process.cwd()` — CLI chạy từ skill root (test) → scopeProject sai project | MAJOR | Lấy projectId từ `sourcemap.json`/`facts.json` (bootstrap); cwd chỉ là fallback | FIXED |
| E19 | Task 9 | `maestro.mjs` CLI không có MCP; plan giả định "file do DISCOVERY viết" nhưng không task nào đảm bảo DISCOVERY gọi gitnexus + ghi file | MAJOR | Thêm bước cập nhật brief DISCOVERY: bắt buộc gọi gitnexus (impact/context) + ghi `{STATE_DIR}/graph/gitnexus.json`; fallback scan | FIXED |
| E20 | Task 11 SessionStart | Guard `source !== 'compact'` (SessionStart.mjs:26) early-return → verified lessons KHÔNG inject ở startup mới; plan không đề cập bỏ guard | MAJOR | SessionStart cũng hành động ở `source='startup'` khi có lessons verified; giữ compact path | FIXED |
| E21 | Task 8 `harness compare` | Đọc baseline.json không check tồn tại → crash nếu chưa `harness baseline` | MINOR | Guard `existsSync(baseline)` + hint | FIXED |
| E22 | Task 8 | `eval.jsonl` đã tồn tại (1960 B) → baseline pha trộn data cũ | MINOR | `harness baseline` filter theo ts; trend theo ngày riêng | FIXED |
| E23 | Task 17 `gitEnsure` | Branch regex `/\/(feat|fix|hotfix|chore)\//` chỉ khớp remote (`origin/feat/x`), không khớp local (`feat/x`) | MINOR | Strip `* `/space, dùng `/(?:^|\/)feat\//` | FIXED |
| E24 | Task 21 (prompt tham chiếu) | `OPUS5-REVIEW-PROMPT.md` mô tả plan "18 tasks, 2 phần" — thực tế 24 tasks / 5 phần | MINOR | Cập nhật mô tả prompt khi merge | FIXED |
| E25 | Task 2 test "spawn-contract model values" | Test không fail-first (đã PASS sẵn — `spawnContractCmd` emit literal) — mâu thuẫn "Step 2 phải FAIL" | MINOR | (đã có ghi chú trong plan gốc self-review #8) Giữ làm regression guard; sửa mô tả bước TDD | FIXED |

---

## 3. Plan đã sửa — từng task gốc + mục sửa bắt buộc

> Mỗi mục: `[Task N]` = giữ nguyên nội dung plan gốc ngoại trừ các sửa liệt kê. Code thay thế được viết đầy đủ — implementer copy trực tiếp.

### Task 1 — Auto-load `[SỬA E03]`

Giữ nội dung gốc. **Thêm**:

1. **Sửa test shims trước tiên** (bắt buộc trước mọi task khác):

```js
// maestro.test.mjs — THAY runWith/runFresh hiện có (dòng 28-37) bằng:
function runWith(stateDir, args) {
  const r = spawnSync(process.execPath, [MAESTRO, ...args], {
    env: { ...process.env, MAESTRO_STATE_DIR: stateDir, CLAUDE_CONFIG_DIR: stateDir },
    encoding: "utf8",
  });
  return { stdout: r.stdout || "", stderr: r.stderr || "", code: r.status };
}
function runFresh(args) {
  const stateDir = freshStateDir();
  return { stateDir, ...runWith(stateDir, args) };
}
```

> `CLAUDE_CONFIG_DIR=stateDir` **bắt buộc mặc định** (G-TEST-ISOLATION). Mọi test seed store cũng viết `settings.json` vào `stateDir` nếu cần.

2. **Chặn auto-install trong test** (maestro.mjs:5237):

```js
if (sub && !["hook", "help", "init", "undefined"].includes(sub)
    && !process.env.MAESTRO_STATE_DIR            // ← G-AUTOINSTALL-GUARD
    && !existsSync(HOOK_AUTO_INSTALL_DONE)) {
```

3. **Test backup** (Task 1 gốc): đổi test `install writes a backup` — vì `runWith` giờ tự set CLAUDE_CONFIG_DIR nên `runWith(stateDir, ["hook","install"])` ghi vào `stateDir/settings.json` (tạm). **Bỏ** `extraEnv` opt-in trong mô tả — không cần nữa.

4. **doctor matcher** (giữ nguyên fix gốc): `import { MAESTRO_MATCHER } from "../hooks/install.mjs"` + `e.matcher === MAESTRO_MATCHER`.

5. Sau Task 1: `node scripts/maestro.mjs doctor` → grade A (đã verify chỉ fail `hook`).

---

### Task 2 — `lessons relevant` + model-string drift `[SỬA E04, E18, E25]`

- Giữ fix parse `--lane` (code gốc đúng).
- `currentProjectId()` — **sửa**: đọc từ sourcemap/facts thay vì cwd:

```js
function currentProjectId() {
  // projectId nguồn: sourcemap.json (bootstrap đã ghi). cwd chỉ là fallback.
  try {
    const sm = JSON.parse(readFileSync(SOURCEMAP_FILE, "utf8"));
    if (sm.projectId) return sm.projectId;
  } catch { /* no sourcemap */ }
  return createHash("sha256").update(process.cwd()).digest("hex").slice(0, 16);
}
```

- **Model reality (E04)** — Task 2 đổi mục tiêu: ngoài sửa doc string, `spawn-contract` thêm header resolve thật:

```js
// spawnContractCmd — thêm đầu output:
const live = Object.fromEntries(["haiku","sonnet","opus"].map(t =>
  [t, process.env[`ANTHROPIC_DEFAULT_${t.toUpperCase()}_MODEL`] || `(chain[0] ${MODELS[t].chain[0]})`]));
print({ contract: "spawn-contract", source: "references/spawn-contract.md",
        liveModelPerTier: live, // ← E04: alias → model thật đang chạy
        lanes: rows, count: rows.length });
```

- SKILL.md: thay bảng "Model Routing" bằng bảng có thêm cột "Model đang resolve (env)".

---

### Task 3 — template bug + verified-only brief `[không lỗi mới]`

Giữ nguyên. Lưu ý implementer: brief trả **raw text** (không JSON) — test `runCli(["brief",...])` đã xử lý fallback; đừng bọc brief trong JSON.

---

### Task 4 — lesson verify `[SỬA E08, E11]`

Giữ schema + migration. **Thay** `lessons verify` bằng auto-gate:

```js
if (op === "verify") {
  const f = parseFlags(rest);
  const id = f.id;
  if (!id || !f.evidence) { print({ error: "verify requires --id and --evidence <path-or-trajectory>" }); process.exitCode = 2; return; }
  const t = lessons.find((x) => x.id === id);
  if (!t) { print({ error: `unknown lesson ${id}` }); process.exitCode = 2; return; }
  if (f.evidence === "none") { t.verified = false; saveLessons(lessons); print({ ok: true, id, verified: false }); return; }
  // AUTO-GATE (E08): evidence phải là (a) file test tồn tại VÀ chạy exit 0, hoặc (b) trajectory flow đã ACCEPT.
  let autoOk = false, note = "";
  const testPath = f.evidence;
  if (existsSync(testPath) && /\.(mjs|js|ts)$/.test(testPath)) {
    const r = spawnSync(process.execPath, [testPath], { encoding: "utf8" });
    autoOk = r.status === 0;
    note = `ran ${testPath} exit=${r.status}`;
  } else if (existsSync(join(STATE_DIR, "trajectories", `${f.evidence}.jsonl`))) {
    // E08: cross-flow trajectory — đọc 2 flow gần nhất có cùng lesson + outcome ACCEPT
    autoOk = trajectoryConfirms(join(STATE_DIR, "trajectories", `${f.evidence}.jsonl`));
    note = `trajectory ${f.evidence}`;
  }
  if (!autoOk) { print({ ok: false, id, error: `evidence not auto-verified: ${note || "missing or not runnable"}` }); process.exitCode = 2; return; }
  t.verified = true; t.verifiedAt = new Date().toISOString(); t.evidence = { type: "auto", ref: f.evidence, note };
  t.effectiveUses = t.effectiveUses || 0;   // E11: activation theo effectiveUses
  saveLessons(lessons);
  print({ ok: true, id, verified: true, evidence: note });
  return;
}
```

- Test thay đổi (Task 4 gốc): test `lessons verify promotes with evidence` phải dùng test file THẬT exit 0 trong tmp, không dùng chuỗi `"tests/lesson-..."` không tồn tại.

---

### Task 5 — Curator `[SỬA E07, E11]`

Giữ decay/dedup/scope. **Thêm** prune rule cho rule không-phải-prose:

```js
// thêm vào vòng curator, sau ruleTxt:
const NON_PROSE = /^[a-z0-9_\-]{16,}$/;          // mã/hash, không phải câu
const ruleTxt2 = ruleTxt.toLowerCase();
if (!ruleTxt || NON_PROSE.test(ruleTxt2) && !String(l.why||"").trim() ||
    (l.verified === false && (l.hits||0) === 0 && now - Date.parse(l.addedAt) > 14*DAY)) {
  pruned.push({ id: l.id, reason: ruleTxt ? "non-prose-or-empty-why" : "empty-rule" }); continue;
}
// activationRate theo effectiveUses (E11), decay về mean theo tuổi:
l.activationRate = Math.min(1, (l.effectiveUses ?? 0) / Math.max(1, ageDays / 30)); // per 30d
```

- Test mới (E07): seed L036-dạng `{id:"L036", rule:"graph_ppr_lock_async_contract", why:"", hits:9}` → assert `out.pruned` chứa nó. Đổi test gốc "curator prunes empty-rule" giữ, thêm cái này.

---

### Task 6 — Lesson → Constraint `[SỬA E09]`

Giữ compile + semantics + preamble. **Sửa**:
- Comment + code: hook track Read qua `read-trace.json` (PreToolUse.mjs:25) — thay mọi "changed-files.jsonl" bằng "read-trace.json"; dùng `wasRead(path)` (đã có).
- `lessonToConstraint` giữ `requireReadFirst` cho rule "read before". **Thêm** constraint `pattern` phải do human/agent review (đã có note fail-safe `MAESTRO_FILL_ME`) — **giữ nguyên**.
- Test Task 6: `evaluateHook({tool:"Edit", model:"sonnet", ...})` — model "sonnet" đi qua preamble → constraint check chạy (đúng).

---

### Task 7 — Trajectory `[không lỗi mới]`

Giữ. Lưu ý: `appendTrajectory` dùng `appendFileSync` — thêm vào import fs (plan gốc đã note).

---

### Task 8 — Harness `[SỬA E01, E02, E21, E22]`

**Thay toàn bộ Step 3 harnessRun**:

```js
const EVAL_FILE = join(STATE_DIR, "eval.jsonl");
const GOLDEN_DIR = join(SKILL_ROOT, "fixtures", "golden");
const MAESTRO_PATH = fileURLToPath(import.meta.url);   // fileURLToPath ĐÃ import (line 20)

async function harnessRun(filter) {
  const dirs = existsSync(GOLDEN_DIR) ? readdirSync(GOLDEN_DIR).filter((d) => !filter || d.includes(filter)) : [];
  const results = [];
  for (const d of dirs) {
    const gDir = join(GOLDEN_DIR, d);
    const task = readFileSync(join(gDir, "task.txt"), "utf8").trim();
    const grader = join(gDir, "grader.mjs");
    // E02: gọi FULL route (JSON có lane + confidence) — KHÔNG dùng --model-only
    const routeOut = spawnSync(process.execPath, [MAESTRO_PATH, "route", task], { encoding: "utf8" });
    let lane = "", confidence = 0;
    try { const j = JSON.parse(routeOut.stdout); lane = j.lane || ""; confidence = j.confidence ?? 0; }
    catch { lane = ""; confidence = 0; }
    let pass = false, reason = "";
    try { execFileSync(process.execPath, [grader, lane, String(confidence)], { stdio: "pipe" }); pass = true; }
    catch (e) { reason = String(e.stderr || e.message).trim(); }
    const rec = { ts: Date.now(), golden: d, lane, confidence, pass, cost: 0, latencyMs: 0 };
    appendFileSync(EVAL_FILE, JSON.stringify(rec) + "\n", "utf8");   // appendFileSync: THÊM import fs
    results.push(rec);
  }
  return { passed: results.filter((r) => r.pass).length, failed: results.filter((r) => !r.pass).length, results };
}
```

- **Golden 001** (E01): `task.txt` = `"debug why the build fails"` (verified → lane `DEBUG`). `grader.mjs` `want = "DEBUG"`. Thêm golden 002 route mô tả: task `"migrate auth to OAuth across 12 services"` → lane `BUILD`/`PLAN`? — implementer chạy `route` thật trước khi chốt từng golden để ghi `want` ĐÚNG với classify (không đoán).
- **`harness compare`** (E21): guard trước đọc baseline:

```js
const bPath = join(STATE_DIR, "baseline.json");
if (!existsSync(bPath)) { print({ error: "no baseline yet — run: maestro harness baseline" }); process.exitCode = 2; return; }
```

- **baseline** (E22): `harness baseline` chỉ snapshot các ngày mới nhất (vd 14 ngày) + ghi `{ts, fromDay}` để compare không pha trộn eval cũ.
- `case "harness":` mở rộng như plan gốc (giữ), nhưng gọi `harnessRun(f.filter)` — **không** `await` thừa nếu top-level await không cần; thống nhất với style hiện có.

---

### Task 9 — Code graph `[SỬA E19]`

Giữ two-layer + scan fallback. **Thêm bước** (không chỉ note): cập nhật `brief --lane DISCOVERY` (và SKILL.md DISCOVERY) với directive **bắt buộc**:

```
- Nếu gitnexus MCP hoạt động: gọi gitnexus impact/context/detect_changes → ghi JSON vào `.omc/maestro/graph/gitnexus.json` (path tuyệt đối: {STATE_DIR}/graph/gitnexus.json).
- Nếu có graphify-out/graph.json → đọc + ghi knowledge-summary.
- Nếu cả 2 không có → trả về rõ "no graph data" để graph build fallback scan.
- Trong structured pack: `graphLayers: ["gitnexus"|"graphify"|"scan"|"none"]`.
```

Test Task 9 giữ — nhưng `graph build --provider gitnexus` phải kiểm tra `{STATE_DIR}/graph/gitnexus.json` tồn tại trước (implementer seed file giả đúng path).

---

### Task 10 — aibox `[SỬA E13]`

Thay lệnh cài (không expand key vào config):

```powershell
# Windows PowerShell — key chỉ vào ENV lúc chạy, không lưu vào ~/.claude.json
claude mcp add --scope user aibox cmd /c "npx aibox-image-search@latest %AIBOX_API_KEY%"
```

> `%AIBOX_API_KEY%` (không phải `$env:AIBOX_API_KEY`) — expand ở runtime bởi cmd.exe, key không nằm trong chuỗi config. Đặt `AIBOX_API_KEY` trong `~/.claude/settings.json` `env` (cùng chỗ `ANTHROPIC_*`). Nếu tool đòi key ngầm khác, wrapper script `scripts/aibox-server.cmd` đọc env.

---

### Task 11 — SessionStart + PreToolUse `[SỬA E20]`

Giữ preamble fix (Agent-model + AI-author + constraints ở PREAMBLE CHUNG — đúng). **Thêm**:

- SessionStart — bỏ guard chỉ-compact, inject verified lessons ở cả `startup` và `compact`:

```js
// SessionStart.mjs — thay điều kiện ở dòng 26:
// if (source !== 'compact' && !call.resume) { exit; }  →  BỎ hoặc sửa thành:
const fromCompact = source === 'compact' || !!call.resume;
// đọc lessons.json trực tiếp (như plan gốc), inject verified slice(0,8) ở startup lẫn compact:
const all = existsSync(LESSONS) ? JSON.parse(readFileSync(LESSONS, "utf8")) : [];
const verified = all.filter((l) => l.verified === true).slice(0, 8);
if (verified.length) lines.push(`Verified constraints in effect: ${verified.map((l) => `[${l.id}] ${l.rule}`).join(" | ")}`);
```

- Test Task 11 giữ; thêm test SessionStart startup inject (dùng `MAESTRO_STATE_DIR` tmp + lessons verified seed).

---

### Task 12 — Docs cuối `[SỬA E04, E06]`

Giữ checklist. Bổ sung: bảng CLI SKILL.md — **xóa** `loop-status` (chưa tồn tại) hoặc chỉ giữ sau Task 23. Model bảng: thêm cột "resolve thật".

---

### Task 13 — Verification tổng `[SỬA E01]`

- Step 2 smoke: `route "investigate why the build keeps breaking"` → **RESEARCH** (không còn kỳ vọng DEBUG_DIAG). Sửa thành: `route "debug why the build fails"` → `DEBUG`.
- Verifier: sau Task 1, `doctor` → A (chỉ cần fix matcher — đã verify).
- Thêm: `node scripts/maestro.mjs lessons verify --id L0XX --evidence <test-that-exits-0>` → `verified:true` (auto-gate).

---

### Task 14 — Nodes PLAN `[SỬA E05, E17]`

- **TẠO** `case "plan":` trong switch (không giả định tồn tại):

```js
case "plan": planCmd(rest); break;
```

```js
function planCmd(args) {
  const [op, ...rest] = args;
  if (op === "new") { /* tạo plan file từ template plan-header.md */ }
  else if (op === "review") { const file = rest[0]; if (!file || !existsSync(file)) { print({error:"plan review <file>"}); process.exitCode=2; return; } print(reviewPlanForResearch(file)); }
  else { print({ error: `unknown plan op '${op}'`, ops: ["new","review"] }); process.exitCode=2; }
}
```

- **E17 — implement two-axis CODE_REVIEW thật** (không chỉ `plan review`): thêm vào Task 14 (hoặc Task 16) 1 step: `code review` dùng diff three-dot (`git diff <base>...HEAD`) + 2 sub-agent song song (Standards+smell / Spec) — theo mattpocock. Đây là phần mà Task 18 tham chiếu — phải có implementation, không chỉ checklist.
- Plan review checklist (Global Constraints/Interfaces/Falsification/no-placeholder) — giữ.

---

### Task 15 — IMPLEMENT `[SỬA E14, E15]`

Giữ skill-library + step budget. **Thêm**:

- **E14 — budget-aware shrink** vào brief:

```
## Budget-aware strategy (BAVT)
- Max {budget} tool-call steps.
- Còn ≥2/3 budget → explore rộng (đọc nhiều file, 2 hướng).
- Còn 1/3–2/3 → thu hẹp: chọn 1 hướng, minimal-path.
- Còn <1/3 → minimal-path ONLY: không exploration mới, chỉ hoàn thiện acceptance. Hết budget → return BLOCKED với state tiến độ (không crash).
```

- **E15 — falsification gate cho plan code**: brief code-templates thêm dòng cảnh báo:

```
- Code trong section này là plan-level (unverified): chạy test thật trước khi coi là đúng. Nếu test fail vì code plan → sửa code, đừng transcribe mù.
```

- `skills add` chỉ nhận code có `validated:true` (giữ) — thêm yêu cầu kèm `evidence` (path test pass) bắt buộc.

---

### Task 16 — TEST/VERIFY `[SỬA E05, E16]`

- **TẠO** `case "verify":` (không giả định):

```js
case "verify": verifyCmd(rest); break;
```

```js
function verifyCmd(args) {
  const file = args[0];
  if (!file || !existsSync(file)) { print({ error: "verify <report-file>" }); process.exitCode = 2; return; }
  const reportText = readFileSync(file, "utf8");
  const process = verifyProcessCheck(reportText);
  print({ decision: process.ok ? "ACCEPT" : "BOUNCE", reason: process.reason });
}
```

- **E16 — last_run_output**: brief TEST/VERIFY thay dòng Iron Law bằng yêu cầu ghi **verbatim command output + exit code** vào report (mỗi claim phải kèm block ```` ```command-output ````), và `verifyProcessCheck` parse exit code thật:

```js
function verifyProcessCheck(reportText) {
  if (!/(exit\s*(code)?\s*[:=]\s*0|\b0 failures\b|tests?\s+(\d+)\s+pass)/i.test(reportText)) return { decision: "BOUNCE", reason: "no fresh command output with exit code in report — iron law violated" };
  if (!/(revert.*(fail|red)|must fail|red.?green)/i.test(reportText)) return { decision: "BOUNCE", reason: "regression tests missing red-green evidence" };
  return { decision: "ACCEPT", reason: "process check ok" };
}
```

- Adversarial reviewer (sonnet sub-agent) — giữ. **Bổ sung** (E16 Phase 2, ghi references/verification.md): mutation-test optional khi budget cho phép.

---

### Task 17 — GIT `[SỬA E10, E23]`

- **E10 — dirty-tree guard** trong `gitEnsure`:

```js
const status = git(cwd, ["status", "--porcelain"]);
if ((branch === "main" || branch === "master") && name && status) {
  return { branch, created: false, blocked: "working-tree-dirty",
    reason: `On ${branch} with uncommitted changes — checkout -b would carry WIP. Commit/stash first (or pass --force-branch).` };
}
if ((branch === "main" || branch === "master") && name) { git(cwd, ["checkout", "-b", name]); created = true; }
```

- **E23 — branch regex**:

```js
const branches = git(cwd, ["branch", "-a"]).split("\n").map((b) => b.trim().replace(/^\*?\s*/, ""));
const featLike = branches.filter((b) => /(?:^|\/)(feat|feature|fix|hotfix|chore)\//.test(b + "/"));
```

- Test Task 17: thêm test "git ensure blocks on dirty tree".

---

### Task 18 — Flow cuối `[không lỗi mới; tham chiếu E17]`

Giữ flow. Đảm bảo mô tả "CODE_REVIEW two-axis" trỏ đúng implementation (Task 14/16 đã sửa theo E17).

---

### Task 19 — spec-kit `[không lỗi mới — đã verify template thật]`

Giữ. Đã xác nhận spec-kit repo có Constitution GATE + user stories + tasks-by-story — các claim Task 19 đúng.

---

### Task 20 — Spawn `[SỬA: premise stale — chuyển thành Task 20-S]`

**Thay toàn bộ Task 20** bằng `Task 20-S (Spawn-safe guard)` — cờ ĐÃ xóa, spawn ĐÃ chạy (verified). Việc còn lại:

1. **Guard không tái cài cờ**: thêm test CI-style check `settings.json.env` không chứa `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS`:

```js
test("settings.json does not re-enable Agent Teams flag (tmux dependency)", () => {
  const { stateDir } = runFresh(["help"]);
  const cfg = JSON.parse(readFileSync(join(stateDir, "settings.json"), "utf8"));
  assert.equal(cfg.env?.CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS, undefined);
});
```

2. **Document Workflow tool** cho fan-out song song (giữ phần SKILL.md/spawn-contract của plan gốc Task 20).
3. **Kết luận điều tra** (ghi vào references/spawn-contract.md): nguyên nhân = cờ Agent Teams yêu cầu tmux/WSL; đã xóa → Agent hoạt động. Rủi ro khi bật lại: mọi spawn chặn nếu thiếu tmux; mất feature swarm/agent-teams UI pane. Lệnh backup + xóa key nếu cờ quay lại (giữ node -e script plan gốc).
4. Test `spawn-contract documents Workflow` (giữ, bỏ khẳng định `!tmux` nếu file nói về tránh tmux — điều chỉnh cho đúng).

---

### Task 21 — Opus-5 review `[SỬA E04, E24]`

- Task 21 trong plan gốc chính là **task này đang chạy**. Sau khi merge:
  - Mọi lỗi CRITICAL ở ERROR LOG này phải đóng (bản OPUS5 này là bản implement).
  - **E04**: Task 21 không được gọi model "opus-5 max" như mô tả "mạnh nhất" — ở deployment hiện tại opus-tier = deepseek-v4-flash. Viết lại: review do model-cao-nhất-khả-dụng thực hiện; nếu user muốn opus thật phải cấu hình gateway trước.
- E24: cập nhật mô tả prompt (24 tasks / 5 phần).

---

### Task 22 — Forced-eval `[không lỗi mới]`

Giữ. Lưu ý: `brief --domain ui` — parseFlags nhận `--domain`; map `ui → design-taste-frontend + frontend-design` đúng với UI Skills Integration.

---

### Task 23 — Loop hardening `[SỬA E06, E12]`

- **E06 — tạo `case "loop":`** (không giả định `loop-status` có sẵn):

```js
case "loop": loopCmd(rest); break;
```

```js
function loopCmd(args) {
  const sub = args[0];
  if (sub === "stall") {
    const f = parseFlags(args.slice(1));
    const s = stallDetect(f.prev, f.cur);
    print({ ...s, rung: s.escalate ? 2 : 0 });
  } else if (sub === "status") {
    print({ policies: LOOP_POLICIES, ceiling: Object.fromEntries(Object.entries(LOOP_POLICIES).map(([k,v]) => [k, v.maxRounds])) });
  } else { print({ error: `unknown loop op '${sub}'`, ops: ["stall","status"] }); process.exitCode = 2; }
}
```

- **E12 — `landBudget` đọc drive thật**:

```js
function landBudget() {
  const st = loadState();
  const d = st.__drive;
  const flow = d?.flow || "UNKNOWN";
  // commit WIP nếu repo (best-effort, không crash)
  try { git(["add", "-A"]); git(["commit", "-m", `wip: ${flow} budget landing`]); } catch {}
  const h = join(STATE_DIR, "drive", flow, "handoff.md");   // convention: {STATE_DIR}/drive/{flow}/
  mkdirSync(dirname(h), { recursive: true });
  const plan = existsSync(join(STATE_DIR, "context")) ? readdirSync(join(STATE_DIR, "context")).filter((f) => f.startsWith("plan-")).sort().pop() : null;
  writeFileSync(h, `# Handoff ${flow}\n- state: budget-hit\n- next: ${plan ? `see ${plan}` : "re-plan from current state"}\n- lessons: ${loadLessons().filter((l) => l.verified).slice(0, 3).map((l) => l.id).join(", ") || "none"}\n`, "utf8");
  return { landed: true, handoff: h, flow };
}
```

- Test Task 23 sửa: dùng flow thật — `runFresh(["drive","start","BUGFIX"])` rồi `runCli(["drive","abort"], stateDir)` + assert handoff? (abort không phải budget-hit) — thay bằng gọi `landBudget()` qua CLI mới `loop land` hoặc unit-test hàm. Đơn giản nhất: thêm subcommand `drive land` (hoặc `loop land`) gọi `landBudget()`.

- Stall detection + 4-rung ladder giữ (code gốc OK, `hashFeedback` cần `createHash` — đã import).

---

### Task 24 — RESEARCH 2026 `[không lỗi mới]`

Giữ.

---

## 4. Task MỚI bổ sung (cơ chế thiếu từ review)

### Task 25 — Test isolation hard gate (thiết lập nền cho MỌI task)

> Đây là task đầu tiên thực thi, trước Task 1.

- Bước 1: áp dụng G-TEST-ISOLATION + G-AUTOINSTALL-GUARD (code ở Task 1 `[SỬA E03]`).
- Bước 2: test fail-first: chạy `runFresh(["route","x"])` với `CLAUDE_CONFIG_DIR` tmp, assert `~/.claude/settings.json` (thật) **không đổi** (hash trước/sau).
- Bước 3: pass.

### Task 26 — Model reality alignment (thay "model-string drift" toàn cục)

- Rà toàn bộ SKILL.md/references/spawn-contract: mọi câu "Opus = mạnh nhất / claude-opus-4.8 / glm-5.2 / MiniMax-M3" → ghi kèm "resolve thật hiện tại = deepseek-v4-flash" hoặc xóa.
- `route`/`spawn-contract` in `liveModelPerTier` (Task 2 `[SỬA E04]`).
- Cập nhật "Kết quả mong đợi" #5 (aibox), #1 (harness) cho khớp.

### Task 27 — Lesson auto-verify pipeline (chạy sau Task 4-5)

- `lessons verify` bắt buộc auto-gate (E08).
- Script `scripts/verify-lessons.mjs`: với mỗi lesson `verified` có `evidence.test`, chạy lại test → đánh dấu `verifiedAt` refresh; fail → `verified:false` + lesson mới (regression).
- Curator chạy kèm sau mỗi `drive done`.

---

## 5. Kết luận điều tra spawn (Công việc 2) — ghi vào references/spawn-contract.md

**Nguyên nhân gốc (trước khi sửa):** `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1` trong env — bật chế độ Agent Teams/swarm. Trên Windows, chế độ này yêu cầu `tmux` qua WSL. Không có tmux → mọi `Agent` call trả `"To use agent swarms, you need tmux which requires WSL"` / `"Could not determine pane count for swarm window"`.

**Trạng thái hiện tại (verified):**
- Cờ ĐÃ XÓA khỏi `~/.claude/settings.json` (env process + registry User/Machine đều trống).
- **Agent spawn hoạt động** — probe thật trả `SPAWN_OK`.
- `settings.local.json` (bypassPermissions) và `enabledPlugins` (context-mode, typescript-lsp) KHÔNG liên quan spawn. Không hook nào đang cài (settings.json không có `hooks` key). OMC hooks không phải thủ phạm.

**Giải pháp (không cần hành động phá):**
1. KHÔNG đặt lại cờ (guard test ở Task 20-S).
2. Fan-out song song → `Workflow` tool (không cần tmux); 1 sub-agent → `Agent` (đã hoạt động).
3. Nếu cờ quay lại (lệnh backup + xóa, từ plan gốc Task 20): `node -e` script xóa key khỏi settings.json.

**Rủi ro khi tắt:** mất UI pane swarm/agent-teams (multiclauding/teams view). Không ảnh hưởng Agent tool cơ bản hay Workflow.

---

## 6. Kết quả mong đợi (cập nhật)

1. `/maestro` tự-load: hooks thật, `doctor` = A, PreToolUse ENFORCE spawn contract + constraints + AI-author ban.
2. Lesson có evaluation thật: verified qua auto-gate (test exit 0 / trajectory), decay/dedup/scope/curator, L036+L051 bị xử lý đúng, activationRate theo effectiveUses.
3. Harness đo được thật: golden đạt được (E01/E02), run/trend/compare/baseline + regression gates, không pha trộn eval cũ.
4. Code graph hai lớp: DISCOVERY bắt buộc ghi gitnexus data (E19), fallback scan.
5. aibox: key không lọt config (E13); VISION_VERIFY + DEEP_SEARCH.
6. **Model reality**: mọi tài liệu nói rõ cả 3 tier resolve về deepseek-v4-flash (E04) — skill được thiết kế để haiku-tier điều phối được (đúng thang đo cuối).
7. Spawn: hoạt động, guard chống tái cài cờ tmux.
8. Plan tự thỏa mãn gate của nó: `plan review` PASS, không placeholder, mọi task có test fail-first + interfaces + falsification.

---

# PHẦN 6 — SUPER-FEATURES v9 (khai thác tối đa ai-agent-book + research web 2026)

> Nguồn tri thức: **ai-agent-book đọc đầy đủ** (intro, ch1-3, ch6, ch8, ch10 manager + scan ch5/ch7) + research aibox google_search (ContextDistill-Bench 2026, AgentReuse 2025, xMemory ICML 2026, MemCoder, Agent KB, skill-library Voyager). Đã verify thực tế: aibox `/v1/embeddings` model `text-embedding-v4` **chạy được** (trả vector); model local HF ở ổ D: `BAAI/bge-reranker-v2-m3` (reranker), `intfloat/multilingual-e5-base` + `Qwen/Qwen3-Embedding-0.6B` (embedding).

## 6.1 Triết lý nền (đã trích từ sách — mọi thiết kế dưới đây bám theo)

| Triết lý | Nguồn | Hệ quả cho maestro |
|---|---|---|
| **Agent = Model + Harness**; Harness = Context + Tools + Constrain + Verify + Correct; ngành đang chuyển từ "hoàn thành task" → "hoàn thành task *đáng tin*" | ch1:243-283 | Maestro là Harness; giá trị = 5 lớp bao quanh model, không phải model |
| **Context = ceiling của capability** — "model tầm trung + context tốt > model mạnh + context kém" | ch1:19, ch2:19 | Đúng tầm nhìn user: model yếu thắng model mạnh nhờ context/harness tốt |
| **In-context learning = retrieval, không phải reasoning** — model không tự aggregation; phải distill state thành key-value có sẵn | ch2:803-848 | Bắt buộc **Agent Status Bar** (SF-1) |
| **Status bar phải do CODE duy trì** — LLM maintain làm hỏng 63-82% cell; model yếu +40-54pp, model mạnh rẻ ~90% | ch2:848 + ContextDistill-Bench 2026 | SF-1: deterministic code, không LLM |
| **Two-tier memory**: structured cards resident (overview) + contextual retrieval on-demand (details) | ch3:658 | SF-2: task-records (episodic) + knowledge-docs (semantic) |
| **Contextual Retrieval**: prefix `applies_when` trước khi index → giảm 49% retrieval failure (67% +rerank) | ch3:619-639 | SF-2: mọi knowledge doc gắn context prefix |
| **Cross-project reuse = intent + params + skill library**: AgentReuse 93% plan-reuse, 93% latency↓ | research | SF-2: intent-classify + param-extract + plan/tiêu đề tái dùng |
| **Learning bắt đầu từ evaluation, không phải summarization**; "reflection is not evidence" | ch8:21, ch8:49 | SF-4: lesson verify auto-gate + rubric + veto |
| **Constraint phải encode vào linter/CI/code, không viết vào docs** | ch5:214 | SF-6: lesson → constraint → PreToolUse/CI enforce |
| **Data & environment quan trọng hơn algorithm** (cho RL/học) | ch7:18 | SF-2/4: ưu tiên trajectory + evaluation data, không cầu kỳ Q-table |
| **Weak planner là bottleneck nghiêm trọng nhất** — model mạnh nhất cho planner | ch10:332-365 | Vì mọi tier = deepseek → nâng planner bằng **structure/deterministic gates** (spec-kit), không phải model |
| **Observability → evaluation assets**: failure hôm nay = regression test ngày mai | ch6:590 | SF-5: failure → golden/test mới |
| **Sub-agent trả structured summary, không full trajectory** | ch10 | Maestro đã đúng (pack ≤500 tokens) |
| **"Big World Hypothesis"**: tri thức riêng của user/company không nằm trong training → phải học sau deploy | afterword | SF-2 là hiện thân |

## 6.2 Bảy Super-Features mới (chưa có trong plan gốc)

### SF-1 — Agent Status Bar (context distillation) — VŨ KHÍ model-agnostic

**Cơ chế** (ch2:787-961 + ContextDistill-Bench 2026): mỗi brief/lệnh `drive` render 1 block **`## Agent Status`** ở **CUỐI cùng**, là **key-value pair** (không prose), do **code** tính — không LLM:

```
## Agent Status (code-maintained — tin tưởng tuyệt đối)
- Lane: IMPLEMENT | complexity: COMPLEX | remaining step budget: 37/90
- Flow: FEATURE-023 | node: 3/7 (IMPLEMENT) | verify: pending
- Tool calls in flow: 12 | constraints active: 2 (C008, C011)
- Verified lessons loaded: 3 | skill-library templates: 2
- Rounds left this gate: 2/3 | escalated: no
```

- **Nguồn state (đều có sẵn trong runtime)**: `state.json.__drive` (flow/cursor/nodeStatus/attempts), step budget (Task 15), constraints.json (Task 6), lessons verified (Task 4), EVAL trend (Task 8).
- **Yêu cầu cứng** (từ ContextDistill): (1) maintain bằng code (regex/parser deterministic), KHÔNG gọi LLM; (2) KHÔNG xóa raw context khi status bar chỉ phủ một phần câu hỏi; (3) status từ quan sát thật, không từ nguồn có thể nhiễm (poisoning).
- **Test**: brief IMPLEMENT có block `## Agent Status` cuối, nội dung K/V đúng (parse regex), và khi `drive status` thay đổi → brief mới render đúng (không LLM).
- **Đo lường**: `harness compare` thêm metric "status-bar presence" + token/round giảm khi bật.

### SF-2 — Knowledge Reuse Layer (cross-project) — MỤC TIÊU #1 CỦA USER

**Hai tầng** (ch3:658 two-tier + ch8:92 task-family distill):

**Tầng Episodic — Task Records** `{STATE_DIR}/knowledge/tasks.jsonl` (append-only, viết khi `drive done` ACCEPT):
```json
{"id":"T-0a1","intent":"bug_fix","taskFamily":"db-migration-phantom-table",
 "params":["flyway","postgres","partition"],"projectId":"d781cb...","projectName":"...",
 "stack":["node","python"],"symptoms":"spec references table not in migrations (app_user)",
 "rootCause":"...","solutionSummary":"recount from Flyway ground truth V0-V13",
 "planPath":"context/plan-x.md","artifacts":["..."],"outcome":"resolved",
 "verified":true,"verifiedAt":"...","sourceTrajectory":"traj-xxx.jsonl",
 "normalizedSig":"spec references table not in migrations","ts":"..."}
```

**Tầng Semantic — Knowledge Docs** `{STATE_DIR}/knowledge/docs/{taskFamily}.md` (distill định kỳ):
- Chỉ distill khi **≥2 trajectory non-failed** cùng taskFamily (ch8:92 support threshold).
- Đầu mỗi doc có **context prefix contextual-retrieval** (ch3:619): `> Applies when: {applies_when}. Project: {projectId(s)}. Last validated: {date}.`
- Nội dung: applicable scenarios / recommended strategies / common pitfalls / exceptions / evidence source IDs / latest validation time (ch8:84).
- **Mem0 conflict resolution**: ADD/UPDATE/DELETE/NOOP khi doc mới mâu thuẫn doc cũ (ch3:215-221).

**Retrieval `knowledge suggest --task <desc> [--bug <sig>]`** (hybrid):
1. **Intent classify** (AgentReuse): `bug_fix | feature | migration | refactor | config | ui | test` — dùng `route`/`classify` hiện có.
2. **Param extract** (AgentReuse): tên file, error type, stack, framework → query core bỏ params.
3. **Sparse BM25** (pure JS, zero-dep) trên `applies_when` + title + tags.
4. **Dense embedding** (SF-3) — cosine trên doc/record (khi config aibox có).
5. **Fusion** weighted (BM25 0.5 + dense 0.5) hoặc RRF.
6. **Criticism-based** (AgentReuse/xMemory): với bug → retrieve past failures theo `normalizedSig` (tái dùng `normalizeSig` runtime).
7. **Metadata filter**: `scopeProject` (ưu tiên cùng project, vẫn cho cross-project khi score cao), `stack`, `outcome=resolved`, recency.
8. **Utility decay** (ch3:240, research): `U(E,t) = Q(E)·e^(−λ·Δt)`; doc lâu không dùng → xuống hạng.
9. **Rerank optional** (bge-reranker local / aibox khi có) trên top-5.

**Injection**: `brief` thêm section `## Similar past work (cross-project)` (≤3 items, kèm sourceProjectId + link planPath). CLI: `knowledge record|distill|suggest|bugsgn|drop`.

**Đây CHÍNH LÀ** thứ user mô tả: "1 project làm 1 màn hình → project khác có ánh xạ phát triển"; "bug project A → fix project B bằng kiến thức cũ".

### SF-3 — Embedding adapter (pluggable, đã verify)

- **Backend remote (mặc định, chạy ngay)**: `POST https://api.ai-box.vn/v1/embeddings` model `text-embedding-v4`, key qua env `AIBOX_EMBEDDING_KEY` (hoặc đọc `ANTHROPIC_AUTH_TOKEN` fallback). Node native `fetch`, không dependency. **Đã test: trả vector thật.**
- **Backend local (optional)**: `scripts/embed-local.py` dùng sentence-transformers load `Qwen3-Embedding-0.6B`/`multilingual-e5-base` từ `/d/chunking/.cache/...` hoặc `/d/hf_cache/hub/`; cần Python env user cài. `MAESTRO_EMBED_BACKEND=local|remote`.
- **Reranker**: `MAESTRO_RERANKER=none` (mặc định, hybrid không rerank vẫn lợi lớn theo AgentReuse) → `local-bge` (bge-reranker-v2-m3 qua `scripts/rerank-local.py`) → `aibox` (khi provider ra mắt cuối ngày, model configurable `MAESTRO_RERANK_MODEL`).
- **Fallback**: không config embedding → BM25 + keyword + normalizeSig (zero-dep, vẫn đạt phần lớn lợi ích).

### SF-4 — Rubric-based Verify (4 nguyên tắc + veto + multi-source judge)

Nâng `lessons verify` + VERIFY_BATCH_GATE theo ch6:281-389 + ch8:25-49:
- **Rubric 4 nguyên tắc**: Expert Guidance / Comprehensive Coverage (có Pitfalls) / Standardized Weighting (**Essential/Important/Optional/Pitfall**) / Self-Contained. Mỗi dimension có scoring mức cụ thể + edge cases.
- **Veto item**: hallucination / claim-sai → **auto-zero** (ch6:61, ch6:296). Chống reward-hacking.
- **Multi-source judge**: lesson/doc verify dùng ít nhất 2 judge khác family khi budget cho phép (ch6:388) — tránh Goodhart.
- **Calibration**: gold set nhỏ (10-20 case), kappa ≥0.7 trước khi dùng LLM-judge đại trà (ch6:273).
- **Pass^k cho regression**: harness `compare` dùng Pass^k (stability) không Pass@k (ch6:252-263) — regression gate = "N lần liên tiếp đều pass".
- **Statistical significance**: khi `compare` thấy diff nhỏ hơn standard error √(p(1-p)/n) → không kết luận (ch6:560-571); chạy ≥3 lần, báo mean+spread.

### SF-5 — Observability → Evaluation Assets (vòng lặp tự cải tiến)

- Mỗi failure trong flow → tự ghi vào `{STATE_DIR}/eval-assets/{ts}-fail.json` (anonymized) → định kỳ `harness asset-import` chuyển thành golden fixture mới (ch6:590).
- "failure hôm nay = regression test ngày mai" — cross-project: failure project A → golden cho cả maestro lẫn dự án tương tự.

### SF-6 — Constraint-as-Code + semantic parsing (ch5:214, ch5:120)

- Giữ Task 6 (lesson→constraint→PreToolUse). **Nâng**: PreToolUse Bash check chuyển từ regex blacklist thuần sang **semantic parsing** (nhận dạng lệnh ẩn trong `find -exec`, `curl -o` vào file hệ thống) — ch5:120.
- Constraint verify = chạy test thật (exit code), không phải đọc prose — đã ở Task 4 auto-gate; chuẩn hoá thành `verifyConstraint(c)` chạy được.

### SF-7 — User-as-Code knowledge (deterministic aggregation/conflict)

- Knowledge doc lưu kèm **validator script** (hoặc JSON có thể query bằng code): thống kê "bao nhiêu lần bug này xảy ra", "support threshold đạt chưa", conflict detection → deterministic (~99% accuracy vs 6-43% text) (ch3:122-175).
- `knowledge suggest` trả số liệu deterministic (count, support, lastValidated) kèm prose.

## 6.3 Kiến trúc tổng thể v9

```
User request
  ↓
[GIT_ENSURE] (Task 17)
  ↓
Sonnet: route + classify + intent-classify (SF-2) + step budget
  ↓
Haiku: DISCOVERY (graph gitnexus/graphify/scan, Task 9) + knowledge suggest (SF-2)
  ↓
[ARCHITECT_PLAN + PLAN_GATE] spec-kit gates (Task 14/19) + constitution
  ↓
Haiku: IMPLEMENT (brief có Code templates + Step budget + VERIFIED lessons + STATUS BAR (SF-1) + Similar past work (SF-2))
  ↓
[CODE_REVIEW two-axis] (Task 14/16)
  ↓ (loop ≤3)
Haiku: FIX
  ↓
[VERIFY_BATCH_GATE]: iron-law + red-green + adversarial + RUBRIC (SF-4) + sensors
  ↓
LESSON_WRITE: auto-verify (Task 4) + knowledge record (SF-2) + trajectory WAL (Task 7)
  ↓
[GIT_FINISH] + harness baseline (Task 8) + eval-assets import (SF-5)
```

## 6.4 Task mới (thêm vào plan — implement sau các task 1-27)

| Task | Mô tả | Gốc |
|---|---|---|
| **28** | **Status Bar renderer** — `scripts/status-bar.mjs` (hoặc hàm trong maestro.mjs): đọc state.json/drive/budget/constraints/lessons → render K/V block. Hook vào `brief` (cuối) + `drive status`. Test parse regex. | SF-1, ch2 |
| **29** | **Knowledge record** — `knowledge record` trên `drive done` ACCEPT: ghi task-record vào `{STATE_DIR}/knowledge/tasks.jsonl` (append-only), gọi `normalizeSig`. Test append + idempotent. | SF-2, ch8 |
| **30** | **Knowledge distill** — `knowledge distill`: gom task-family, threshold ≥2 non-failed → viết/merge doc (Mem0 ADD/UPDATE/DELETE/NOOP) kèm contextual prefix. Test: 2 records cùng family → 1 doc; mâu thuẫn → UPDATE. | SF-2, ch3/ch8 |
| **31** | **BM25 retriever** (pure JS) + `knowledge suggest --task/--bug`: intent-classify + param-extract + BM25 + normalizedSig + metadata filter + utility decay. Test: bug "phantom table" → trả record db-migration đã lưu. | SF-2, AgentReuse |
| **32** | **Embedding adapter** — remote aibox `/v1/embeddings` (Node fetch, model `text-embedding-v4`, key env); cosine; `knowledge index` ghi embedding cache; fallback BM25 khi không config. Test: 2 text giống → cosine > 0.8; khác → < 0.5. | SF-3 |
| **33** | **Brief injection** — `## Similar past work (cross-project)` + `## Agent Status` (Task 28). Test cả 2 section hiện diện với content đúng. | SF-1/2 |
| **34** | **Rubric verify nâng cấp** — `lessons verify` nhận `--rubric <path>`; veto hallucination; multi-source judge (config); calibration gold set. Test veto. | SF-4, ch6 |
| **35** | **Pass^k harness** — `harness compare` tính Pass^k (N lần đều pass) + statistical significance (std error, ≥3 runs). Test: 2/3 pass → không kết luận. | SF-4, ch6 |
| **36** | **Eval-assets import** — failure → golden fixture (anonymize). Test: seed fail → asset → import → golden mới. | SF-5, ch6 |
| **37** | **Semantic Bash parse** — nâng PreToolUse Bash check (find -exec, curl -o hệ thống). Test 2 payload ẩn bị chặn. | SF-6, ch5 |
| **38** | **Knowledge conflict/decay** — utility decay + Mem0 resolve trong curator; `knowledge drop --id`. Test decay hạ hạng. | SF-2, ch3 |

## 6.5 Điều chỉnh task cũ (ràng buộc mới)

- **Task 3/15 (brief)**: bổ sung section Status Bar (cuối) + Similar past work (SF-1/2) — brief phải giữ prefix ổn định, dynamic nằm CUỐI (KV-cache friendly, ch2).
- **Task 8 (harness)**: thêm Pass^k + std-error trong compare (SF-4).
- **Task 4 (verify)**: chuyển sang rubric-based + veto (SF-4); `--evidence` vẫn là auto-gate thật.
- **Task 6 (constraint)**: Bash semantic parsing (SF-6).
- **Task 27 (lesson auto-verify)**: nối `knowledge record` (SF-2).

## 6.6 Roadmap implement (thứ tự đề xuất)

1. **Task 1-3 + 25 (foundation an toàn + bug fixes)** — đã implement một phần trong session này (test isolation, auto-install guard, doctor matcher, lessons --lane, brief template bug — đã verify chạy đúng).
2. **Task 28 (Status Bar)** — lợi ích model-agnostic tức thì, rẻ.
3. **Task 29-31 + 33 (Knowledge Reuse BM25-first)** — mục tiêu #1 của user; chạy được ngay không cần embedding.
4. **Task 32 (embedding adapter aibox)** — thêm dense khi có config (key user đã cấp, verify OK).
5. **Task 34-36 (evaluation nghiêm ngặt)** — chống che dấu.
6. **Task 4-6, 14-17, 8, 9, 10, 19-24, 26-27, 37-38** — còn lại theo plan gốc + phần 3-5.

## 6.7 Kết luận gate review

**Sau khi thêm Phần 6, plan ĐẠT tầm nhìn user:**
1. **Cross-project knowledge reuse** ✓ — SF-2 (task-records + knowledge-docs + hybrid retrieval + contextual prefix + criticism-based bug reuse) đúng tinh thần AgentReuse/xMemory/ch8.
2. **Model-agnostic, model yếu thắng model mạnh** ✓ — SF-1 Status Bar (+40-54pp cho model yếu), SF-4 rubric/veto chống gian lận, SF-6 constraint-as-code (ch5:214), thiết kế theo "context = ceiling" + "harness = lợi thế" (ch1/ch2).
3. **Khai thác tối đa ai-agent-book** ✓ — 13 triết lý nền §6.1 → 7 super-features + 13 task mới.
4. **Text-embedding thật** ✓ — aibox `text-embedding-v4` đã test chạy; local HF optional; BM25 fallback.
