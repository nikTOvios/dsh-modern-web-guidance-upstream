# dsh-modern-web-guidance-upstream

把 Google Chrome 团队开源的 **Modern Web Guidance**（[`GoogleChrome/modern-web-guidance`](https://github.com/GoogleChrome/modern-web-guidance)）接进 **DeepSeek Harness（DSH）** 的插件：
**Google 官方 npm 包原样放在 `upstream/`，外面加一层薄 DSH 适配层**。

An unofficial DeepSeek Harness (DSH) port of GoogleChrome's Modern Web Guidance: the official
`modern-web-guidance@1.0.4` npm package is kept unmodified under `upstream/modern-web-guidance/`,
and a thin adapter (`index.js` + `skills/modern-web-guidance/SKILL.md`) exposes it as DSH tools
and skills, fully offline with upstream telemetry disabled.

## 为什么有这个仓库

- Google 官方的 Modern Web Guidance 是给编码 Agent 用的“现代 Web 最佳实践”技能包：**214 篇指南、17 个分类**，附带官方检索 CLI（`search` / `retrieve` / `list` / `legacy-scan`）和静态词向量索引；官方发布方式是通过 `npx modern-web-guidance@latest ...` 在 shell 里调用，**本身不是 DSH 插件**。
- 本仓库不改 Google 任何代码：`upstream/modern-web-guidance/` 是官方 npm 发布包（v1.0.4，Apache-2.0）的原样拷贝；`index.js` 是 DSH 适配层：
  - 把官方 4 个子命令映射成 DSH 模型可调用的工具；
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
├── index.js                        # DSH 插件外壳：注册 4 个工具 + 2 个技能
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
| `modern_web_retrieve` | 官方 `modern-web.mjs retrieve -- <ids>` | 取回 1–10 篇完整指南；ID 先用官方 `gen/guides.json` 白名单校验，拒绝未知 ID 和 CLI 选项注入；上游 CLI 超过 9.5 KB 时会把结果写到临时文件，适配层自动读回并清理，技能/模型始终直接拿到全文 |
| `modern_web_list` | 官方 `modern-web.mjs list [--categories\|--category <slug>]` | 浏览 17 个分类或按分类列出指南 |
| `modern_web_legacy_scan` | 官方 `modern-web.mjs legacy-scan [options] --json -- [paths...]` | 扫描项目里的旧式 Web 写法，返回官方 JSON 结果（约 20% 的指南有确定性扫描规则）；路径前加 `--`，以 `-` 开头的文件名不会被当成选项 |

插件注册的技能：

- `modern-web-guidance`：官方技能说明的 DSH 版（保留官方检索/取回/校验流程与全部写作指导，只把 `npx modern-web-guidance@latest ...` 映射成上述 DSH 工具，并说明离线/遥测关闭）。
- `chrome-extensions`：官方 Manifest V3 Chrome 扩展技能（原文，`resourceBase` 指向 `upstream/.../skills/chrome-extensions`，`references/` 可用）。

实现细节：

- **零 npm 依赖**。工具定义用普通 JSON Schema，通过 `ctx.inject(['tools'], ...)` 注册；两个技能通过 `ctx.inject(['skills'], ...)` 注册（`source: 'bundled'`，`path` + `resourceBase` 均指向本地文件，DSH 的 `skill` 工具能直接加载）。
- **子进程方式**：`retrieve` / `list` / `legacy-scan` 用 `process.execPath` 启动随包自带的官方 `modern-web.mjs`（DSH Desktop 的 `process.execPath` 是 Electron 可执行文件，因此固定注入 `ELECTRON_RUN_AS_NODE=1`，让它按 Node 运行；DSH CLI 下则该变量无影响）。
- **`.mwgrc` 兼容**：子进程的 `cwd` 使用当前 DSH 会话工作目录，官方 CLI 会继续读取项目里的 `.mwgrc`（Baseline 目标、遥测开关、Origin Trial / volatile feature 的显式 opt-in 门控）。门控提示原文里仍可能让用户运行 `npx` 命令，但工具本身仍全离线。

## 安装

前置：DeepSeek Harness `>=0.3.0-rc.1 <0.5.0-0`（在 **DSH 0.3.0-rc.5** 与 **0.4.0-rc.1** 上实测）；无需安装 Node 依赖（DSH 自身运行时会执行随包官方 `.mjs`，要求 Node >=22，DSH 满足）。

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

在 DSH 会话里不需要手动执行命令，模型会自动按技能说明使用工具。典型调用：

```json
{"name": "modern_web_search", "arguments": {"query": "light dismiss dialog", "limit": 5}}
{"name": "modern_web_retrieve", "arguments": {"ids": ["light-dismiss-a-dialog"]}}
{"name": "modern_web_list", "arguments": {"categories": true}}
{"name": "modern_web_legacy_scan", "arguments": {"paths": ["."]}}
```

工具参数：

- `modern_web_search`：`query`（必填，英文 2–5 词，单个 Web 能力/UI 模式）、`limit`（1–20，默认 10）。
- `modern_web_retrieve`：`ids`（必填，字符串数组，最多 10 个，必须来自官方指南目录；未知 ID、逗号/空白拼接、`-h`/`--help`/`-v`/`--version` 等选项都会被明确拒绝）。
- `modern_web_list`：`categories`（布尔，列分类及数量）或 `category`（逗号分隔分类 slug），二者不能同时用；参数类型会严格校验。
- `modern_web_legacy_scan`：`paths`（默认 `["."]`，路径可包含以 `-` 开头的文件名）、`guide`、`max_files`、`include_docs_and_tests`；参数类型和范围会严格校验。

上游 CLI 也可以直接本地运行（不走网络）：

```sh
node upstream/modern-web-guidance/skills/modern-web-guidance/modern-web.mjs search "light dismiss dialog" --telemetry=false
node upstream/modern-web-guidance/skills/modern-web-guidance/modern-web.mjs retrieve light-dismiss-a-dialog --telemetry=false
```

## 配置

无必需配置，`cordis.patch.yml` 里只有一个插件行：

```yaml
- insert:
    - id: modern-web-guidance-upstream
      name: dsh-modern-web-guidance-upstream
```

## 测试与已知边界

- 离线测试：`node test/smoke.mjs`（已通过：4 个工具注册、2 个技能注册、真实搜索/检索/大指南/列表/legacy-scan/错误路径，以及 CLI 选项注入、`-` 开头路径、参数类型校验等边界回归）。
- 真实 DSH 测试：用官方 `@deepseek-ai/dsh` **0.4.0-rc.1** 和 **0.3.0-rc.5** 的 headless profile 加载本插件，并用临时 mock LLM 让模型在一次会话里依次调用 4 个工具与 2 个 `skill` 工具，全部 `completed`；工具目录、技能目录和输出 Schema 均被 DSH 接受。
- 测试主机为 Linux 云主机（Node 24.24.0）；Windows DSH Desktop 下 `ELECTRON_RUN_AS_NODE=1` 启动 Electron 作为 Node 的方式与 `dsh-harness2-upstream` 相同，但本仓库尚未在 Windows 真机单独复测；如遇问题请带日志开 Issue。
- 内置数据为官方 npm 包 **v1.0.4**（2026-12-28 查询 `npm pack modern-web-guidance@latest` 所得；`guides.json` 索引 214 篇、17 个分类）。上游 GitHub `main` 的 `v1.0.5` tag 只含技能与指南数据、不含编译好的 CLI/索引；因此适配层选用官方 npm 完整发布包，`upstream/` 未改动，后续升级只需替换该目录并跑测试。
- `legacy-scan` 只覆盖约 20% 的指南（官方限制）；`modern_web_retrieve` 的 `.mwgrc` 门控行为与官方 CLI 一致，不绕过。

## 致谢与许可

- 原版 Modern Web Guidance：[`GoogleChrome/modern-web-guidance`](https://github.com/GoogleChrome/modern-web-guidance) / [`modern-web-guidance-src`](https://github.com/GoogleChrome/modern-web-guidance-src)，Copyright Google LLC，**Apache License 2.0**。`upstream/modern-web-guidance/` 为官方 npm 包 v1.0.4 的原样拷贝（含原版 `LICENSE` 与 `THIRD_PARTY_NOTICES`）。
- 本仓库新增的 DSH 适配层同样以 Apache-2.0 发布，详见 `LICENSE` 与 `NOTICE`。
- 特别说明：Google 官方项目是 Apache-2.0，**不是 MIT**；本仓库按原项目许可证沿用 Apache-2.0。
