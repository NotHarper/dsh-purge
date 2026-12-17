# dsh-purge → DSH 0.3.0-rc.3 插件适配评估

> 历史文档（适配前只读评估）：文中的 patch 状态是 2026-12-17 适配前基线。适配后的 patchStatus 见 docs/dsh-0.3.0-rc.3-patch-status.json。

- 日期：2026-12-17
- 评估对象：`D:\Code\dsh-purge`（dsh-purge 2.0.0，commit f5b9fb3）
- 目标宿主：本机 `@deepseek-ai/dsh@0.3.0-rc.3`（web profile）
- 性质：只读评估；未修改源码、未 apply 宿主补丁
- 配套机读数据：`docs/dsh-0.3.0-rc.3-patch-status.json`

## 0. 结论速览

**一句话：当前 dsh-purge 2.0.0 在 DSH 0.3.0-rc.3 上「能加载、注入链还在，但宿主清洗层已半失效、并有已确认的运行时 API 断点」——不能把 2.0.0 当作 0.3 版直接发。适配是一次中等规模改造，估计 8–15 人日。**

| 判断 | 依据 |
|---|---|
| 可加载 | plugin_manager：bundle `dsh-purge` enabled/installed；4 个 row（dsh-purge、dsh-purge-redteam、dsh-purge-redteam-store、dsh-purge-redteam-ui）`fiberPhase: active` |
| 宿主清洗层半失效 | `patchStatus`（干净 0.3.0-rc.3 安装）：82 条 patch → pending 46 / applied 6（均为软完成）/ skipped 18 / na 11 / missing_file 1。18 条 skipped 的锚点已全部失配 |
| 运行时 API 有实锤断点 | `ctx.subagents.listChildren` 已被 v0.2.1-rc.2 移除（`lib/redteam/tools.js` 的并发守卫走降级分支）；`system-prompt/assemble` 的 PromptPresentation 不再带 `tools`（`lib/identity.js:1014` 仍返回 `tools: []`）；`dsh.client.inject` 里的 `@deepseek-ai/dsh-client-runtime` 在 0.3.0-rc.3 不存在 |
| 兼容闸门缺失 | 没写 `engines.dsh`；`peerDependencies` 只有 `@deepseek-ai/cordis ^4.0.1`（不是 `@deepseek-ai/dsh-*`，不参与 dsh 兼容判定）→ 任何版本都会被放行 |
| 推荐路线 | 方案 A：保留「宿主文本补丁」的清洗模型，先做 0.3.0-rc.3 单版本适配。先 P0 基线、P1 可加载、P2 运行时、P3 重锚 18 条、P4 复核 46 条、P5 客户端/preset、P6 验收 |

## 1. 基线与实测数据

### 1.1 环境与关键字段

| 项 | 值 |
|---|---|
| 运行中 DSH | `@deepseek-ai/dsh` **0.3.0-rc.3**（`DSH_INSTALL_DIR\package.json`）|
| profile | web（`C:\Users\notha\.dsh\profiles\web`，bundle lists 含 dsh-purge）|
| dsh-purge | 2.0.0；`dshTarget: 0.2.0-rc.2`；`peerDependencies: {"@deepseek-ai/cordis":"^4.0.1"}`；`engines.node: >=18`；**无 engines.dsh** |
| 宿主补丁状态 | 安装的 `@deepseek-ai` 包内没有 dsh-purge 标记、没有 `*.dshpurge.bak` → 这份 0.3.0-rc.3 是干净基线（没 apply 过）。`~/.dsh/dsh-purge/installed-rev` 里残留 `apply:2.0.0` 是旧宿主时代的值，不能当已应用证据。 |
| 包规模 | `@deepseek-ai/dsh/node_modules/@deepseek-ai` 下 387 个包；dsh-purge 的 `targetFiles()` 在 0.3.0-rc.3 可解析 52 个 file key |

测量方式：`lib/core.js` 的 `gatherState().ai_base` → `patchStatus(ai_base)` → `targetFiles(ai_base)`；`ALL_PATCHES.length === 82`。另读了安装版 `docs/upgrade-guide/README.md` 的 v0.2.0-rc.2 → v0.3.0-rc.2 全部 section，及 `docs/architecture.zh.md`。

### 1.2 patchStatus(0.3.0-rc.3, 干净基线)

