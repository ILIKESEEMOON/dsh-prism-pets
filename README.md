# 输入框桌宠

在 DSH 当前会话输入框上沿显示 Obsidian Prism 像素桌宠，支持点击、拖拽和自由组合角色，可搭配随时间轮换的场景装饰。中英文插件显示名称统一为 `dsh-prism-pets`，包名、运行时模块标识和插件市场条目名称保持一致。

## 界面预览

![输入框上沿的 Clawd、睡觉的鲸鱼和场景装饰](docs/assets/composer-pets-input.png)

> Built upon [Obsidian Prism](https://github.com/RMvdesi/obsidian-prism) by [@RMvdesi](https://github.com/RMvdesi), licensed under [GPL-3.0](https://www.gnu.org/licenses/gpl-3.0.html). Upstream component notices are preserved in NOTICE and THIRD_PARTY_NOTICES.md.

不包含像素酒馆、主题、控制坞、首页组件、季节节日装饰或其他界面改造。

## 环境

- DSH：`>=0.2.2-rc.5 <0.4.0 || >=0.3.0-rc.5 <0.4.0`（显式覆盖 `0.3.0-rc.5` 预发布版本）
- Node.js：`>=22`
- 当前会话输入框必须提供 `conversation.input.overlay` 插槽。

## 设置

Host 使用非敏感设置对象：

```json
{
  "enabled": true,
  "mascot": "r:c1",
  "scale": 1,
  "habitat": true,
  "reducedMotion": false
}
```

`mascot` 支持自由组合，例如 `r:c1,k1`（Clawd 与猫咪）、`r:d1,w1`（小龙与鲸鱼）或 `r:c1,k1,d1,w1+m`（四种角色与小螃蟹群）。每种角色最多一只，至少保留一只；旧 `quad`、`quad-minis`、`crab` 配置会自动迁移。

浏览器通过共享配置 Store 保存并立即应用设置，同时写入 `localStorage` 的 `dsh-prism-pets:config:v2`。设置页已移除保存按钮，切换开关、选择宠物或调整缩放即直接保存并生效。Mascot 和 Habitat 更新后重建当前实例，Scale 和 Reduced motion 就地更新；Habitat 关闭时不创建道具和灯光。

设置有两个直接入口：DSH 设置侧边栏的“输入框桌宠”，以及插件详情页的内联操作界面。两处使用同一份配置。插件卡片和设置导航统一使用 Clawd 像素螃蟹图标。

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

## 安装

使用 DSH 的本地开发插件入口添加本目录，或在插件管理中安装打包产物。不要修改 DSH 的 `app.asar`。

Desktop 安装后需要重启 DSH 以加载 Host Schema；隔离 Host 的验收记录见 `docs/VERIFICATION.md`。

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
