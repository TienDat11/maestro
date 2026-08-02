# Maestro Phase 2 — Project Memory Commands Implementation Plan

**Target file**: `C:\Users\ADMIN\.claude\skills\maestro\scripts\maestro.mjs` (3835 lines)
**Goal**: Add bootstrap, sourcemap, facts schema upgrade, and pattern tracking commands.

---

## 1. Architecture Summary

### 1.1 Schema Reconciliation Strategy (facts.json)

The runtime currently uses a **flat array** of fact records. SKILL.md describes a **nested object** schema. We resolve this by:

- **Writing** nested-schema objects when `bootstrap` produces facts (since bootstrap knows the schema).
- **Preserving** the existing flat-array CRUD for `add|list|relevant|clear` (which the field relies on).
- **Detecting** format on load: if `parsed` is an array, treat as flat; if it's an object with a `schemaVersion` key, treat as nested. Provide `facts get|set|merge|stale` that work on **both**.

Concretely:

- `loadFacts()` returns `{ format: "array"|"nested", data }`.
- `saveFacts({ format, data })` writes accordingly.
- New ops (`get`, `set`, `merge`, `stale`) operate on nested schema only; if loaded format is "array", they auto-migrate by re-keying `flat[i].key` → `nested.conventions[flat[i].key]` (or similar) and writing back via `bootstrap`'s writer.

### 1.2 Storage Layout

```
.omc/maestro/
  state.json
  eval.jsonl
  lessons.json
  stories.json
  interventions.jsonl
  decisions.json
  facts.json         # array OR nested (auto-detected on load)
  deferred.json
  patterns.json      # NEW: pattern outcome records
  sourcemap.json     # NEW: project fingerprint
  tools.json
```

---

## 2. New Constants (insert after line 47, before `normalizeSig`)

```javascript
const SOURCEMAP_FILE = join(STATE_DIR, "sourcemap.json");  // NEW: project source map fingerprint
const PATTERNS_FILE = join(STATE_DIR, "patterns.json");    // NEW: flow outcome + calibration records
```

Also extend the **imports block** at line 16 to add `createHash`:

```javascript
import { createHash } from "node:crypto";
```

No other new imports required — `spawnSync`, `readFileSync`, etc. are already imported.

---

## 3. New Helper Functions (insert after `safeRead`, ~line 1343)

### 3.1 `computeProjectId()`

```javascript
// ---------------------------------------------------------------------------
// computeProjectId — deterministic fingerprint of the working directory.
// sha256 over package.json (Node) | Cargo.toml | go.mod | pyproject.toml |
// the manifest of detected stack. Falls back to sha256 of all top-level
// manifest filenames concatenated, so a no-manifest repo still has an id.
// ---------------------------------------------------------------------------
function computeProjectId() {
  const candidates = [
    "package.json", "Cargo.toml", "go.mod", "pyproject.toml",
    "setup.cfg", "requirements.txt", "Package.swift", "pom.xml",
    "build.gradle", "build.gradle.kts"
  ];
  const has = (f) => existsSync(join(CWD, f));
  const h = createHash("sha256");
  for (const f of candidates) {
    if (has(f)) {
      h.update(f);                       // include which file we hashed
      h.update("\0");
      h.update(readFileSync(join(CWD, f), "utf8"));
      return h.digest("hex").slice(0, 16);  // 16-char prefix is enough
    }
  }
  // fallback: hash directory listing
  try {
    const entries = readdirSync(CWD).filter(n => !n.startsWith(".") && n !== "node_modules").sort().join("\n");
    h.update(entries);
    return h.digest("hex").slice(0, 16);
  } catch { return "noproject-" + Date.now().toString(36); }
}
```

### 3.2 `getGitCommit()`

```javascript
// ---------------------------------------------------------------------------
// getGitCommit — short HEAD hash or "" if not a git repo. Cross-platform via
// spawnSync. Used by sourcemap for staleness detection.
// ---------------------------------------------------------------------------
function getGitCommit() {
  try {
    const r = spawnSync("git", ["rev-parse", "--short", "HEAD"], {
      cwd: CWD, encoding: "utf8", timeout: 5000
    });
    if (r.status !== 0) return "";
    return (r.stdout || "").trim();
  } catch { return ""; }
}
```

