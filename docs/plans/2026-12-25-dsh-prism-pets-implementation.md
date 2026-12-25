# DSH Prism Pets 实施计划

> 执行要求：使用 `executing-plans` 逐项实施；编码遵循 `test-driven-development`，交付声明遵循 `verification-before-completion`，安装和界面问题使用 `dsh-doc`，桌宠行为回归使用 `ego-browser`。

**目标：** 在 DSH 0.3.0-rc.5 输入卡片上沿显示 Prism 像素桌宠，默认单只 Clawd，保留角色动画、点击、拖拽、输入和生成状态联动，不加入 Prism 其他界面或场景效果；同时兼容隔离验收宿主 0.2.2-rc.5。

**架构：** 将固定提交的 `dual-mascot-rig.js` 作为本地 vendor 模块打包。独立 React 适配层通过 `conversation.input.overlay` 挂载，每个输入卡片只有一个 rig。Host `Config` 提供设置，Client 使用 `useConfigForm` 热更新。运行时只加载本地打包资源。

**技术栈：** DSH UI bundle、React 18、TypeScript/TSX、Canvas 2D、esbuild、Vitest + jsdom、PowerShell 7、现有 DSH Web GUI `http://127.0.0.1:45348`。

**项目根目录：** `E:\DSH\dsh-prism-pets`

**已核实的上游：** `E:\DSH\obsidian-prism-beautify\source\obsidian-prism\dual-mascot-rig.js`，230032 字节、4332 行；RMvdesi/obsidian-prism 1.1.3，提交 `f4de4e9c1a3a15b01a41a40c882fcd48825fea8f`，GPL-3.0。

---

## Task 1：建立插件骨架并固定上游来源

**文件：**

- 新建：`package.json`、`tsconfig.json`、`cordis.patch.yml`
- 新建：`LICENSE`、`THIRD_PARTY_NOTICES.md`
- 新建：`src/vendor/dual-mascot-rig.js`
- 新建：`src/vendor/README.md`
- 新建：`src/types/prism-rig.d.ts`

1. 创建 `package.json`。包名使用 `@local/dsh-prism-pets`，`private: true`、`type: module`，`engines.dsh` 使用 `>=0.2.2-rc.5 <0.4.0 || >=0.3.0-rc.5 <0.4.0`，显式覆盖两个预发布版本。声明以下 exports：

```json
{
  ".": "./index.js",
  "./client": "./client.js",
  "./locale/*.json": "./locale/*.json",
  "./icon": "./icon.svg"
}
```

`files` 只包含运行与详情所需文件：`index.js`、`client.js`、`cordis.patch.yml`、`locale/*.json`、`docs/DETAIL.md`、`icon.svg`、`LICENSE`、`THIRD_PARTY_NOTICES.md`。开发依赖使用 `esbuild`、`typescript`、`vitest`、`jsdom`、`react@18.2.0`、`react-dom@18.2.0` 及对应类型；React 只用于开发和测试，构建时保持 external。

scripts 至少包含：

```json
{
  "build": "node scripts/build.mjs",
  "test": "vitest run",
  "typecheck": "tsc --noEmit",
  "check": "npm run typecheck && npm test && npm run build"
}
```

2. 运行 `npm install` 安装开发与测试依赖。

3. 写 `tests/vendor.test.ts`，断言 vendor 文件存在，包含 `mountDualMascotStage`、`setState`、`onUserType`、`dispose`，并检查 `src/vendor/README.md` 中的上游提交和原始 SHA-256。

4. 运行 `npm test -- tests/vendor.test.ts`，确认因 vendor 和来源记录尚未建立而失败。

5. 将上游引擎原样复制到 `src/vendor/dual-mascot-rig.js`，不要复制酒馆、控制坞、主题或工作台的 CSS/JS。`src/vendor/README.md` 记录上游仓库、版本、提交、原始 SHA-256、复制日期和本地差异。`THIRD_PARTY_NOTICES.md` 包含上游 GPLv3 全文或明确的全文文件引用与修改说明；项目 `LICENSE` 使用兼容的 GPL-3.0 条款。

6. 在 `src/types/prism-rig.d.ts` 声明实际使用的最小接口：

