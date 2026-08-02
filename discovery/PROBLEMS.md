# Current Maestro Problems — Anti-Pattern Analysis

> **Phân tích từ góc độ skill-creator standards + repository-harness patterns + .claude/ best practices.**

---

## 🔴 Critical Problems

### 1. SKILL.md quá dài (562 dòng)
- Skill-creator khuyên < 500 dòng lý tưởng
- Nhiều section lặp lại (2 bản "quy tắc vàng", 2 bản "model routing")
- Thiếu progressive disclosure — tất cả đổ vào context
- **Fix**: Cắt xuống < 400 dòng, phần còn lại → references

### 2. 17 reference files — chồng chéo nghiêm trọng
- 4 files về harness (`harness-engineering`, `harness-integration`, `harness-and-loop-engineering`, `harness-principles`)
- 2 files về RL/learning (`rl-policy`, `experience-learning`)
- Nhiều file mâu thuẫn — `rl-policy.md` (446 dòng) gọi mọi thứ là "RL", `experience-learning.md` (123 dòng) đính chính
- **Fix**: Consolidate 17 → 6 files

### 3. Gọi sai tên kỹ thuật
- Gọi Reflexion là "RL" → KHÔNG PHẢI. Là behavioral pattern (in-context learning)
- Gọi Memory System là "RL" → KHÔNG PHẢI. Là cognitive architecture
- Gọi Voyager Skill Library là "RL" → KHÔNG PHẢI. Là retrieval + composition
- **Fix**: Chỉ MAB Thompson Sampling + Q-Learning là RL thật. Còn lại → "Experience-Based Learning"

### 4. Thiếu điều phối viên project-scaffolding
- Không có cơ chế auto-generate AGENTS.md + CLAUDE.md khi vào project mới
- Không có template cho `.claude/rules/` path-scoped
- Không có `.claude/settings.json` team-shared template
- Không có `.mcp.json` template
- **Fix**: Thêm lane PROJECT_SETUP + templates/

---

## 🟡 Medium Problems

### 5. "Quy tắc VÀNG" section lặp
- Có 2 bộ rules (Sonnet + Haiku + Opus sections) và (Model Routing table) — cùng thông tin, format khác
- **Fix**: Merge thành 1 bảng + 1 short section

### 6. Thinking Mode Router không dùng đến
- Table dài, mapping lane → thinking skills — nhưng không có command để invoke
- `node maestro.mjs thinking for-lane <LANE>` tồn tại nhưng không được reference
- **Fix**: Giữ table, thêm usage example

### 7. UI Skills Integration quá chi tiết cho 1 skill orchestration
- 8 dòng về frontend skills — không liên quan đến orchestration
- **Fix**: 1 dòng pointer đến `references/ui-design-pipeline.md`

---

## 🟢 Good — Keep

- **Spawn contract**: mandatory `model:` mapping — pattern tốt
- **2 gates per flow**: PLAN_GATE + VERIFY_BATCH_GATE — pattern tốt
- **Executor output policy**: >500 tokens → file — pattern tốt
- **Loop boundaries**: exported constants — pattern tốt
- **Bootstrap flow**: facts.json + sourcemap.json — pattern tốt (cần mở rộng)
- **Hook scripts**: PreToolUse + SessionStart — đã implement đúng

---

## 📋 Consolidation Plan

### References: 17 → 6

| Keep (rename) | Merge from | Content focus |
|---------------|-----------|---------------|
| `spawn-contract.md` | — | Model routing table (keep as-is) |
| `lanes.md` | + flows.md | Lane definitions + flow patterns |
| `harness.md` | + harness-engineering + harness-integration + harness-and-loop-engineering + harness-principles | Harness patterns from repo-harness |
| `learning.md` | + rl-policy + experience-learning + eval-and-memory | Experience-based learning (NOT RL) |
| `context.md` | + hooks-engine + request-economy + ly-tri-truoc-ap-luc | Context management + hooks |
| `ui-design-pipeline.md` | — | Keep as-is |
| `thinking-frameworks.md` | — | Keep as-is |
| `cost-policy.md` | → merge into spawn-contract | Token cost per model |
| `craftsmanship.md` | → DELETE | Too long, not referenced |

### New files

| File | Purpose |
|------|---------|
| `templates/AGENTS.md` | Cross-tool AGENTS.md template |
| `templates/CLAUDE.md` | Claude Code CLAUDE.md template |
| `templates/settings.json` | Team-shared `.claude/settings.json` |
| `templates/rules/typescript.md` | Path-scoped rule example |
| `templates/rules/testing.md` | Path-scoped rule example |
| `templates/rules/security.md` | Unconditional security rule |
| `templates/warpfix.yaml` | WarpFix Pro config |

### SKILL.md restructure

| Section | Giữ/Xóa/Sửa | Lý do |
|---------|-------------|-------|
| YAML frontmatter | SỬA | Thêm triggers, argument-hint |
| Architecture diagram | GIỮ | Core invariant |
| Vòng lặp | GIỮ | Core invariant |
| CLI Commands | SỬA | Thêm commands mới, bỏ commands không dùng |
| Lane definitions | GIỮ (rút gọn) | Table thay vì text |
| Two gates | GIỮ | Core pattern |
| Executor output | GIỮ | Core pattern |
| Thinking router | SỬA | Rút gọn, thêm usage |
| Project memory | GIỮ | Core pattern |
| Success patterns | SỬA | Merge vào learning section |
| Quy tắc VÀNG | SỬA | Merge Sonnet/Haiku/Opus → 1 compact section |
| Loop boundaries | GIỮ | Core pattern |
| Model routing | GIỮ | Core pattern |
| UI skills | SỬA | 1 dòng pointer |
| External tools | GIỮ | Core pattern |
| Experience-based learning | SỬA | Rút gọn, pointer đến references/learning.md |
| Harness engineering | SỬA | Rút gọn, pointer đến references/harness.md |
| WarpFix | GIỮ | Core integration |