### 3.3 `loadFacts` / `saveFacts` upgrade (replace lines 3269-3273)

```javascript
function loadFacts() {
  if (!existsSync(FACTS_FILE)) return { format: "array", data: [] };
  try {
    const d = JSON.parse(readFileSync(FACTS_FILE, "utf8"));
    if (Array.isArray(d)) return { format: "array", data: d };
    if (d && typeof d === "object" && d.schemaVersion) return { format: "nested", data: d };
    // unknown shape — assume legacy array
    return { format: "array", data: [] };
  } catch { return { format: "array", data: [] }; }
}
function saveFacts(obj) {
  mkdirSync(STATE_DIR, { recursive: true });
  const tmp = FACTS_FILE + ".tmp";
  writeFileSync(tmp, JSON.stringify(obj.data, null, 2), "utf8");
  renameSync(tmp, FACTS_FILE);
}
// Convenience adapter: returns array form for legacy ops.
function loadFactsAsArray() {
  const f = loadFacts();
  if (f.format === "array") return f.data;
  // flatten nested for legacy consumers
  const out = [];
  const d = f.data || {};
  const push = (key, value, where) => out.push({
    id: "F" + (out.length + 1).toString().padStart(3, "0"),
    key, value, where: where || "",
    stack: "", hits: 0, addedAt: new Date().toISOString()
  });
  if (d.projectId) push("projectId", d.projectId, "");
  if (Array.isArray(d.stack)) for (const s of d.stack) push("stack", s, "");
  if (d.testRunner && typeof d.testRunner === "object")
    for (const [k, v] of Object.entries(d.testRunner)) push("testRunner:" + k, v, "");
  if (d.buildCmd) push("buildCmd", d.buildCmd, "");
  if (d.lintCmd) push("lintCmd", d.lintCmd, "");
  if (Array.isArray(d.conventions))
    for (const c of d.conventions) push("convention", c, "");
  return out;
}
```

---

## 4. New Commands

### 4.1 `bootstrapCmd(args)` — insert at line ~3340 (after factsCmd)