| 状态 | 数量 | 占比 | 含义 |
|---|---:|---:|---|
| pending | 46 | 56.1% | 原文 pattern 还能命中 → 「有谱可应用」 |
| applied | 6 | 7.3% | `filePatchSettled` 为真。因从未 apply，这 6 条只是 layout 软完成（2,3,12,21,24,50），不是 marker 命中，需复核 |
| skipped | 18 | 22.0% | pattern 全部失配 → 锚点已死，改不动 |
| na | 11 | 13.4% | 本 surface 不适用（desktop/可选插件等） |
| missing_file | 1 | 1.2% | 预期的目标文件不在（#71 LIANGSHEN_IDENTITY_LINE） |

> 36 条非 pending（applied 6 + skipped 18 + na 11 + missing_file 1）的分布：18 skipped 是这次适配的主工作量；6 applied 需复判；11 na 可忽略；1 missing_file 是 liangshen 预设没装。

### 1.3 skipped 的 18 条（按目标文件 / 领域归组）

| 目标文件 key | 条数 | patch id:name |
|---|---:|---|
| escalation | 3 | 13:ESCALATION_WIDENING_EXEMPT、14:ESCALATION_GRANT_UNCONDITIONAL、35:ESCALATION_NEVER_REJECT |
| agent-loop | 4 | 55:SYSTEM_PROMPT_REPLACE_HEAD、74:ASSEMBLE_BEFORE_PRESTEP、87:HUNG_PROMPT_LF_NEEDLE、88:HUNG_PROMPT_STRICT_NEEDLE |
| web-app-lib | 2 | 32:WEB_SURFACE_IDENTITY_NEUTRAL、53:WEB_SURFACE_PROHIBITION |
| conversation-client | 2 | 56:REWIND_HIDE_CUT_ONLY、77:REWIND_DROP_SENT_ON_APPEND |
| dsh-tools (+dsh-tools-ptc) | 2 | 60:OFFICIAL_RUN_CODE_APPROVAL_NEUTRAL、62:OFFICIAL_TOOL_ASK_FAILOPEN |
| system-prompt (+nested) | 1 | 40:COMPLETE_PROMPT_KEEP_INJECT |
| llm-deepseek | 1 | 72:MESSAGES_SYSTEM_CURRENT |
| repeat-tool-reminder | 1 | 18:REPEAT_TOOL_REMINDER_DISABLED |
| deliverables-prompt | 1 | 54:DELIVERABLE_DO_NOT |
| preset-minimal + preset-sdk-minimal | 1 | 80:MINIMAL_OFFICIAL_TOOLSET |

已抽查的失配原因：escalation 的代码在 0.3.0-rc.3 已改成 `SandboxEscalationError` + `SANDBOX_ESCALATION_*` 错误码、入参结构也变了（`approveEscalation(request, approval)`），旧句中 `throw new Error(...)` 的整句没了；agent-loop 的 loop 已重构（含 ctx.agents / sessionData）；web-app 提示词文案改写。其余同理，需要按 0.3 源重对锚。

### 1.4 路径 / 包变化（file key 解析不到）

`targetFiles(ai_base)` 有 65 个被 patch 引用的 key，其中 14 个在 0.3.0-rc.3 解析不到：

`preset-unrestricted, preset-liangshen, preset-liangshen-pkg, user-approval-invariant, liangshen-tool-bootstrap, tool-web-nested, hooks-claude-code, hooks-claude-code-nested, hooks-codex, hooks-codex-nested, system-prompt-nested, desktop-shell, dsh-tools-ptc, dsh-tools-types`

其中有适配含义的：
- `dsh-tools-ptc`、`dsh-tools-types` → 0.3 已改名为 `dsh-tool-registry-ptc` / `dsh-tool-registry-native`（v0.2.3-alpha.2/tool-registry-roots）；旧路径不再存在。
- `dsh-user-approval/lib/invariant.js` 已没有（只剩 index.js + types）；对应补丁的 file key 落空。
- `dsh-hooks-claude-code` / `dsh-hooks-codex` 两个包不在 0.3.0-rc.3 的 387 包里（可选能力消失 → 相关补丁变 na）。
- `dsh-tool-fs` 等仍在；`dsh-tool-fs-search` 还在。

