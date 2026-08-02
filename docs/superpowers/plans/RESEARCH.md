# RESEARCH.md — Tri thức tổng hợp cho Maestro v8 Upgrade

> Nguồn: **Spec Kit** (superpowers local), **mattpocock/skills** (research/mattpocock-skills/), **ai-agent-book** (research/ai-agent-book/, ch7 + ch10), web research 2025-2026. Mọi claim trích dẫn file nguồn để re-read sau.

---

## 1. Nodes PLAN — spec-kit / mattpocock parity

### 1.1 Spec Kit writing-plans (superpowers-writing-plans/SKILL.md)
- **Task right-sizing**: "A task is the smallest unit that carries its own test cycle and is worth a fresh reviewer's gate. Fold setup/config/scaffold/docs into the task whose deliverable needs them; split only where a reviewer could meaningfully reject one task while approving its neighbor."
- **Bite-sized steps** (2-5 min mỗi bước): "Write the failing test → Run it to make sure it fails → Implement minimal code → Run tests → Commit". Mỗi step là 1 hành động, có lệnh chính xác + output mong đợi.
- **Plan header bắt buộc**: `# [Feature] Implementation Plan` + `> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development...` + **Goal / Architecture / Tech Stack / Global Constraints**.
- **Global Constraints**: "one line each, with exact values copied verbatim from the spec. Every task's requirements implicitly include this section." — đây là attention lens cho reviewer.
- **No placeholders**: cấm "TBD", "add appropriate error handling", "write tests for the above" (không kèm code), "Similar to Task N" (lặp code), tham chiếu hàm không định nghĩa.
- **Interfaces block**: mỗi task khai `Consumes` (signature chính xác từ task trước) + `Produces` (tên hàm, tham số, kiểu trả về) — implementer chỉ thấy task của mình.
- **Self-review checklist** sau khi viết plan: spec coverage / placeholder scan / type consistency (hàm tên Task3 khác Task7 là bug).

### 1.2 mattpocock skill format (CLAUDE.md + code-review/SKILL.md)
- Skill file **nhỏ, composable, mỗi skill 1 hành vi**. Frontmatter: `name` + `description` dài cụ thể (nêu điều kiện kích hoạt + bỏ qua). Model-invoked vs user-invoked (`disable-model-invocation`).
- **Two-axis code review** (code-review/SKILL.md): Standards (repo coding standards + **Fowler smell baseline** — Mysterious Name, Duplicated Code, Feature Envy, Data Clumps, Primitive Obsession, Repeated Switches, Shotgun Surgery, Divergent Change, Speculative Generality, Message Chains, Middle Man, Refused Bequest) vs Spec (issue/PRD). **Hai sub-agent parallel, mỗi cái context riêng**, rồi aggregate.
- Smell là judgement call (label heuristic, không hard violation); repo standard thắng baseline; skip gì tooling đã enforce.
- **Pin fixed point** trước khi review: `git diff <fixed>...HEAD` (three-dot, merge-base), xác nhận ref resolve + diff non-empty TRƯỚC khi spawn 2 sub-agent.

### 1.3 Bài học cho maestro
- Maestro PLAN_GATE hiện thiếu: **Global Constraints block** bắt buộc (exact values), **Interfaces (Consumes/Produces)**, **bite-sized 2-5 phút**, **falsification test trong plan** (đã có concept nhưng không đủ).
- Maestro CODE_REVIEW nên nâng thành **two-axis** (Standards+smell baseline / Spec) + chạy parallel sub-agent thay vì inline chấm sơ sài.

---

## 2. Nodes IMPLEMENT — ít bước nhất, reflection đưa tri thức vào task

### 2.1 Spec Kit subagent-driven-development
- **Fresh subagent per task** (context cô lập, không thừa kế session). "Never inherit your session's context — you construct exactly what they need."
- **File handoff, không paste text**: task-brief → file; report → file; review-package (diff) → file. Dispatch prompt CHỈ chứa: (1) 1 dòng task nằm ở đâu, (2) brief path "read this first", (3) interfaces từ task trước, (4) resolution của ambiguity, (5) report path + contract. **Không paste lịch sử task trước** (vd thực tế 42k chars 99% là history).
- **Model selection**: "Turn count beats token price. Cheapest models take 2-3× turns → cost more overall. Use mid-tier floor for reviewers and implementers working from prose. When plan text contains COMPLETE code, implementation = transcription + testing → cheapest tier." → **plan càng chứa code đầy đủ, implementer càng rẻ và ít bước.**
- **4 status**: DONE / DONE_WITH_CONCERNS / NEEDS_CONTEXT / BLOCKED. BLOCKED handling: context → re-dispatch; cần reasoning → model mạnh hơn; task quá lớn → bẻ nhỏ; **plan sai → escalate human. Không force retry cùng model khi không đổi gì.**
- **Durable progress**: ledger file `.superpowers/sdd/progress.md` — sau compaction, tin ledger + `git log`, không tin trí nhớ. "Controllers that lost their place re-dispatched entire completed task sequences — the single most expensive failure."
- **Never start implementation on main/master without explicit user consent.**

