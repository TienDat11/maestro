# Maestro Skill Review — Fix Report (v9.5)

> v9.8 note: superpowers provider references below were replaced by ECC equivalents in scripts/maestro.mjs; kept for history.

**Session:** 2026-08-03 · Fix từ `maestro-review-report.md` (Opus commander review).
**Nguồn report:** `D:\chunking\husc-admission-chat-enrollment\maestro-review-report.md`
**Trạng thái:** 4 BLOCKER đã fix · 8 MAJOR đã fix · 8 MINOR đã fix (2 là sai claim của auditor — không phải bug). + **v9.5b mandatory spec-kit** (đáp ứng feedback "add 2 skills mà plan không dùng thì để làm gì").
**Bằng chứng:** 120/120 test pass · doctor grade A · harness 3/3 golden pass · syntax OK.

## v9.5b — MANDATORY spec-kit / mattpocock (plan không thể viết tay bỏ qua skills)

Phát hiện từ review: Branch A không spawn PLAN node, plan làm inline tay → spec-kit/mattpocock là **opt-in**, không tham gia bài test → plan điểm ngang (4-4) dù skill "có" 2 skills này. Đã làm **bắt buộc**:

| Tầng | Cơ chế |
|---|---|
| 1. `plan new` | Đường duy nhất sinh plan; giờ tạo cấu trúc spec-kit để `plan review` PASS: `User Story N — Priority`, `## Interfaces:`, `## Task N`, `## Falsification`, Constitution Check |
| 2. `brief`/dispatch PLAN/ARCHITECT_PLAN | Prepend block **MANDATORY**: đọc `superpowers/writing-plans/SKILL.md` + mattpocock plan-adherence, plan chỉ qua `plan new`, gate = `plan review` PASS |
| 3. `drive done` node PLAN | KHÔNG cho `--pass true` force — bắt buộc `--evidence-file <plan.md>` + file qua `reviewPlanForResearch` PASS; SYNTHESIS/REVIEW_PLAN loại trừ bằng node name |

Test: `drive FEATURE` → walk tới PLAN → `--pass true` bị chặn ("PLAN node requires --evidence-file <plan.md> (spec-kit plan file)") → cung cấp plan từ `plan new` → advance. helper `walkFlow` trong test tự cung cấp plan ở PLAN checkpoint.

---

## P0 — BLOCKER (4/4 fixed)

| id | Weakness | Fix | Test |
|---|---|---|---|
| W-1 | `verify-return` gate case-sensitive — "PASS"/"Pass"/"green" bypass toàn bộ check | `validateReturn` normalise gate: `String(gate??gateResult).trim().toLowerCase()`, accept `pass`\|`green`; status cũng uppercase-normalised | W-1 test 4 casing + valid-payload-with-PASS |
| W-2 | `verify-return` bỏ qua stdin | `verifyReturnCmd` đọc stdin khi không positional/`--json`; phân biệt no-input vs invalid-JSON; positional trước flag đầu | W-2 test stdin / empty / garbage |
| W-3 | `drive done` advance trên prose evidence (catch{} bỏ qua) + `--pass` default TRUE | Prose evidence → **REJECT** (returnValidation invalid); thêm `--evidence-file <path>` (phải tồn tại); `--pass` không default true (advance cần evidence hợp lệ hoặc `--pass true` explicit; `--pass false` vẫn retry) | W-3 test prose-block + gate-pass-empty-filesTouched + missing-file + cursor không advance |
| W-4 | E2E: flow fabrication 5/5 được step grade 4.6/5 + đầu độc Q-table | `stepGrade`: `verified:false` → cap score ≤2 + reason; `gradeTrajectory` thêm `unverified` flag; `ingestDriveTrajectory` + `policy ingest` **từ chối** trajectory unverified | step-grades test assert unverified + capped; policy test assert episodes=0 cho flow unverified, learn khi verified |

## P1 — MAJOR (8/8 fixed)