```ts
export interface PrismRig {
  setState(state: {
    streaming?: boolean
    reducedMotion?: boolean
    mascot?: string
  }): void
  onUserType(text: string): void
  dispose(): void
}

export function mountDualMascotStage(
  host: HTMLElement,
  options?: Record<string, unknown>,
): PrismRig
```

7. 运行 `npm test -- tests/vendor.test.ts`，确认来源、入口和哈希记录通过。

---

## Task 2：对 vendor 做最小 habitat 禁用补丁

**文件：**

- 修改：`src/vendor/dual-mascot-rig.js`
- 新建：`tests/vendor-habitat.test.ts`
- 修改：`src/vendor/README.md`

1. 写 jsdom 测试，提供最小的 Canvas 2D context、RAF 和 observer stub；挂载后断言不存在 habitat 背景节点、角色灯光样式和 `__op_chroma_v1` 读写，保留 `.ag-v2-mascot-actor` 与 Canvas。显式传入 `habitatEnabled: true` 的上游兼容测试只验证开关通路，不在 DSH 适配层开启。

2. 运行测试，确认上游默认创建 habitat 时测试失败。

3. 只修改 `buildHabitat` 入口和必要的状态同步处，引入：

```js
const habitatEnabled = options.habitatEnabled === true
```

默认 `false`。关闭时不创建 habitat 样式、背景节点和角色灯光；特效 Canvas 仅在引擎已有角色动作需要时保留。不要改写 atlas、PALETTES、状态机或无关代码。

4. DSH 侧始终传入无持久化 storage stub，所有 get 返回 `null`、set/remove 为空操作，避免读取 Prism 在 Antigravity 的偏好。插件自己的设置只走 DSH Host Config。

5. 在 `src/vendor/README.md` 写入补丁位置、原因和验证命令，保存修改后的 SHA-256。运行：

```powershell
npm test -- tests/vendor.test.ts tests/vendor-habitat.test.ts
```

---

## Task 3：实现 Host 配置与本地设置表单项

**文件：**

- 新建：`index.js`
- 新建：`src/shared/settings.ts`
- 新建：`src/client/settings-items.tsx`
- 新建：`tests/settings.test.ts`

1. 先写配置测试：缺省配置必须得到 `enabled: true`、`mascot: "r:c1"`、`scale: 1`、`reducedMotion: "system"`；非法阵容、越界缩放和未知动态模式被拒绝。

2. 在 `index.js` 使用 Host `Config` 声明 Schema。阵容只允许 `r:c1`、`r:k1`、`r:d1`、`r:w1`、`crab`、`minis`、`quad`、`quad-minis`；缩放范围 `0.75–1.25`，步进 `0.05`；动态模式为 `system | full | reduced`。

3. `src/shared/settings.ts` 导出默认值、选项标签 key 和类型，Client 与测试共用，不复制两套映射。

4. 使用 `@deepseek-ai/dsh-client-ui-settings` 的 `settings.general.item()` 和 `@deepseek-ai/dsh-client-ui-primitives` 的现成交互组件建立四个设置项。参考当前安装包 `dsh-client-ui-settings-session-log/src/client/UploadRow.tsx` 的组件和 `useConfigForm` 用法。

5. 在插件客户端入口把表单项注册到 `configForms.register('general')`，命名空间固定为 `dsh-prism-pets`。文案使用 locale key，不写死中英文。

6. 运行 `npm test -- tests/settings.test.ts` 和 `npm run typecheck`，确认 Schema、默认值和表单项 key 一致。

---

## Task 4：实现当前输入卡片的输入桥

**文件：**

- 新建：`src/client/input-bridge.ts`
- 新建：`tests/input-bridge.test.ts`

1. 先写 jsdom 测试，覆盖：普通输入、末尾 `?？!！`、空内容、卸载后输入、两个输入卡片互不串话、找不到编辑器时无异常。

2. 实现 `attachInputBridge(stageEl, rig)`：

```ts
const card = stageEl.closest('[data-composer-card]')
const editor = card?.querySelector<HTMLElement>('[contenteditable="true"]')
```

