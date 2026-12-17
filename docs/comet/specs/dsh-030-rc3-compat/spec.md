# dsh-purge — DSH 0.3.0-rc.3 compatibility

## Overview

dsh-purge 2.0.0 must work on the installed DeepSeek Harness release `@deepseek-ai/dsh@0.3.0-rc.3` (web profile). "Works" means the plugin bundle loads under the 0.3.0-rc.3 host, the host-cleaning patch set is complete again against 0.3.0-rc.3 sources, the runtime hooks and the Web client use the 0.3.0-rc.3 contracts, and the redteam preset mounts.

## Requirements

### R1 — Version declaration and loadability

- R1.1 `package.json` declares `engines.dsh` as the SemVer range that accepts the running 0.3.0-rc.3 version (the range is copied from the running version, including its prerelease suffix), and `dshTarget` names 0.3.0-rc.3.
- R1.2 `engines.node` accepts the Node.js versions DSH 0.3.0-rc.3 accepts: 24.22.3+ in the 24.x line or 26.13.1+.
- R1.3 `dsh.client.inject` lists only packages that exist in 0.3.0-rc.3 (no `@deepseek-ai/dsh-client-runtime`).
- R1.4 In the running web profile, the dsh-purge bundle is enabled and its four plugin rows (dsh-purge, dsh-purge-redteam, dsh-purge-redteam-store, dsh-purge-redteam-ui) are enabled and active; no incompatible-version rejection.

### R2 — Host patch anchors recover on 0.3.0-rc.3

- R2.1 All 82 ALL_PATCHES entries keep their ids and layers; compatibility work does not silently delete existing functionality.
- R2.2 On an unmodified copy of the 0.3.0-rc.3 @deepseek-ai package tree, `core.patchStatus(aiBase)` reports zero `skipped` and zero `missing_file` among non-na patches: every non-na patch is `pending` or `applied` and the total is 82.
- R2.3 Each re-anchored patch preserves the original behaviour at its 0.3.0-rc.3 source location (not a no-op, not merely deleting the patch).
- R2.4 `targetFiles(aiBase)` resolves the renamed 0.3.0-rc.3 packages instead of the old paths (for example the tool-registry packages).

### R3 — Apply and revert integrity

- R3.1 On the copy, applying ALL_PATCHES turns every pending patch into applied with zero failures.
- R3.2 `node --check` succeeds for every patched JavaScript file.
- R3.3 Applying twice is idempotent (no diff); apply → revert returns the sha256 of every touched target file to the baseline.
- R3.4 The existing backup (.dshpurge.bak) behaviour is preserved.

### R4 — Prompt assembly runtime (system-prompt/assemble)

- R4.1 The dsh-purge `system-prompt/assemble` handler accepts the 0.3.0-rc.3 PromptPresentation, which no longer carries a `tools` field.
- R4.2 The handler does not read or write `assembled.tools`.
- R4.3 A new session receives dsh-purge's injected prompt and throws no assembly error.

### R5 — Subagent concurrency guard

- R5.1 The redteam agent-slot concurrency guard does not call the removed `ctx.subagents.listChildren`.
- R5.2 It reports live running-child counts through a 0.3.0-rc.3-supported path (sessionQuery observation/subagentCatalog) or an explicit safe fallback.

### R6 — Web client compatibility

- R6.1 The Web client no longer depends on a missing `dsh.client.inject` package and mounts under React 19 without module-load or React errors.
- R6.2 The slot surfaces used by dsh-purge (conversation.input.right, shell.overlay, sidebar.footer.action, conversation.session.header.utilities) continue to render; the dock, settings page and redteam console work.

### R7 — Redteam preset

- R7.1 `presets/redteam/agent.cordis.yml` references only packages present in 0.3.0-rc.3; the missing `@deepseek-ai/dsh-workflow-worker-thread` reference is replaced or removed.
- R7.2 The redteam preset mounts.

### R8 — Compatibility status harness and documentation

- R8.1 `scripts/compat-status.mjs` exists, runs with node, prints JSON with the DSH version and the patch-status counts, and reproduces the documented baseline.
- R8.2 README.md, README.zh-CN.md and release-notes.md declare 0.3.0-rc.3 support and summarize the compatibility changes.

## Verification notes

All apply/revert checks are performed on a throwaway copy of the installed 0.3.0-rc.3 @deepseek-ai package tree; the real installation is never modified by verification. Baseline numbers come from `docs/dsh-0.3.0-rc.3-patch-status.json` (82 rows: pending 46, applied 6, skipped 18, na 11, missing_file 1, measured 2026-12-17).
