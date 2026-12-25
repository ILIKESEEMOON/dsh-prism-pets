# DSH Prism Pets 插件设计

- 日期：2026-12-25
- 状态：已批准
- 项目目录：`E:\DSH\dsh-prism-pets`
- 目标运行环境：DeepSeek Harness Desktop 0.3.0-rc.5；隔离验收宿主为 0.2.2-rc.5，插件显式兼容两者

## 1. 目标

制作一个 DSH 客户端插件，只将 Obsidian Prism 的输入框像素桌宠迁移到 DSH 输入卡片上沿。首版保留多角色、角色自身 Canvas 动画、点击、拖拽、输入联动、生成状态联动、休眠与资源清理，不依赖 Antigravity 的文件或进程。

## 2. 已确认的用户选择

1. 桌宠悬浮在输入框上沿，接近 Prism 当前视觉效果。
2. 首版完整迁移，而不是静态装饰或单角色轻量重写。
3. 将 Prism 完整引擎随插件打包，不使用 iframe，也不重新实现动画引擎。
4. 默认显示一只 Clawd 螃蟹，可在插件设置中切换其他角色与组合。
5. 保留输入和生成状态联动，跳过 Antigravity 专属的阵营、季节装饰与页面跳转逻辑。
6. 项目放在 `E:\DSH\dsh-prism-pets`。
7. 输入框保留桌宠和 Prism 原生 habitat 道具池；不需要像素酒馆或 Prism 的其他界面和大型场景。
8. 2026-12-25 追加批准：habitat 默认开启，继续由上游引擎按时间段轮换仙人掌、台灯、咖啡、书本、水晶等道具；设置中可单独关闭。

明确排除：像素酒馆／星酒馆及其设置面板、Prism 主题、控制坞、首页组件、季节与节日装饰、阵营效果、aura／rim 等附加视觉层，以及输入框桌宠与 habitat 之外的界面改造。

## 3. Prism 实现分析

### 3.1 渲染与资源

Prism 的桌宠不是 GIF、视频或外部图片。`dual-mascot-rig.js` 将角色像素帧编码在字符串 atlas 中，通过 `PALETTES` 着色并绘制到 2D Canvas。主要角色为 Clawd、Cat、Dragon、Whale，另有 mini crabs。

核心入口为：

```js
mountDualMascotStage(hostEl, options = {})
```

该入口在宿主容器中创建角色元素、96×84 Canvas、可选 mini Canvas、特效 Canvas 和 habitat 容器。动画帧由 `requestAnimationFrame` 驱动，像素画通常按 100ms tick 更新；DOM 位移使用 `translate3d`，绘制按状态键跳过。本插件使用角色本体、必要动画和原生 habitat 道具池，不开放酒馆或其他附加场景。

### 3.2 状态与交互

引擎已包含：

- idle、blink、breath、twitch、sleep、wake 等待机行为；
- 点击戳一戳、拖拽、角色相遇与组合阵容；
- `onUserType(text)` 输入反应，普通文字触发写字和点头，`?？!！` 结尾触发疑问或惊讶动作；
- `setState({ streaming, hasError, reducedMotion, mascot, ... })` 状态更新；
- 页面隐藏、窗口失焦和宿主移除时休眠；
- `dispose()` 清理 RAF、interval、timeout、监听器、observer 与 Canvas 显存。

输入文字只用于当前页面内的末尾标点判断与动画状态，不需要写入插件日志或持久化。

### 3.3 Prism 的宿主同步方式

Prism 在 `ui-runtime.js` 的 `syncCrab(...)` 中创建 `.ag-cs-crab.ag-cs-dual-stage`，将舞台挂到当前 composer 或 queued card，并调用 `mountDualMascotStage(...)`。后续通过同一个实例的 `setState(...)` 更新宿主状态。

迁移时复用舞台引擎，但重新编写很薄的 DSH 适配层；不复制 Antigravity 的 DOM 选择器与 `syncCrab` 实现。

## 4. 方案比较与决策

| 方案 | 优点 | 代价 | 结论 |
|---|---|---|---|
| 完整引擎随插件打包 | 还原度最高；适配层最薄；不依赖 Antigravity | 引擎约 4300 行；需保留 GPLv3 与来源记录 | 采用 |
| iframe 隔离运行 | 脚本和样式隔离更强 | 拖拽、透明背景、焦点、尺寸和消息桥接复杂 | 不采用 |
| 提取素材重写引擎 | 代码完全由本插件控制 | 重写状态机与交互成本最高，容易偏离上游行为 | 不采用 |

上游来源：RMvdesi/obsidian-prism 1.1.3，固定提交 `f4de4e9c1a3a15b01a41a40c882fcd48825fea8f`。上游许可证为 GPLv3；项目需保留许可证、来源、固定版本和本地修改记录。

## 5. 插件结构

建议逻辑结构如下，具体构建配置在实施计划中确定：

```text
dsh-prism-pets/
  package.json
  cordis.patch.yml
  index.js
  client.js
  src/
    client/pet-stage.js
    client/input-bridge.js
    styles/pet-stage.css
    vendor/dual-mascot-rig.js
    vendor/prism-pet.css
    vendor/README.md
  locale/
  docs/
  LICENSE
  THIRD_PARTY_NOTICES.md
```