在编辑器上监听 `input`，将 `editor.textContent ?? ''` 直接传给 `rig.onUserType(text)`。返回幂等 cleanup；不保存文本，不写日志，不广播事件，不读取其他会话编辑器。

3. 如果输入组件卸载后编辑器节点被替换，组件重新挂载时重新建立桥接；首版不增加全局 MutationObserver 轮询页面。

4. 运行 `npm test -- tests/input-bridge.test.ts`，确认失败用例转为通过。

---

## Task 5：实现 PetStage 生命周期、会话联动和布局

**文件：**

- 新建：`src/client/pet-stage.tsx`
- 新建：`src/client/styles.ts`
- 新建：`tests/pet-stage.test.tsx`

1. 先写组件测试并 mock vendor 引擎，覆盖：
   - 首次挂载只调用一次 `mountDualMascotStage`；
   - `streaming` 改变只调用 `setState`，不重建 rig；
   - 阵容变化通过 `setState({ mascot })` 更新，不重复挂载；
   - 卸载和禁用调用 `dispose`、输入桥 cleanup、ResizeObserver disconnect；
   - 页面没有对应会话或运行状态时回退为 `streaming: false`。

2. `PetStage` 使用插槽实际 props：

```ts
const sessionId = props.useSessionId?.() ?? ''
const streaming = props.useSession?.(session => session.running) ?? false
```

不要创建第二套 Session Store，不轮询会话事件。使用 `useConfigForm<Settings>('dsh-prism-pets')` 的初始值和订阅接口取得设置。

3. `enabled: false` 时不创建 rig；从禁用切回启用时重新创建一个实例。`mascot` 通过引擎支持的 `setState` 切换，只有启用状态从无实例变为有实例时才重新挂载。

4. 将运行状态与减少动态效果合并后调用：

```ts
rig.setState({ streaming, reducedMotion: effectiveReducedMotion })
```

`system` 使用 `matchMedia('(prefers-reduced-motion: reduce)')`，并清理 media query 监听。

5. 使用 `ResizeObserver` 观察最近的 `[data-composer-card]`，只更新插件 CSS 变量。舞台绝对定位在卡片上沿，`height: 84px`、`pointer-events: none`、`overflow: visible`，不增加输入布局高度。角色 actor 保持 `96×84` 和 `pointer-events: auto`。

6. 从上游 `style.css:482-490` 提取角色必要规则到 `src/client/styles.ts`，统一添加 `dsh-prism-pets` 作用域。缩放使用独立 CSS `scale` 属性和 `transform-origin: bottom center`，避免覆盖引擎写入的 `transform: translate3d(...)`。阴影使用 DSH `--dsw-alias-*` 变量，像素 Canvas 使用 `image-rendering: pixelated`。

7. 原生菜单打开时不得用桌宠覆盖菜单；不复制 Prism 的模型菜单全局选择器。若实测发生层级冲突，只调整插件舞台 z-index/指针事件，不修改宿主菜单 DOM。

8. 运行：

```powershell
npm test -- tests/pet-stage.test.tsx tests/input-bridge.test.ts
npm run typecheck
```

---

## Task 6：注册 DSH 插槽并构建 ModuleLoader 产物

**文件：**

- 新建：`src/client/index.ts`
- 新建：`scripts/build.mjs`
- 生成：`client.js`
- 修改：`package.json`

1. 在 `src/client/index.ts` 导出 lazy Client factory 需要的服务与 `apply(ctx)`。使用：

```ts
ctx.slots.inject('conversation.input.overlay', () =>
  ctx.slots.register({
    name: 'conversation.input.overlay',
    id: 'dsh-prism-pets.stage',
    order: 5,
  }, PetStage),
)
```

设置表单注册和插槽注入都交给 Cordis 管理 dispose；样式节点、订阅和监听器也必须能在插件卸载时移除。

2. `package.json` 的 `dsh` 字段声明：

```json
{
  "bundle": { "patch": "./cordis.patch.yml" },
  "client": {
    "platform": "web",
    "immediately": true,
    "inject": [
      "@deepseek-ai/dsh-client-ui-conversation",
      "@deepseek-ai/dsh-client-ui-settings"
    ]
  }
}
```