```javascript
// ---------------------------------------------------------------------------
// BOOTSTRAP — first-engagement detector. Builds facts.json + sourcemap.json
// from manifest files, sensors, and a shallow src/ scan. Idempotent: re-runs
// overwrite unless --force is required (currently always writes; --force
// skips the "already up-to-date" check).
// ---------------------------------------------------------------------------
function bootstrapCmd(args) {
  const f = parseFlags(args);
  const force = !!f.force;
  const dryRun = !!f["dry-run"];

  const projectId = computeProjectId();
  const commit = getGitCommit();

  // 1. Stack detection — reuse detectStack() so we don't fork logic
  const gates = detectStack();
  const stackHints = new Set();
  const testRunner = {};
  let buildCmd = "", lintCmd = "", typecheckCmd = "";

  for (const g of gates) {
    stackHints.add(g.kind);
    if (g.kind === "test" && !testRunner[g.id]) testRunner[g.id] = g.cmd;
    if (g.kind === "build" && !buildCmd) buildCmd = g.cmd;
    if (g.kind === "lint" && !lintCmd) lintCmd = g.cmd;
    if (g.kind === "typecheck" && !typecheckCmd) typecheckCmd = g.cmd;
  }
  // Stack names from manifest presence
  const stack = [];
  const has = (p) => existsSync(join(CWD, p));
  if (has("package.json")) stack.push("node");
  if (has("tsconfig.json")) stack.push("typescript");
  if (has("Cargo.toml")) stack.push("rust");
  if (has("go.mod")) stack.push("go");
  if (has("pyproject.toml") || has("requirements.txt")) stack.push("python");
  if (has("Package.swift")) stack.push("swift");

  // 2. Convention scan: top-level dirs (depth 1) under src/ or repo root
  const conventions = [];
  const scanDirs = ["src", "lib", "app", "internal", "cmd", "pkg"];
  const seenDirs = new Set();
  for (const d of scanDirs) {
    const full = join(CWD, d);
    if (!existsSync(full)) continue;
    try {
      const entries = readdirSync(full, { withFileTypes: true })
        .filter(e => e.isDirectory() && !e.name.startsWith(".") && !e.name.startsWith("_"))
        .map(e => e.name);
      for (const e of entries.slice(0, 8)) {
        const sig = `${d}/${e}`;
        if (!seenDirs.has(sig)) { seenDirs.add(sig); conventions.push(sig); }
      }
    } catch { /* unreadable — skip */ }
  }

  // 3. Auth patterns (lightweight grep over src/**/*.{ts,js,py,go,rs})
  const authSignals = [];
  try {
    const r = spawnSync("git", ["ls-files", "src"], { cwd: CWD, encoding: "utf8", timeout: 5000 });
    if (r.status === 0) {
      const files = (r.stdout || "").split("\n").filter(f => /\.(ts|js|py|go|rs)$/.test(f)).slice(0, 200);
      for (const file of files) {
        try {
          const body = readFileSync(join(CWD, file), "utf8").slice(0, 50000);
          if (/\b(jwt|jsonwebtoken|passport|oauth|session\.store|bcrypt|argon)\b/i.test(body)) {
            authSignals.push({ file, hints: "auth-middleware" });
          }
          if (/\b(rate.?limit|throttle)\b/i.test(body)) authSignals.push({ file, hints: "rate-limit" });
        } catch { /* skip unreadable */ }
      }
    }
  } catch { /* no git — skip */ }

  // 4. Build facts.json (nested)
  const nested = {
    schemaVersion: 1,
    projectId,
    stack: stack.length ? stack : ["unknown"],
    testRunner,
    buildCmd, lintCmd, typecheckCmd,
    conventions: conventions.slice(0, 30),
    patterns: {},
    bootstrappedAt: new Date().toISOString(),
    bootstrappedFrom: commit || null
  };

  // 5. Build sourcemap.json
  const sourcemap = {
    projectId,
    gitCommit: commit,
    stack, gates,
    conventions: conventions.slice(0, 30),
    authSignals: authSignals.slice(0, 50),
    sensorSummary: gates.map(g => ({ id: g.id, kind: g.kind, cmd: g.cmd })),
    createdAt: new Date().toISOString()
  };

  if (dryRun) {
    print({ ok: true, dryRun: true, projectId, facts: nested, sourcemap });
    return;
  }

  // Idempotency: skip if sourcemap exists with same projectId+commit (unless --force)
  if (!force && existsSync(SOURCEMAP_FILE)) {
    try {
      const existing = JSON.parse(readFileSync(SOURCEMAP_FILE, "utf8"));
      if (existing.projectId === projectId && existing.gitCommit === commit) {
        // still rewrite facts (may have evolved), but signal no-op
        saveFacts({ format: "nested", data: nested });
        print({ ok: true, idempotent: true, projectId, hint: "sourcemap up-to-date; facts rewritten" });
        return;
      }
    } catch { /* corrupt — overwrite */ }
  }

  mkdirSync(STATE_DIR, { recursive: true });
  const smTmp = SOURCEMAP_FILE + ".tmp";
  writeFileSync(smTmp, JSON.stringify(sourcemap, null, 2), "utf8");
  renameSync(smTmp, SOURCEMAP_FILE);
  saveFacts({ format: "nested", data: nested });

  print({ ok: true, projectId, bootstrapped: true, factsWritten: true, sourcemapWritten: true });
}
```

### 4.2 `sourcemapCmd(args)` — insert after bootstrapCmd

```javascript
// ---------------------------------------------------------------------------
// SOURCEMAP — verify, view, or rebuild the project source map.
//   --check   exit 0 if map exists + projectId+commit match; 1 if stale; 2 if missing
//   --force   rebuild (delegates to bootstrap --force)
//   --view    print the full sourcemap
// ---------------------------------------------------------------------------
function sourcemapCmd(args) {
  const f = parseFlags(args);

  if (f.force) { bootstrapCmd(["--force"]); return; }

  if (f.view) {
    if (!existsSync(SOURCEMAP_FILE)) { print({ error: "sourcemap not found; run `maestro bootstrap`" }); process.exitCode = 2; return; }
    print(JSON.parse(readFileSync(SOURCEMAP_FILE, "utf8")));
    return;
  }

  // default: --check
  if (!existsSync(SOURCEMAP_FILE)) {
    print({ ok: false, reason: "missing", hint: "run: maestro bootstrap" });
    process.exitCode = 2;
    return;
  }
  let sm;
  try { sm = JSON.parse(readFileSync(SOURCEMAP_FILE, "utf8")); }
  catch { print({ ok: false, reason: "corrupt" }); process.exitCode = 2; return; }

  const curId = computeProjectId();
  const curCommit = getGitCommit();
  const stale = sm.projectId !== curId || (sm.gitCommit && curCommit && sm.gitCommit !== curCommit);
  if (stale) {
    print({ ok: false, reason: "stale", expected: { projectId: sm.projectId, gitCommit: sm.gitCommit }, actual: { projectId: curId, gitCommit: curCommit }, hint: "run: maestro bootstrap --force" });
    process.exitCode = 1;
    return;
  }
  print({ ok: true, projectId: sm.projectId, gitCommit: sm.gitCommit, gateCount: (sm.gates || []).length, createdAt: sm.createdAt });
}
```

