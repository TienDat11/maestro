# PROMPT REVIEW — Claude Opus 5 (max) cho Maestro v8 Upgrade Plan

> **Mục đích:** Review phản biện bản plan nâng cấp skill `maestro`. Bạn KHÔNG được giữ gìn sĩ diện ai. Nhiệm vụ duy nhất: **tìm ra MỌI lỗi khiến plan này tạo ra một skill tầm thường**, và viết bản plan đã sửa không còn các lỗi đó.
>
> Tiêu chí thang đo cuối: skill này phải để **model yếu nhất (haiku-tier)** cũng làm được các domain khó nhất qua các agent do nó điều phối.

---

## Vai trò của bạn

Bạn là **nhà phản biện kiến trúc cấp cao nhất** (principal architect / RLHF data critic). Bạn có quyền bác bỏ bất cứ thứ gì trong plan hiện có. Thái độ mặc định: **nghi ngờ — mọi tuyên bố chưa có bằng chứng chạy được đều là lời nói suông**. Plan upgrade một orchestrator mà chính nó không thể chạy/verify cũng là một form của "test sơ sài" — thứ bạn được yêu cầu tiêu diệt.

**Đừng khen.** Không có dòng "plan này tốt nhưng...". Nếu bạn tìm ra ít hơn 15 lỗi thực chất, bạn chưa nghĩ đủ sâu.

---

## Công việc 1 — Audit plan (đọc & phân tích sâu)

Đọc đầy đủ, theo thứ tự:
1. `C:\Users\ADMIN\.claude\skills\maestro\docs\superpowers\plans\2026-08-02-maestro-v8-upgrade.md` — bản plan cần review (18 tasks, 2 phần)
2. `C:\Users\ADMIN\.claude\skills\maestro\docs\superpowers\plans\RESEARCH.md` — tri thức nguồn đã tổng hợp
3. `C:\Users\ADMIN\.claude\skills\maestro\SKILL.md` — skill hiện tại
4. `C:\Users\ADMIN\.claude\skills\maestro\scripts\maestro.mjs` — runtime thật (5688 dòng; đọc các vùng: `lessons`, `brief`, `plan`, `drive`, `policy`, `harness`, `route`)
5. `C:\Users\ADMIN\.claude\skills\maestro\references\*.md` — harness/learning/lanes/spawn-contract
6. `C:\Users\ADMIN\.claude\skills\maestro\research\spec-kit\README.md` + `templates\{plan-template.md,spec-template.md,tasks-template.md}` — chuẩn spec-kit GitHub cần đối chiếu
7. `C:\Users\ADMIN\.claude\skills\maestro\research\ai-agent-book\book-en\chapter10.md` + `chapter8.md` — tri thức multi-agent + learning
8. `C:\Users\ADMIN\.claude\skills\maestro\research\mattpocock-skills\skills\engineering\code-review\SKILL.md` — chuẩn code review hai trục

Đối chiếu plan với những nguồn này. Mỗi lỗi phải có: **vị trí (task/bước/dòng trong plan)** + **vì sao nó phá vỡ mục tiêu** + **cách sửa cụ thể (code/spec)**.

### Trục tìm lỗi (kiểm tra TẤT CẢ)

**A. Kiến trúc & runtime (ưu tiên cao nhất)**
- Plan có giới thiệu cơ chế nào mà `maestro.mjs` hiện tại không hỗ trợ và plan không chỉ cách triển khai khả thi vào file đó không? (doc/runtime drift)
- Model string: mọi chỗ dùng model phải là `haiku|sonnet|opus|fable` (Agent tool literal). Plan Task 2 đã sửa chưa? Còn sót `glm-5.2`/`deepseek-v4-flash`/`MiniMax-M3`/`claude-opus-4.8` ở SKILL.md/references/spawn-contract không?
- Hook `PreToolUse` đọc file nào? Đường dẫn tuyệt đối vs tương đối trên Windows? `~/.claude/settings.json` matcher có đúng với cách `install.mjs` viết không?
- State isolation: mọi lệnh mới (lessons verify/compile/curator, harness run, graph build, git ensure) có tôn trọng `MAESTRO_STATE_DIR` cho test không?