`cordis.patch.yml` 插入唯一 Host row：id `dsh-prism-pets`、name `@local/dsh-prism-pets`、config 使用默认值。

3. `scripts/build.mjs` 使用 esbuild 将 TSX、输入桥、设置和 vendor 引擎打成一个 CommonJS 工厂体。`react` 与所有 DSH 宿主包保持 external；不要打包第二份 React。CSS 作为文本导入，由插件 apply/effect 注入和清理。

4. 将工厂体包装为：

```js
window.__ModuleLoader__.load({
  id: '@local/dsh-prism-pets/client',
  factory(require) {
    // bundled body; return module.exports
  },
})
```

不得使用 `eval`、`new Function`、远程脚本、运行时图片或字体 URL。不得向 `document.body` 创建第二个 React 应用。

5. 增加 `tests/client-bundle.test.ts`，检查产物存在、ModuleLoader id 正确、没有远程 URL/eval/new Function、没有未声明的裸模块依赖，并确认上游许可证注释保留。

6. 运行完整检查：

```powershell
npm run check
```

保存 `client.js` 字节数和 SHA-256，后续 GUI 验证必须对应同一构建。

---

## Task 7：补齐插件元数据、图标与详情页

**文件：**

- 新建：`locale/zh.json`、`locale/en.json`
- 新建：`icon.svg`
- 新建：`docs/DETAIL.md`
- 修改：`package.json`

1. 按 DSH `references/artwork.md` 绘制一个原创、简洁的像素螃蟹 SVG，不使用 emoji，不复制 DSH 或其他产品商标。确保文件小于 256 KiB 且能实际渲染。

2. 两种 locale 都包含 `meta.title`、`meta.description`、`meta.detail` 和全部设置/角色名称。标题英文使用 sentence case。

3. `docs/DETAIL.md` 只写已经实现并验证的功能：输入框桌宠、角色选择、输入/生成联动、点击拖拽、减少动态效果。明确不包含像素酒馆、主题和其他 Prism 场景。

4. 运行 `npm run check`，并用打包清单或本地链接目录检查所有运行文件、locale、详情、图标和许可证都能从包内解析。

---

## Task 8：安装插件并在当前 DSH GUI 验收

**文件：**

- 修改：仅由 `plugin_manager` 管理的 DSH 插件安装状态
- 新建：`docs/VERIFICATION.md`

1. 先用 `plugin_manager list_plugins` / `list_bundles` 确认是否已有同名安装。使用：

```text
plugin_manager install_bundle(target="E:\\DSH\\dsh-prism-pets")
```

不要手工复制到 DSH profiles，也不要修改 DSH 的 `app.asar`。如返回 `pendingBuilds`，先向用户展示具体脚本并取得明确许可；不自行绕过。

2. 检查返回的 `application`、`warnings` 和插件状态。若要求重启，按返回的 `nextStep` 重启后验证。再检查 `http://127.0.0.1:45348` 的客户端产物版本；普通客户端变更需要刷新页面，不能只凭安装成功判断桌宠已加载。

3. 使用 `ego-browser` 打开当前 GUI，按以下顺序实测并记录结果：
   - 默认只有一只 Clawd，位于输入卡片上沿，输入框高度不变；
   - 输入普通文字、`?？!！` 有对应动作，清空输入无异常；
   - 点击戳一戳、拖拽、休眠/唤醒正常；
   - 发起一次低风险本地对话，运行期间进入 streaming，结束后恢复；
   - 逐一切换 Cat、Dragon、Whale、双角色、minis、quad、quad-minis；
   - 设置缩放和动态模式后即时生效；
   - 原生输入、模型选择、权限菜单和发送按钮可用且不被遮挡；
   - 深色/浅色主题、窄窗口、减少动态效果显示正常；
   - 切换会话后各自状态独立，没有重复桌宠。

4. 禁用再启用插件，验证 rig、RAF、计时器、observer、输入监听和样式清理。查看控制台和 Network，确认没有新增异常、404、远程资源请求或重复实例。