### 4.3 `factsCmd` extension — insert **before** the final unknown-op error at line 3338

Add new branches to the existing `factsCmd`:

```javascript
// ---- NEW: get/set/merge/stale operate on nested schema ----
if (op === "get") {
  const key = rest[0];
  if (!key) { print({ error: "facts get requires <key>" }); process.exitCode = 2; return; }
  const f = loadFacts();
  if (f.format !== "nested") {
    // try legacy array
    const arr = f.data;
    const hit = arr.find(x => x.key === key);
    print(hit ? { format: "array", key, value: hit.value } : { format: "array", key, value: null });
    return;
  }
  const v = key.split(".").reduce((o, k) => (o ? o[k] : undefined), f.data);
  print({ format: "nested", key, value: v === undefined ? null : v });
  return;
}
if (op === "set") {
  const key = rest[0];
  const valueStr = rest.slice(1).join(" ");
  if (!key || !valueStr) { print({ error: "facts set requires <key> <value>" }); process.exitCode = 2; return; }
  let value;
  try { value = JSON.parse(valueStr); } catch { value = valueStr; }
  const f = loadFacts();
  if (f.format !== "nested") {
    // migrate on first set
    f.format = "nested";
    f.data = {
      schemaVersion: 1,
      projectId: computeProjectId(),
      stack: [], testRunner: {}, conventions: [], patterns: {}
    };
  }
  // support dotted keys: "testRunner.jest" → data.testRunner.jest
  const parts = key.split(".");
  let cursor = f.data;
  for (let i = 0; i < parts.length - 1; i++) {
    if (typeof cursor[parts[i]] !== "object" || cursor[parts[i]] === null) cursor[parts[i]] = {};
    cursor = cursor[parts[i]];
  }
  cursor[parts[parts.length - 1]] = value;
  f.data.updatedAt = new Date().toISOString();
  saveFacts(f);
  print({ ok: true, key, value });
  return;
}
if (op === "merge") {
  const jsonStr = rest.join(" ");
  if (!jsonStr) { print({ error: "facts merge requires <json>" }); process.exitCode = 2; return; }
  let patch;
  try { patch = JSON.parse(jsonStr); }
  catch { print({ error: "facts merge: invalid JSON" }); process.exitCode = 2; return; }
  const f = loadFacts();
  if (f.format !== "nested") {
    f.format = "nested";
    f.data = { schemaVersion: 1, projectId: computeProjectId(), stack: [], testRunner: {}, conventions: [], patterns: {} };
  }
  f.data = { ...f.data, ...patch };
  f.data.updatedAt = new Date().toISOString();
  saveFacts(f);
  print({ ok: true, merged: Object.keys(patch) });
  return;
}
if (op === "stale") {
  // Show facts older than N days (default 14)
  const days = Number(f.days || (parseFlags(rest).days || 14));
  const cutoff = Date.now() - days * 86400_000;
  const f = loadFacts();
  if (f.format !== "nested") { print({ format: "array", hint: "stale requires nested schema; run bootstrap", stale: [] }); return; }
  const stale = [];
  const check = (obj, path) => {
    if (!obj || typeof obj !== "object") return;
    if (Array.isArray(obj)) { obj.forEach((v, i) => check(v, path + "[" + i + "]")); return; }
    for (const [k, v] of Object.entries(obj)) {
      if (k === "bootstrappedAt" || k === "updatedAt" || k === "addedAt") continue;
      if (v && typeof v === "object" && typeof v.addedAt === "string") {
        const t = Date.parse(v.addedAt);
        if (!Number.isNaN(t) && t < cutoff) stale.push({ path: path + "." + k, addedAt: v.addedAt, ageDays: Math.round((Date.now() - t) / 86400_000) });
      } else if (v && typeof v === "object") {
        check(v, path + "." + k);
      }
    }
  };
  check(f.data, "");
  print({ days, staleCount: stale.length, stale });
  return;
}
```

