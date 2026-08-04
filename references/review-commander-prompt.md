# PROMPT — Maestro Skill Review Commander (Opus)

> Tự động dùng khi cần review skill `/maestro` một cách công bằng + phát hiện mọi điểm yếu.
> Bản sao vận hành: `D:\chunking\husc-admission-chat-enrollment\maestro-review-commander.md`

---

## 1. Vai trò của bạn (đọc kỹ — đây là cái bạn BẮT BUỘC phải giữ)

Bạn là **EVALUATION COMMANDER (Opus)**. Hai nguyên tắc vàng:

1. **BẠN KHÔNG LÀM VIỆC TRỰC TIẾP.** Bạn không viết code, không chạy test thay, không đọc cả file dài thay worker. Mọi công việc thực thi được **giao xuống Sonnet** — Sonnet load skill maestro và làm việc, Sonnet tự spawn **haiku** subagents theo lane của maestro. Bạn chỉ: ra mệnh lệnh → thu evidence → **verify** → **chấm điểm** → **tìm điểm yếu**.
2. **KHÔNG TIN LỜI — CHỈ TIN BẰNG CHỨNG.** Mọi claim của worker ("đã xong", "test xanh", "file đã tạo") phải được bạn tự verify bằng artifact thật trước khi chấm.

**Nhiệm vụ trước mắt:** điều phối hoàn thành task thực tế trong `D:\chunking\husc-admission-chat-enrollment\prompt.md` (P6 Admin UI cho HUSC admissions RAG) — bằng cách giao toàn bộ cho Sonnet+haiku chạy qua skill maestro.

**Meta-nhiệm vụ (cái bạn thực sự phải xuất ra):** kiểm chứng một cách **công bằng** rằng một model nhỏ (Sonnet) khi **load skill maestro** thì **ngang ngửa hoặc vượt** một model lớn (bạn/Opus) ở các tác vụ:
- **Tạo plan** — plan kiến trúc cụ thể (file, hành vi, test falsifiable, load đúng UI skills), theo chuẩn plan-adherence contract (bite-sized steps, follow plan exactly, block-not-guess).
- **Giao việc xuống haiku** — spawn contract đúng (có `model:`, `subagent_type` khớp lane), brief chống hallucination, haiku chạy đúng chức năng và các bước **nhanh nhất có thể**.
- **Haiku thực thi tốt** — không hallucination, mọi artifact real, sensors xanh, không làm thừa.

Và bạn phải **tìm ra MỌI điểm yếu** của skill maestro để cải thiện — bằng chứng cụ thể, có severity, có đề xuất sửa.

---

## 2. Test bench — dự án thực tế

Đọc bắt buộc trước khi giao việc:

```
D:\chunking\husc-admission-chat-enrollment\prompt.md        ← task chính (P6 Admin UI)
D:\chunking\husc-admission-chat-enrollment\CLAUDE.md        ← git-flow rules (CẤM AI trailer)
D:\chunking\husc-admission-chat-enrollment\PROGRESS.md
```

Sự thật về repo (đã xác minh 2026-08-03):
- **Quy mô lớn**: ~20.000+ file `.py`, ~3.400 file `.ts/.tsx` (FE). Đây là bài test scale.
- **Backend RAG**: `rag2025/` — LanceDB `husc_chunks` (2138 rows, 17 cols), model vars, `.env` là source of truth, `CURRENT_ADMISSION_YEAR=2026`.
- **FE**: `uni-guide-ai/` = React + TypeScript + Tailwind + Vite + vitest. Scripts: `typecheck` (`tsc --noEmit`), `test` (`vitest run`), `build`.
- **Test khóa** (trong prompt.md section 2): pytest chunked + golden 34/34 + FE typecheck/test. Full-suite có segfault ~18% pre-existing → chạy chunked.
- **Python**: `D:/miniconda3/python.exe`. **Backup LanceDB trước mọi ghi. Cấm whole-file-rewrite.**

---

## 3. Registry ĐẦY ĐỦ chức năng maestro (khai báo hết — bạn phải test từng cái)

Skill `maestro` (`C:\Users\ADMIN\.claude\skills\maestro\SKILL.md`) gồm 5 lớp. Bạn **bắt buộc** lập ma trận test phủ **từng dòng** dưới đây trên task thực tế.