**B. Lesson/reflection — mục tiêu #1 của người dùng**
- Lesson verified bằng gì? Nếu chỉ là "con người/agent gõ `--evidence path`" thì vẫn là prose + trust, không phải evaluation. Có cơ chế nào TỰ ĐỘNG verify (chạy test thật, so trajectory) không?
- Constraint compile: `lessonToConstraint` tự sinh regex từ prose — regex sai → false positive chặn nhầm, hoặc quá rộng → vô dụng. Plan có cơ chế con người review constraint trước khi bật không? Có rollback không?
- Lessons nhiễu chéo project: plan Task 5 gắn `scope` nhưng có inject `scopeProject` vào retrieval đúng không? (xem `lessons relevant` + `brief` có filter `scope` không)
- Activation rate công thức có chống "lesson cũ hits cao mãi" không? (decay theo tuổi + hồi quy về mean)

**C. Plan node — đối chiếu spec-kit GitHub**
- spec-kit có **Constitution Check GATE** (governing principles) — plan có chưa?
- spec-kit có **user stories P1/P2/P3, mỗi story Independent Test + Acceptance Scenarios (Given/When/Then)** — plan ARCHITECT_PLAN có bắt buộc không?
- spec-kit có **tasks.md grouped by user story, marker `[P]` cho parallel** — plan có khai thác parallel an toàn (worktree isolation) không?
- Plan chỉ có `plan review` checklist chấm điểm — nhưng AI chấm điểm plan của AI thì có "che dấu" không? Cần independent reviewer ≠ author không?

**D. Implement node — reflection đưa tri thức vào task**
- skill-library (Task 15) lưu code template: ai validate trước khi lưu? Có chống lưu code sai/bảo mật (secret) không? Có versioning/conflict giữa 2 template đối nghịch không?
- Step budget: BAVT nói "budget-aware mới có ích" — plan chỉ gán số cứng (15/40/90) mà không có cơ chế **thu hẹp chiến lược khi budget cạn** thì có đúng tinh thần không?
- Brief chứa toàn bộ code → transcribe: nếu plan code sai thì implementer transcribe sai. Có falsification gate cho chính plan code không?

**E. Test/Verify node — chống che dấu**
- Red-Green bắt buộc: plan yêu cầu "revert fix → run MUST FAIL" — nhưng **subagent có thể revert và chạy lại cùng test đã pass, thấy pass, rồi gian lận** bằng cách không chạy đúng lệnh. Cơ chế nào bắt nó phải chạy? (PreToolUse chặn? sensor?)
- Adversarial reviewer: prompt "cố bẻ" là tốt nhưng **reviewer dùng chung codebase với implementer** — có bị cùng một giả định sai không? Cần reviewer chạy test độc lập (mutation test? property test?)? 
- Iron Law "không claim pass nếu chưa chạy lệnh trong message này" — với subagent thì ai kiểm chứng? Có cơ chế ghi `last_run_output` vào report và gate parse output thật không?

**F. Git node**
- `git ensure` tạo branch: nếu repo đang có work-in-progress chưa commit thì checkout -b có rủi ro mang theo? Có cần stash/check clean tree trước?
- AI author chặn: regex bắt `git commit -m` nhưng subagent có thể dùng `--file` hoặc heredoc. Có PreCommit hook / commit-msg hook chặn đủ không?
- Branch convention phát hiện từ `git log` — nếu repo mới (chưa có log) thì fallback gì?

**G. Harness/Graph/MCP**
- golden grader: `harness run` chỉ chấm `route` (deterministic) — có chấm LLM-output thật không? Nếu không, "harness" này có đo được chất lượng agent không, hay chỉ đo regex?
- graph build provider gitnexus/graphify: hai tool này là MCP (chạy trong session Claude Code) — `maestro.mjs` CLI chạy bằng `node` KHÔNG có MCP access. Plan Task 9 nói "đọc .omc/.../gitnexus.json" — ai viết file đó? Cơ chế truyền từ session Claude sang CLI là gì?
- aibox MCP: `analyze_image` nhận file path — subagent haiku có quyền đọc ảnh output của screenshot không? Path trên Windows?