Also extend the error line at 3338:

```javascript
print({ error: `unknown facts op '${op}'`, ops: ["add", "list", "relevant", "clear", "get", "set", "merge", "stale"] });
```

### 4.4 `loadPatterns` / `savePatterns` + `patternCmd` — insert after deferredCmd

```javascript
function loadPatterns() {
  if (!existsSync(PATTERNS_FILE)) return [];
  try { const d = JSON.parse(readFileSync(PATTERNS_FILE, "utf8")); return Array.isArray(d) ? d : []; } catch { return []; }
}
function savePatterns(arr) { mkdirSync(STATE_DIR, { recursive: true }); const tmp = PATTERNS_FILE + ".tmp"; writeFileSync(tmp, JSON.stringify(arr, null, 2), "utf8"); renameSync(tmp, PATTERNS_FILE); }

// ---------------------------------------------------------------------------
// PATTERN — record + suggest flow outcome metrics.
//   record <flow-id>   append an outcome record (whatWorked/whatStruggled/reviewCodeRounds)
//   suggest <flow-type>  return calibrated hints based on prior runs
//   list [--flow-type X]   show all records
//   clear                  drop all (testing only)
// ---------------------------------------------------------------------------
function patternCmd(args) {
  const [op, ...rest] = args;
  const records = loadPatterns();

  if (op === "record") {
    const flowId = rest[0];
    if (!flowId) { print({ error: "pattern record requires <flow-id>" }); process.exitCode = 2; return; }
    const f = parseFlags(rest.slice(1));
    const rec = {
      id: "P" + (records.length + 1).toString().padStart(3, "0"),
      flowId,
      flowType: f.type || f["flow-type"] || "unknown",
      completedAt: new Date().toISOString(),
      whatWorked: f.worked || "",
      whatStruggled: f.struggled || "",
      reviewCodeRounds: Number(f.reviewRounds || f.rounds || 0),
      durationMs: Number(f.durationMs || 0)
    };
    records.push(rec);
    if (records.length > 200) records.splice(0, records.length - 200);
    savePatterns(records);
    print({ ok: true, pattern: rec });
    return;
  }

  if (op === "list") {
    const f = parseFlags(rest);
    const ft = f.type || f["flow-type"];
    const filtered = ft ? records.filter(r => r.flowType === ft) : records;
    print({ count: filtered.length, records: filtered });
    return;
  }

  if (op === "suggest") {
    const flowType = rest[0];
    if (!flowType) { print({ error: "pattern suggest requires <flow-type>" }); process.exitCode = 2; return; }
    const matching = records.filter(r => r.flowType === flowType);
    if (matching.length === 0) {
      print({ flowType, sampleSize: 0, hint: "no prior records; using default ceiling", suggestedLoopCeiling: 3, avgReviewCodeRounds: null });
      return;
    }
    const rounds = matching.map(r => r.reviewCodeRounds).filter(n => Number.isFinite(n) && n > 0);
    const avgRounds = rounds.length ? rounds.reduce((a, b) => a + b, 0) / rounds.length : null;
    // Calibration: suggestedLoopCeiling = ceil(avg * 1.5), min 2, max 8
    const ceiling = avgRounds == null ? 3 : Math.max(2, Math.min(8, Math.ceil(avgRounds * 1.5)));
    // Common struggle signal: substring match on whatStruggled
    const struggles = matching.map(r => r.whatStruggled).filter(Boolean);
    const commonStruggle = struggles.length > 1 ? struggles.sort((a, b) => b.length - a.length)[0].slice(0, 200) : null;
    print({
      flowType,
      sampleSize: matching.length,
      avgReviewCodeRounds: avgRounds == null ? null : Math.round(avgRounds * 100) / 100,
      suggestedLoopCeiling: ceiling,
      commonStruggle,
      hint: avgRounds == null ? "calibrate after 3+ runs" : `prior avg ${avgRounds.toFixed(2)} review rounds → ceiling ${ceiling}`
    });
    return;
  }

  if (op === "clear") { savePatterns([]); print({ ok: true, cleared: true }); return; }

  print({ error: `unknown pattern op '${op}'`, ops: ["record", "suggest", "list", "clear"] });
  process.exitCode = 2;
}
```

