# Prism 桌宠

在 DeepSeek Harness（DSH）的输入框上方养一队像素桌宠。在侧边栏打开 **Prism 桌宠**，选择上场角色、浏览图鉴，或到像素酒馆唤醒休眠中的伙伴。

## 安装

以下方式任选一种。桌面端示例使用 `desktop` 配置；如果你使用 Web 版，请把命令中的 `desktop` 换成 `web` 或实际的配置名。

### 方式一：插件市场

1. 打开 DSH 中的 **插件市场（dsh-market）**，搜索 `dsh-prism-pets`。
2. 核对仓库为 `ILIKESEEMOON/dsh-prism-pets`，点击 **安装** 并启用。
3. 完全退出并重新打开 DSH。若没有安装社区市场，或「发现」中搜不到 GitHub 插件，直接使用下面的命令或本地目录安装。

### 方式二：命令行安装指定版本

在已配置 `dsh` 命令的终端运行：

```sh
dsh plugin --profile desktop add https://github.com/ILIKESEEMOON/dsh-prism-pets/releases/download/v0.3.0/dsh-prism-pets-0.3.0.tgz
```

安装后重启相应的 DSH 桌面应用或 Web 服务。此命令使用 [GitHub Releases](https://github.com/ILIKESEEMOON/dsh-prism-pets/releases) 的预构建包，不需要自行编译。

### 方式三：本地目录安装

1. [下载 v0.3.0 源码 ZIP](https://github.com/ILIKESEEMOON/dsh-prism-pets/archive/refs/tags/v0.3.0.zip)，解压到长期保留的目录。
2. 在 DSH 的 **插件 → 添加插件** 中选择本地目录，定位到同时包含 `package.json`、`cordis.patch.yml`、`index.js` 和 `client.js` 的那一层。
3. 确认启用并重启 DSH。目录安装可能使用链接，请保留该文件夹。

### 验证与升级

- **检查安装**：在插件列表确认 `dsh-prism-pets` 已启用。点击主侧边栏的 **Prism 桌宠 → 桌宠设置**，选中鲸鱼，打开会话后应能在输入框上方看到它。
- **没有桌宠**：如果曾在酒馆点过「清空」，点击任意休眠角色让它重新上场。旧版用户请从主侧边栏进入，不再从全局设置侧栏寻找入口。
- **升级**：市场安装的用户在插件市场检查更新；命令行安装的用户用新版 Release 地址重新运行 `add`；目录安装的用户在原目录更新文件。完成后重启，并在插件列表确认版本。避免同时安装多份。

## 功能

- **主侧边栏入口**：`Prism 桌宠` 图标打开一个主面板，含三个页签。
  - **桌宠设置**：点选头像切换阵容，调整显示大小、场景装饰、减少动态效果和冬季装饰，修改即时保存。
  - **角色图鉴**：浏览每种宠物的能力、栖息地、羁绊等级与经验进度（来自上游羁绊系统）。
  - **像素酒馆**：黑曜石星辰酒馆 3D 舞台，五个角色槽位（Clawd / 猫 / 龙 / 鲸 / 小螃蟹）独立开关、四个预设，鼠标移动产生 3D 视差；WebGL2 不可用时自动降级为 2D 渲染。
- **输入框桌宠**：在当前会话输入框上沿实时显示像素桌宠，支持点击、拖拽、自由组合角色、叠罗汉、羁绊相遇动作，并随会话状态（流式 / 报错 / 完成）联动。

## 界面预览

![输入框上沿的 Clawd、睡觉的鲸鱼和场景装饰](docs/assets/composer-pets-input.png)

![桌宠设置：Clawd 和鲸鱼上场](docs/assets/settings-light.png)

[深色模式预览](docs/assets/settings-dark.png)

> Built upon [Obsidian Prism](https://github.com/RMvdesi/obsidian-prism) by [@RMvdesi](https://github.com/RMvdesi), licensed under [GPL-3.0](https://www.gnu.org/licenses/gpl-3.0.html). Upstream component notices are preserved in NOTICE and THIRD_PARTY_NOTICES.md.

不包含主题、控制坞、首页组件或其他界面改造。

## 环境

- 推荐 DSH Desktop `0.4.0-rc.1`。其他版本需满足 `package.json` 的 `engines.dsh` 及以下插槽要求。
- Node.js：`>=22`
- 当前会话输入框必须提供 `conversation.input.overlay` 插槽；主面板使用 `sidebar.panellist` 与 `main` 插槽。
- 像素酒馆的 3D 渲染需要 WebGL2；不支持时自动回退到 2D Canvas，不会白屏。

## 设置

Host 使用非敏感设置对象：

```json
{
  "enabled": true,
  "mascot": "r:c1",
  "scale": 1,
  "habitat": true,
  "reducedMotion": false,
  "winter": false
}
```

`mascot` 支持自由组合，例如 `r:c1,k1`（Clawd 与猫咪）、`r:d1,w1`（小龙与鲸鱼）或 `r:c1,k1,d1,w1+m`（四种角色与小螃蟹群）。设置页保留最后一个选项；如需全部休眠，在酒馆点击「清空」。旧 `quad`、`quad-minis`、`crab` 配置会自动迁移。`winter` 为 Clawd 戴上冬季饰品。

浏览器通过共享配置 Store 保存并立即应用设置，同时写入 `localStorage` 的 `dsh-prism-pets:config:v2`。切换开关、选择宠物或调整缩放即直接保存并生效。Mascot 和 Habitat 更新后重建当前实例，Scale、Reduced motion、Winter 就地更新；Habitat 关闭时不创建道具和灯光。

设置入口位于主侧边栏的「Prism 桌宠 → 桌宠设置」页签，以及插件详情页的内联操作界面，两处使用同一份配置。插件卡片和设置导航统一使用 Clawd 像素螃蟹图标。

## 0.3.0

- 新增主侧边栏入口与主面板（`sidebar.panellist` + `main`，key `prism-pets`），含「桌宠设置 / 角色图鉴 / 像素酒馆」三个页签。
- 新增像素酒馆：vendor 上游 `octopath-stage-webgl.js`（WebGL2 引擎）与 `tavern-atlas-data.js`（图集）及宿主壳 `dock-mascot-stage.js`，五个角色槽位 + 四个预设 + 鼠标 3D 视差，WebGL2 不可用时 2D 降级。
- 新增角色图鉴：vendor 上游 `mascot-codex-ui.js` + `mascot-bond-i18n.js`，展示宠物能力、栖息地与羁绊等级。
- 新增羁绊与冬季：vendor 上游 `mascot-bond-core.js`（羁绊存储 / 等级 / 相遇记录）、`mascot-hop-transition.js`（跳跃过渡）、`mascot-winter-decor.js`（冬季装饰），引擎懒加载自动接线。
- 桌宠接线补全：`PetStage` 传入 `streamTier` / `hasError` / `camp` / `winter`，`setState` 使用完整状态向量；新增冬季开关并即时保存。
- 移除 DSH 设置侧边栏的旧入口，设置统一收进主面板「桌宠设置」页签。
- 设置与酒馆双向同步：未上场的桌宠在酒馆原位休眠，输入框只显示上场角色。酒馆画面和下方操作区同宽居中。
- 新设置页使用分段导航、像素头像和分组控件，适配深色主题和窄窗口。
- 发布包：`dsh-prism-pets-0.3.0.tgz`。

## 0.2.9

- 插件显示名称统一为 `dsh-prism-pets`，简介在中文界面显示中文，英文界面显示英文；同步包名、运行时模块标识和插件市场条目。
- 移除设置页底部保存按钮；切换开关、选择宠物或调整缩放后直接保存并立即生效，只读或不可用状态保留提示。
- 发布包：`local-dsh-prism-pets-0.2.9.tgz`。

## 0.2.8

- 修复保存按钮因 CSS 变量作用域导致边框不显示的问题；边框在禁用、可用、悬停和按下时均保留。
- 发布包：`local-dsh-prism-pets-0.2.8.tgz`。

## 0.2.7

- 保存按钮始终保留清晰的边框；启用、禁用、悬停、按下均不改变边框宽度，移除内高光、阴影与按压位移。
- 发布包：`local-dsh-prism-pets-0.2.7.tgz`。

## 0.2.6

- 保存按钮增加清晰的边框，可保存时为深橙底、白字，禁用时为浅灰底、灰字；悬停与按下时颜色进一步加深。
- 发布包：`local-dsh-prism-pets-0.2.6.tgz`。

## 0.2.5

- 滑块已选部分、开启的开关和可保存按钮统一为 Prism 橙色；未选和禁用控件保留中性灰色。
- 发布包：`local-dsh-prism-pets-0.2.5.tgz`。

## 0.2.4

- 设置页的启用、宠物组合、缩放、场景装饰和减少动态效果五个区域统一为 Prism 卡片样式，并保留窄屏与减少动态效果规则。
- 设置导航使用透明眼睛、随文字颜色变化的内联 Clawd SVG。
- 发布包：`local-dsh-prism-pets-0.2.4.tgz`。

宠物和 habitat 装饰跟随任务清单高度整体上移，清单消失后回落到输入框顶部；装饰相对原位置额外向右偏移 `56px`。

## 开发与验证

```sh
npm install
npm run typecheck
npm run build
npm test
```

`npm test` 会重新构建产物，并运行自由组合、共享配置持久化、设置插槽、任务清单偏移、输入桥接、PetStage 生命周期、真实 Prism 引擎和 DSH 模块包装测试。

- Host 入口：`index.js`
- Client 入口：`client.js`
- Client 样式：`client.css`，构建时同时内嵌进 `client.js` 自动注入
- Host patch：`cordis.patch.yml`

## 来源与许可证

动画引擎和内嵌像素资源来自 [RMvdesi/obsidian-prism](https://github.com/RMvdesi/obsidian-prism)，上游版本 1.1.3，精确 revision `f4de4e9c1a3a15b01a41a40c882fcd48825fea8f`，作者 RMvdesi。

本项目与适配源码使用 GPL-3.0-only。完整许可证见 `LICENSE`，来源说明见 `THIRD_PARTY_NOTICES.md`。

根目录的 `NOTICE` 与 `THIRD_PARTY_NOTICES.md` 完整保留上游声明，并追加本衍生项目的修改范围和版权信息。修改日期与变更摘要见 `src/vendor/LOCAL_PATCHES.md` 及被修改文件头部注释。

### 上游引用格式

引用 Obsidian Prism 时使用上游指定的 BibTeX：

```bibtex
@software{rmvdesi_obsidian_prism_2026,
  author  = {RMvdesi},
  title   = {Obsidian Prism: Modular Optical UI, Workbench Enhancements, Omni File Viewer, Quota Telemetry & Thought Translator for Antigravity},
  year    = {2026},
  version = {1.1.3},
  license = {GPL-3.0-only},
  url     = {https://github.com/RMvdesi/obsidian-prism}
}
```
