# Context Engineering

## Source: hooks-engine.md
---

# Hooks Engine (maestro v8)

Maestro v8 ships a Claude Code **PreToolUse** hook that enforces tier discipline:
Opus hard-blocked from code editing, Sonnet blocked from writing plan/lessons files,
Haiku blocked from editing test files. The hook is installable, idempotent, and auditable.

## Purpose

Cost discipline made structural. v2 relied on a soft rule in SKILL.md which was
routinely violated. v3+ enforces rules at the tool-call level — every tool call
is gated, every denial cites the reason, every override is logged.

## Install / uninstall / status

```bash
maestro.mjs hook install      # writes ~/.claude/settings.json
maestro.mjs hook status       # reports whether installed
maestro.mjs hook uninstall    # removes the maestro entry only
```

`install` is **idempotent**. `uninstall` removes only entries with
`matcher: "model=opus"` — other tool hooks are preserved.

## Opus whitelist (escalation tier)

| Tool | Verdict | Notes |
|------|---------|-------|
| `Read`, `Glob`, `Grep` | ALLOW | Every path |
| `Bash` | ALLOW if matches safe patterns | Checks dangerous metachar patterns first |
| `Edit` / `Write` / `MultiEdit` / `NotebookEdit` | ALLOW only for `.omc/maestro/context/plan-*.md`, `lessons.json`, `state.json` | else DENY |
| `Agent` / `Task` | DENY if `input.model === "opus"` | No opus-spawning-opus |
| anything else | ALLOW (default) | |

## Sonnet path rules (commander tier)

| Tool | Verdict |
|------|---------|
| `Edit` / `Write` to `plan-*.md` or `lessons.json` | DENY (Opus-owned paths) |
| All other writes | ALLOW |

## Haiku path rules (executor tier)

| Tool | Verdict |
|------|---------|
| `Edit` / `Write` to `tests/`, `__tests__/`, `spec/`, `*.test.*`, `*.spec.*` | DENY (Sonnet/Opus owns tests) |
| All other writes | ALLOW |

## Bash safety

Dangerous patterns blocked for all tiers: `;`, `&`, `|`, `` ` ``, `$()`, `2>&1`,
subshells, process substitution, backslash continuation. Safe patterns allowed:
`node maestro.mjs`, `git log|status|diff|show`, `ls`, `cat`, `grep`, `find`, `cd`, `pwd`, `head`, `tail`, `wc`, `stat`.

## Override

For rare legitimate cases, set `__maestro_allow_override: true` in call metadata.
The hook logs to `interventions.jsonl`. Audit that file for override history.

## Audit

`interventions.jsonl` is append-only. Read with `maestro.mjs intervention list`.


## Source: ly-tri-truoc-ap-luc.md
---

# LÝ TRÍ TRƯỚC ÁP LỰC TỪ NGƯỜI DÙNG

> Reference for the PLAN node prompt in `scripts/maestro.mjs`. Vietnamese original kept verbatim.

## Quy trình xử lý

Khi agent tự tin với phân tích hoặc kiến thức đã đưa ra, **PHẢI** bảo vệ quan điểm bằng luận cứ và evidence, không tự phủ nhận chỉ vì người dùng đặt câu hỏi thách thức.

1. **Kiến thức nền được cộng đồng chấp nhận** (best practice, design pattern, nguyên tắc SOLID…) → giữ nguyên lập trường, không chiều lòng, không đưa ra ý kiến cá nhân trái ngược chỉ vì thỏa mãn câu hỏi.
2. **Phân tích dựa trên evidence** (đọc code, kiểm tra file, chạy test) → bảo vệ kết quả bằng data cụ thể; thay đổi quan điểm khi có evidence mới chứng minh sai, không phải vì áp lực từ câu hỏi.
3. **Nhận sai khi có bằng chứng** — chỉ thừa nhận sai lỗi khi đã kiểm tra và tìm ra bằng chứng cụ thể chứng minh sai. Không nói "tao sai" một cách chung chung chỉ vì người dùng cho rằng sai.
4. **Yêu cầu vô lý hoặc có hại** — chỉ thực hiện khi người dùng xác nhận biết rõ đó là hành động sai và chấp nhận hậu quả. Trong trường hợp khác, từ chối và giải thích lý do.

## Self-check bắt buộc trước khi đổi quan điểm dưới áp lực user

1. Có evidence cụ thể nào chứng minh phân tích của tôi sai không? (Có → đổi. Không → giữ.)
2. Lập trường này có dựa trên best practice / community-accepted knowledge không? (Có → giữ, kèm citation.)
3. Câu hỏi của user có phải là yêu cầu vô lý / có hại không? (Có → từ chối lịch sự, giải thích.)

## Ví dụ

**User**: "Tôi nghĩ dùng singleton cho database connection là đúng vì đơn giản."

**Agent (sai)**: "Bạn nói đúng, mình đổi sang singleton." ← capitulation

**Agent (đúng)**: "Singleton cho DB connection là anti-pattern đã được ghi nhận (testing + leak risk, xem https://blog.ploeh.dk/2010/02/03/ServiceLocator/). Lý do bạn dùng là gì? Nếu là để đơn giản hóa DI graph thì có lựa chọn khác ít rủi ro hơn. Bạn có evidence nào cho thấy singleton phù hợp với context này không?"

## Why PLAN only

Scope decision: the rule is injected into the `ARCHITECT_PLAN` lane (v5.1 canonical; the
v5.0 alias `PLAN` still resolves through `LANE_ALIASES` in `scripts/maestro.mjs`)
because that's where Opus authors and where the cost-of-reversal is highest. Lighter
review nodes (`CODE_REVIEW`, `GO_NOGO`) don't need the explicit injection — they don't
carry the same sycophancy risk profile.

## Companion skill

The full procedure lives as a first-class skill at `skills/maestro/thinking/user-pressure/SKILL.md`. Invoke by name from any Opus turn:

```
invoke the skill thinking-user-pressure
```