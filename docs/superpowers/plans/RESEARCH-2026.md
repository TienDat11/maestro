# RESEARCH-2026.md — Tri thức 2026 từ google_search (aibox MCP)

> Thu thập 2026-08-02 qua `mcp__aibox__google_search`. Bổ sung cho `RESEARCH.md` (đã có Spec Kit/mattpocock/ai-agent-book). 5 chủ đề chiến lược: orchestration, memory/reflection, skill eval, loop engineering, code graph.

---

## 1. Multi-Agent Orchestration (2026)

### 4 cách native trong Claude Code
| Cách | Dùng khi |
|---|---|
| **Subagents** | Task phụ đổ context; own context, trả summary |
| **Agent View** (`claude agents`) | Nhiều task độc lập, dashboard |
| **Agent Teams** (experimental, `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1`) | Cần inter-agent messaging — **trên Windows cần tmux/WSL** (đã bị lỗi) |
| **Dynamic Workflows** (Workflow tool) | Vượt quá tầm vài subagent, cần multi-pass verify — **không cần tmux** |

### Subagent = context boundary
- Subagent bắt đầu với context mới tinh. Chỉ kênh từ parent → subagent là **delegation prompt**.
- **Inbound:** system prompt, delegation task, CLAUDE.md, git-status snapshot, skills preload.
- **Outbound: chỉ final message.** Mọi tool call/read/test output nằm trong context subagent.
- **Subagents KHÔNG thể spawn subagents** (hard rule) → orchestration sống ở main conversation (parent là conductor).

### Frontmatter subagent (custom agents)
`name`, `description` (viết cho dispatcher — khi nào delegate), `tools` (allowlist — **omitting = tất cả tools, dangerous default**), `disallowedTools`, `model` (sonnet/opus/haiku/inherit), `permissionMode`, `maxTurns`, `skills` (preload, full content injected), `mcpServers`, `memory` (user/project/local), `isolation: worktree`, `background`, `effort`.

Tools subagent KHÔNG bao giờ có: `Agent` (no nested), `AskUserQuestion`, `EnterPlanMode`...

### Model resolution order (cost ceiling)
1. `CLAUDE_CODE_SUBAGENT_MODEL` (hard policy ceiling) → 2. per-invocation `model` → 3. subagent definition → 4. main model.
→ **Maestro nên set `CLAUDE_CODE_SUBAGENT_MODEL` làm cost ceiling.**

### Ralph Loop (stateless-but-iterative)
Pick từ `tasks.json` → Implement → Validate (test/type/lint) → Commit nếu pass → **Reset context** → task kế. "Bounded small tasks produce cleaner code than one enormous prompt."

### Architect-Executor-Reviewer loop
Architect viết plan → Executor code + tests → Reviewer inspect → feedback nặng thì về Architect → lặp tới khi pass.

### Best practices Agent Teams
3-5 teammates; 5-6 tasks/teammate; **require plans before implementation**; partition files; không thừa kế context lead → nhúng chi tiết vào task; bắt đầu read-only; monitor; cleanup qua lead.

---

## 2. Agent Memory & Reflection (chống tái phạm lỗi)

### CoALA framework — 4 memory types
| Type | Lưu gì | Ghi chú |
|---|---|---|
| **Working** | current task, recent turns | chết khi session hết |
| **Episodic** | specific past events, full fidelity | retrieval theo recency + relevance + salience; cho single-shot learning |
| **Semantic** | distilled decontextualized facts | **risky: consolidation sai đầu độc mọi câu trả lời sau** |
| **Procedural** | skills, rules, reusable workflows | model weights + system prompt + skill records |

### Reflexion (Shinn 2023)
Agent tự phản ánh verbal trên failed trial → episodic buffer → dùng lần sau. +22% decision, +20% HotPotQA, +11% Python — **không đổi weight**. Nhưng ai-agent-book ch8 cảnh báo: "reflection itself is not evidence" → cần evaluation gate.

### Generative Agents reflection (Park 2023)
Tổng hợp episodes thành semantic insight theo recency/relevance/salience. **Bỏ reflection → hành vi phối hợp nổi biến mất hoàn toàn.**

### Critique generation (dual-memory 2025-2026)
Khi sai, lưu critique JSON:
```json
{
  "correct_answer": "...",
  "local_reason": "vì sao đúng TRONG trường hợp này",
  "global_reason": "vì sao đúng áp dụng CHO MỌI câu khác"
}
```
→ Episodic (instance-level) + Semantic (task-level). **Episodic thắng semantic 12/14 classification.** Gain tới 24.8%.

