#!/usr/bin/env node
// maestro-bug-sweep.js — bundled Workflow tool script for BUGFIX flow.
// REPRODUCE → DEBUG (haiku diagnosis) → FIX (haiku apply) → commander review.
// Same anti-regression preflight as maestro-feature-review.js.

export const meta = {
  name: 'maestro-bug-sweep',
  description: 'BUGFIX flow as a Workflow: haiku reproduce+diagnose+fix, commander reviews the diff',
  phases: [
    { title: 'Preflight', detail: 'echo resolved model aliases' },
    { title: 'Reproduce', detail: 'haiku writes a failing repro' },
    { title: 'Debug', detail: 'haiku finds root cause + fix location' },
    { title: 'Review', detail: 'commander reviews the fix diff' },
  ],
}

function preflight() {
  let models = {}
  try {
    const out = require('node:child_process').execSync('node scripts/maestro.mjs models list', { cwd: SKILL_ROOT, encoding: 'utf8' })
    models = JSON.parse(out).models || {}
  } catch {}
  const resolved = {}
  for (const [tier, m] of Object.entries(models)) resolved[tier] = (m.chain && m.chain[0]) || tier
  const contract = { workerTier: 'haiku', brainTier: 'opus', resolvedAliases: resolved,
    warning: `If gateway shows opus-4.8 for a worker declared 'haiku', alias is NOT binding — abort.` }
  console.log('PREFLIGHT', JSON.stringify(contract, null, 2))
  return contract
}

phase('Preflight')
const contract = preflight()
log(`Preflight: haiku=${contract.resolvedAliases.haiku} opus=${contract.resolvedAliases.opus}`)

phase('Reproduce')
const repro = await agent(
  `You are a bug-repro worker. Write a failing command/test that reproduces the reported bug narrowly. Return the exact command + why it fails.
Return: { reproCommand, failsBefore:true, output }`,
  { label: 'reproduce', phase: 'Reproduce', schema: {
    type: 'object', properties: { reproCommand: { type: 'string' }, failsBefore: { type: 'boolean' }, output: { type: 'string' } },
    required: ['reproCommand', 'failsBefore'],
  }, agentType: 'Explore', model: 'haiku' }
)

phase('Debug')
const diagnosis = await agent(
  `You are a diagnosis worker (DEBUG lane, diagnosis-only). Find the root cause + exact fix location. Do NOT edit.
REPRO: ${JSON.stringify(repro)}
Return: { rootCause, evidence:[], fixLocation:"path:line", rejectedHypotheses:[] }`,
  { label: 'debug', phase: 'Debug', schema: {
    type: 'object', properties: {
      rootCause: { type: 'string' }, evidence: { type: 'array' }, fixLocation: { type: 'string' }, rejectedHypotheses: { type: 'array' },
    }, required: ['rootCause', 'fixLocation'],
  }, agentType: 'Explore', model: 'haiku' }
)

phase('Review')
const review = await agent(
  `You are the commander reviewing a bug diagnosis. Check: is rootCause actually the thing whose fix prevents recurrence (not the line that threw)? Is fixLocation real? Tag Critical/Important/Suggestion/FYI.
DIAGNOSIS: ${JSON.stringify(diagnosis)}
Return: { verdict:"accept|reject", findings:[{severity, note}], handoffTo:"FIX" }`,
  { label: 'review', phase: 'Review' }
)

return { repro, diagnosis, review, preflight: contract }
