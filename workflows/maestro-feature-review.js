#!/usr/bin/env node
// maestro-feature-review.js — bundled Workflow tool script.
// Runs the FEATURE flow as a multi-phase workflow: haiku workers fan out discovery + test
// generation + execution, the brain (commander tier) does synthesis/plan/review.
//
// ANTI-REGRESSION GUARD (v4.3): before ANY agent() spawn this script emits a preflight
// echo naming the resolved model. If the user sees opus-4.8 in their gateway while this
// script declared haiku/sonnet, the alias resolution is broken and they must abort.
// This is the structural fix for the model-ambiguity bug (workflow w8rse1cw6).

export const meta = {
  name: 'maestro-feature-review',
  description: 'End-to-end FEATURE flow as a Workflow: haiku discovery+exec, commander synthesis+review',
  phases: [
    { title: 'Preflight', detail: 'echo resolved model aliases so the user can catch misrouting' },
    { title: 'Discovery', detail: 'haiku workers fan out across the change area' },
    { title: 'Synthesis', detail: 'commander reads all discovery packs, writes problem+approach' },
    { title: 'Review', detail: 'commander 5-axis review of the synthesized change set' },
  ],
}

// PREFLIGHT — print the model each tier alias resolves to via the maestro CLI.
// The commander reads this BEFORE spawning. If it says opus where haiku was wanted, ABORT.
function preflight() {
  const { execSync } = require('node:child_process')
  let models = {}
  try {
    const out = execSync('node scripts/maestro.mjs models list', { cwd: SKILL_ROOT, encoding: 'utf8' })
    models = JSON.parse(out).models || {}
  } catch { /* maestro unavailable */ }
  const resolved = {}
  for (const [tier, m] of Object.entries(models)) {
    resolved[tier] = (m.chain && m.chain[0]) || tier
  }
  // The contract this workflow honors:
  const contract = {
    discoveryTier: 'haiku',
    execTier: 'haiku',
    brainTier: 'opus',
    resolvedAliases: resolved,
    warning: `If your gateway shows opus-4.8 for a worker declared 'haiku', the ANTHROPIC_DEFAULT_HAIKU_MODEL alias is NOT binding in this session. Abort and re-point the alias before continuing — do NOT let it burn opus budget silently.`,
  }
  console.log('PREFLIGHT', JSON.stringify(contract, null, 2))
  return contract
}

phase('Preflight')
const contract = preflight()
log(`Preflight resolved: haiku=${contract.resolvedAliases.haiku} sonnet=${contract.resolvedAliases.sonnet} opus=${contract.resolvedAliases.opus}`)

phase('Discovery')
const FINDINGS = {
  type: 'object',
  properties: {
    summary: { type: 'string' },
    findings: { type: 'array', items: { type: 'object', properties: { finding: { type: 'string' }, evidence: { type: 'string' } }, required: ['finding', 'evidence'] } },
  },
  required: ['summary', 'findings'],
}

const DISCOVERY_AREAS = [
  'map the files + call graph touched by this change; cite path:line',
  'identify invariants + the tests that pin behavior; cite path:line',
  'surface unknowns + anything referenced but undefined',
]

const discovery = await parallel(
  DISCOVERY_AREAS.map((task, i) => () =>
    agent(
      `You are a discovery worker. Task: ${task}. Ground every claim in a file read or grep; cite path:line. Return structured findings.`,
      { label: `discovery-${i}`, phase: 'Discovery', schema: FINDINGS, agentType: 'Explore', model: 'haiku' }
    )
  )
)

const packs = discovery.filter(Boolean)
log(`Discovery: ${packs.length}/${DISCOVERY_AREAS.length} workers returned`)

phase('Synthesis')
const synthesis = await agent(
  `You are the commander brain. Read ALL discovery packs and write ONE problem statement + the approach + the constraints. Each constraint must cite a discovery finding.
DISCOVERY PACKS:
${JSON.stringify(packs, null, 2)}

Return: { problemStatement, approach, constraints:[{rule, source}], notDoing:[] }`,
  { label: 'synthesis', phase: 'Synthesis', schema: {
    type: 'object',
    properties: {
      problemStatement: { type: 'string' },
      approach: { type: 'string' },
      constraints: { type: 'array', items: { type: 'object', properties: { rule: { type: 'string' }, source: { type: 'string' } } } },
      notDoing: { type: 'array', items: { type: 'string' } },
    },
    required: ['problemStatement', 'approach', 'constraints'],
  } }
)

phase('Review')
const review = await agent(
  `You are the commander doing a 5-axis code review (Correctness, Readability, Architecture, Security, Performance). The change set is the synthesis above. Tag every finding Critical|Important|Suggestion|FYI. Approve when it definitely improves code health.
SYNTHESIS:
${JSON.stringify(synthesis, null, 2)}

Return: { verdict:"accept|reject", findings:[{severity, axis, note}], lessons:[] }`,
  { label: 'review', phase: 'Review' }
)

return { synthesis, review, preflight: contract }