### 2.2 ai-agent-book ch10 — step budget + manager pattern
- **Step budget không đảm bảo kết quả tốt hơn**: 2025 Google "Budget-Aware Tool-Use" — agent không có budget-awareness dù 300 steps vẫn plateau shallow. Cần cơ chế thích ứng chiến lược theo budget còn lại: **explore rộng lúc đầu, thu hẹp sau** (BAVT).
- **Manager nên dynamic allocate step budget theo độ phức tạp task**: task đơn giản → ít steps; task phức tạp → nhiều steps. Hướng dẫn sub-agent dùng budget: **plan → implement → test → improve**, không lao thẳng.
- **Trajectory = toàn bộ state của agent** (static prefix + trajectory). Persist trajectory real-time = checkpoint liên tục (như WAL của DB): crash → reload trajectory → resume. → **maestro cần persist flow state như WAL**, đã có `.omc/maestro/drive/` nhưng cần trajectory log (Task 7 plan hiện tại làm đúng hướng).
- **Planner là bottleneck của cả hệ**: "the strongest model and the most carefully crafted prompts should go to the Agent that plans." → ARCHITECT_PLAN phải là lane chất lượng nhất.

### 2.3 Reflection đưa tri thức vào IMPLEMENT (user hỏi trọng tâm)
- Không chỉ "inject lesson vào brief" — cần: **skill library** (Voyager: code validated được lưu → tái dùng) + **process memory compile thành program** (PreAct: chương trình tham số hóa, replay không cần LLM từng bước).
- **TDD Iron Law** (superpowers-test-driven-development): "NO PRODUCTION CODE WITHOUT A FAILING TEST FIRST. Write code before the test? Delete it. Start over." → implementer có template/test trước thì ít bước + đúng.
- **"When plan text contains complete code, implementation is transcription + testing: cheapest tier."** → **maestro IMPLEMENT brief phải chứa toàn bộ code cần viết** khi có thể (từ plan), để haiku chỉ transcribe + test.

---

## 3. Nodes TEST/VERIFY — chống subagent "che dấu nhau" + test sơ sài

### 3.1 superpowers-verification-before-completion (Iron Law)
- **"NO COMPLETION CLAIMS WITHOUT FRESH VERIFICATION EVIDENCE. If you haven't run the verification command in this message, you cannot claim it passes."**
- **Gate function**: IDENTIFY command → RUN full fresh command → READ full output + exit code → VERIFY confirms claim → ONLY THEN claim. "Skip any step = lying, not verifying."
- **Bảng không đủ**: "Agent reports success" → KHÔNG đủ, cần "Check VCS diff, verify changes". "Test passes once" → cần red-green cycle. "Linter passing" ≠ build. "Code changed, assumed fixed" → phải chạy lại test gốc.
- **Red flags dừng**: "should", "probably", "seems to", nói "Great/Done!" trước verify, tin agent success report, partial verification.
- **Regression test (Red-Green bắt buộc)**: Write → Run (pass) → **Revert fix → Run (MUST FAIL)** → Restore → Run (pass). Nếu không xem được fail thì test không kiểm tra đúng thứ.
- **Agent delegation**: "Agent reports success → Check VCS diff → Verify changes → Report actual state. Don't trust agent report."

### 3.2 ai-agent-book ch7 — Process Reward vs Outcome Reward
- **Outcome reward** (pass/fail cuối) không phát hiện lỗi quy trình (đi đường tắt vẫn "pass"). **Process reward** thưởng theo từng bước đúng.
- **"Reward the outcome, constrain the process"** (RLVP) — kết hợp: chấm outcome + ràng buộc process (không được fake test, không được bỏ verify).

### 3.3 Spec Kit requesting/receiving-code-review
- Reviewer được cho **diff dạng file** (review-package BASE HEAD, three-dot merge-base), KHÔNG paste vào prompt.
- **Không pre-judge cho reviewer**: cấm "do not flag X", "treat as Minor at most", "the plan chose". Reviewer tự nêu finding, người điều phối adjudicate.
- **⚠️ "Cannot verify from diff"**: reviewer báo item không verify được từ diff → commander (người giữ plan + cross-task context) phải tự resolve trước khi đóng task.
- Final whole-branch review = 1 sub-agent, nhận cả findings list Minor đã record — **1 fixer cho toàn bộ findings, không 1 fixer/finding** (vd thực tế final-review fix wave tốn hơn tất cả task gộp lại).

### 3.4 Bài học cho maestro
- VERIFY_BATCH_GATE hiện inline chấm sơ sài → nâng thành: **double-verification**: (a) process check (red-green bắt buộc, iron law), (b) independent adversarial reviewer (sub-agent riêng, adversarial: cố bẻ test / cố tìm bug).
- **Chống "test sơ sài 100% pass"**: RED-GREEN bắt buộc (test phải fail khi revert) + process-reward gate (giám sát hành vi sub-agent, không chỉ kết quả).

---

## 4. Nodes GIT — branch rules + cấm AI author