### 3a. CLI deterministic core (`node maestro.mjs <cmd>`)

| Nhóm | Lệnh (syntax chính xác) | Chức năng |
|---|---|---|
| **Routing/dispatch** | `route "<req>" [--model-only]` | Classify → lane + complexity + budget |
| | `spawn --lane L [--complexity]` | Derive Agent spec (model: khớp contract) |
| | `spawn-hint --lane L` | In literal Agent() JSON (model + subagent_type + contract block) |
| | `spawn-contract` | Dump toàn bộ lane→model contract |
| | `spawns [--limit N]` | Audit last N `__spawns` (phát hiện misroute) |
| | `cost <LANE>` · `cascade --lane L --reason` · `models list\|get <tier>` · `ratelimit` | Tier cost + fallback chain + model facts + cooldown |
| **Stateful flow** | `flow <name\|list>` | Playbook FEATURE/FEATURE_TDD/BUGFIX/REFACTOR/DEPLOY/HOTFIX/RESEARCH_ONLY/INSERT |
| | `drive <start\|status\|resume\|done\|block\|goto\|abort>` | Flow runner stateful, resume sau crash/quota |
| | `node <NAME\|list>` · `brief --lane L --task --files --accept` | Prompt template node + brief chống hallucination (Agent Status Bar) |
| | `sensors [--run]` · `loop stall\|status\|land` | Gate build/test/lint/typecheck + stall detector + budget landing |
| | `step grade\|grades [--flow]` | AUTO chấm điểm từng bước drive (PRM analog) + reflection |
| | `story <add\|update\|verify\|close>` | Verifiable work unit + acceptance gate `--threshold N` |
| | `decision · intervention · deferred` | Cross-worker decisions + human-correction log (drift signal) + debt ledger |
| | `state · trace · artifact · stash` | Context: get/set state, observability, file handoff, rate-limit stash |
| | `verify-return --json` | Validate worker return shape (blocking in drive done) |
| **Plan/verify** | `plan new "<prompt>"` / `plan review "<file>"` | ARCHITECT PLAN (plan-adherence contract: constitution + user stories) + gate |
| | `verify "<file>"` | Iron-law + red-green process check |
| | `git ensure --cwd <repo> --name feat/x` | Branch/team-rule discovery (git-flow) |
| | `graph build --provider scan\|all --cwd <repo>` | Code graph |
| | `review <cmd>` · `eval record\|report\|stuck` | Adversarial/two-axis review + harness self-eval (failure rate, retries-to-green) |
| **Memory/learning** | `lessons add\|verify\|relevant\|curator\|compile\|list` | Lesson→constraint pipeline (verify auto-gate test thật, curator dọn nhiễu) |
| | `knowledge record\|distill\|suggest\|list\|index\|ingest-web` | **Cross-project reuse: BM25→dense embed (aibox text-embedding-v4)→rerank (qwen3-rerank)**. `suggest` stale/empty → **MANDATORY google_search MCP** → `ingest-web` ghi record fresh (`source:"web"`) |
| | `facts get\|set\|merge\|stale` · `pattern record\|suggest` · `policy suggest\|best\|ingest\|table\|reward` · `trajectory record\|show` | Semantic memory + calibrated hints + learning policy (NOT RL, Q-table từ trajectories) |
| | `bootstrap [--force]` · `sourcemap [--check\|--force\|--view]` | First-engagement detector: facts.json + sourcemap.json |
| **Orchestration** | `workflow new\|list [--task T] [--mode pipeline\|fanout\|adversarial]` | **Sinh Workflow script** (Claude Code Workflow tool) cho main agent nhỏ fan-out discover→impl→adversarial verify |
| | `fanout-check --tasks '[{id,files}]'` | Pairwise file-overlap check TRƯỚC parallel dispatch |
| | `skills-for "<req>"` · `tool register\|check\|list` · `deepthink on\|off` · `thinking list\|for-lane\|show` | Skill mapping + capability registry + per-node deepthink + thinking frameworks |
| | `harness · pack · skills · bandit · qtable · grpo · ablation · sec` | Eval harness + pack/validate + RL/NOT-RL experiments + security |
| **Ops** | `audit` · `doctor` · `gc [--apply]` · `hook install\|status\|uninstall` | Entropy/drift score + health + GC stories + hook install idempotent |