### Chống repeat mistakes
1. **Full-context encoding** — lưu episode đầy đủ (input, reasoning trace, tool calls, output, outcome), không summary.
2. **Critique generation** — local + global reason.
3. **Retrieval during planning** — trước khi act, query episodic store.
4. **Suggestibility management** — model dễ nghe critique attributed tới user hơn tự nó.

### Write path HƠN read path (4 quyết định)
1. **Salience** — không phải turn nào cũng đáng lưu; gate bằng importance score.
2. **Form** — lưu episode, assertion, hay cả hai?
3. **Reconciliation** — fact mới mâu thuẫn fact cũ → **supersede, không duplicate**.
4. **Timing** — consolidation **async/background**, không trên request path.

### Memory poisoning (>95% injection success)
Provenance (nguồn gốc mọi memory), trust tiers, write gating là BẮT BUỘC. → **Maestro: lesson cần provenance + trust tier, không lấy từ output untrusted.**

### Consolidation
Mỗi 50-200 episodes, background daemon. Episodic→semantic là stage quan trọng nhất + ít được implement nhất.

---

## 3. Skill Eval Harness (2026)

### skill-creator 2.0 (Anthropic, Mar 2026)
4 modes: **Create / Eval / Improve / Benchmark**. Multi-agent parallel testing (eval agents trong clean contexts chống contamination). A/B comparator agents blind. Test case JSON: prompt + assertions[].

### Công cụ harness
- **DeepEval** (`npx skills add confident-ai/deepeval --skill deepeval`): 50+ LLM-as-judge metrics, golden dataset, regression.
- **skill-eval-harness** (adewale): đo **causal lift** (paired with/without skill), tune/holdout/holdback split, leakage lint.
- **evaluation-harness skill** (patricio0312rev): golden + regression.

### Golden dataset + scoring
JSON: `{id, category, input, expected_output, rubric{correctness, style}}`. Scoring: exact match / semantic similarity / keyword presence / LLM-as-judge.

### Metrics
- **pass@k**: "≥1 success trong k attempts" — creative tasks.
- **pass^k**: "TẤT CẢ k trials pass" — critical paths. Targets: pass@3>90% capability, pass^3=100% regression.

### Eval-driven development
Define evals TRƯỚC code (capability + regression) → implement → evaluate → report pass@k/pass^k → READY FOR REVIEW.

### Harness engineering (Fowler, Apr 2026)
- **Guides (feedforward)**: skills, CLAUDE.md, rules — steer trước action.
- **Sensors (feedback)**: tests, linters, eval graders — self-correct sau action.
- Computational (deterministic) vs Inferential (LLM judge).
- **"Khi lỗi lặp, cải thiện harness (guides + sensors), không chỉ sửa từng case."**

### Forced-eval hook (Scott Spence) — 🔑 QUAN TRỌNG
Hook ép agent ĐÁNH GIÁ skill activation TRƯỚC khi làm:
```
Step 1 EVALUATE: mỗi skill trong <available_skills> → [name] YES/NO [reason]
Step 2 ACTIVATE: YES → Use Skill tool NOW
Step 3 IMPLEMENT: chỉ sau Step 2
```
Kết quả: baseline 55% activation → forced-eval hook **100% activation, 0% false positives** (llm-eval hook 80% false positive).

→ **Maestro nên có forced-eval hook cho các skill bắt buộc (design-taste-frontend, verification, etc.).**

---

## 4. Loop Engineering (2026)

### Core loop
```
while (!done && budget.remaining()) {
  action = model.decide(context);
  result = execute(action);
  context.append(result);
  done = checkExit(context, result);
}
```
3 quyết định: `checkExit` (biết done?), `budget` (hard limits), loop body.

### Plan/Act/Verify
- **Verify phải là code, không phải câu hỏi cho model.** "An agent that must make `pnpm test` pass is doing gradient descent; an agent that greps its own diff and declares victory is a random walk."
- Independent check: tests, typechecks, linters, schema validation, separate model grading.

### Escalation ladder (retry)
| Level | Strategy | Cap |
|---|---|---|
| 1 | Retry với feedback (appended verification output) | 2-3 |
| 2 | **Retry với fresh context** (summarize learned, discard polluted transcript) | 2-3 |
| 3 | Retry với different strategy (plan đề xuất hướng khác) | 2-3 |
| 4 | **Escalate human** (file issue, post summary, stop) | 1 |