---

## 5. Switch Dispatch Updates (lines 3749-3832)

Add three new cases. Insert near `facts` and `deferred`:

```javascript
case "bootstrap": bootstrapCmd(rest); break;
case "sourcemap": sourcemapCmd(rest); break;
case "pattern":   patternCmd(rest); break;
```

Place them between `case "deferred":` and `case "state":` (around line 3766) so memory-related commands cluster.

---

## 6. Help Text Updates (line 3669-3716)

Add three lines after the `facts` line:

```
node maestro.mjs bootstrap [--force] [--dry-run]  First-engagement detector: writes facts.json + sourcemap.json
node maestro.mjs sourcemap [--check|--force|--view]  Verify, rebuild, or view project source map
node maestro.mjs pattern <record|suggest|list|clear> <flow-id> [--type T --worked "..." --struggled "..." --reviewRounds N]
                                                  Record flow outcomes + calibrated suggestions
```

---

## 7. Schemas (Final)

### 7.1 `sourcemap.json`

```json
{
  "projectId": "abc123def456",         // sha256 prefix of manifest
  "gitCommit": "1a2b3c4",              // short HEAD, "" if no git
  "stack": ["node", "typescript"],
  "gates": [                           // from detectStack()
    { "id": "test", "kind": "test", "cmd": "npm test", "source": "package.json" }
  ],
  "conventions": ["src/auth", "src/api"],
  "authSignals": [{ "file": "src/middleware/auth.ts", "hints": "auth-middleware" }],
  "sensorSummary": [{ "id": "test", "kind": "test", "cmd": "npm test" }],
  "createdAt": "2026-06-30T12:34:56.000Z"
}
```

### 7.2 `facts.json` (nested form, written by `bootstrap` and `set/merge`)

```json
{
  "schemaVersion": 1,
  "projectId": "abc123def456",
  "stack": ["node", "typescript"],
  "testRunner": { "test": "npm test" },
  "buildCmd": "npm run build",
  "lintCmd": "npm run lint",
  "typecheckCmd": "npx tsc --noEmit",
  "conventions": ["src/auth", "src/api"],
  "patterns": {},
  "bootstrappedAt": "2026-06-30T12:34:56.000Z",
  "bootstrappedFrom": "1a2b3c4",
  "updatedAt": "2026-06-30T12:34:56.000Z"
}
```

### 7.3 `patterns.json`

```json
[
  {
    "id": "P001",
    "flowId": "FEATURE-001",
    "flowType": "FEATURE",
    "completedAt": "2026-06-30T12:34:56.000Z",
    "whatWorked": "clear acceptance criteria",
    "whatStruggled": "test mocks for Stripe webhook",
    "reviewCodeRounds": 3,
    "durationMs": 240000
  }
]
```

---

## 8. Acceptance Criteria