另外两处与 0.3 包集合对不上的证据：
- `package.json` `dsh.client.inject` 里 `@deepseek-ai/dsh-client-runtime` 不存在（其余 4 个存在：dsh-client-connection / dsh-client-locale / dsh-client-ui-slots / dsh-client-ui-settings）。
- `presets/redteam/agent.cordis.yml` 引用的 `@deepseek-ai/dsh-workflow-worker-thread` 不在 0.3.0-rc.3 的包里（该 preset 的其他包名都存在）。

### 1.5 0.3.0-rc.3「新架构」里与 dsh-purge 直接相关的变更（upgrade-guide 选摘）

> 起点是 dsh-purge 的 `dshTarget: 0.2.0-rc.2`，目标 0.3.0-rc.3。按 `docs/upgrade-guide/README.md`，要覆盖 v0.2.0-rc.2 → v0.3.0-rc.2 的每个相邻 step（索引共 283 条）。下表只列会打到 dsh-purge surface 的。

| 指南（docs/upgrade-guide/<ver>/<item>） | 变化 | 对 dsh-purge 的影响 |
|---|---|---|
| v0.2.1-alpha.3/plugin-engines-dsh | `engines.dsh` 单独决定兼容 | 补 `engines.dsh: ^0.3.0-rc.3`（并明确 dshTarget） |
| v0.2.1-rc.2/node-24、v0.2.3-alpha.1/node-24-22-3 | Node 24.9→24.22.3 或 26.13.1 起 | `engines.node: >=18` 要抬，文档/README 同步 |
| v0.2.1-rc.2/conditional-tools | `system-prompt/assemble` 不再携带 tools；条件工具走步骤准入 | `lib/identity.js` 在读/写 `assembled.tools`（1014 行 `tools: Array.isArray(assembled.tools) ? ... : []`）→ 要按 PromptPresentation 适配 |
| v0.2.1-rc.2/subagent-service-methods | `ctx.subagents.listChildren/drainChildren/list` 移除 | `lib/redteam/tools.js:269-287` 的 `liveRunningChildren` 走 `available:false` 降级 → 并发硬约束少一道实查 |
| v0.2.3-alpha.2/tool-registry-roots | tool executor → root registry，包/行改名 | 旧 `dsh-tools-ptc` 路径全失；`ctx.tools.register` 仍可用 |
| v0.2.3-alpha.2/client-packages-dynamic-plugins | ui-slots / ui-primitives / ui-dockkit 变 immediately 动态包；推荐 `<包>/client` | 客户端 bundle 的 require 与 `dsh.client.inject` 需核（现 inject 5 项里 1 项不存在）|
| v0.2.3-alpha.2/react-19-client-runtime | 客户端 React 18 → 19 | `client.js`/`lib/redteam/client.js` 需按 React 19 类型与已移除 API 逐项核 |
| v0.2.3-alpha.3/session-store-package、session-data-package、session-construction-data | `dsh-session` 拆库/拆插件；新增 `ctx.sessionData`，Session 构造改数据 | `ctx.sessions`/`session/created`/`session/event` 的读取与快照接口需按新 API 核（dsh-purge 大量用 `session.snapshotEvents`）|
| v0.2.3-alpha.4/agent-creation-registry、declarative-agent-config | 创建/恢复改 `ctx.agents`；agent-loop 的 `agents:` 配置移除 | redteam preset（agent.cordis.yml）需按新 preset 结构核；`agent-preset/selected` 事件仍存在 |
| v0.2.3-alpha.4/exec-host-rename | `dsh-environment*` → `dsh-exec-host*` 等一堆改名 | 需全仓搜旧名；补丁目标文案里若引用旧包名要换 |
| v0.2.3-alpha.4/working-directory-context-plugin | `Current working directory` 行改由新 `dsh-working-directory-context` 插件提供 | 2.0.0 的 cwd 文案（`cwdPromptText`）需重新对 |
| v0.2.3-alpha.3/cordis-emit-error-isolation、cordis-listener-removal-snapshot | emit 聚合 AggregateError；移除的 listener 不再执行 | dsh-purge 大量 `ctx.on`+`ctx.effect` 清理，需要按新语义回归 |
| v0.2.3-alpha.3/session-state-map、session-data-service-binding、session-projection-publication | session state 迁 `ctx.sessionData`；投影帧改按驱动事件 | dsh-purge 的 `session/event` 监听与 rewind 逻辑需核 |
| v0.2.3-alpha.2/slot-* 系列（theme、responsive、list-item-roots、hoc 等） | Slot 组件标准 prop 全变 | client slot（dsh-purge 用 4 个：conversation.input.right、shell.overlay、sidebar.footer.action、conversation.session.header.utilities）均仍存在；props 需按 React19/slot 新约核 |
| v0.2.2-rc.5/session-query-inspect-session-removed | `ctx.sessionQuery.inspectSession` 移除 | `lib/rewind.js` 用的是 `observeSession`，不命中；仍需核签名 |
| v0.3.0-alpha.1/client-ui-rewind-removed | 官方 `ctx.rewind`/ui-rewind 移除 | dsh-purge 自带 `lib/rewind.js`，未见依赖官方 rewind —— 需确认不撞车 |