### Stall detection 🔑
```js
if (hash(result.feedback) === hash(previous.feedback)) { stalls++; if (stalls>=2) return escalate(); }
else stalls = 0;
```
Feedback giống nhau 2 lần = loop kẹt → đổi thứ gì đó hoặc dừng.

### Budget-bounded (3 nested timeouts + cost)
workflow timeout / per-stage timeout / per-tool timeout / token-cost. **Khi hết budget → LAND (landing chứ không crash): commit WIP, viết handoff note, exit clean.**

### State machine (7 states)
intake → plan → act → validate → await_human → done / failed. Exit conditions + guardrails rõ. **Nếu phase chỉ đoán từ chat history → hidden state.**

### 8 anti-patterns
S0: hidden state, tool over-broad scope, unbounded loops. S1: race conditions, missing idempotency, naïve retry. S2: blocking sync, orchestrator-as-bottleneck.

### Convergence criteria (strength order)
Test-defined (mạnh nhất) > Diff-defined (fixed-point) > Count-defined > Judge-defined (yếu nhất). **Cấm "are you done?" làm exit check.**

### Loop-until-dry
Fail item → log + skip, không retry inline (1 case stubborn không ăn hết budget).

---

## 5. Code Graph cho agents (2026)

### Vấn đề: discovery tax
Không có graph → 40+ tool calls (grep/glob/Read) cho 1 câu hỏi trace. Có graph → 2-4 MCP calls. Benchmark CodeGraph: **70% fewer tool calls, 59% fewer tokens, 49% faster, 35% cheaper.**

### So sánh tools
| Tool | Parse | MCP tools | Storage | Best for |
|---|---|---|---|---|
| **CodeGraph** (@colbymchenry, 14k★) | tree-sitter | `codegraph_context`, `codegraph_explore` | SQLite local | dev cá nhân, single repo, low setup |
| **Sourcegraph MCP** | SCIP | keyword/semantic search, go-to-def, find-refs, Code Finder | server | enterprise cross-repo |
| **GitNexus** (user đã có!) | tree-sitter 50+ lang | `context`, `impact` (blast radius), dependency | KuzuDB local/browser | **impact analysis first-class** |
| **code-graph-mcp** (sdsrss) | tree-sitter Rust | symbol lookup, call trace, blast radius, semantic+vector | SQLite + sqlite-vec | performance-critical |
| **Synaptic** | backward traversal | `affected` (dependent code + tests) | — | change impact + test selection |
| **grepai** (user có skill) | tree-sitter, file watcher | search, trace_callers/callees | local | lightweight call graph |

### Kết luận cho maestro
- User đã có **gitnexus MCP + gitnexus-*** skills + **grepai** + **graphify** (skill local, `~/.claude/skills/graphify/`, 41KB SKILL.md). Không cần cài mới.
- **GitNexus `impact`** = "what breaks if I change X" — đúng nhu cầu DISCOVERY/blast-radius. → Task 9 plan nên ưu tiên gitnexus impact làm provider chính, không phải scan fallback.
- Có thể đề xuất **CodeGraph** như provider thay thế nhẹ (nếu user muốn cross-check) — ghi là optional.

### GRAPHIFY — chi tiết (skill local + research 2026)

**Pipeline**: `detect() → extract() → build_graph() → cluster() → analyze() → report() → export()`

**Community detection (Leiden)** — cốt lõi graphify:
- Leiden (graspologic) + Louvain fallback (networkx). **Không cần embeddings/vector DB** — "Embedding similarity ignores call graphs and imports — the exact edges that tell you two files belong together."
- Refinements: DiGraph→Undirected; **hub exclusion** (high-degree super-hubs pull out trước khi partition, reattach majority-vote — ngăn hub nối các subsystem không liên quan); isolate = single-node community; oversized split (>25% graph); low-cohesion re-split (≥50 nodes, intra-density <0.05); **stable IDs across runs** (remap community → tránh churn).
- LLM CHỈ dùng để naming communities; clustering thuần topology — **zero LLM cost cho code-only graphs**.

**Outputs**: `graph.json` (GraphRAG-ready), `graph.html` (interactive), `GRAPH_REPORT.md` (god nodes + surprising connections + per-community cohesion). Exports: `--wiki` (1 article/community), `--neo4j`, `--falkordb`, `--graphml`, `--svg`, `--mcp` (stdio server với `get_community`/`god_nodes` tools), `--watch` (auto-rebuild, không cần LLM).