5. 若浏览器工具不可用，保留自动测试与安装结果，并在 `docs/VERIFICATION.md` 明确列出未完成的视觉验收；不得把单元测试通过写成 GUI 已通过。

6. 对发现的问题先更新测试再修复，重新运行 `npm run check`、重新安装/重启并刷新 GUI。最终记录 DSH 版本、构建哈希、测试数量、实测场景、截图路径和剩余限制。


## Task 8.5：默认开启原生 habitat 道具池（2026-12-25 追加）

**文件：**

- 修改：`src/config.ts`、`src/host/index.ts`、`src/client/PetStage.tsx`
- 修改：`src/client/settings-form.ts`、`src/client/PetSettings.tsx`、`src/client/locales.ts`
- 测试：`tests/config.test.mjs`、`tests/host-config.test.mjs`、`tests/pet-stage.test.mjs`、`tests/habitat.test.mjs`
- 文档：`README.md`、`docs/VERIFICATION.md`

**接口：** `PrismPetsConfig` 新增 `habitat: boolean`，默认 `true`；`mountStage` 接收 `habitat: config.habitat`。上游引擎继续负责时段选择、绘制和销毁道具。

1. 先写失败测试：断言 `DEFAULT_CONFIG.habitat === true`、`resolveConfig({ habitat: false }).habitat === false`，Host Schema 的 `habitat` 为 volatile，且 PetStage 将 `habitat` 传给引擎。运行对应测试，确认因字段缺失或固定传入 `false` 而失败。

```js
assert.equal(DEFAULT_CONFIG.habitat, true)
assert.equal(resolveConfig({ habitat: false }).habitat, false)
assert.equal(Config.dict.habitat.meta.volatile, true)
assert.equal(capturedOptions.habitat, true)
```

2. 最小实现：在配置类型、默认值和解析器中加入 `habitat`；Host 注入时读取 `currentValue(source, 'habitat')`；PetStage 挂载时传入该字段，并把它加入重建 effect 的依赖数组。引擎的 habitat 是挂载期选项，开关变化时先 dispose 再挂载，不伪造 `setState({ habitat })` 能力。

```tsx
rig = mountStage(host, {
  mascot: config.mascot,
  habitat: config.habitat,
  reducedMotion: config.reducedMotion,
  streaming,
})
```

3. 设置表单增加 `habitat` 字段，解析 `'true'`/`'false'`；界面显示“场景装饰”，说明按时间段轮换道具。中英文资源同步更新。

4. 保留 `tests/habitat.test.mjs` 的引擎级 `habitat: false/true` 测试，验证关闭时无 `.ag-v2-habitat-prop`、开启时恰有一个；测试结束后调用 `dispose()`，确认无重复道具和残留实例。

5. 运行 `npm run check`，重启 Host 以加载新 Schema，刷新 GUI。实测默认至少一个道具可见；关闭 habitat 后道具消失，重新开启后恢复；宠物底边仍与输入框顶边对齐。将结果和最终截图路径写入 `docs/VERIFICATION.md`。

---

## Task 9：交付与清理

**文件：**

- 更新：`README.md`、`docs/VERIFICATION.md`
- 保留：源码、测试、构建产物、许可证、最终验证截图
- 清理：本轮临时脚本、探测文件、临时日志、临时截图和无用缓存

1. `README.md` 写明安装、构建、设置、升级和卸载方法。DSH 升级后先运行 `npm run check`，再在当前 GUI 复验插槽与设置；不要通过版本豁免强行启用不兼容版本。

2. 清理前逐项列出路径，确认目标位于 `E:\DSH\dsh-prism-pets` 或本轮明确的临时目录。临时文件移入回收站，不删除源码、用户配置、插件备份或最终验证证据。

3. 最后用 `Get-ChildItem` 检查临时目录无本轮残留，报告清理文件名、数量和总大小（KB/MB）。

4. 最终验收命令：

```powershell
npm run check
git diff --check
```

若目录不是 Git 仓库，用文件回读与打包清单代替 `git diff --check`，不擅自初始化或提交 Git。

5. 交付时逐项对应任务清单，给出插件安装状态、默认单只 Clawd 的 GUI 证据、测试/构建结果、验证文档和清理结果。
