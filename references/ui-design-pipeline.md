# UI Design Pipeline — Companion Skills

> For UI/design tasks (landing pages, components, dashboards, styling).
> IMPLEMENT lane: Haiku executor MUST load both skills before coding UI.

## Priority order (load BOTH, apply in this sequence)

| Priority | Skill | Install name | Role |
|----------|-------|-------------|------|
| **1** | `taste-skill` | `design-taste-frontend` | **Full design discipline**: brief inference, 3-dial system, design system mapping, typography + color + layout rules, GSAP/Motion code skeletons, AI-tell ban catalog, 80+ item pre-flight check, redesign protocol. 1207 lines of refined constraints. |
| **2** | `frontend-design` | `frontend-design` | **Creative spark**: bold aesthetic direction, "what makes this unforgettable?", unique fonts + colors. 43-line boost on top of taste-skill's foundation. |

## How they complement

```
taste-skill (FOUNDATION)              frontend-design (SPARK)
─────────────────────────             ─────────────────────────
Brief inference                       "What makes this unforgettable?"
3-dial system (VAR/MOTION/DENSITY)    Bold tone selection
Design system mapping (Carbon/Fluent) Unique font + color ideas
Typography serif discipline           
Color hex ban (no beige+brass)        
Layout rules & hero discipline        
GSAP sticky-stack + horizontal-pan    
Motion/react animations                
AI-tell catalog (em-dash ban, §-nums) 
80+ item pre-flight check             
Redesign protocol                     
```

**Rule:**
- **taste-skill** runs first — gives the complete foundation (dials, system, rules, pre-flight)
- **frontend-design** adds creative edge — pushes toward bold, unique, memorable
- If conflict on aesthetic direction: **frontend-design wins** (creative spark)
- If conflict on quality/constraint: **taste-skill wins** (pre-flight check, AI tells, hex ban, em-dash)

## Executor directive (paste into IMPLEMENT prompts for UI tasks)

```text
Before coding:
1. Load skill `design-taste-frontend` (taste-skill) via Skill tool → get full design discipline
2. Load skill `frontend-design` via Skill tool → get bold creative direction

Apply in order:
- taste-skill gives: dial tuning (VARIANCE/MOTION/DENSITY), design system choice, typography rules,
  color rules, layout rules, motion skeletons, AI-tell bans, pre-flight check
- frontend-design adds: creative vision, "unforgettable" factor, bold aesthetic
- If conflict: frontend-design wins on creative direction; taste-skill wins on everything else
```

## Lane routing

UI tasks hit these lanes regardless of complexity. Always load both skills.

| Lane | Load both skills? | Why |
|------|-------------------|-----|
| IMPLEMENT | YES | Haiku uses them to write UI code |
| FIX | YES | Same standards for fixes |
| ARCHITECT_PLAN | YES (commander consults) | Plan UI architecture with design awareness |
| DISCOVERY | NO | Codebase scanning, no design needed |