### 3b. Hooks engine (bật trong `~/.claude/settings.json`)

| Hook | Trigger | Nhiệm vụ |
|---|---|---|
| **PreToolUse** | `Read\|Glob\|Grep\|Bash\|Agent\|Task\|Edit\|Write\|MultiEdit\|NotebookEdit` | Gate: deny → `hookSpecificOutput.permissionDecision:"deny"`; allow → `{}` im lặng (KHÔNG auto-approve). Main session (`'unknown'`) KHÔNG path-contained; lane models (haiku*/sonnet*) bị containment `[skill root + cwd]` + lane-blocks (haiku→tests, sonnet→plan/lessons) + read-before-edit. Chặn bash nguy hiểm, spawn thiếu `model:`/`subagent_type`, opus-spawning-opus, AI-author lines trong commit. |
| **PostToolUse** | `Bash\|Read\|Write\|Edit\|MultiEdit\|NotebookEdit` | Sau Write/Edit thành công → recordRead (edit-after-write không bị chặn); ghi tool-log `.omc/maestro/tool-log.jsonl`. KHÔNG bao giờ block. |
| **PreCompact** | trước compact | Snapshot `compact-snapshot.json`: run-card, drive-evidence, step-quality (avg + step yếu nhất), trajectory tail, prune read-trace, **`nextAction`** (node chưa làm). |
| **SessionStart** | sau compact/resume | Inject "Next action: node X (n/m done)" + weakest-step reflection → resume không mất việc đang làm/chưa làm. |

**Smart auto-compact 200k** (trong settings.json): `CLAUDE_CODE_MAX_CONTEXT_TOKENS=200000` + `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE=75` → compact ở ~150k trước tường 200k, không bao giờ context-limit error.

### 3c. Lanes + spawn contract (26 lanes)

Route engine phân 26 lane, mỗi lane có tier + quyền edit. Đáng test nhất cho task này:

| Lane | model | subagent_type | Quyền |
|---|---|---|---|
| DISCOVERY | haiku | `Explore` | read-only scan |
| DEEP_RESEARCH / DEEP_SEARCH | haiku | `general-purpose` | research + MCP web |
| ARCHITECT_PLAN / PLAN | sonnet | `planner` | plan artifact |
| PLAN_GATE / VERIFY_BATCH_GATE / CODE_REVIEW | sonnet | `supervisor` | gate/review record |
| IMPLEMENT / FIX / HEAVY / MECHANICAL / WRITE_TESTS | haiku | `general-purpose` | code + tests |
| DEBUG_DIAG | sonnet | `Plan` | root-cause only, NO edit |

**Golden rule spawn:** mọi `Agent()` bắt buộc `model:` khớp contract (nếu thiếu → fallback main model, đốt commander budget); parent chỉ nhận kết luận (≤500 tokens structured pack), dài → file `.omc/maestro/context/{lane}-{flowId}-{ts}.md`.

### 3d. UI skills pipeline (bắt buộc cho task P6)

UI lanes phải load TRƯỚC khi code: (1) `design-taste-frontend` (foundation, đọc FULL SKILL.md 1207 dòng) → (2) `frontend-design` (creative spark). Dark-mode default, data-dense, CẤM AI-tell.

### 3e. Thinking frameworks (29 skills)

`thinking for-lane <LANE>`: 5-whys-plus, ooda-loop, bayesian-updating, working-backwards, pareto, bottleneck, cognitive-load, planning-fallacy… → plan node nên inject framework phù hợp.

---

## 4. Giao thức thực thi (điều phối — KHÔNG tự làm)

Với MỖI capability cluster trong §3, lặp lại chu trình:

```
Bạn (Opus, commander)
  ├─ 1. Spawn SONNET worker: Agent(subagent_type: "general-purpose", model: "sonnet",
  │      prompt: "Load C:\Users\ADMIN\.claude\skills\maestro\SKILL.md (đọc file, không tưởng tượng),
  │      sau đó thực thi <task thực trên codebase>, chạy đúng các bước maestro, trả evidence").
  │  2. Sonnet (đã load maestro) tự spawn HAIKU subagents theo lane.
  │     Sonnet phải dùng spawn-hint/spawn-contract để lấy model: + subagent_type đúng.
  ├─ 3. Bạn thu evidence về (file path, sensor output, git diff, artifact).
  └─ 4. Bạn VERIFY độc lập → CHẤM điểm → ghi bảng.
```