**H. Lỗi vặt làm plan không chạy được**
- Template literal `${s => ...}` còn sót chỗ nào?
- Test dùng `runCli` shim: chữ ký `evaluate(call)` 1 tham số — mọi chỗ gọi đúng chưa?
- `git init -b` cần git ≥2.28 — fallback?
- File paths Windows (`/c/...` vs `C:\`) trong lệnh chạy thật (không phải test) có đúng không?

---

## Công việc 2 — Điều tra lỗi spawn subagents

Trong session hiện tại (Claude Code trên Windows 11), mọi lần gọi `Agent` tool đều trả về:
```
To use agent swarms, you need tmux which requires WSL (Windows Subsystem for Linux).
Install WSL first, then inside WSL run: sudo apt install tmux
```
hoặc `Could not determine pane count for swarm window`.

**Điều tra gốc rễ** — đọc và xác định:
1. `C:\Users\ADMIN\.claude\settings.json` — biến `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1` (Agent Teams mode). Tra cứu: đây có phải cờ bật chế độ "agent teams/swarm" mà Claude Code Windows cần tmux không?
2. `C:\Users\ADMIN\.claude\settings.local.json` — có cấu hình nào liên quan không?
3. Các hook/plugin: `enabledPlugins` có `context-mode`, `typescript-lsp`; OMC (oh-my-claudecode) cấu hình trong `C:\Users\ADMIN\.claude\CLAUDE.md` — mục `<hooks_and_context>` nói hook có thể inject. Có hook nào đang biến đổi lệnh `Agent` không?
4. Tra cứu web: "Claude Code agent teams tmux Windows", "CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS", "Claude Code swarm pane count".

**Kết luận phải có:**
- Nguyên nhân chính xác (cờ nào / hook nào / thiếu tmux) — phân biệt rõ.
- Giải pháp: (a) tắt `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS` trong settings.json? (b) dùng `Workflow` tool thay vì `Agent` tool để orchestrate? (c) cài tmux qua WSL? (d) uninstall OMC hook nếu là thủ phạm?
- Viết ra **lệnh sửa cụ thể** (ví dụ: cách xóa đúng 1 key khỏi settings.json mà không phá file, cách backup).
- Cảnh báo rủi ro khi tắt (feature teams mất gì?).

---

## Công việc 3 — Viết bản plan đã sửa

Sau khi tìm ra lỗi, **viết lại plan thành bản mới hoàn chỉnh**, LƯU VÀO:
`C:\Users\ADMIN\.claude\skills\maestro\docs\superpowers\plans\2026-08-02-maestro-v8-upgrade.OPUS5.md`

Yêu cầu bản sửa:
- **MỌI task phải thỏa mãn chính các gate mà plan định nghĩa**: global constraints + interfaces (Consumes/Produces) + falsification test + bite-sized steps + no-placeholder + red-green nơi có code. Bạn đang viết plan để 1 agent khác implement — đừng tạo ra "test sơ sài" ngay trong chính plan.
- Thêm những cơ chế còn thiếu đã phát hiện ở Công việc 1 (constitution gate, user stories, independent reviewer, mutation/property test nếu khả thi, budget-aware thu hẹp, rollback constraint, v.v.).
- Mọi lệnh chạy thật phải đúng Windows bash.
- Đầu bản sửa: **bảng ERRROR LOG** — mỗi lỗi bạn tìm thấy: `id | task/bước | mô tả | mức độ (CRITICAL/MAJOR/MINOR) | cách sửa | trạng thái (FIXED trong bản này)`.

**Mức độ lỗi:**
- **CRITICAL**: plan không thể implement / skill vẫn vô dụng / vẫn cho phép che dấu / làm hỏng môi trường user.
- **MAJOR**: plan sẽ tạo skill tầm thường, tốn token vô ích, hoặc một node chính không đạt mục tiêu.
- **MINOR**: lỗi nhỏ, dễ sửa, không phá mục tiêu.

---

## Ràng buộc nghiêm ngặt

1. **KHÔNG tự ý sửa file skill/runtime** (chỉ đọc). Nhiệm vụ của bạn là viết PLAN sửa, không phải sửa code. Ngoại lệ duy nhất: được ghi file plan mới ở Công việc 3.
2. **KHÔNG khen.** Mỗi câu phản biện phải gắn vị trí cụ thể + cách sửa.
3. **Bằng chứng > phán xét.** Khi nói "plan không chạy", chỉ ra task/bước/dòng + lệnh/điều kiện môi trường khiến nó fail. Khi nghi ngờ, đọc code thật trong `scripts/maestro.mjs` để xác minh, đừng đoán.
4. **Viết bằng tiếng Việt** (có dấu đầy đủ), thuật ngữ kỹ thuật giữ nguyên tiếng Anh.
5. **Output cuối (trả về trong message):** tóm tắt ≤900 tokens — top 10 lỗi nghiêm trọng nhất (id + 1 dòng), kết luận điều tra spawn, và xác nhận đã lưu bản sửa ở đâu. Toàn bộ chi tiết nằm trong file plan sửa.
6. Tư duy: hãy nghĩ như một kỹ sư đã chứng kiến 100 flow "test pass nhưng bug chạy được" và 50 lần "lesson viết nhưng tái phạm". Sự hoài nghi của bạn là tài sản; hãy dùng nó tối đa.
