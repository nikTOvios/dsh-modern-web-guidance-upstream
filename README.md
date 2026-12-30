# dsh-modern-web-guidance-upstream

把 Google Chrome 团队开源的 **Modern Web Guidance**（[`GoogleChrome/modern-web-guidance`](https://github.com/GoogleChrome/modern-web-guidance)）接进 **DeepSeek Harness（DSH）** 的插件：
**Google 官方 npm 包原样放在 `upstream/`，外面加一层薄 DSH 适配层**。

An unofficial DeepSeek Harness (DSH) port of GoogleChrome's Modern Web Guidance: the official
`modern-web-guidance@1.0.4` npm package is kept unmodified under `upstream/modern-web-guidance/`,
and a thin adapter (`index.js` + `client.js` + `skills/modern-web-guidance/SKILL.md`) exposes it as
DSH tools, skills, a `/modern-web` slash command, and a native DSH **Settings → Modern Web Guidance**
visual page for project `.mwgrc` configuration, fully offline with upstream telemetry disabled.

## 为什么有这个仓库

- Google 官方的 Modern Web Guidance 是给编码 Agent 用的“现代 Web 最佳实践”技能包：**214 篇指南、17 个分类**，附带官方检索 CLI（`search` / `retrieve` / `list` / `legacy-scan`）和静态词向量索引；官方发布方式是通过 `npx modern-web-guidance@latest ...` 在 shell 里调用，**本身不是 DSH 插件**。
- 本仓库不改 Google 任何代码：`upstream/modern-web-guidance/` 是官方 npm 发布包（v1.0.4，Apache-2.0）的原样拷贝；`index.js` 是 DSH 适配层：
  - 把官方 4 个子命令映射成 DSH 模型可调用的工具，并新增 `modern_web_config` 查看版本/状态、读写 `.mwgrc` 的 Baseline；
  - 增加 DSH 原生 `/modern-web` 斜杠命令和 **Settings → Modern Web Guidance** 可视化配置页（`client.js`），用普通用户能看懂的方式管理项目配置：选择项目、三档「网页新功能使用范围」（稳妥/较新/尝鲜）、折叠的实验性功能开关（按 Google 的人工确认规则弹窗确认）、折叠的高级信息（版本统计、按年份设置、原始 `.mwgrc` 预览）；
  - 把 `modern-web-guidance` 技能说明中的 `npx` 命令改写成对应 DSH 工具（技能正文在 `skills/modern-web-guidance/SKILL.md`），同时原样注册 `chrome-extensions` 技能；
  - 所有调用都走本地打包的官方代码/CLI，**强制关闭遥测**（`DISABLE_TELEMETRY=1` + `--telemetry=false`），不联网、不通过 `npx` 下载。

> 许可证说明：Google 官方 Modern Web Guidance 使用 **Apache License 2.0**（不是 MIT），所以本仓库同样沿用 **Apache-2.0**；详见 `LICENSE` 与 `NOTICE`。

## 目录

```
dsh-modern-web-guidance-upstream/
├── upstream/
│   └── modern-web-guidance/        # 官方 npm 包 v1.0.4 原样拷贝（未改动，Apache-2.0）
│       ├── skills/modern-web-guidance/  # SKILL.md、modern-web.mjs、search.mjs、legacy-scan.mjs、guides/、gen/ 索引
│       └── skills/chrome-extensions/    # Chrome 扩展技能与 references
├── skills/
│   └── modern-web-guidance/SKILL.md     # 仅把 npx 命令映射为 DSH 工具的技能说明（适配层）
├── index.js                        # DSH 插件外壳：注册 5 个工具 + 2 个技能 + /modern-web 命令 + 配置 API 路由
├── client.js                       # DSH Web 客户端：Settings → Modern Web Guidance 可视化配置页（中英文）
├── cordis.patch.yml                # DSH bundle patch：插入插件行
├── package.json
├── test/smoke.mjs                  # 离线冒烟测试（工具注册与真实执行）
├── LICENSE                         # Apache-2.0
└── NOTICE                          # 来源与改动声明
```

## 工作方式

插件注册的工具：

| DSH 工具 | 对应官方能力 | 行为 |
|---|---|---|
| `modern_web_search` | 官方 `search.mjs` 的 `searchUseCases()` | 英文 2–5 词查询，返回匹配指南 `id`、描述、分类、相似度、特性、token 数；直接 `import()` 官方模块，无子进程 |
| `modern_web_retrieve` | 官方 `modern-web.mjs retrieve -- <ids>` | 取回 1–20 篇完整指南；ID 先用官方 `gen/guides.json` 白名单校验，拒绝未知 ID 和 CLI 选项注入；上游 CLI 超过 9.5 KB 时会把结果写到临时文件，适配层自动读回并清理，技能/模型始终直接拿到全文 |
| `modern_web_list` | 官方 `modern-web.mjs list [--categories\|--category <slug>]` | 浏览 17 个分类或按分类列出指南 |
| `modern_web_legacy_scan` | 官方 `modern-web.mjs legacy-scan [options] --json -- [paths...]` | 扫描项目里的旧式 Web 写法，返回官方 JSON 结果（约 20% 的指南有确定性扫描规则）；路径前加 `--`，以 `-` 开头的文件名不会被当成选项 |
| `modern_web_config` | 新增（无 CLI 对应入口） | 查看插件/上游版本、指南与分类数量、项目 `.mwgrc` 路径和有效配置；按用户要求设置/清除 Baseline 目标。**不能**改 opt-in 门控（模型侧调用会明确拒绝并提示由用户在设置页或 `/modern-web` 中确认） |

插件还注册：

- **`/modern-web` 斜杠命令**（DSH 原生命令面板，仅由用户输入，不会发给模型）：`status`、`set-baseline <widely|newly|limited|YYYY>`、`allow-origin-trials confirm` / `disable-origin-trials confirm`、`allow-volatile-features confirm` / `disable-volatile-features confirm`。
- **可视化设置页**（DSH 0.4 Web/Desktop）：全局 Settings → **Modern Web Guidance**，界面按普通用户习惯简化：
  - **项目**：下拉选择项目（或输入其他文件夹路径），显示当前项目位置；
  - **网页新功能的使用范围**：三张可点选卡片——`稳妥（推荐）`（对应 `widely`）、`较新`（`newly`）、`尝鲜`（`limited`），每档配一句通俗解释，保存后写入项目配置；
  - **高级选项：允许使用实验性新功能**：默认折叠，包含 Origin Trial 与 volatile 两个开关（均默认关闭，需在确认弹窗中点确定才写入 `allowOriginTrials` / `allowVolatileFeatures`）；
  - **高级信息（一般不用看）**：默认折叠，显示项目路径、`.mwgrc` 状态、插件/内置数据版本、指南/分类数量、按具体年份设置（写入 `baseline: "YYYY"`）和原始 `.mwgrc` 预览。
  - 中英文文案自动跟随 DSH locale。浏览器通过同源认证路由 `/api/modern-web-guidance/state`（GET）和 `/api/modern-web-guidance/config`（POST）读写，路由只在 DSH 的 `connection.fetch` 上注册，不在模型工具中暴露。

插件注册的技能：

- `modern-web-guidance`：官方技能说明的 DSH 版（保留官方检索/取回/校验流程与全部写作指导，只把 `npx modern-web-guidance@latest ...` 映射成上述 DSH 工具，并说明离线/遥测关闭）。
- `chrome-extensions`：官方 Manifest V3 Chrome 扩展技能（原文，`resourceBase` 指向 `upstream/.../skills/chrome-extensions`，`references/` 可用）。

实现细节：

- **零 npm 依赖**。工具定义用普通 JSON Schema，通过 `ctx.inject(['tools'], ...)` 注册；两个技能通过 `ctx.inject(['skills'], ...)` 注册（`source: 'bundled'`，`path` + `resourceBase` 均指向本地文件，DSH 的 `skill` 工具能直接加载）。
- **子进程方式**：`retrieve` / `list` / `legacy-scan` 用 `process.execPath` 启动随包自带的官方 `modern-web.mjs`（DSH Desktop 的 `process.execPath` 是 Electron 可执行文件，因此固定注入 `ELECTRON_RUN_AS_NODE=1`，让它按 Node 运行；DSH CLI 下则该变量无影响）。
- **`.mwgrc` 兼容**：子进程的 `cwd` 使用当前 DSH 会话工作目录，官方 CLI 会继续读取项目里的 `.mwgrc`（Baseline 目标、遥测开关、Origin Trial / volatile feature 的显式 opt-in 门控）。本插件新增的 `.mwgrc` 读写完全复刻官方 `src/core/mwgrc.ts` 的目录发现与合并写入逻辑（从项目目录向上找到最近的 `.mwgrc` 或 `.git`，否则回退 `$HOME/.mwgrc`，再否则项目根 `.mwgrc`；保留已有未知键；格式错误时报错且不覆盖）。
- **门控安全规则**：`set-allow-origin-trials` / `set-allow-volatile-features` 及其清除动作在 HTTP 路由层强制要求 `confirm: true`；模型工具没有修改门控的动作；可视化页的开关会先弹确认框，用户点“确认写入”后才发送 `confirm: true`。DSH 斜杠命令天然只面向人，也要求额外输入 `confirm`。

## 安装

前置：DeepSeek Harness `>=0.3.0-rc.1 <0.5.0-0`（工具/命令在 **DSH 0.3.0-rc.5** 与 **0.4.0-rc.1** 上实测；**可视化设置页需要 DSH 0.4.x Web/Desktop 客户端**，在 0.4.0-rc.1 Web 上用 Chromium 实测）；无需安装 Node 依赖（DSH 自身运行时会执行随包官方 `.mjs`，要求 Node >=22，DSH 满足）。

```powershell
# 1. 克隆到 DSH 插件目录（或任意位置）
git clone https://github.com/nikTOvios/dsh-modern-web-guidance-upstream "$HOME\.dsh\plugins\dsh-modern-web-guidance-upstream"

# 2. link 进 desktop profile（desktop profile 由桌面端独占，需用 DSH CLI/内置命令管理）
dsh plugin --profile desktop add "link:$HOME/.dsh/plugins/dsh-modern-web-guidance-upstream"
```

重启 DeepSeek Harness 后，新工具和两个技能会出现在会话里（桌面端重启后生效）。

卸载：

```powershell
dsh plugin --profile desktop remove dsh-modern-web-guidance-upstream
```

## 用法

在 DSH 会话里不需要手动执行命令，模型会自动按技能说明使用工具；项目配置直接打开 **Settings → Modern Web Guidance** 可视化页面操作（或输入 `/modern-web`）。典型工具调用：

```json
{"name": "modern_web_search", "arguments": {"query": "light dismiss dialog", "limit": 5}}
{"name": "modern_web_retrieve", "arguments": {"ids": ["light-dismiss-a-dialog"]}}
{"name": "modern_web_list", "arguments": {"categories": true}}
{"name": "modern_web_legacy_scan", "arguments": {"paths": ["."]}}
{"name": "modern_web_config", "arguments": {"action": "status"}}
```

工具参数：

- `modern_web_search`：`query`（必填，英文 2–5 词，单个 Web 能力/UI 模式）、`limit`（1–20，默认 10）。
- `modern_web_retrieve`：`ids`（必填，字符串数组，最多 20 个，必须来自官方指南目录；未知 ID、逗号/空白拼接、`-h`/`--help`/`-v`/`--version` 等选项都会被明确拒绝）。
- `modern_web_list`：`categories`（布尔，列分类及数量）或 `category`（逗号分隔分类 slug），二者不能同时用；参数类型会严格校验。
- `modern_web_legacy_scan`：`paths`（默认 `["."]`，路径可包含以 `-` 开头的文件名）、`guide`、`max_files`、`include_docs_and_tests`；参数类型和范围会严格校验。
- `modern_web_config`：`action`（`status` / `set-baseline` / `clear-baseline`）、`baseline`（设置 Baseline 时必填，`widely` / `newly` / `limited` / 四位年份）、`dir`（可选，默认当前会话目录）。

上游 CLI 也可以直接本地运行（不走网络）：

```sh
node upstream/modern-web-guidance/skills/modern-web-guidance/modern-web.mjs search "light dismiss dialog" --telemetry=false
node upstream/modern-web-guidance/skills/modern-web-guidance/modern-web.mjs retrieve light-dismiss-a-dialog --telemetry=false
```

## 配置

插件本身无必需配置，`cordis.patch.yml` 里只有一个插件行：

```yaml
- insert:
    - id: modern-web-guidance-upstream
      name: dsh-modern-web-guidance-upstream
```

项目级配置在 **Settings → Modern Web Guidance** 可视化页面中修改（写入项目根目录 `.mwgrc`，与官方 CLI 互通）：

| `.mwgrc` 键 | 可视化控件 | 说明 |
|---|---|---|
| `baseline` | 「使用范围」三档单选（高级信息里可改四位年份） | `widely`（默认，稳妥）/ `newly`（较新）/ `limited`（尝鲜）/ 四位年份 |
| `allowOriginTrials` | 高级选项里的「浏览器实验中的功能」开关 + 确认弹窗 | Google 的人工 opt-in 门控，默认关闭；仅用户本人可开启/关闭 |
| `allowVolatileFeatures` | 高级选项里的「尚未稳定的功能」开关 + 确认弹窗 | 同上 |

`.mwgrc` 的定位与合并写入规则和官方 `modern-web.mjs` 一致；未知键会保留。`telemetry` 键会被读取并展示，但插件本身强制离线禁用遥测，不受该键影响。

## 测试与已知边界

- 离线测试：`node test/smoke.mjs`（已通过：5 个工具、2 个技能、`/modern-web` 命令、2 个 `/api` 路由、client bundle 的 lazy-CJS 工厂与设置页注册，以及真实搜索/检索（含 11 个 ID 放宽验证、21 个拒绝）、大指南、列表、legacy-scan、`.mwgrc` 读写/损坏保护/向上发现、门控确认拒绝/写入、CLI 选项注入、`-` 开头路径、参数类型校验等边界回归）。
- 真实 DSH 测试：用官方 `@deepseek-ai/dsh` **0.4.0-rc.1** 和 **0.3.0-rc.5** 的 headless profile 加载本插件，并用临时 mock LLM 让模型在一次会话里依次调用 4 个工具与 2 个 `skill` 工具，全部 `completed`；工具目录、技能目录和输出 Schema 均被 DSH 接受。**0.4.0-rc.1 Web** 上另外用 Chromium 实测通过：插件识别为 v0.2.1、Settings 出现简化后的 Modern Web Guidance 页面（三档使用范围、折叠的实验选项与高级信息）、项目目录切换、使用范围保存写入 `.mwgrc`、年份设置、门控开关确认弹窗取消不写/确认写入 true/false 全部正常；中文界面也已截图核对。
- 测试主机为 Linux 云主机（Node 24.24.0）；Windows DSH Desktop 下 `ELECTRON_RUN_AS_NODE=1` 启动 Electron 作为 Node 的方式与 `dsh-harness2-upstream` 相同，但本仓库尚未在 Windows 真机单独复测；如遇问题请带日志开 Issue。
- 内置数据为官方 npm 包 **v1.0.4**（2026-12-28 查询 `npm pack modern-web-guidance@latest` 所得；`guides.json` 索引 214 篇、17 个分类）。上游 GitHub `main` 的 `v1.0.5` tag 只含技能与指南数据、不含编译好的 CLI/索引；因此适配层选用官方 npm 完整发布包，`upstream/` 未改动，后续升级只需替换该目录并跑测试。
- `legacy-scan` 只覆盖约 20% 的指南（官方限制）；`modern_web_retrieve` 的 `.mwgrc` 门控行为与官方 CLI 一致，不绕过。

## 致谢与许可

- 原版 Modern Web Guidance：[`GoogleChrome/modern-web-guidance`](https://github.com/GoogleChrome/modern-web-guidance) / [`modern-web-guidance-src`](https://github.com/GoogleChrome/modern-web-guidance-src)，Copyright Google LLC，**Apache License 2.0**。`upstream/modern-web-guidance/` 为官方 npm 包 v1.0.4 的原样拷贝（含原版 `LICENSE` 与 `THIRD_PARTY_NOTICES`）。
- 本仓库新增的 DSH 适配层同样以 Apache-2.0 发布，详见 `LICENSE` 与 `NOTICE`。
- 特别说明：Google 官方项目是 Apache-2.0，**不是 MIT**；本仓库按原项目许可证沿用 Apache-2.0。
