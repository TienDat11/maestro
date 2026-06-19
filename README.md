# Maestro — OMC Harness Commander

> Harness toàn cục, tái sử dụng được, bọc mọi skill OMC thành một hệ thống **guides + sensors** mạch lạc. Mục tiêu: kết quả chất lượng cao nhất với **ít request Opus nhất**, bằng cách giữ **Opus chỉ làm commander** (route, plan, gate, review) và đẩy **toàn bộ execution xuống Sonnet + Haiku**.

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

## 2. Mental model (đọc 30 giây)

- **Billing tính theo REQUEST, không theo token.** Một request Opus 1M token = giá một request 100k token. Nên tài nguyên khan hiếm là **số lượng request Opus**, không phải token.
- Hệ quả 1: **giảm số request Opus** — gom quyết định, map-reduce (fan-out worker rẻ → MỘT lần Opus tổng hợp), đẩy hết execution xuống tier rẻ.
- Hệ quả 2: **mỗi request Opus phải "béo"** — nhồi cả file, full log, tất cả output worker vào một lần. Nhiều context = phán đoán tốt hơn + tránh phải hỏi lại.
- **Quy tắc vàng:** Opus không bao giờ tự viết code, chạy test, hay làm việc cơ học. Opus chỉ: route → dispatch → đọc context worker trả về → gate → quyết định accept/reject.

---

## 3. CLI cheat-sheet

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

## 4. Flows (playbook nhiều node)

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

## 5. Cách dùng trong Claude Code

Gõ trong Claude Code:

```
/maestro <mô tả việc cần làm>
```

Commander (Opus) sẽ tự: `route` → chọn flow → với mỗi node, node `opus` thì tự làm (nhồi tối đa context vào 1 request), node worker thì lấy prompt từ `maestro node <X>` rồi dispatch cho Sonnet/Haiku.

Bạn cũng có thể gọi CLI trực tiếp trong terminal (dùng prefix `!` trong Claude Code để chạy shell ngay trong phiên).

---

## 6. Examples (dễ xài)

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

## 7. Cấu trúc repo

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
    ├── request-economy.md     # kinh tế học per-request
    ├── eval-and-memory.md     # self-eval + lessons
    └── craftsmanship.md       # rubric review / kỷ luật test
```

> Lưu ý: thư mục runtime (`.omc/`, `.claude/`) được sinh ra theo phiên và **không commit** (đã có trong `.gitignore`).

---

## 8. Cập nhật

```bash
cd ~/.claude/skills/maestro && git pull
```

## License

MIT.