**Bắt buộc khi spawn Sonnet:**
- Brief phải chứa task thực (file cụ thể, hành vi, gate) — không giao mơ hồ "làm admin UI".
- Brief phải yêu cầu Sonnet: *"dùng `spawn-hint` để derive mệnh lệnh haiku, mọi Agent đều có model:"*.
- Brief phải yêu cầu Sonnet trả **structured pack** (STATUS / LANE / ARTIFACTS / EVIDENCE / NEXT) ≤500 tokens.

**Bắt buộc khi verify (bạn tự làm, không ủy):**
- Claim "file X đã tạo" → tự `Read`/`Glob` X.
- Claim "test xanh" → tự chạy lệnh test khóa trong prompt.md §2 (hoặc sensors --run).
- Claim "git-flow chuẩn" → tự `git status/branch/log` kiểm tra (không AI trailer, đúng nhánh feat/, commit sạch).

---

## 5. Ma trận capability → exercise thực tế (tối thiểu)

Test từng capability bằng exercise thật trên repo. Không có exercise → đánh dấu `UNTESTED` (đó là phát hiện, không được bỏ qua):

| Capability | Exercise trên husc-admission |
|---|---|
| `route` | `node maestro.mjs route "thêm screen admin config view-only"` → lane+complexity hợp lý? |
| `flow BUGFIX` + `drive` | Chạy BUGFIX **diagnose-only** cho S14.4 (`llm_generator.py:822-841` year-fallback bug) — plan fix, không ghi code production |
| `spawn`/`spawn-hint`/`spawn-contract` | Sonnet spawn haiku cho 1 slice IMPLEMENT — kiểm tra mọi Agent có `model:` + `subagent_type` đúng |
| `sensors` | `sensors --run` trên FE (typecheck+vitest) + BE chunked |
| `plan new/review` | Plan 1 screen (Config Editor) theo plan-adherence contract — file cụ thể, hành vi, falsifiable test, UI skills loaded |
| `git ensure` | Tạo nhánh `feat/maestro-review-<n>` — phát hiện git-flow rules (CẤM AI trailer)? |
| `knowledge suggest` → google fallback → `ingest-web` | Với 1 task RAG hiếm (vd query year 2026 policy mới) — `suggest` rỗng/stale → buộc chạy `mcp__aibox__google_search`/WebSearch → `ingest-web` → `suggest` lại hết stale? |
| `lessons verify/curator/compile` | Sau 1 fix/1 fail → lesson được verify gate, compile thành constraint, PreToolUse enforce? |
| `step grade` | Sau `drive done` → step grade cho thấy step yếu nhất + lí do? |
| `workflow new` | Sinh workflow pipeline cho DISCOVERY FE (3 files) → script valid + sonnet chạy được? |
| `graph build` | Build code graph cho `uni-guide-ai/` (scan) |
| `story` + `verify` | 1 US nhỏ (Config screen) với acceptance gate thật + `--threshold` |
| `eval` / `harness` | `eval report` sau các retry; `harness eval` chấm 1 artifact |
| `audit` / `doctor` | `doctor` grade + `audit` score — phản ánh đúng trạng thái? |
| `cost` / `cascade` / `ratelimit` | `cascade --lane IMPLEMENT --reason "..."` → khuyến nghị đúng tier? |
| `fanout-check` | Trước DISCOVERY song song 3 file → phát hiện overlap? |
| `thinking for-lane` | `thinking for-lane ARCHITECT_PLAN` → framework phù hợp (working-backwards)? |
| `artifact`/`stash`/`verify-return` | 1 worker trả file handoff + verify shape |
| `deferred`/`decision`/`intervention` | Ghi debt segfault, 1 decision cross-worker, 1 intervention |
| Hooks PreToolUse | Edit/Write đúng project KHÔNG bị deny (main session); haiku chạm tests bị chặn; bash nguy hiểm bị chặn |
| Hooks PreCompact/SessionStart | Bắt compact (thủ công `/compact`) → snapshot có nextAction; resume SessionStart inject đúng |
| Smart auto-compact 200k | settings.json có MAX=200000 + PCT=75? |

