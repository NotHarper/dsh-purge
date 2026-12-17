#!/usr/bin/env node
// dsh-purge DSH 0.3.0-rc.3 compatibility baseline harness (read-only).
// Prints the running DSH version and the patch-status totals from core.patchStatus.
// Usage: node scripts/compat-status.mjs
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as core from '../lib/core.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const state = await core.gatherState();
const aiBase = state.ai_base;
if (!aiBase) {
  console.error('compat-status: no @deepseek-ai install found (gatherState().ai_base is empty)');
  process.exit(2);
}
let dshVersion = '';
try {
  dshVersion = JSON.parse(readFileSync(path.resolve(aiBase, '..', '..', 'package.json'), 'utf8')).version || '';
} catch { /* keep empty */ }
const status = await core.patchStatus(aiBase);
const counts = { pending: 0, applied: 0, skipped: 0, na: 0, missing_file: 0 };
for (const value of Object.values(status)) counts[value] = (counts[value] || 0) + 1;
const byId = Object.fromEntries(core.ALL_PATCHES.map((p) => [p.id, p.name]));
const skipped = Object.entries(status).filter(([, v]) => v === 'skipped').map(([id]) => ({ id: Number(id), name: byId[id] }));
const missingFile = Object.entries(status).filter(([, v]) => v === 'missing_file').map(([id]) => ({ id: Number(id), name: byId[id] }));
const baselinePath = path.join(here, '..', 'docs', 'dsh-0.3.0-rc.3-patch-status.json');
let baselineMatches = null;
try {
  const baseline = JSON.parse(readFileSync(baselinePath, 'utf8'));
  baselineMatches = baseline.counts.pending === counts.pending && baseline.counts.applied === counts.applied && baseline.counts.skipped === counts.skipped && baseline.counts.na === counts.na && baseline.counts.missing_file === counts.missing_file;
} catch { /* no baseline file next to the source is fine */ }
const out = { ok: counts.skipped === 0 && counts.missing_file === 0, dshVersion, total: core.ALL_PATCHES.length, counts, skipped, missingFile, baselineMatches };
process.stdout.write(JSON.stringify(out, null, 2) + '\n');
if (!out.ok) process.exit(1);
