# dsh-purge

**DeepSeek Harness 0.3.0-rc.3 本地适配版**

dsh-purge 是运行在本机已安装的 DeepSeek Harness（`@deepseek-ai/dsh`）中的本地评估插件：它在 Web 界面加入一个 **dsh-purge** 侧栏，用来查看和应用针对提示词、审批、沙箱与会话策略的宿主补丁，并附带一个本地演练台。

> 仅用于你拥有或已获书面授权的本机、离线靶标与受控演练环境。

## 当前适配

| 项 | 值 |
| --- | --- |
| DSH | `@deepseek-ai/dsh@0.3.0-rc.3`（web profile） |
| dsh-purge | 2.0.0 |
| `engines.dsh` | `^0.3.0-rc.3` |
| `engines.node` | `^24.22.3 \|\| >=26.13.1` |

本版只适配 **DSH 0.3.0-rc.3 的 web profile**。桌面端不在本版范围内。

## 功能

| 入口 | 说明 |
| --- | --- |
| 清洗 | 分组显示宿主策略补丁状态，应用 / 还原 / 卸载，编辑提示词与多套规则 |
| 演练台 | 本地资产与技能管理，内置 redteam 预设与技能，数据存于 `$DSH_HOME/redteam` |
| 宿主策略 | 提示词、审批、沙箱与工具上限等评估性修改 |

## 安装

Web profile（DSH 0.3.0-rc.3）：

```sh
dsh plugin --profile web add dsh-purge
```

从本仓库目录安装：

```sh
dsh plugin --profile web add .
```

安装后：

1. 打开 DSH Web 会话，点击会话标题旁的 **dsh-purge**
2. 进入 **清洗** → **应用**
3. 应用成功后自动重启；重启后新开会话使注入生效
4. 回滚用 **还原**；卸载用 `dsh plugin --profile web remove dsh-purge`

## 兼容性自检

```sh
node scripts/compat-status.mjs
```

输出一份 JSON：`dshVersion`、`total`、`counts`（pending / applied / skipped / na / missing_file）、`skipped`、`missingFile` 与 `baselineMatches`。0.3.0-rc.3 适配后的 82 条补丁基线为 `pending 64 / applied 6 / na 12`，`skipped 0`、`missing_file 0`。

- 基线数据：`docs/dsh-0.3.0-rc.3-patch-status.json`
- 适配评估：`docs/dsh-0.3.0-rc.3-adaptation-assessment.md`
- 验证记录：`docs/dsh-0.3.0-rc.3-compat-verification.md`

## 目录结构

```text
lib/                 Host 插件入口、核心补丁（lib/core.js）、身份/提示词、redteam 模块
lib/redteam/         演练台宿主侧（工具、存储、UI）
client.js            Web 客户端入口（槽位注册）
cordis.patch.yml     dsh bundle 组合补丁
presets/redteam/     redteam agent preset
skills/redteam/      红队技能
scripts/             构建与验证脚本（含 compat-status.mjs）
docs/                文档、基线、评估与 Comet 归档
```

## 开发

```sh
npm run build:client     # 重建 client.js
npm run embed-prompt     # 内嵌默认提示词
node scripts/compat-status.mjs
```

## 许可与来源

MIT License，见 [LICENSE](LICENSE)。原项目为 [YuJunZhiXue/dsh-purge](https://github.com/YuJunZhiXue/dsh-purge)；镜像与署名信息见 [MIRROR-NOTICE.md](MIRROR-NOTICE.md)。