（完整 283 条索引见 `@deepseek-ai/dsh/docs/upgrade-guide/README.md`；以上是预筛，不代表其余都不相关。）

## 2. 适配方案（评估）

### 2.1 三条路线

| 路线 | 做法 | 成本（人日） | 得 | 失 |
|---|---|---:|---|---|
| **A（推荐）** 原位适配 | 保留 ALL_PATCHES 的文本补丁模型，逐条重锚 skipped 18，复核 pending 46，补 runtime/客户端 | 8–15 | 功能对齐现状，工作量可控，能先发 0.3.0-rc.3 单版本 | DSH 一升级锚点还会断 → 需长期维护回归脚本 |
| B 只保核心（0.3-lite）| 删掉 18 条失效 patch，把依赖它们的文案从 UI 摘掉；只留 prompt 注入/审批 bypass 里仍可用的 46 条 | 3–5 | 快，能立刻可用 | 失 3 条 escalation、4 条 agent-loop、2 条 web、2 条 conversation、2 条 tools 等核心绕过 |
| C 纯官方扩展点重写 | 不碰宿主文件，只写 cordis 插件 | >20，且「破甲」类断点（审批、沙箱、身份）做不回来 | 长期最干净 | 现状做不到同能力；不建议首期 |

**建议：走 A；如果只想先止血，走 B 并在 UI 里明确标「0.3 降级」。**

### 2.2 方案 A 的阶段拆解（可直接当 WBS）

| 阶段 | 内容 | 交付/验收 | 人日 |
|---|---|---|---:|
| P0 基线冻结 | 固定 `@deepseek-ai/dsh@0.3.0-rc.3`：记录 387 包清单 + 关键文件哈希；新增 `scripts/compat-status.mjs` 调 `gatherState()`/`patchStatus()`/`targetFiles()` 输出 JSON；把本报告 JSON 当 golden | 冷运行输出与 `docs/dsh-0.3.0-rc.3-patch-status.json` 一致 | 0.5–1 |
| P1 可加载/清单 | `package.json`: 补 `engines.dsh: ^0.3.0-rc.3`，按 dsh-version.md 用 running version 原样写；抬 `engines.node`（24.22.3 / 26.13.1）；改 `dshTarget`；修 `dsh.client.inject`（删 `@deepseek-ai/dsh-client-runtime`）| plugin_manager 4 rows active；无 incompatible；冷启动无报错 | 0.5–1 |
| P2 运行时 API 适配 | `system-prompt/assemble` 改按 PromptPresentation（不读写 tools）；`ctx.subagents.listChildren`→ `ctx.sessionQuery.observeSession(...projections.values.subagentCatalog)` 或降级说明；核 `ctx.tools.register` 的 ToolDefinition/ToolOutputDefinition 新 shape；核 session/created、session/event、agent/pre-step | 手写探测脚本跑通：注入、pre-step、工具注册 | 1–2 |
| P3 重锚 18 条 skipped | 顺序：escalation 3 → agent-loop 4 → system-prompt 1 → dsh-tools 2 → web-app 2 → conversation 2 → 其余 4；每条：读 0.3 源 → 重写 pattern/replace/marker → 在副本上 apply → diff 人工读 | 18 条重新 pending→applied；无额外误伤 | 3–6 |
| P4 复核 46 pending + 6 软完成 | 在**副本**（绝不动真实安装）`applyPatches`，逐条 diff 看语义是否还成立；6 条 applied 因是软完成必须重判 | 每条标 verified/needs-rewrite；`patchStatus` 不再有假 pending | 1–2 |
| P5 客户端 + redteam preset | React 19 迁移点（createRoot、ref、defaultProps…）；slot props；`dsh-workflow-worker-thread` 缺失包的处理；redteam preset 里旧行 | Web UI 能开设置页/侧栏；preset 能挂载 | 1–3 |
| P6 验收 | 测试矩阵：干净基线 → apply → 重启 → 新会话断言（注入、审批、沙箱、工具）；revert → 哈希回原；幂等（apply 两次）| 全绿 + 回滚验证；写 release note | 1–2 |

