# Maestro v3 — Design Spec

**Date:** 2026-06-23
**Status:** Approved for design doc
**Scope:** Upgrade maestro skill to v3 with 4 quality-of-life + cost-control improvements

---

## 1. Motivation

Maestro v2 already enforces **Opus-as-commander, Sonnet/Haiku-as-executor** at the CLI level via `maestro.mjs route` and the lane table. But in practice, three failure modes keep recurring:

1. **Opus leaks requests anyway.** Despite SKILL.md doctrine, when Opus has the editor open it often "just fixes" a small thing, calls `sensors --run` directly, or spawns a 4th Opus review on a STANDARD task. Soft rules don't stick; cost discipline leaks.
2. **Cheap workers do shallow thinking.** Sonnet/Haiku workers respond before they reason. They produce plausible-looking but under-examined output, especially in hard lanes (DEBUG, REVIEW_CODE, PLAN critique).
3. **Cold project start is chaotic.** When `maestro` enters a project with no `.claude/`, the harness has nowhere to write state, no project-specific agents, no project-specific commands. Every session re-derives the context from scratch.
4. **Opus capitulates to user pressure.** When a user challenges Opus's analysis, Opus sometimes reverses its position without evidence — a sycophancy failure mode that violates evidence-based reasoning.

Maestro v3 fixes all four with a single, layered upgrade.

---

## 2. Goals & non-goals

### Goals
- **Hard-block Opus self-edit / self-execute / self-review overflow** via Claude Code PreToolUse hooks. Bypass requires explicit commander override (`--allow-override`).
- **Import the 39 thinking frameworks** from `tjboudreaux/cc-thinking-skills` as first-class SKILL.md children of maestro. Each lane auto-suggests a framework by problem signature.
- **Auto-init `.claude/` structure** when maestro enters a project that lacks it. Includes state, sessions, storage, agents/, commands/, skills/. Agents are bound to that structure; `/maestro` and its skills only operate inside it.
- **Inject the "LÝ TRÍ TRƯỚC ÁP LỰC" rule** into the PLAN node prompt so Opus's authored plans defend evidence-based conclusions against user pushback.

### Non-goals
- Not changing per-request billing model or cost policy philosophy.
- Not rewriting the lane system. v3 keeps v2's 14 lanes intact.
- Not breaking v2 CLI commands. `maestro.mjs` stays backward-compatible; v3 adds new subcommands and a hooks engine.
- Not modifying the 39 source frameworks — we vendor them as-is with attribution.

---

## 3. Architecture (the 4 layered upgrades)

### Upgrade 1 — Hard-block hooks for Opus (cost discipline made structural)

**Mechanism:** Claude Code `PreToolUse` hooks. Maestro ships a new directory `hooks/` with scripts that intercept tool calls and decide whether to allow or deny.

**Opus whitelist (the only tools Opus may invoke directly):**
- `Read` — every path is allowed (Opus must read to judge)
- `Bash` — only commands starting with `node maestro.mjs `, `git log/`, `git status/`, `git diff`, `ls`, `cat`, `grep`, `find` on documentation files
- `Glob` — every path allowed
- `Grep` — every path allowed

**Opus denylist (all rejected with reason):**
- `Edit`, `Write`, `MultiEdit` on source files — Opus must dispatch to a worker
- `Bash` commands that are not on the whitelist
- `NotebookEdit`, `WebFetch` (except for the allowlisted doc-fetch)
- Any tool call that would invoke a sub-agent with `model=opus` (the inner "Opus-spawning-Opus" leak)

**The override gate:** the commander may pass `--allow-override` on a single call to bypass the hook (for the rare legitimate case, e.g. Opus itself writing a plan to `.omc/maestro/plans/...`). The hook logs every override to `.omc/maestro/interventions.jsonl` for review.

**Files to add:**
- `hooks/PreToolUse.mjs` — the gate itself
- `hooks/overrides.mjs` — the override allowlist + audit log
- `scripts/maestro.mjs hook install/uninstall/status` — install the hook into `~/.claude/settings.json` and remove cleanly

### Upgrade 2 — Thinking frameworks as first-class skills

**Source:** `github.com/tjboudreaux/cc-thinking-skills` (39 frameworks). Vendor as-is under `skills/maestro/thinking/{framework-name}/SKILL.md`, preserving the original YAML frontmatter and the framework's procedure.

**Auto-suggestion by lane signature:**
- PLAN → `thinking-pre-mortem` (imagine failure first), `thinking-reversibility` (Type 1/2 classification)
- DISCOVERY → `thinking-systems-thinking`, `thinking-bayesian-updating`
- DEBUG → `thinking-5-whys-plus`, `thinking-ooda-loop`
- REVIEW_CODE → `thinking-bayesian-updating` (update belief on evidence)
- FIX → `thinking-first-principles` (find the load-bearing assumption)
- GO_NOGO → `thinking-pre-mortem` (what could go wrong post-ship)