| id | Weakness | Fix |
|---|---|---|
| W-5 | 13/26 lane không reachable từ `route`; không emit canonicalLane | ROUTING_RULES phủ 26 lane (ARCHITECT_PLAN, DISCOVERY, DEEP_RESEARCH, IMPLEMENT, FIX, CODE_REVIEW, WRITE_TESTS, DEEP_SEARCH, PLAN_GATE…); route emit `canonicalLane`; execTier resolve qua canonical (DEBUG→DEBUG_DIAG/sonnet) |
| W-6 | Router EN-only trên repo tiếng Việt | Mọi rule thêm tiếng Việt (sửa lỗi→DEBUG, nghiên cứu→RESEARCH, triển khai→RELEASE, viết test→WRITE_TESTS, tìm hiểu cấu trúc→DISCOVERY, tái cấu trúc→REFACTOR); suggestFlow VI |
| W-9 | `spawn --lane` block mọi lane với `BLOCKED: undefined` | `preflightSpawn` đưa `note` vào result; chấp nhận alias `<tier>-combo` (haiku-combo) |
| W-10 | `knowledge suggest` thiếu relevance floor → match rác 0.288 suppress stale-fallback | Thêm `RELEVANCE_FLOOR=0.5`; results dưới floor → drop; `stale:true` + `floorDropped` + `floor` surfaced |
| W-13 | `plan new` emit template placeholder, không user stories | Populate từ prompt + facts + routing: user stories + **falsifiable acceptance tests** + scope + steps |
| A-1/A-4/A-5/A-9 | `implement`/`memory consolidate`/`policy optimize`/`tiers` documented không tồn tại | Alias sang lệnh thật: `implement`/`tiers`→spawn spec; `memory consolidate`→`knowledge distill`; `policy optimize`→Q-table coverage |
| W-14 | `git ensure --force-branch` flag bị ignore | `gitEnsure` nhận `forceBranch`; dirty main + `--force-branch` → thật sự checkout branch |
| W-11 | Lane-block hook dead vì input không có model field | Docs honesty: SKILL.md + references/context.md ghi rõ lane-block thực tế không enforce (brief chịu trách nhiệm); W-12 spawn-contract docs đồng bộ subagent_type |

## P2 — MINOR (6/6 code + 2 auditor-sai-claim)

| id | Weakness | Fix |
|---|---|---|
| W-7 | `drive start --flow X` sai | `drive start` chấp nhận cả flag `--flow` lẫn positional |
| W-8 | `trajectory show --flow` đọc flag sai | `trajectory show` parse `--flow` + positional |
| D-1 | Lane count drift (SKILL.md 13 vs runtime 26) | SKILL.md: "canonical lanes — runtime superset lớn hơn; BUILD là catch-all" |
| F-1/F-2 | RL honesty: Thompson Sampling claim sai | SKILL.md: bandit chạy mean (thompsonSample/banditDataGate là dead code), ablation=5 stub, grpo=reward recorder |
| B-7 | Auditor nói `pack` ghost (sai) | Không fix — `pack` thật sự hoạt động (cần `validate --file`) |
| W-12 | Spawn contract drift (subagent_type không cần model) | SKILL.md + spawn-contract.md: "model: HOẶC subagent_type" |

---

## Regression check
- 110 → 119 tests (thêm 9 test v9.5: W-1, W-2, W-3, W-9, W-10, W-7/W-8, ghost-aliases, git-force-branch, router-vi). Zero test bị xoá (test cũ dùng prose evidence được migrate sang `--pass true` + assert unverified cap — phản ánh đúng contract mới).
- doctor A · harness 3/3 · syntax OK (maestro.mjs, maestro.test.mjs).
- Drive flow end-to-end vẫn advance đúng (start BUGFIX → done --pass true → 1/5 done → currentNode DEBUG).

## Phần KHÔNG fix (quyết định thiết kế / cần session riêng)
- **S-1**: bootstrap/sourcemap ghi skill-root `.omc/` (nhiều project trỏ chung skill → state trộn) — cần quyết định `MAESTRO_STATE_DIR` per-project; không đổi mặc định vì phá backward-compat.
- **C-1/C-2**: token budget cho review-commander prompt + spawn-hint dài — MINOR, nằm ở prompt-level.
- **`typecheck` no-op của repo** (`uni-guide-ai` root tsconfig `files: []`) — ngoài phạm vi skill, đề xuất follow-up cho repo.