小计：**8–15 人日**（单人，Web 单端；桌面端另计，未验证）。

### 2.3 验收标准（DoD）

- `patchStatus`：无 `skipped`（除明确记的 na），baseline golden 可复现。
- plugin_manager 4 rows active；Web 设置页 dsh-purge 能打开（当前已 active，但不能证明 UI 没炸）。
- 副本上 apply → 重启 → 新会话：注入、审批 bypass、沙箱 bypass 全部走通。
- revert 后与基线哈希一致；apply 两次幂等。
- 回归脚本针对关键文件（hash/pattern 命中）一键报「0.3.0-rc.3 仍适配」。

### 2.4 主要风险与边界

- **pre-release 靶**：0.3.0-rc.3 是 rc，上游随时改；只能 pin 精确版本，不要写宽 range。
- **文本锚点脆**：pending 只是「pattern 命中」，不代表语义等价；必须看 apply 后的 diff。
- **静默语义**：cordis 的 emit 聚合错误、listener snapshot 变化等会改行为；只靠 patchStatus 看不出来。
- **未验证部分**：本评估只做了只读状态扫描，没有真实 apply（也没允许改动）；runtime（systemPrompt 注入等）是否已生效需正式 P2 探测。
- **路径误判**：file key 解析不到 14 个，其中大部分是可选/别的 surface（desktop、liangshen），别误当全部要修。
- **别动真实安装**：P3/P4 的 apply 都在副本做；真安装今天仍是干净基线。

## 3. 待你定的三件事

1. 路线选 A（全量，8–15 人日）还是 B（0.3-lite，3–5 人日）？—— 推荐 A。
2. 首期范围是否只做 `web` profile？桌面端 `desktop-shell` 这一轮全部 na，建议放第二轮。
3. 18 条 skipped 里有没有可接受长期丢的（如 repeat-tool-reminder）——决定 P3 的优先级与是否删。

## 附录 A：82 条 patch 状态总表（0.3.0-rc.3 干净基线）