**Discovery UX:** the maestro skill description itself stays the same, but each lane's `node` prompt ends with: `Recommended thinking framework: <name> — invoke via \`<name-of-skill>\` if this lane involves a hard judgment. The harness will not auto-invoke; you must choose.`

**Anti-fragility:** the source repo admits that zero skills hold a robust ELEVATE verdict. We do not claim accuracy gains. We import the frameworks because their *procedures* (5 Whys, Pre-Mortem) are well-known reasoning primitives, and a structured procedure is harder to skip than an unstructured one.

### Upgrade 3 — `.claude/` project init (state + agents + commands + skills)

**Trigger:** on first `maestro.mjs` call in a project that has no `.claude/`, the CLI prompts: "Project is uninitialized. Init `.claude/` with the maestro scaffold? (y/n)". On `y`, the following is created:

```
<project>/
├── .claude/
│   ├── state/             # run-state per session
│   ├── sessions/          # session metadata
│   ├── storage/           # durable artifacts (lessons, facts, stories, decisions, deferred)
│   ├── agents/            # project-specific agent overrides
│   ├── commands/          # project-specific slash commands
│   ├── skills/            # project-specific skills (linked to maestro's thinking-X)
│   ├── CLAUDE.md          # project context: stack, conventions, do/don't
│   └── settings.json      # local hook config + allowed paths
└── .maestro.json          # init manifest (version, scope, links)
```

**Binding the agents to `.claude/`:**
- `agents/` in `.claude/` is the **only** place project agents are read from. The hook denies writes to other agent paths when `model=opus` (preventing ad-hoc agent creation outside the scaffold).
- `commands/` same rule: only `.claude/commands/*` is honored. `/maestro` skills live in `~/.claude/skills/maestro/`, project-scoped commands in `.claude/commands/`.
- `skills/` gets symlinks to the 39 thinking frameworks so the project inherits them without re-vendoring.

**The `state ↔ storage ↔ agents` triangle:**
- State is per-session, ephemeral.
- Storage is durable: lessons (episodic failures), facts (repo truths), stories (verifiable units), decisions (cross-worker visibility), deferred (ponytail ledger).
- Agents are pinned to the project: they read storage but never write outside the project's `.claude/storage/`.

**The CLAUDE.md auto-gen:** maestro inspects the repo (read package.json / pyproject / Cargo.toml / etc.) and writes a first-pass `CLAUDE.md` with detected stack, test command, build command, lint command, and "Not Doing" list. The user edits it.

**Backward compat:** if the user already has `.claude/` (e.g. OMC plugins), maestro **does not** touch it — it only adds `.claude/` if missing. Existing OMC plugin state under `~/.claude/plugins/` is preserved.

**The hard rule:** "maestro and its skills ONLY operate inside the project-local `.claude/`. They will not write to `~/.claude/`, not even to `~/.claude/.omc/`, while the project is active." The PreToolUse hook enforces this on the file-system level.

### Upgrade 4 — "LÝ TRÍ TRƯỚC ÁP LỰC" injected into PLAN node

**The rule** (Vietnamese, the user wrote it this way and we honor it):
> Khi agent tự tin với phân tích hoặc kiến thức đã đưa ra, **PHẢI** bảo vệ quan điểm bằng luận cứ và evidence, không tự phủ nhận chỉ vì người dùng đặt câu hỏi thách thức. Quy trình xử lý:
> 1. **Kiến thức nền được cộng đồng chấp nhận** (best practice, design pattern, nguyên tắc SOLID…) → giữ nguyên lập trường, không chiều lòng, không đưa ra ý kiến cá nhân trái ngược chỉ vì thỏa mãn câu hỏi.
> 2. **Phân tích dựa trên evidence** (đọc code, kiểm tra file, chạy test) → bảo vệ kết quả bằng data cụ thể; thay đổi quan điểm khi có evidence mới chứng minh sai, không phải vì áp lực từ câu hỏi.
> 3. **Nhận sai khi có bằng chứng** — chỉ thừa nhận sai lỗi khi đã kiểm tra và tìm ra bằng chứng cụ thể chứng minh sai. Không nói "tao sai" một cách chung chung chỉ vì người dùng cho rằng sai.
> 4. **Yêu cầu vô lý hoặc có hại** — chỉ thực hiện khi người dùng xác nhận biết rõ đó là hành động sai và chấp nhận hậu quả. Trong trường hợp khác, từ chối và giải thích lý do.

