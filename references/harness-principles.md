# Harness Engineering Principles (distilled)

Maestro is built on the harness-engineering practice now emerging across the industry
(Martin Fowler / Birgitta Böckeler, LangChain Deep Agents, NVIDIA Elements, Addy Osmani,
deepset). The model only generates text; everything that makes it *reliable* lives in
the harness around it. These are the principles Maestro encodes.

## 1. The harness wraps the model — don't rebuild the model loop
Claude Code already provides the execution harness (agent loop, tool dispatch, context
management, hooks). Maestro is a **domain harness** on top of it: routing, lanes,
sensors, model tiering. We do not custom-train models or build our own agent loop —
the model layer is interchangeable; the harness is where the engineering goes.

## 2. Guides (feedforward) and Sensors (feedback)
- **Guides** steer the agent *before* it acts: lane definitions, the cost policy,
  the spec/plan from PLAN/INTERVIEW, AGENTS.md/CLAUDE.md context.
- **Sensors** observe *after* it acts and feed signals back for self-correction.
  `maestro sensors --run` is the deterministic sensor; its FAIL `tail` text is written
  for LLM consumption ("a positive kind of prompt injection") so the executor can fix itself.

## 3. Two classes of control: computational vs inferential
- **Computational** (CPU, deterministic, ms–s, reliable): tests, linters, type checkers,
  structural analysis. Cheap enough to run on every change. → `maestro sensors`.
- **Inferential** (LLM-as-judge, slower, non-deterministic, richer): Opus reading the
  returned context and judging it against the spec. Use a strong model here precisely
  because the judgment is semantic, not mechanical.

Run computational first (cheap filter); only spend inferential review on work that
already passed the deterministic gate.

## 4. Model tiering is standard practice, not an experiment
Not every step needs the same model. High-reasoning model for planning and judgment;
smaller/faster models for repetitive execution and extraction. As the cost gap between
tiers widens, per-step routing is the default. Maestro's tier map *is* this routing.

## 5. Context engineering: additive, minimal, just-in-time
Start minimal. Add constraints when the agent fails, not preemptively. Inject directory
context and available tools on start (reduces error-prone search). Compact aggressively.
Maestro keeps run-state in `.omc/maestro/state.json` and lane specs on disk so the
window stays lean and a resumed session re-onboards cheaply.

## 6. Self-verification is mandatory, not optional
Models are biased toward their first plausible solution. A verification failure means
output looked right but was wrong and nothing caught it. The fix is always a **feedback
loop** — a test suite, a validator, or a second model reviewing before finalize. This is
the Ralph-Wiggum-loop idea: a hook forces a verification pass before exit. Maestro makes
every lane carry a gate for exactly this reason.

## 7. Separate authoring from review
The writer pass and the review pass are different lanes / different agents. An agent
never self-approves in the same context. Opus reviewing a Sonnet result is the cheap,
reliable version of this.

## 8. Deterministic guardrails for risky actions
Hooks/policy block or require approval for destructive ops (rm -rf, force push, DROP
TABLE, publish). The harness enforces these regardless of what the model "decides".
Maestro's RELEASE and any destructive step require an explicit go/no-go.

## 9. Keep the harness coherent as it grows
Open problem in the field: guides and sensors drifting out of sync or contradicting.
Maestro's mitigation: lane definitions live in **one place** (`scripts/maestro.mjs`
`LANES`) and are mirrored in `references/lanes.md` and `SKILL.md`. When you change a
lane, change the script first — it's the source of truth the commander actually calls.

## 10. Tailor the harness to the model over time
Different models need different prompting and a few rounds of harness iteration to
maximize performance. Treat Maestro as a living harness: when a lane's gate never fires,
ask whether quality is genuinely high or the sensor is inadequate, and tune.

---

### How the principles map to Maestro artifacts
| Principle | Where it lives |
|-----------|----------------|
| Guides | `SKILL.md`, `references/lanes.md`, PLAN/INTERVIEW outputs |
| Computational sensors | `scripts/maestro.mjs sensors` |
| Inferential review | Opus commander gate step |
| Model tiering | `scripts/maestro.mjs cost`, `references/cost-policy.md` |
| Context engineering | `scripts/maestro.mjs state`, on-disk specs |
| Self-verification | per-lane gate + VERIFY/QA lanes |
| Risky-action guardrails | RELEASE gate, commander go/no-go |