| Command | Input | Expected Output | Exit Code |
|---|---|---|---|
| `bootstrap` | clean cwd | `{ ok:true, projectId, bootstrapped:true, factsWritten:true, sourcemapWritten:true }`; both files on disk | 0 |
| `bootstrap --force` | existing sourcemap | rewrites both files | 0 |
| `bootstrap --dry-run` | any | prints nested + sourcemap JSON, writes nothing | 0 |
| `bootstrap` (idempotent rerun) | same projectId+commit | `{ ok:true, idempotent:true, projectId, hint:"sourcemap up-to-date; facts rewritten" }` | 0 |
| `sourcemap --check` | stale commit | `{ ok:false, reason:"stale", expected:{...}, actual:{...}, hint:"run: maestro bootstrap --force" }` | 1 |
| `sourcemap --check` | missing | `{ ok:false, reason:"missing", hint:"run: maestro bootstrap" }` | 2 |
| `sourcemap --check` | fresh | `{ ok:true, projectId, gitCommit, gateCount, createdAt }` | 0 |
| `sourcemap --view` | exists | prints full sourcemap JSON | 0 |
| `sourcemap --force` | any | invokes bootstrap --force, prints bootstrap result | 0 |
| `facts add --key K --value V` | flat mode | appends/replaces flat entry (legacy behavior preserved) | 0 |
| `facts get testRunner.jest` | nested | `{ format:"nested", key:"testRunner.jest", value:"..." }` | 0 |
| `facts get K` | flat mode | `{ format:"array", key, value }` | 0 |
| `facts set testRunner.jest "npx jest"` | nested | `{ ok:true, key, value }`; persists | 0 |
| `facts set testRunner.jest "..."` | flat mode | migrates to nested on first set | 0 |
| `facts merge '{"buildCmd":"npm run build:prod"}'` | nested | `{ ok:true, merged:["buildCmd"] }` | 0 |
| `facts stale --days 30` | nested | `{ days:30, staleCount, stale:[...] }` | 0 |
| `pattern record FEATURE-001 --type FEATURE --reviewRounds 3 --worked "clear specs" --struggled "stripe mocks"` | empty | appends record, prints `{ ok:true, pattern:{...} }` | 0 |
| `pattern suggest FEATURE` | 5+ records | `{ flowType, sampleSize, avgReviewCodeRounds, suggestedLoopCeiling, commonStruggle, hint }` | 0 |
| `pattern suggest FEATURE` | 0 records | `{ sampleSize:0, suggestedLoopCeiling:3, hint:"no prior records; using default ceiling" }` | 0 |
| `pattern list --type FEATURE` | mixed | filters by flowType | 0 |
| `pattern clear` | any | empties store | 0 |
| existing commands (route/sensors/lessons/facts add/thinking/audit/doctor) | unchanged behavior | no regression | 0 |

---

## 9. Test Scenarios

### 9.1 Manual Smoke Test

```bash
# 1. Setup: a clean tmp dir with package.json + tsconfig.json
mkdir /tmp/maestro-p2-test && cd /tmp/maestro-p2-test
echo '{"name":"p2test","scripts":{"test":"npm test","build":"tsc"}}' > package.json
echo '{}' > tsconfig.json

# 2. Bootstrap
node <maestro>/scripts/maestro.mjs bootstrap
# expect: { ok:true, projectId, bootstrapped:true, ... }

# 3. Inspect sourcemap
node <maestro>/scripts/maestro.mjs sourcemap --view | head -40
# expect: projectId matches bootstrap output

# 4. Verify facts
node <maestro>/scripts/maestro.mjs facts get projectId
# expect: { format:"nested", key:"projectId", value:"<id>" }

# 5. Idempotent rerun
node <maestro>/scripts/maestro.mjs bootstrap
# expect: idempotent:true

# 6. Force
node <maestro>/scripts/maestro.mjs bootstrap --force
# expect: bootstrapped:true (no idempotent flag)

# 7. Check
node <maestro>/scripts/maestro.mjs sourcemap --check
# expect: ok:true

# 8. Stale check: change commit
echo "x" >> package.json
node <maestro>/scripts/maestro.mjs sourcemap --check
# expect: ok:false, reason:"stale"

# 9. Facts ops
node <maestro>/scripts/maestro.mjs facts set customKey '"customVal"'
node <maestro>/scripts/maestro.mjs facts get customKey
# expect: format:nested, value:customVal

# 10. Facts merge
node <maestro>/scripts/maestro.mjs facts merge '{"extra":{"k":"v"}}'
node <maestro>/scripts/maestro.mjs facts get extra.k
# expect: v

# 11. Stale
node <maestro>/scripts/maestro.mjs facts stale --days 1
# expect: at least bootstrappedAt shows >1 day old

# 12. Patterns
node <maestro>/scripts/maestro.mjs pattern record FEAT-001 --type FEATURE --reviewRounds 3 --worked "x" --struggled "y"
node <maestro>/scripts/maestro.mjs pattern suggest FEATURE
# expect: avgReviewCodeRounds=3, suggestedLoopCeiling=5

# 13. Dry run
node <maestro>/scripts/maestro.mjs bootstrap --dry-run
# expect: dryRun:true, no files written

# 14. Legacy compat
echo '[{"id":"F001","key":"legacy","value":"x","where":"","stack":"","hits":0,"addedAt":"2026-01-01T00:00:00Z"}]' > .omc/maestro/facts.json
node <maestro>/scripts/maestro.mjs facts list
# expect: [{F001}] preserved
```