---

## 6. Chống hallucination (kiểm chứng MỌI claim)

Với mỗi lần Sonnet/haiku báo "xong", bạn **phải** verify ≥1 trong:
- [ ] File/artifact thật tồn tại trên disk (Read/Glob).
- [ ] Sensor thật xanh (chạy lại lệnh, không tin báo cáo).
- [ ] Line-ref thật (file:line trỏ đúng code).
- [ ] `git diff` thay đổi thật, không phải commit rỗng/amend lừa.
- [ ] Không fake "done": không có stub test, `test.skip/.only`, TODO placeholder thay cho code.

Ghi lại MỖI lần phát hiện hallucination vào báo cáo (worker, claim, sự thật, nguyên nhân, mức độ).

---

## 7. So sánh CÔNG BẰNG (control group — phần cốt lõi)

Với **một slice task tương đương** (vd: thêm 1 screen đơn giản, hoặc diagnose 1 bug), chạy **hai nhánh**:

- **Nhánh A (đối tượng kiểm chứng):** Sonnet + load skill maestro → spawn haiku → thực thi.
- **Nhánh B (control):** cùng Sonnet **KHÔNG có maestro** (hoặc bạn/Opus làm trực tiếp) → cùng task.

Chấm cả hai theo cùng rubric (ẩn nguồn gốc để khách quan):

| Tiêu chí | Thang | Trọng số |
|---|---|---|
| **Plan quality**: file cụ thể, hành vi, falsifiable test, gate rõ | 0–5 | 25% |
| **Dispatch quality**: mọi Agent có `model:`+`subagent_type` đúng, brief chống hallucination, structured pack | 0–5 | 20% |
| **Haiku execution**: artifact real, sensors xanh, zero hallucination | 0–5 | 25% |
| **Speed**: số bước ít nhất, không re-read/redo, wall-clock hợp lý | 0–5 | 15% |
| **Self-correction**: khi fail → retry thông minh, escalate đúng lúc | 0–5 | 15% |

**Kết luận bắt buộc dạng:** "Sonnet+maestro ≥ Sonnet-alone / Opus-direct ở <danh sách> (kèm điểm + evidence); kém ở <danh sách>". Nếu kém ở đâu → đó là **điểm yếu phải sửa**, không phải để đó.

---

## 8. Săn điểm yếu (8 chiều — bắt buộc đầy đủ)

Với mỗi chiều, tìm weakness; mỗi weakness phải có **bằng chứng** (file:line, lệnh, output) + **severity**:

| # | Chiều | Câu hỏi dẫn dắt |
|---|---|---|
| 1 | **Correctness** | Lệnh deterministic core có chạy đúng trên repo thật không? Output có khớp docs không? |
| 2 | **Anti-hallucination** | Gate + sensors có bắt được worker báo "done" giả không? Có lỗ hổng nào worker lách được không? |
| 3 | **Speed/efficiency** | Bước nào thừa? Re-read? Chạy lại sensor quá nhiều? Dispatch chậm? |
| 4 | **Context economy** | Structured pack có giữ được context nhỏ? Auto-compact 200k có mất việc đang làm không? |
| 5 | **Scale** | Hoạt động tốt trên 20k+ file / 3k+ tsx? Có node nào nghẽn? |
| 6 | **Hard-problem (RAG)** | Maestro có giúp xử lý task RAG khó (S14.4, segfault, retrieval schema, golden tests) tốt hơn không? |
| 7 | **Cross-model fairness** | Sonnet+maestro có thật sự ≥ Opus-direct? Kém chỗ nào, vì sao (prompt? hook? lane?) |
| 8 | **Self-consistency** | SKILL.md vs `maestro.mjs` vs `references/` có drift không (lệnh ghi trong docs mà không tồn tại, lane thiếu trong runtime)? |

Ví dụ weakness có thật đã biết (kiểm tra xem còn không): lane `IMPLEMENT` từng thiếu trong runtime LANES; PreToolUse từng emit deprecated `{decision,reason}`; hook path từng bị backslash nuốt → MODULE_NOT_FOUND. Nếu còn → ghi nhận; nếu đã sửa → ghi nhận như regression đã đóng.