**Query modes**: `query` (BFS/DFS), `path` (shortest path giữa 2 concepts), `explain` (plain-language node). **Constrained query expansion**: không stemming/synonyms trong binary → phải expand query từ vocab thật của graph trước khi traverse (tránh 0 hits khi user dùng từ khác).

**So với GraphRAG (Microsoft)**: graphify = code intelligence, zero embeddings, zero LLM cost; GraphRAG = document reasoning, hierarchical summaries, tốn LLM. Graphify deterministic (fixed seed + stable IDs).

### KẾT HỢP GRAPHIFY + GITNEXUS — two-layer architecture (best-practice 2026)

```
Layer 1: Knowledge (Graphify) — background, persistent, "why"
  graphify-out/graph.json → nodes + edges (import/call/ref/semantically_similar_to)
  communities (Leiden) → god nodes, surprising connections, GRAPH_REPORT.md
  Hỏi: "Tại sao thiết kế thế này?" "Doc nào nhắc concept này?" "Ràng buộc kiến trúc?"

Layer 2: Code Intelligence (GitNexus) — live, "what breaks"
  impact → blast radius (d=1 WILL BREAK / d=2 LIKELY / d=3 MAY NEED TEST)
  context → symbol 360°, query → execution flows, detect_changes → git diff impact
  Hỏi: "Đổi X thì cái gì vỡ?" "Ai gọi hàm này?" "Execution flow nào bị ảnh hưởng?"

Agent hỏi cả 2 lớp: gitnexus = WHAT breaks, graphify = WHY built that way,
cùng nhau = HOW to change safely.
```

**Bảng quyết định**:
| Câu hỏi | Dùng |
|---|---|
| "Đổi X vỡ gì?" "Ai gọi hàm?" "Blast radius?" | GitNexus (`impact`, `context`, `query`) |
| "Vì sao thiết kế thế này?" "Doc nào nhắc concept?" "Constraints?" | Graphify (`query`, `explain`, communities) |
| Cả hai | Chạy cả 2 lớp, cross-reference |

**Best practices**: never edit without impact analysis; respect HIGH/CRITICAL warnings; gitnexus `analyze` sau mỗi thay đổi lớn; graphify `--update` incremental; risk mapping d=1/d=2/d=3 theo depth.

**Token optimization**: gitnexus-only structural ~100-500 tokens/query; graphify-only semantic ~200-800; combined = full context minimal overhead. Cùng giảm 70% tool calls / 59% tokens vs grep/Read.

---

## 6. Tổng hợp: cải tiến mới cho plan (từ google_search 2026)

| # | Cải tiến | Nguồn | Áp vào task |
|---|---|---|---|
| 1 | **Forced-eval hook** ép skill activation trước khi làm (100% vs 55%) | §3 Scott Spence | Task mới hoặc bổ sung Task 11 |
| 2 | **Stall detection** (hash feedback, 2 lần giống → escalate) | §4 loop | bổ sung VERIFY_BATCH_GATE |
| 3 | **Escalation ladder 4 rung** (feedback→fresh ctx→strategy→human) | §4 | thay thế loop hiện tại |
| 4 | **Budget landing** (hết budget → commit WIP + handoff note, không crash) | §4 | drive abort |
| 5 | **`CLAUDE_CODE_SUBAGENT_MODEL` cost ceiling** | §1 | spawn-contract + settings |
| 6 | **Subagent CANNOT spawn subagent** → orchestrator sống main | §1 | SKILL.md explicit |
| 7 | **Provenance + trust tier cho lesson** (chống memory poisoning) | §2 | Task 4-7 |
| 8 | **Critique local_reason + global_reason** khi ghi lesson | §2 | Task 4 |
| 9 | **pass@k vs pass^k** trong harness (regression dùng pass^k=100%) | §3 | Task 8 |
| 10 | **Eval-driven: define evals trước code** | §3 | Task 8 golden |
| 11 | **CoALA 4-tier memory** (episodic+semantic hybrid, consolidation 50-200 episodes) | §2 | Task 7 |
| 12 | **GitNexus impact làm provider graph chính** | §5 | Task 9 |
| 13 | **Verify = code không phải câu hỏi** (gradient descent vs random walk) | §4 | Task 16 |
| 14 | **Convergence criteria test-defined > judge-defined** | §4 | VERIFY_BATCH_GATE |
