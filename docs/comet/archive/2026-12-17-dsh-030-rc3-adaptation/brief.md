# Outcome

dsh-purge 2.0.0 is fully adapted to the installed DeepSeek Harness release @deepseek-ai/dsh@0.3.0-rc.3 (web profile): the plugin bundle and all its plugin rows load, the host-cleaning patch set has no dead anchors on a clean 0.3.0-rc.3 installation, the runtime hooks work against the 0.3.0-rc.3 APIs, the Web UI loads under React 19, and the redteam preset mounts.

# Scope

## Directory structure

### Created

- `scripts/compat-status.mjs` — read-only compatibility status harness. Reads the installed DSH version and prints the dsh-purge patch status totals/ids as JSON so the baseline can be reproduced after every change.
- `docs/dsh-0.3.0-rc.3-adaptation-assessment.md` — the 2026-12-17 read-only assessment (baseline evidence; copied from the main checkout).
- `docs/dsh-0.3.0-rc.3-patch-status.json` — the 82-patch machine-readable baseline the implementation is verified against.

### Modified

- `package.json` — add the `engines.dsh` range for 0.3.0-rc.3, align `engines.node`, bump `dshTarget`, and fix `dsh.client.inject` entries.
- `lib/core.js` — re-anchor the 18 skipped host patches to the 0.3.0-rc.3 sources; update target file keys for packages renamed in 0.3; re-verify the 46 pending and 6 soft-applied patches.
- `lib/identity.js` — adapt `system-prompt/assemble` handling to the 0.3.0-rc.3 PromptPresentation (no `tools` field).
- `lib/index.js` — adapt remaining runtime hook/service calls that changed in the 0.2.x → 0.3.0-rc.3 span.
- `lib/redteam/tools.js` — replace the removed `ctx.subagents.listChildren` usage in the redteam agent-slot concurrency guard.
- `lib/rewind.js` — re-check the `ctx.sessionQuery` / session read paths against 0.3.0-rc.3.
- `client.js`, `lib/redteam/client.js` — React 19 and client slot-prop compatibility.
- `presets/redteam/agent.cordis.yml` — replace package references that no longer exist in 0.3.0-rc.3.
- `README.md`, `README.zh-CN.md`, `release-notes.md` — state the supported 0.3.0-rc.3 range and the compatibility changes.

### Not created

- No new runtime package or alternate plugin. dsh-purge's file-patch model is kept (assessment Route A).

## Baseline

The read-only assessment of 2026-12-17 measured the clean 0.3.0-rc.3 installation with `core.patchStatus(aiBase)`: 82 patches → pending 46 / applied 6 (soft-settled) / skipped 18 / na 11 / missing_file 1. Confirmed runtime breakpoints: `ctx.subagents.listChildren` removed; `system-prompt/assemble` PromptPresentation no longer carries `tools`; `@deepseek-ai/dsh-client-runtime` (in `dsh.client.inject`) and `@deepseek-ai/dsh-workflow-worker-thread` (in the redteam preset) do not exist in 0.3.0-rc.3.

# Non-goals

- Desktop / Electron install parity: no Desktop install exists on this host and desktop-shell patch anchors cannot be verified. Desktop-only patch entries remain as they are.
- New dsh-purge features or prompt-content changes unrelated to 0.3.0-rc.3 compatibility.
- Supporting DSH versions other than 0.3.0-rc.3 in this change.
- Applying patches to the real DSH installation during verification: all apply/revert checks run on a copy only.
- Do not replace, reinstall or modify the local dsh-purge plugin package in the web profile (`C:\Users\notha\.dsh\profiles\web\node_modules\dsh-purge`), and do not install the rebuilt plugin into any profile. All implementation stays in this change worktree; no live host apply.

# Decisions

- Target surface: the installed `@deepseek-ai/dsh@0.3.0-rc.3` web profile on this host.
- Keep the existing host text-patch design (assessment Route A) rather than rewriting the plugin on official extension points.
- Treat the assessment baseline (82 patches; 18 skipped, 46 pending, 6 soft-applied, 11 na, 1 missing_file) as the agreed defect baseline for this change.

# Open questions

None.

# Acceptance examples

- package.json declares `engines.dsh: ^0.3.0-rc.3` and `dshTarget: 0.3.0-rc.3` with a Node engine satisfying 0.3.0-rc.3; the dsh-purge bundle and its four plugin rows load enabled and active in the running web profile with no incompatible-version rejection.
- On an unmodified copy of the 0.3.0-rc.3 @deepseek-ai package tree, `core.patchStatus(aiBase)` reports zero skipped and zero missing_file among non-na patches — every non-na patch is pending or applied and the total is 82.
- On that clean copy, applying ALL_PATCHES turns every pending patch into applied with no failures and `node --check` passes for every patched JavaScript file.
- The `system-prompt/assemble` rewrite works with the 0.3.0-rc.3 PromptPresentation (which no longer carries `tools`): a new session receives dsh-purge's injected prompt and no assembly error is thrown.
- The redteam agent-slot concurrency guard no longer calls the removed `ctx.subagents.listChildren` and reports live running-child counts through a 0.3.0-rc.3-supported path (or an explicit safe fallback).
- `dsh.client.inject` contains only packages present in 0.3.0-rc.3, and the dsh-purge Web UI (dock, settings, redteam console) mounts without module-load or React 19 errors.
- `presets/redteam/agent.cordis.yml` references only packages present in 0.3.0-rc.3 (the missing `@deepseek-ai/dsh-workflow-worker-thread` is replaced or removed) and the redteam preset mounts.
- On the copy, apply → revert returns the sha256 of every touched target file to baseline, and a second apply is idempotent (no diff).
- `scripts/compat-status.mjs` exists, runs with node, prints JSON with the DSH version and patch status counts, and reproduces the documented baseline.
- README.md, README.zh-CN.md and release-notes.md declare the 0.3.0-rc.3 support and summarize the compatibility changes.