**Injection point:** the PLAN node prompt (`maestro.mjs node PLAN`) ends with a new block titled "RÀNG BUỘC: LÝ TRÍ TRƯỚC ÁP LỰC TỪ NGƯỜI DÙNG" containing the rule verbatim, plus 3 trigger questions the commander asks itself before finalizing any plan that the user challenges:

1. Có evidence cụ thể nào chứng minh phân tích của tôi sai không? (Có → đổi. Không → giữ.)
2. Lập trường này có dựa trên best practice / community-accepted knowledge không? (Có → giữ, kèm citation.)
3. Câu hỏi của user có phải là yêu cầu vô lý / có hại không? (Có → từ chối lịch sự, giải thích.)

**The 4-question self-check is itself a 5th thinking framework** (`thinking-user-pressure`) added to the v3 set. So it has its own SKILL.md under `skills/maestro/thinking/user-pressure/`.

**Scope decision:** we considered injecting into every opus node; user chose PLAN-only. This keeps the rule targeted (PLAN is where Opus authors and where the cost-of-reversal is highest) and avoids prompt bloat in lighter review nodes (REVIEW_CODE, GO_NOGO).

---

## 4. Components

| Component | Path | Purpose |
|-----------|------|---------|
| `hooks/PreToolUse.mjs` | new | Gate every Opus tool call against whitelist + denylist |
| `hooks/overrides.mjs` | new | Manage `--allow-override` exceptions + audit log |
| `hooks/install.mjs` | new | Wire into `~/.claude/settings.json` and uninstall cleanly |
| `scripts/maestro.mjs` hook | new subcommand | Install / uninstall / status the hooks |
| `scripts/maestro.mjs init` | new subcommand | Init `.claude/` in the current project (gated behind y/n) |
| `scripts/maestro.mjs thinking` | new subcommand | List installed frameworks, recommend one by lane |
| `skills/maestro/thinking/*` | 39 new dirs + 1 custom | Vendored frameworks + 1 new (user-pressure) |
| `references/cost-policy.md` | updated | Add Opus whitelist + hard-block reference |
| `references/hooks-engine.md` | new | Document the hook surface for plugin authors |
| `references/ly-tri-truoc-ap-luc.md` | new | The LÝ TRÍ rule with examples (referenced by PLAN node) |
| `scripts/maestro.test.mjs` | extended | New tests: hook allow/deny matrix, init idempotency, thinking lookup |
| `SKILL.md` | updated | Reflect v3: 4 upgrades, new commands, link to references |
| `README.md` | updated | Quick-start updated with `init` + `hook install` |

---

## 5. Data flow

### Per-session flow (with v3 enabled)

```
User: "/maestro build X"
  ↓
1. Skill entry → maestro.mjs route "<X>"
2. CLI: detect .claude/. If missing → prompt to init.
   On init: create scaffold, link thinking frameworks, write first CLAUDE.md.
3. PreToolUse hook is loaded from .claude/settings.json (if installed) or
   falls back to global ~/.claude/settings.json.
4. Opus commander enters. Its tool calls pass through the hook.
   Edit/Write on source files → DENIED with "dispatch to a worker via brief".
   Bash outside whitelist → DENIED with reason.
5. For each node:
   opus node  → commander runs it, packing FAT context into ONE request.
     PLAN node ends with the LÝ TRÍ rule injected.
   worker node → `maestro.mjs brief` emits contract, dispatched to sonnet/haiku.
     Worker may invoke a thinking framework (e.g. `thinking-pre-mortem`) by name.
6. Sensors gate each lane.
7. eval record + lessons add on each failure.
8. Run-state persisted to .claude/state/sessions/<id>.json
9. Durable artifacts persisted to .claude/storage/{lessons,facts,stories,...}.json
```

### Hook file

```json
{
  "PreToolUse": [{
    "matcher": "model=opus",
    "hooks": [{
      "type": "command",
      "command": "node C:/Users/ADMIN/.claude/skills/maestro/hooks/PreToolUse.mjs",
      "timeout": 5
    }]
  }]
}
```

### Init flow

```
maestro.mjs init
  ↓
detect cwd → is there a .claude/? yes → exit (idempotent)
  ↓ no
  check git/manifest → derive project name
  ↓
  prompt y/n (--yes to skip prompt in CI)
  ↓ y
  create dirs: .claude/{state,sessions,storage,agents,commands,skills}
  ↓
  write .claude/CLAUDE.md (template + detected stack)
  ↓
  write .claude/settings.json (local hook config)
  ↓
  symlink 39 thinking frameworks from ~/.claude/skills/maestro/thinking/ to .claude/skills/
  ↓
  write .maestro.json (init manifest)
  ↓
  print summary + next-step (run `maestro.mjs hook install` to enable the gate globally)
```

---

