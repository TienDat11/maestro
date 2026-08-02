# Agentic Loops Research — 2026-07-11

40+ sources, 30+ cited. Key findings for Maestro rebuild.

## 1. Agentic Loops
- **ReAct** (Yao 2022) là foundational: think→act→observe→repeat
- **LangGraph**: stateful directed graph, conditional edges, checkpoint for recovery
- **MetaGPT** (arxiv 2308.00352): SOP per role (PM→Architect→Engineer), assembly-line paradigm
- **Extended ReAct** (OpenDev): 6 phases per turn incl pre-check, self-critique, separate thinking-only LLM
- **Differentiator**: graph explicitness, role specialization, separation of reasoning from action

## 2. Multi-Agent Orchestration
- 4 patterns: Supervisor (hierarchical), Peer-to-Peer (swarm), Blackboard (shared-state), Pipeline (sequential)
- Anthropic rule: START SIMPLE. Single LLM + retrieval before multi-agent.
- **Select**: Supervisor for compliance, Swarm for dynamic, Pipeline for fixed transforms, Blackboard for async
- **Anthropic research pattern**: LeadResearcher spawns subagents with objective/output/tools, synthesizes

## 3. Loop Closure
- Mechanical detection, not prompt-level: count identical tool calls, poll-no-progress, ping-pong
- **Typed Tool-Loop Detector**: 5 rules (generic-repeat, unknown-tool, poll-no-progress, ping-pong, circuit-breaker)
- **AgentTelemetry**: 75% of SWE-bench instances fail from reasoning loops, not action loops
- Per-tool caps + per-agent iteration limits + structured error on trip

## 4. Verification Gates
- **Golden rule**: agent never grades own work. Separate model, separate context, separate tools.
- **Default-FAIL contract**: every criterion starts false, agent cannot mark passing without opening evidence
- **jingu-trust-gate**: 4-stage (validateStructure→bindSupport→evaluateUnit→detectConflicts), deterministic
- **Generator-Evaluator harness** (Anthropic): builder (with Write tools) → evaluator (read-only) → findings → rebuild
- Max 3 refinement attempts, then graceful accept

## 5. Context Window Management
- **Compaction**: at 95% capacity, compress trajectory (preserve decisions, code, bugs; discard redundant tool output)
- **Slipstream** (arxiv 2605.08580): async compaction, judge validates, +8.8pp accuracy, -39.7% latency
- **SelfCompact** (arxiv 2606.23525): model decides when to compact, 30-70% lower token cost
- **CWL** (arxiv 2606.11213): structured eviction (user turns last, active reasoning preserved, completed actions shed first)
- **Per-agent token budgets** prevent starvation

## 6. Feedback Loops
- **ECHO** (arxiv 2510.10304): hindsight experience replay for language agents, +80% over vanilla
- **MUSE** (arxiv 2510.08002): hierarchical memory module, continuous improvement, new SOTA on TAC
- **EvolveR** (arxiv 2510.16079): offline self-distillation → online interaction → policy reinforcement
- **ERL** (arxiv 2603.24639): reusable heuristics pool from single-attempt trajectories
- **CER** (ACL 2025): contextual experience replay, +51% on WEBARENA

## 7. Degradation Patterns
- **Circuit breaker**: per-provider (not global), open at 30% error rate, cooldown with trial calls
- **Bulkhead**: per-agent concurrency + token budget isolation
- **Blast radius**: halt signal in shared state, semantic verification gate between agent pairs
- **Typed degraded output**: `degraded: True` — downstream agents contractually required to handle
- **Idempotency tokens**: deduplicate at receiver, version numbers on shared state

## 8. Team Coordination
- **Shared memory > message passing** for production
- **Schema contracts** at every handoff (inputs, outputs, error codes)
- **3 primitives**: shared memory (blackboard), direct messaging, event-driven pub/sub
- **Distributed systems**: vector clocks, CRDTs, partition tolerance — 50 years of research, largely ignored by agent frameworks
- **Batch writes** (128 groups) reduced p95 from 260ms to 90ms
