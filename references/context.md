# Hooks Engine (maestro v9.3)

Maestro installs **four** Claude Code hooks from `hooks/`:
`PreToolUse` (gate), `PostToolUse` (context-friendly bookkeeping), `PreCompact`
(state snapshot), `SessionStart` (resume re-onboarding). Installable, idempotent,
auditable. Every hook command path is written **forward-slash** (`C:/…`) — the
harness shell layer on Windows strips backslashes out of `C:\…` and breaks the
command with MODULE_NOT_FOUND (FIX 2026-08-03).

## Install / uninstall / status

```bash
node maestro.mjs hook install      # writes ~/.claude/settings.json (backs up first)
node maestro.mjs hook status       # preToolUse / postToolUse / preCompact / sessionStart
node maestro.mjs hook uninstall    # removes the maestro entries only, preserves others
```

## PreToolUse — the gate (v9.3)

Fires on `Read|Glob|Grep|Bash|Agent|Task|Edit|Write|MultiEdit|NotebookEdit`.

**Output schema (v9.3):** PreToolUse JSON must use `hookSpecificOutput` — the
deprecated top-level `{decision, reason}` fails Claude Code validation
("Hook JSON output validation failed — (root): Invalid input") on every tool call.
`deny` → `{hookSpecificOutput:{hookEventName:"PreToolUse", permissionDecision:"deny",
permissionDecisionReason:"…"}}`. `allow` → emit `{}` and stay silent: the tool
proceeds through the **normal permission flow** (docs: "staying silent doesn't approve
it") — never emit `permissionDecision:"allow"` for pass-through, that would auto-approve
and bypass the user's own permission rules.

The critical v9.3 fix: **the PreToolUse input has NO `model` field** (docs:
`session_id, transcript_path, cwd, permission_mode, hook_event_name, tool_name,
tool_input, tool_use_id`), so the main session arrives as `model='unknown'`. The old
gate only trusted the skill root for writes → every Edit/Write in a real project was
DENIED ("all tools broke"). The fix: **main-session (`'unknown'`) is NOT path-contained**
— only read-before-edit + the safety gates apply (Claude Code's own permission system
guards paths, and without a `model` field the hook can't tell main from subagent).
Path containment (`[skill root + cwd]`) + lane blocks apply only to declared lane
models (`haiku*`/`sonnet*`).

| Check | Verdict |
|-------|---------|
| Dangerous bash (metachars, `$()`, `2>&1`) | DENY (all) |
| Semantic danger (`find -exec rm`, `curl -o /etc`, `dd` to raw disk) | DENY (all) |
| Spawn contract: Agent/Task needs `subagent_type` OR a valid `model` literal; opus-spawning-opus | DENY (all) |
| AI-author lines in `git commit` | DENY (all) |
| Compiled constraints from verified lessons | DENY (all) |
| Write outside skill root + project cwd | DENY (lane models only) |
| Haiku → test files (`tests/`, `*.test.*`) | DENY (haiku lane) |
| Sonnet → `plan-*.md` / `lessons.json` | DENY (sonnet lane) |
| Read-before-edit (file exists but not Read) | DENY (all, **except** `bypassPermissions`/`dontAsk`) |

> **v9.5 (W-11) honesty note:** the lane-model rows above (containment +
> haiku↛tests + sonnet↛plan) are **effectively dead in practice** because the
> PreToolUse hook input has NO `model` field — every real Agent call arrives as
> `model='unknown'` (main session AND subagents), which the hook cannot tell apart.
> So the enforcement that actually runs today is: safety gates (dangerous bash,
> semantic danger, spawn contract, AI-commit lines, compiled constraints) + the
> universal read-before-edit. Lane-tier edit restrictions are enforced by the
> **dispatch brief** (spawn contract block) rather than by the hook. To restore
> hook-level lane blocks, the subagent tool-call would need model metadata, or the
> policy must move to session-scoped state (explicit agent-id allowlist) — see the
> growth roadmap in the review report.

Reads are recorded in `.omc/maestro/read-trace.json` (honours `MAESTRO_STATE_DIR`;
absolutized + slash-normalized so a relative `src/x.ts` and an absolute
`C:/…/src/x.ts` collide). Override flag `__maestro_allow_override` logs to
`interventions.jsonl`.

## PostToolUse — context-friendly hands (v9.3, NEW)

Fires on `Bash|Read|Write|Edit|MultiEdit|NotebookEdit`. **Never blocks; always exit 0.**
1. After a successful `Write`/`Edit`, records the path as **read** → a follow-up Edit
   is not falsely blocked by the read-before-edit guard ("edit the file you just wrote").
2. Appends a compact `{ts, tool, target}` line to `.omc/maestro/tool-log.jsonl` for
   `audit`/learning (target truncated to 160 chars).

This is the ai-agent-book idea made concrete: good hands (hooks) let the head (the
model) keep a small, honest context.

## PreCompact — snapshot before compaction (v9.3)

Writes `.omc/maestro/compact-snapshot.json` with: state run-card (flow, cursor,
nodeStatus), drive-evidence + artifact manifests (names only, never inlines content),
top lessons, **step-quality summary** (avgScore + weakest step from the drive history —
the PRM analog), trajectory tail, and prunes the stale read-trace. Never blocks
compaction (exit 0, decision approve; on failure still approves).

**v9.4 — smart compact preserves in-flight + pending work:** `drive start` persists
the node NAMES on `__drive.nodes`, so PreCompact adds **`nextAction`** (the first
undone node). After the wipe, SessionStart injects `Next action: node "FIX" (3/5 done)`
plus the weakest-step reflection — the resumed session knows exactly what to dispatch
next, so compaction never loses "việc đang làm / việc chưa làm" and never causes
context-noise hallucination. Settings cap the context at **200k**
(`CLAUDE_CODE_MAX_CONTEXT_TOKENS=200000`) with `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE=75`
(compact fires at ~150k, well before the 200k wall — never a context-limit error).

## SessionStart — resume re-onboarding (v9.3)

On `compact` resume injects `additionalContext`: verified constraints in effect,
active flow + cursor + progress, and the **weakest-step reflection** from the
snapshot — so the resumed session knows exactly what to re-run before advancing.

## Audit

`interventions.jsonl` (override log) and `tool-log.jsonl` (tool usage) are
append-only. Read with `node maestro.mjs audit`.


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