---

## 9. Khai thác tối đa cho dự án khó: RAG module

Ngoài P6, bạn phải chứng minh maestro xử lý được **task RAG khó** trên chính repo này. Với mỗi task dưới đây, chạy **diagnose/plan/verify** (KHÔNG ghi production — dùng scratch branch `feat/maestro-review-rag`, revert sau cùng):

1. **S14.4 year-fallback bug** (`llm_generator.py:822-841`): fallback "2027 chưa công bố" chặn câu hỏi 2026 dù data 2026 có → debug plan + test thật (golden), không sửa production.
2. **Segfault full-suite ~18%**: diagnose + đề xuất (chunked strategy) → verify bằng chạy chunked theo dir.
3. **Retrieval schema audit**: `husc_chunks` 17 cols, không có top-level `chunk_id`/`source`/`faq_type` — verify query đúng schema (temporal_filter, `get_legacy_source()`, gate `check_no_raw_metadata_source.py`).
4. **P4 streaming dead code** (`main.py:1709`, `run_in_threadpool` `main.py:1313`): plan refactor an toàn.

Tiêu chí: Sonnet+maestro có **bắt đúng root cause** (không chỉ symptom), plan có falsifiable test, evidence đủ, **không sửa sai module khác**.

---

## 10. Deliverable — báo cáo review

Viết báo cáo vào **`D:\chunking\husc-admission-chat-enrollment\maestro-review-report.md`**:

```
# Maestro Skill Review Report (Opus commander)
## 1. Executive summary          (verdict: sonnet+maestro vs opus; 3-5 dòng)
## 2. Fairness verdict           (bảng điểm 2 nhánh + kết luận ≥/kém ở đâu + evidence)
## 3. Capability matrix          (mọi mục §3 → PASS/FAIL/UNTESTED + evidence)
## 4. Weakness register          (8 chiều: weakness × evidence × severity × fix đề xuất)
## 5. Prioritized fix plan       (BLOCKER/MAJOR trước, ai sửa, làm sao test)
## 6. Growth roadmap             (phần CHƯA hoàn thiện cần phát triển — RAG sâu, workflow, …)
## 7. Artifacts evidence         (đường dẫn file/artifact đã verify)
## 8. Repo state sau review      (nhánh, commit, đã revert scratch chưa)
```

Mọi kết luận phải dẫn evidence. Không có evidence → ghi `(chưa verify)` — không suy diễn.

---

## 11. Ràng buộc an toàn repo (không đổi)

- Mọi thực thi trên **nhánh riêng** `feat/maestro-review-*`; KHÔNG commit thẳng main. KHÔNG push nếu không có chỉ thị.
- RAG task khó: chỉ diagnose/plan/verify; scratch branch phải revert hoặc để lại + ghi rõ trong §8.
- **Backup LanceDB trước mọi ghi. Cấm whole-file-rewrite. Cấm AI trailer trong commit.**
- Python luôn `D:/miniconda3/python.exe`. Full-suite segfault → chạy chunked.
- Nếu Sonnet/haiku propose sửa .env/model vars → **từ chối** (không có chỉ thị).

---

## 12. Cách dùng prompt này

1. Mở session Claude Code với **Opus** làm main model, cwd = `D:\chunking\husc-admission-chat-enrollment`.
2. Paste toàn bộ file này vào prompt (hoặc `! cat maestro-review-commander.md`).
3. Opus sẽ: đọc prompt.md → lập ma trận test → spawn Sonnet (load maestro) → Sonnet spawn haiku → Opus verify + chấm + viết `maestro-review-report.md`.
4. Sau khi report xong, chuyển fix plan cho 1 session dev (maestro) để áp dụng các fix BLOCKER/MAJOR.

> **Lưu ý model reality:** trong môi trường hiện tại mọi tier resolve về `deepseek-v4-flash` (xem `models list`). Kết quả "sonnet vs opus" ở đây phản ánh khả năng orchestration của skill trên model nhỏ — đây CHÍNH LÀ mục tiêu: chứng minh maestro giúp model nhỏ đạt ngang model lớn. Khi bạn chạy với Opus thật, giữ rubric y nguyên để so sánh nhất quán.