- `pet-stage`：React 容器、Prism 实例挂载、设置更新与卸载清理。
- `input-bridge`：宿主输入事件、会话运行状态和桌宠 API 之间的适配。
- `vendor`：固定上游源码与最小必要样式，记录版本、提交和本地差异。
- 构建时将 UMD/CommonJS 引擎打入客户端产物；运行时从本地打包模块取得 API，不依赖其他插件或窗口全局变量。
- 不引入 `dock-mascot-stage.js`、酒馆界面、Prism 控制坞或其他 UI 模块。保留已记录的最小 `habitatEnabled` 补丁，由适配层显式传入开关，避免读取 Antigravity 存储；默认值为 `true`。

## 6. 挂载与布局

使用运行时已确认的 `conversation.input.overlay` list 插槽，通过：

```js
ctx.slots.inject('conversation.input.overlay', () =>
  ctx.slots.register({
    name: 'conversation.input.overlay',
    id: 'dsh-prism-pets.stage',
    order: 5,
  }, PetStage)
)
```

React 组件只创建插件自己的舞台 `div`；Prism 在该 `div` 内创建 Canvas。不得向 `document.body` 追加第二个应用，也不得修改输入卡片外的宿主 DOM。

舞台定位在输入卡片上沿，透明背景，不占用输入布局高度，只绘制角色、角色动作和 habitat 道具。舞台容器 `pointer-events: none`，角色身体恢复必要的指针事件；模型、权限及其他原生菜单的层级高于桌宠。

ResizeObserver 根据卡片宽度调整缩放和角色间距。窄窗口优先缩小，不覆盖文字编辑区与发送按钮。默认阵容为 `r:c1`，即一只 Clawd；设置中支持 `r:k1`、`r:d1`、`r:w1`、`crab`、`minis`、`quad`、`quad-minis`。上游 `crab`／`dual` 别名表示 Clawd 与 Cat 双角色，不能用作单角色默认值；启用状态由独立开关控制，不再使用 `off` 阵容。

## 7. 输入与会话状态联动

### 7.1 输入

按当前 DSH UI 插件文档，在插件容器对应的输入卡片内寻找最近的编辑器宿主并监听 `input`。事件回调调用 `rig.onUserType(text)`，适配层不保存输入内容，不发起网络请求。

卸载时必须移除宿主输入监听。若当前版本找不到编辑器，桌宠仍保留动画和拖拽，只是不出现打字联动。

### 7.2 生成状态

使用输入插槽 props 提供的会话 selector hooks 订阅最小状态切片，将运行状态映射为：

```js
rig.setState({ streaming })
```

DSH 插槽已提供 `useSession(s => s.running)`，使用这一最小状态切片，不轮询 agent 状态，不扫描会话事件。若当前插槽没有暴露错误状态，首版不伪造 `hasError`，仅保留引擎能力。

## 8. 设置、主题与可访问性

设置项：

- 启用桌宠；
- 角色阵容；
- 缩放；
- habitat 场景装饰，默认开启；
- 减少动态效果。

配置使用 DSH 的插件配置机制，用户的 `cordis.patch.yml` 配置层在升级后保留。可热更新的设置调用 `setState`；确需重建阵容时先 dispose 再挂载，避免重复实例。

像素角色保留 Prism 配色。舞台、阴影与设置控件使用 DSH `--dsw-alias-*` 主题变量；检查深色和浅色主题。角色沿用 Prism 的可访问名称；装饰性 Canvas 对辅助技术隐藏。

## 9. 生命周期与性能

- 每个输入卡片持有一个 rig 实例，避免 HMR 或重复渲染造成多重挂载。
- 页面隐藏、窗口失焦、容器离开 DOM 时使用 Prism 自带休眠机制。
- 切换会话、组件卸载、插件热更新或禁用时调用 `dispose()`，并移除适配层注册的宿主监听。
- DPR 与绘制缓存沿用 Prism 的限流策略；首版不引入额外持续轮询。
- 插件运行时不加载远程脚本、图片或字体。

## 10. 验证与验收

在当前 DSH Web GUI 实测，验证后刷新页面确认加载的是新构建产物。开发期间的 HMR 是否可用，以 `pnpm run dev:web` 是否正在同一 checkout 运行为准。

验收场景：

1. 默认螃蟹正确悬浮在输入卡片上沿，输入框高度不被撑开。
2. 普通输入出现写字/点头，问号和感叹号出现对应反应。
3. 会话运行期间进入 streaming 状态，结束后恢复。
4. 点击、拖拽、睡觉/唤醒和阵容切换正常。
5. 原生模型、权限和发送操作不被遮挡。
6. 窄窗口、深色/浅色主题、减少动态效果正常。
7. 会话切换、插件禁用/启用和 HMR 后没有重复桌宠。
8. 禁用后没有残留 RAF、计时器、observer、全局监听或控制台新增错误。
9. 运行期间没有插件发起的网络资源请求。
10. 默认显示一个 habitat 道具，道具随上游时间段规则轮换；关闭 habitat 后道具和灯光消失，且没有像素酒馆、节日装饰、Prism 控制坞或其他额外视觉效果。

保留必要的测试记录和最终截图；临时截图、调试脚本与探测文件在交付前清理。

## 11. 实施边界

本设计批准后，先调用 `writing-plans` 生成实施计划，再开始脚手架、构建、安装或修改 DSH 配置。实现应保持上游 vendor 文件与 DSH 适配层分离，便于审查本地差异和同步上游修复。