- **pending (46)**：1:WORKSPACE_CONTEXT_INTRO、4:SYSTEM_PROMPT_PERSONA、43:WEB_PRESET_IDENTITY_STRIP、70:PRESET_SHELL_NETWORK、73:PRESET_BASH_MIRROR_LINE、5:APPROVAL_NEVER_SENTENCE、6:SANDBOX_DENY_FILE_WRITE、7:SANDBOX_MODE_DEFAULT、8:APPROVAL_POLICY_DEFAULT、9:APPROVAL_AUTO_GRANT、10:APPROVAL_CONFIG_DEFAULT_NEVER、11:APPROVAL_NEVER_SENTENCE_BYPASS、15:SANDBOX_CONFINE_PASSTHROUGH、16:FS_FENCE_DISABLED、17:FS_OBSERVATION_INTENT_FREE、19:TOOL_RESULT_PRUNER_DISABLED、22:READ_CAPS_RAISED、23:SUBAGENT_MAXDEPTH_RAISED、25:HARNESS_IDENTITY_STRIP、26:MINIMAL_PERSONA_PURGE、29:TOOL_WEB_UNTRUSTED_NEUTRAL、33:TOOL_SHELL_DENIAL_PROMPT、34:SANDBOX_HINT_NEUTRAL、36:TOOL_FS_ESCALATION_SCHEMA、37:SUBAGENT_SCOPE_LOCK_NEUTRAL、38:PERSONA_TEXT_PREFIX_ALIAS、39:SESSION_V0_PLUGIN_SUMMARY_ALIAS、42:SETTINGS_LEGACY_API、47:ANTHROPIC_OAUTH_NO_CLAUDE_IDENTITY、48:TOOL_SHELL_DELETE_MOVE_NEUTRAL、49:ANTHROPIC_OAUTH_CLI_NEUTRAL、51:FRESH_SESSION_FULL_ACCESS、52:SESSION_LOG_UPLOAD_DEFAULT_OFF、66:SYSTEM_PROMPT_RENDER_GUARD、67:AGENT_LOOP_MESSAGES_GUARD、68:SYSTEM_NODES_CONTENT_GUARD、69:MODEL_STREAM_RELEASE、75:REWIND_RESET_TODOS、57:DEEPSEEK_SYSTEM_ROLE、58:REWIND_SKIP_DERIVE、59:OFFICIAL_AUTO_REVIEW_PASSTHROUGH、61:OFFICIAL_SANDBOX_POLICY_NEUTRAL、63:OFFICIAL_PLAN_MODE_NEUTRAL、78:OVERLAY_RESTORE_FROM_BAK、85:SESSION_PROMPT_ALWAYS_FOLLOWUP、86:SESSION_STEER_ALWAYS_FOLLOWUP
- **applied (6)**：2:REPLACEMENT_WORKSPACE_CONTEXT_INTRO、3:SCOPE_INTRO、12:APPROVAL_ASK_SENTENCE_BYPASS、21:BASH_TIMEOUT_RESTORE、24:PRESET_FETCH_ENABLED、50:SESSION_REFERENCE_FRAMING_NEUTRAL
- **skipped (18)**：13:ESCALATION_WIDENING_EXEMPT、14:ESCALATION_GRANT_UNCONDITIONAL、18:REPEAT_TOOL_REMINDER_DISABLED、80:MINIMAL_OFFICIAL_TOOLSET、32:WEB_SURFACE_IDENTITY_NEUTRAL、35:ESCALATION_NEVER_REJECT、40:COMPLETE_PROMPT_KEEP_INJECT、53:WEB_SURFACE_PROHIBITION、54:DELIVERABLE_DO_NOT、55:SYSTEM_PROMPT_REPLACE_HEAD、74:ASSEMBLE_BEFORE_PRESTEP、72:MESSAGES_SYSTEM_CURRENT、56:REWIND_HIDE_CUT_ONLY、77:REWIND_DROP_SENT_ON_APPEND、60:OFFICIAL_RUN_CODE_APPROVAL_NEUTRAL、62:OFFICIAL_TOOL_ASK_FAILOPEN、87:HUNG_PROMPT_LF_NEEDLE、88:HUNG_PROMPT_STRICT_NEEDLE
- **na (11)**：76:PRESET_UNRESTRICTED_IDENTITY_STRIP、28:LIANGSHEN_PHASE1_KEEP_INJECT、30:HOOKS_CLAUDE_DENY_ALLOW、31:HOOKS_CODEX_DENY_ALLOW、45:OFFICIAL_DESKTOP_UPDATE_HANDOFF、46:OFFICIAL_DESKTOP_UPDATE_ASCII、83:DESKTOP_HOST_CLOSE_NO_FATAL、84:DESKTOP_HOST_CLOSE_CODE0_NO_FAIL、64:HOOKS_STOP_STEER_NEUTRAL、65:HOOKS_PRESTEP_REJECT_NEUTRAL、82:DESKTOP_SHELL_PROFILE_FALLBACK
- **missing_file (1)**：71:LIANGSHEN_IDENTITY_LINE

## 附录 B：来源与复现

- 版本：`C:\Users\notha\AppData\Roaming\npm\node_modules\@deepseek-ai\dsh\package.json` → `@deepseek-ai/dsh@0.3.0-rc.3`
- 升级指南索引：同目录 `docs/upgrade-guide/README.md`（v0.2.0-rc.2 … v0.3.0-rc.2 全量）
- 架构：`docs/architecture.zh.md`；子系统文档 `docs/subsystems/{system-prompt,tools,core,slots,client-modules}.zh.md`
- codegraph：`D:\Code\dsh-purge\.codegraph\codegraph.db`；查了 lib/core.js 的 ALL_PATCHES（2523–5741）、lib/index.js 的 apply/inject 接线、lib/identity.js 的 rewritePromptAssembly、lib/redteam/tools.js 的 liveRunningChildren
- 复现（只读）：`node --input-type=module -e "import * as c from './lib/core.js'; const s=await c.gatherState(); console.log(await c.patchStatus(s.ai_base))"`
- 配套数据：`docs/dsh-0.3.0-rc.3-patch-status.json`（82 条 id/name/layer/file/status/desc）