### 4.1 Từ Spec Kit
- "**Never start implementation on main/master branch without explicit user consent.**" → bắt buộc branch/worktree.
- subagent-driven-development Integration: **superpowers:using-git-worktrees** (isolated workspace).

### 4.2 Từ ai-agent-book ch10 — worktree isolation
- **Working-copy isolation là chuẩn công nghiệp**: "Each Agent receives an independent Git branch or worktree and modifies its own copy. Conflicts deferred to final merge." — "isolation over compression."
- **Optimistic locking** chống write-conflict cùng file; **cross-file semantic conflict** (vd số ảnh tham chiếu nhiều nơi) cần tránh parallel modify file phụ thuộc + **global consistency check sau writes**.
- **Không để sub-agent tạo file tùy tiện** (namespace pollution) → giới hạn scope per sub-agent (maestro PreToolUse path rules đã làm đúng hướng).

### 4.3 Commit / AI author (user yêu cầu cấm tuyệt đối)
- Cấm `Co-Authored-By: Claude` / `Generated with Claude/OpenAI` trong commit message. Người dùng muốn commit sạch, chỉ tên dev thật + team.
- **Flow git tối ưu theo team**: khảo sát repo trước (`git log --oneline -20`, `git branch -a`, đọc CONTRIBUTING/AGENTS.md) → tìm convention branch (feat/, fix/, hotfix/...), convention commit (conventional commits? squash?), rồi tuân thủ. Nếu chưa có → mặc định: `git checkout -b feat/<slug>`, atomic commit, giữ main sạch.
- **Maestro thiếu node này hoàn toàn** — plan cần thêm **GIT_ENSURE gate** ở đầu flow: kiểm tra branch hiện tại, tạo branch nếu trên main, ghi commit convention vào brief.

---

## 5. Harness / Loop / Graph — cập nhật web research

### 5.1 Harness
- Golden suite là chuẩn đo agentic coding (SWE-bench-style). Đo completion rate, cost, latency, false-confidence. **Regression gates** (drop >5pp / cost >30% / p95 >50% / false-conf >2pp / safety >0) block release.
- **Trajectory eval**: chấm từng bước quy trình, không chỉ outcome (Process Reward).

### 5.2 Loop
- Loop ceiling + escalation (maestro có PLAN_GATE_MAX_ROUNDS/VERIFY_BATCH_GATE_MAX_ROUNDS — đúng).
- **Budget-aware loop** (BAVT): thu hẹp chiến lược khi hết budget — maestro nên thêm bước check "còn N vòng → hẹp hơn".
- Trajectory WAL để resume sau compaction/crash.

### 5.3 Graph
- Code graph (nodes=files/symbols, edges=import/call/ref) giúp DISCOVERY/impact-analysis. gitnexus MCP (query/context/impact/cypher) + graphify (knowledge graph + GraphRAG) là 2 công cụ user đã có.
- **Graph Engineering** (ch10): node = agent/program/human-decision; edge = task dependency, conditional routing, failure path; structured state flows → maestro nên mô hình lane flow như graph (đã có drive state machine — tăng cường edge/dependency).

---

## 6. 15 cải tiến ưu tiên (từ research, kèm effort)

| # | Cải tiến | Nguồn | Effort |
|---|----------|-------|--------|
| 1 | **LESSON → CONSTRAINT compiled + PreToolUse enforce** | ch8 "experience → rule" + iron-law | M |
| 2 | **Verified gate trước khi lesson formalize** (evidence bắt buộc) | ch8 "reflection is not evidence" | S |
| 3 | **Red-Green bắt buộc trong WRITE_TESTS/VERIFY** (revert→fail→restore) | Spec Kit TDD/verification | M |
| 4 | **Adversarial reviewer độc lập** (sub-agent riêng cố bẻ test) | ch7 process-reward + Spec Kit | M |
| 5 | **GIT_ENSURE gate đầu flow**: branch check + branch tạo + commit convention | Spec Kit red-flag + user | S |
| 6 | **Cấm AI author trong commit** (validate trong PreToolUse/PreCommit) | user | S |
| 7 | **Global Constraints block + Interfaces (Consumes/Produces) trong plan** | Spec Kit writing-plans | M |
| 8 | **Two-axis review** (Standards+smell / Spec) parallel | mattpocock | M |
| 9 | **Plan chứa code đầy đủ → implementer rẻ + ít bước** | Spec Kit model-selection | M |
| 10 | **Step budget động theo độ phức tạp task** | ch10 BAVT | M |
| 11 | **Trajectory WAL + resume sau compaction** (ledger file) | ch10 + Spec Kit | M |
| 12 | **Curator: decay/dedup/scope/activation-rate** | ch8 Hermes + user | M |
| 13 | **Harness thật: golden + run/trend/compare/baseline** | web research + user | L |
| 14 | **Code graph: gitnexus/graphify/scan provider** | user feedback + ch10 | M |
| 15 | **PLAN_GATE falsification test** (test phải fail nếu plan sai) | ch8 + Spec Kit | M |