### 9.2 Regression Tests (must still work)

```bash
node <maestro>/scripts/maestro.mjs route "add a button"
node <maestro>/scripts/maestro.mjs sensors --detect-only
node <maestro>/scripts/maestro.mjs facts add --key "test" --value "v"
node <maestro>/scripts/maestro.mjs lessons add --rule "r"
node <maestro>/scripts/maestro.mjs help
node <maestro>/scripts/maestro.mjs doctor
node <maestro>/scripts/maestro.mjs audit
```

All must produce unchanged output shape and exit 0.

---

## 10. Risk Areas & Mitigations

| Risk | Likelihood | Mitigation |
|---|---|---|
| `crypto.createHash` not in Node ESM | Low | Standard Node 16+ has it via `node:crypto`; already ESM-imported in other OMC scripts |
| `detectStack()` runs slow on huge repos | Medium | Bootstrap already caps at 200 files for auth scan; sensor detection is file-exists-only |
| Existing `facts.json` consumers break on schema upgrade | High | `loadFacts()` auto-detects format; legacy `add|list|relevant|clear` continue to read/write `format:"array"`; only NEW ops (`get|set|merge|stale`) operate on nested |
| `git ls-files src` returns nothing (no src/) | Low | Wrapped in `try/catch`; authSignals stays empty array |
| `bootstrap --force` clobbers user-edited facts | Medium | Document in help; idempotent re-run (no flag) preserves edits to nested keys not touched by bootstrap. Add an explicit warning in `--force` |
| Concurrent writes to sourcemap.json | Low | Use `.tmp + renameSync` (atomic on POSIX, near-atomic on Windows); same pattern as existing atomic writes |
| Schema drift between SKILL.md and code | High | This plan reconciles; future SKILL.md updates must mirror `schemaVersion: 1` shape |
| `parseFlags` ambiguity: `pattern record FEAT-001 --type FEATURE` — `--type` after positional arg | Low | `parseFlags` scans the array regardless of position; the first positional (`FEAT-001`) is captured before flags are parsed. Confirmed by reading `parseFlags` at line 2323 |
| `facts set` overwrites dotted-path value type inconsistently | Medium | Document that `set` always replaces at the deepest segment (no deep merge); `merge` is the deep-merge op |
| `sourcemap --check` returns exit 1 — drives CI gating | Low | Document; --check exit codes are: 0=fresh, 1=stale, 2=missing/corrupt |

---

## 11. Order of Implementation (Haiku-Friendly Sequence)

1. **Imports + constants** (line 16, 47): add `createHash`, `SOURCEMAP_FILE`, `PATTERNS_FILE`.
2. **Helpers** (after line 1343): `computeProjectId()`, `getGitCommit()`.
3. **Load/save upgrade** (replace lines 3269-3273): `loadFacts`/`saveFacts` return `{format, data}`; add `loadFactsAsArray()`.
4. **`bootstrapCmd`** (after factsCmd, ~line 3341): full bootstrap.
5. **`sourcemapCmd`** (after bootstrapCmd): three sub-modes.
6. **`factsCmd` extensions** (before line 3338): add `get|set|merge|stale`; update error line ops array.
7. **`patternCmd`** (after deferredCmd): full pattern lifecycle.
8. **Switch dispatch** (line 3765): add `bootstrap`, `sourcemap`, `pattern` cases.
9. **Help text** (line 3685+): add three lines.
10. **Run all smoke + regression tests** from §9.

---

## 12. Estimated Lines of Code

| Section | Lines added |
|---|---|
| Imports + constants | 4 |
| computeProjectId + getGitCommit | ~35 |
| loadFacts/saveFacts upgrade | ~25 |
| bootstrapCmd | ~90 |
| sourcemapCmd | ~30 |
| factsCmd extensions (get/set/merge/stale) | ~70 |
| patternCmd + helpers | ~70 |
| Switch dispatch | 3 |
| Help text | 3 |
| **Total** | **~330 lines** |

Insertion points are explicit so a Haiku executor can apply edits in order without searching.