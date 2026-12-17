# dsh-purge DSH 0.3.0-rc.3 compatibility — Builder verification notes

Date: 2026-12-17. Environment: @deepseek-ai/dsh 0.3.0-rc.3 (web profile). All apply checks used a throwaway copy of the installed @deepseek-ai tree; the real install was not modified.

## Check results

| Check | Result | Note |
|---|---|---|
| manifest | passed | package.json: engines.dsh ^0.3.0-rc.3 (semver satisfies 0.3.0-rc.3 = true), dshTarget 0.3.0-rc.3, engines.node ^24.22.3 \|\| >=26.13.1 (24.22.3 true, 26.13.1 true, 24.0.0 false). dsh.client.inject has 4 existing package names; dsh-client-runtime removed. |
| compat-status harness | passed | `node scripts/compat-status.mjs` exit 0: dshVersion 0.3.0-rc.3, total 82, counts pending 64 / applied 6 / skipped 0 / na 12 / missing_file 0, baselineMatches true. |
| clean-copy patchStatus | passed | unmodified 0.3.0-rc.3 @deepseek-ai copy: pending 64 / applied 6 / skipped 0 / na 12 / missing_file 0. Baseline before adaptation was pending 46 / applied 6 / skipped 18 / na 11 / missing_file 1. |
| clean-copy apply | passed | applyPatches(ALL_PATCHES): after patchStatus applied 70 / na 12; zero skipped; node --check on all 37 changed .js files: 0 errors. |
| apply → revert | passed | from a fresh copy with baseline .dshpurge.bak snapshots: revertAll restored all files (reverted 49) and sha256 equals the clean baseline for all 22260 files (diff 0); patchStatus returns to pending 64 / applied 6 / na 12. |
| idempotency | passed | applying ALL_PATCHES a second time on the applied copy: hash diff 0 (no change). |
| system-prompt/assemble PromptPresentation | passed | removed assembled.tools read from lib/identity.js rewritePromptAssembly return; smoke: rewritePromptAssembly(sample PromptPresentation) returns 5 sections, no tools field, no error. |
| subagent concurrency guard | passed | lib/redteam/tools.js has zero listChildren mentions; liveRunningChildren uses ctx.sessionQuery.observeSession(...).projections.values.subagentCatalog with explicit safe fallback. |
| redteam preset | passed | presets/redteam/agent.cordis.yml has no @deepseek-ai/dsh-workflow-worker-thread reference; removed its disabled row; remaining referenced packages present in 0.3.0-rc.3. |
| docs | passed | README.md / README.zh-CN.md declare dsh 0.3.0-rc.3 (web profile); release-notes.md has an Unreleased 0.3.0-rc.3 adaptation section; historical assessment kept. |

## Baseline JSON

See docs/dsh-0.3.0-rc.3-patch-status.json (82 rows; counts above).