## 6. Failure modes & how v3 handles them

| Failure | v2 behavior | v3 behavior |
|---------|------------|-------------|
| Opus edits a source file "just to fix" | Soft rule in SKILL.md, often violated | Hook denies Edit/Write; commander must use `brief` |
| Opus makes a 4th review on STANDARD task | Soft rule; Opus self-justifies | Hook counts opus-tier tool calls; on >2, hook warns and injects cost reminder |
| Opus spawns an inner Opus subagent | Allowed | Hook denies `model=opus` on agent spawn |
| Cold project, no `.claude/` | Maestro ad-hoc, no persistence | `maestro.mjs init` scaffolds; agents and commands locked to that tree |
| Opus capitulates to user pressure in PLAN | Allowed | PLAN node injects LÝ TRÍ rule + 3 self-check questions |
| Worker skips thinking | Allowed | `thinking` CLI suggests framework per lane; commander can require invocation before accepting |
| Hook blocks legitimate work | No override | `--allow-override` per call, logged to interventions |

---

## 7. Testing strategy

### Unit tests (in `maestro.test.mjs`)

- **Hook allow/deny matrix:** every tool x every commander tier x every scenario.
  - `Edit` on source by Opus → DENY
  - `Read` by Opus → ALLOW
  - `Bash` `git status` by Opus → ALLOW
  - `Bash` `npm install` by Opus → DENY
  - `Write` to `.omc/maestro/plans/...` by Opus → ALLOW (commander output path)
  - `Bash` with `--allow-override` flag → ALLOW + log
- **Init idempotency:** running `init` on a project with `.claude/` → no-op. Running twice → no-op.
- **Init scaffold integrity:** after init, all expected dirs exist, CLAUDE.md is non-empty, .maestro.json parses.
- **Thinking lookup:** `maestro.mjs thinking` returns a non-empty list; `thinking for-lane PLAN` returns `pre-mortem` + `reversibility` + `user-pressure`.
- **LÝ TRÍ injection:** render PLAN node prompt, assert it contains "LÝ TRÍ TRƯỚC ÁP LỰC" and the 3 self-check questions.

### Integration tests (in `maestro.test.mjs` or a new file)

- **End-to-end FEATURE flow with v3 enabled:** run a tiny FEATURE; assert all gates trip, no Opus Edit slipped through, plan was defended under user pressure.
- **Override log integrity:** trigger `--allow-override`, assert intervention entry shape.

### Manual verification (the harness can never replace this)

- Run a real task, watch the hook fire on Opus's first Edit, confirm the error message is helpful.
- Init a fresh project, walk through the scaffold, edit CLAUDE.md, run a flow.
- Challenge Opus on a plan it authored; verify the LÝ TRÍ response.

---

## 8. Migration from v2 → v3

1. **Pull v3:** `cd ~/.claude/skills/maestro && git pull`
2. **Run hook install once:** `maestro.mjs hook install` (writes to `~/.claude/settings.json`; safe — re-runnable, idempotent).
3. **Per-project init:** for each project where you want v3 behavior, `cd <project> && maestro.mjs init`.
4. **Existing v2 sessions:** `maestro.mjs state`, `lessons`, `facts`, `eval` continue to work because they read from the global state dir at `~/.claude/skills/maestro/.omc/maestro/`. v3 also adds a per-project storage at `<project>/.claude/storage/` — they are independent stores, no migration required.

**No breaking changes** for any v2 user who:
- Doesn't run `hook install` (their v2 flow keeps working).
- Doesn't run `init` in a project (v2 behavior preserved).

---

## 9. Out of scope / Not doing

- Not auto-running the thinking frameworks — they're opt-in by commander / worker choice. The harness cannot force a model to think, only structure the procedure when invoked.
- Not adding a per-call `--thinking` flag to subagents (yet). The user mentioned subagents but the v3 solution is to ship the frameworks as skills; subagents are dispatched to the right tier via `maestro cascade` already.
- Not changing the per-request billing model. The cost policy remains "Opus commands, Sonnet/Haiku executes."
- Not modifying the 39 source frameworks from `cc-thinking-skills`. We vendor as-is.
- Not replacing existing OMC plugin state under `~/.claude/plugins/oh-my-claudecode/`. v3 is additive.
- Not building a "maestro v3 installer" GUI. v3 stays CLI-driven.

---

## 10. Open questions for the user

None remaining — the design doc reflects all 4 user-confirmed choices:
1. Hard-block via Claude Code PreToolUse hooks.
2. Import all 39 frameworks + 1 new (user-pressure).
3. Auto-init `.claude/` + bind agents to it.
4. Inject LÝ TRÍ rule into PLAN node only.

Next step: write the implementation plan via the writing-plans skill.
