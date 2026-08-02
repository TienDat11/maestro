# Real RL for Multi-Agent Systems — 2026-07-11

14 sources. Key findings for Maestro rebuild.

## Implementable without GPU (do NOW)
| Technique | Approach | Data needed | Priority |
|-----------|----------|-------------|----------|
| MAB Model Routing (LinUCB) | Bandit per LLM/agent, online learning | (features, model, outcome, cost), warm-start 100 | **P0 — deploy today** |
| RL for Tool Selection | Bandit per tool choice, update on outcome | (task_type, tool, outcome, cost), 100+ per tool | **P1** |
| Curriculum RL | Tiered difficulty, promote on 80% pass | 500+ tasks, 3+ tiers | **P1** |
| GRPO data pipeline | Sample N responses, compute group-relative advantage | (prompt, responses[], rewards[]), 1000+ | **P2** |
| DPO preference data | Collect (prompt, chosen, rejected) from sessions | 1000+ pairs | **P2** |
| PRM rule-based | Per-step success logging | 1000+ trajectories | **P2** |

## NOT implementable (need GPU)
- MARL (MADDPG/QMIX/MAPPO): actor-critic networks, cannot proxy via API
- GRPO weight updates: need policy model training
- PRM training: need binary classifier per step
- SPIN self-play: need model fine-tuning

## MAB Thompson Sampling
- 42-48% cost savings, 94-96% quality maintained
- Converges in 2,500-3,500 queries
- LinUCB best for feature-rich contexts

## GRPO insight
- Group-relative advantage can be computed without GPU as orchestration heuristic
- Sample N → score → rank → use ranking to update routing weights

## Curriculum RL
- SEC: treat difficulty selection as MAB
- WebRL: critic score filter, failed = harder seed
- CLPO: real-time difficulty from model's own performance
