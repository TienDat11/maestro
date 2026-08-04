# Maestro v5.1 — ECC-Driven Orchestration Commander

> Harness toàn cục, tái sử dụng được, bọc mọi skill **ECC (affaan-m/ECC)** thành một hệ thống **guides + sensors** mạch lạc. Mục tiêu: kết quả chất lượng cao nhất với **ít token Opus MAIN nhất**, bằng cách giữ **Opus làm commander trong MAIN session** và đẩy **toàn bộ execution xuống Sonnet + Haiku subagents** (verbose output ở lại subagent context).

Maestro là một **skill cho Claude Code (CLI)** kèm một CLI Node zero-dependency (`maestro.mjs`) lo phần routing, sensors, state, memory và self-eval một cách deterministic — để commander không "đoán mò" lane hay test command.

---

## 1. Cài đặt

### Yêu cầu
- [Claude Code CLI](https://docs.claude.com/claude-code) đã cài và đăng nhập.
- Node.js ≥ 18 (CLI dùng ESM, zero-dependency).
- `git` để clone.

### Cách cài (chọn 1 trong 2)

Skill phải nằm trong thư mục skills của Claude Code: `~/.claude/skills/` (macOS/Linux) hoặc `C:\Users\<You>\.claude\skills\` (Windows). `CLAUDE_CONFIG_DIR` nếu được set sẽ override `~/.claude`.

**A. Clone trực tiếp vào skills (đơn giản nhất)**

```bash
# macOS / Linux
git clone https://github.com/TienDat11/maestro.git ~/.claude/skills/maestro
```

```powershell
# Windows (PowerShell)
git clone https://github.com/TienDat11/maestro.git "$env:USERPROFILE\.claude\skills\maestro"
```

**B. Clone ra nơi khác rồi symlink** (tiện cho việc `git pull` cập nhật)

```bash
git clone https://github.com/TienDat11/maestro.git ~/dev/maestro
ln -s ~/dev/maestro ~/.claude/skills/maestro
```

### Xác nhận đã cài đúng

```bash
node ~/.claude/skills/maestro/scripts/maestro.mjs route "thêm dark mode toggle"
```
Thấy JSON trả về `lane`, `complexity`, `opusBudget`, `suggestedFlow` là OK.

Trong Claude Code, gõ `/maestro` — nếu skill hiện ra trong danh sách là đã nhận diện thành công.

---

## What's new in v5.1

- **Opus-main + subagent-isolation.** Opus runs in MAIN session, spawns Sonnet/Haiku subagents. Opus main context stays lean; subagent verbose work stays in subagent context.
- **Two Opus gates per flow.** PLAN_GATE (after ARCHITECT_PLAN) and VERIFY_BATCH_GATE (after CODE_REVIEW + sensors). 60% token reduction vs v5.0.
- **Sonnet = code owner.** Sonnet writes IMPLEMENT/FIX and runs CODE_REVIEW (not verifier-only).
- **Subagent output contract.** Hard 500-token cap + structured pack (STATUS / LANE / ARTIFACTS / EVIDENCE / NEXT). Longer output writes to `.omc/maestro/context/{lane}-{flowId}-{ts}.md`.
- **Skill provider swap.** Provider references moved to ECC equivalents (affaan-m/ECC v9.8) — the result of a benchmark comparing the legacy `ralplan` workflow vs the `writing-plans` skill. Lanes now load ECC skills/commands: `ecc:blueprint` (plans), `ecc:council` (brainstorm), `/skill-create` `/evolve` `/learn`; the full mapping lives in the `ecc-guide` skill.

## What's new in v4.3

- **Cost discipline hardening** — `hooks/PreToolUse.mjs` matcher chuẩn hóa model=opus\*, Bash whitelist mở rộng (cd,pwd,head,tail,wc,stat), `hooks/overrides.mjs` override allowlist siết chặt, chỉ cho node maestro.mjs. Backtick và backslash continuation bị chặn.
- **Skill tooling** — `maestro skill check/install/fallbacks`, `maestro doctor [--fix]`, `maestro workflow run`.
- **Self-learning** — DEBUG→FIX handoff contract chuẩn, auto-lesson từ sensors FAIL, audit --grade A/B/C.
- **UX improvements** — `sensors --json`, `sensors --detect-only`, drive status nextAction cụ thể, SessionStart.mjs in nextAction, Story verifyCommand mở rộng (bun/deno/swift/mix/dotnet test).

## 1.1 Quick start (v4.3)

```bash
# 1. Install the cost-disciplining hook (one-time per machine)
node ~/.claude/skills/maestro/scripts/maestro.mjs hook install
node ~/.claude/skills/maestro/scripts/maestro.mjs hook status

# 2. Per project: scaffold .claude/ so the project is bound to the harness
cd /path/to/your-project
node ~/.claude/skills/maestro/scripts/maestro.mjs init --yes

# 3. Run as usual
node ~/.claude/skills/maestro/scripts/maestro.mjs route "add dark mode toggle"
node ~/.claude/skills/maestro/scripts/maestro.mjs thinking for-lane PLAN
```

---

## 2. What's not installed (and what to do)

Trước khi dùng Maestro, kiểm tra các thành phần sau — nếu thiếu, chạy lệnh tương ứng:

| Thành phần | Kiểm tra | Cài đặt |
|-----------|----------|---------|
| ECC skills (affaan-m/ECC v9.8) | `ls ~/.claude/skills` | `ecc-guide` skill để dùng; `/skill-create`, `/evolve`, `/learn` commands |
| Thinking frameworks | `ls ~/.claude/skills/thinking-*` (40 frameworks) | `node scripts/fetch-thinking-frameworks.mjs` |
| Hook | `node scripts/maestro.mjs hook status` | `node scripts/maestro.mjs hook install` |
| Init | `ls .claude/` trong project | `node scripts/maestro.mjs init --yes` |

## 3. Mental model (đọc 30 giây)

- **Opus chạy trong MAIN session** — không phải subagent. Opus đọc request, route, dispatch worker (Sonnet/Haiku) bằng `maestro.mjs brief`, rồi đợi structured pack trả về (≤ 500 tokens).
- **Hệ quả 1: minimize Opus MAIN context** — verbose output (full diffs, sensor tails, scan results) ở lại trong subagent context. Opus main chỉ thấy final pack + decision. Subagent output > 500 tokens → ghi file `.omc/maestro/context/...`.
- **Hệ quả 2: 2 Opus gates / flow** — PLAN_GATE (sau ARCHITECT_PLAN) + VERIFY_BATCH_GATE (sau CODE_REVIEW + sensors). Mọi thứ khác là Sonnet/Haiku worker.
- **Quy tắc vàng:** Opus không bao giờ tự viết code, chạy test, hay làm việc cơ học. Opus chỉ: route → dispatch → đọc final pack của worker → gate → quyết định accept/reject/bounce.

---

## 4. CLI cheat-sheet

```
node maestro.mjs route "<request>"        # -> lane, complexity, opusBudget, suggestedFlow (JSON)
node maestro.mjs flow <name|list>          # playbook nhiều node + ngân sách request Opus
node maestro.mjs node <NAME|list>          # prompt template tốt nhất cho 1 node
node maestro.mjs brief --lane L --task "..." --files "..." --accept "..."   # contract chống bịa cho worker
node maestro.mjs lessons relevant <LANE>   # lấy bài học lỗi quá khứ TRƯỚC khi dispatch
node maestro.mjs lessons add --lane L --rule "..." --why "..."              # ghi nhớ 1 lỗi để không lặp lại
node maestro.mjs sensors --run             # chạy gate build/test/lint; PASS/FAIL + log tail
node maestro.mjs eval record --lane L --outcome pass|fail|blocked --retries N --gate pass|fail --sig "..."
node maestro.mjs eval report               # tỉ lệ fail/lane, retries-to-green, lỗi lặp, gợi ý tune
node maestro.mjs story add --id US-1 --lane normal --accept "..." --verify "<shell cmd>" --predicted "..."
node maestro.mjs story verify US-1         # chạy gate nghiệm thu của story (pass/fail)
node maestro.mjs story close US-1 --actual "..."
node maestro.mjs audit                     # điểm entropy/drift (0-100) trên story state
node maestro.mjs drive start FEATURE       # runner có checkpoint, sống sót qua crash/quota
node maestro.mjs drive status              # in lại run-card (alias: resume)
node maestro.mjs drive done --evidence "..."
node maestro.mjs state set activeLane '"BUILD"'
```

**Nhịp bắt buộc cho task không tầm thường:**
1. `route` ở đầu.
2. `lessons relevant <LANE>` + `brief` để dựng dispatch cho worker.
3. `sensors --run` trước khi tin bất kỳ claim build/QA nào.
4. `eval record` sau mỗi lượt lane để harness tự học.

---

## 5. Flows (playbook nhiều node)

`maestro route` chọn flow qua `suggestedFlow`; `maestro flow <NAME>` in các node. Mỗi flow khai báo **ngân sách request Opus** = số node `tier: opus`.

| Flow | Khi nào | Opus reqs |
|------|---------|-----------|
| **FEATURE** | feature mới / thay đổi không tầm thường | 3 |
| **BUGFIX** | bug có triệu chứng rõ | 1 |
| **REFACTOR** | tái cấu trúc, hành vi giữ nguyên | 2 |
| **DEPLOY** | ship code đã verify | 1 (go/no-go) |
| **HOTFIX** | prod sập NGAY | 1 (go/no-go) |
| **RESEARCH_ONLY** | điều tra / báo cáo, không code | 1 |
| TRIVIAL | typo/rename/one-liner | 0 — làm luôn |

---

## 6. Cách dùng trong Claude Code

Gõ trong Claude Code:

```
/maestro <mô tả việc cần làm>
```

Commander (Opus) sẽ tự: `route` → chọn flow → với mỗi node, node `opus` thì tự làm (nhồi tối đa context vào 1 request), node worker thì lấy prompt từ `maestro node <X>` rồi dispatch cho Sonnet/Haiku.

Bạn cũng có thể gọi CLI trực tiếp trong terminal (dùng prefix `!` trong Claude Code để chạy shell ngay trong phiên).

---

## 7. Examples (dễ xài)

### Ví dụ A — Feature mới
```bash
node maestro.mjs route "thêm nút dark mode toggle vào settings"
# -> lane BUILD, complexity normal, suggestedFlow FEATURE, opusBudget 3
node maestro.mjs drive start FEATURE     # bắt đầu runner có checkpoint
# Theo run-card: node opus thì Opus làm; node worker thì:
node maestro.mjs node DISCOVERY          # copy prompt -> dispatch Sonnet/Haiku
node maestro.mjs sensors --run           # gate trước khi accept
node maestro.mjs drive done --evidence "dark-mode toggle ở src/settings.tsx, tests pass"
```

### Ví dụ B — Sửa bug (diagnosis tách khỏi fix)
```bash
node maestro.mjs route "login trả 500 khi email có dấu +"
# -> lane DEBUG, commanderMayEdit false, handoffTo FIX
# DEBUG chỉ chẩn đoán root-cause; KHÔNG sửa. Sau đó:
node maestro.mjs brief --lane FIX --task "escape + trong email khi query" --files "src/auth/login.ts" --accept "login 200 với email có dấu +"
node maestro.mjs sensors --run
```

### Ví dụ C — Story có gate nghiệm thu chạy được
```bash
node maestro.mjs story add --id US-1 --lane normal \
  --accept "API /users trả pagination" \
  --verify "npm test -- users.pagination" \
  --predicted "thêm limit/offset, 1 file route + 1 test"
node maestro.mjs story verify US-1       # PASS = lệnh exit 0, không phải lời worker nói
node maestro.mjs story close US-1 --actual "đúng dự đoán, thêm 1 file route + 1 test"
```

### Ví dụ D — Harness tự đo & tự học
```bash
node maestro.mjs eval record --lane BUILD --outcome fail --retries 2 --gate fail --sig "TypeError undefined theme"
node maestro.mjs lessons add --lane BUILD --rule "init theme context trước khi render toggle" --why "US-1 fail vì theme undefined"
node maestro.mjs eval report             # xem lane nào hay fail, gợi ý tune
node maestro.mjs audit                   # điểm drift trước khi mở việc mới
```

---

## 8. Cấu trúc repo

```
maestro/
├── SKILL.md              # định nghĩa skill (Claude Code đọc file này)
├── scripts/
│   ├── maestro.mjs       # CLI deterministic (route/flow/node/sensors/eval/story/drive...)
│   └── maestro.test.mjs  # test cho CLI
└── references/           # tài liệu chuyên sâu
    ├── cost-policy.md         # chính sách tier
    ├── flows.md               # bảng node đầy đủ từng flow
    ├── lanes.md               # chi tiết từng lane
    ├── harness-principles.md  # lý do kỹ thuật
    ├── eval-and-memory.md     # self-eval + lessons + learning taxonomy
    └── craftsmanship.md       # rubric review / kỷ luật test
```

> Lưu ý: thư mục runtime (`.omc/`, `.claude/`) được sinh ra theo phiên và **không commit** (đã có trong `.gitignore`).

---

## 9. Cập nhật

```bash
cd ~/.claude/skills/maestro && git pull
```

## License

MIT.
