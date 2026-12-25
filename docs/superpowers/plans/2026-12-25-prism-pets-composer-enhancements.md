# Prism Pets Composer Enhancements Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在 DSH 0.3.0-rc.5 中提供设置侧边栏入口和插件详情内联设置，支持自由多宠组合、保存立即生效，并让宠物与 habitat 随任务清单整体升降、装饰向右偏移。

**Architecture:** 保留现有 React + Prism Canvas 引擎，用浏览器端 `SettingsFormScope` 替代 row config 的 Cordis 读写，使设置表单和输入框共享同一个响应式配置快照。继续复用 `SettingsFormModel` 的草稿、保存和放弃逻辑；设置入口使用原生 `settings.section`，详情页使用 `plugins.bundle.config`。任务清单通过输入卡片前一兄弟元素的实际几何高度测量。

**Tech Stack:** TypeScript、React、DSH Cordis Host/Client Slots、SettingsFormModel、Prism `mountDualMascotStage`、CSS Custom Properties、Node Test Runner、jsdom、esbuild。

## Global Constraints

- 项目根目录固定为 `E:\DSH\dsh-prism-pets`；不修改 DSH `app.asar` 或 profile 的 `cordis.patch.yml`。
- 同一角色最多一只；角色任意搭配，至少保留一只，可选 mini 螃蟹群；旧预设必须迁移。
- 设置只保留一个保存入口；保存后立即更新已挂载输入框，刷新后仍保留。
- 宠物与 habitat 作为整体上下移动；habitat 仅额外向右偏移，不改变宠物主体横向位置。
- 不引入像素酒馆、主题、控制坞、季节或阵营效果；不改变已验收的输入联动和清理逻辑。
- 项目不是 Git 仓库，本计划不执行 commit；每项任务以测试和文件回读作为完成证据。

---

### Task 1: 共享客户端配置与原生设置入口

**Files:**
- Create: `src/client/config-store.ts`
- Create: `tests/config-store.test.mjs`
- Modify: `src/client/index.ts`
- Modify: `src/host/index.ts`
- Modify: `src/client/PetSettings.tsx`
- Modify: `src/client/locales.ts`
- Test: `tests/build.test.mjs`

**Interfaces:**
- Produces: `createPrismPetsConfigStore(storage?: Storage): { scope: SettingsFormScope<PrismPetsConfig>, getConfig(): PrismPetsConfig, subscribe(listener: () => void): () => void }`。
- `scope` 直接传给现有 `new PetSettingsForm(scope)`；`getConfig/subscribe` 供 `useSyncExternalStore` 使用。
- Consumes: `SettingsFormScopeSnapshot<T>`、`SettingsFormPathOp`、`resolveConfig` 和 `DEFAULT_CONFIG`。

- [ ] **Step 1: 写客户端存储失败测试**

```js
const store = createPrismPetsConfigStore(storage)
assert.equal(store.scope.getSnapshot().status, 'ready')
assert.equal(store.scope.getSnapshot().writable, true)
let notifications = 0
const dispose = store.subscribe(() => { notifications += 1 })
assert.equal(await store.scope.mutate([
  { op: 'set', path: ['mascot'], value: 'r:k1' },
  { op: 'set', path: ['habitat'], value: false },
], 0), true)
assert.equal(store.getConfig().mascot, 'r:k1')
assert.equal(store.getConfig().habitat, false)
assert.equal(notifications, 1)
assert.equal(createPrismPetsConfigStore(storage).getConfig().mascot, 'r:k1')
dispose()
```

另测损坏 JSON 回退默认值、`getConfig()` 在未变更时返回同一对象，以及 storage 抛错时内存配置仍更新。

- [ ] **Step 2: 运行测试并确认失败**

Run: `node --test --test-concurrency=1 tests/config-store.test.mjs`
Expected: FAIL，错误为找不到 `../src/client/config-store.ts`。

- [ ] **Step 3: 实现共享 store 与 scope**

```ts
export function createPrismPetsConfigStore(storage = window.localStorage) {
  let revision = 0
  let current = resolveConfig(readStored(storage))
  const listeners = new Set<() => void>()
  const publish = () => { for (const listener of listeners) listener() }
  const scope: SettingsFormScope<PrismPetsConfig> = {
    getSnapshot: () => ({ status: 'ready', value: current, base: DEFAULT_CONFIG,
      user: current, writable: true, revision }),
    subscribe: listener => { listeners.add(listener); return () => listeners.delete(listener) },
    async mutate(ops, expectedRevision) {
      if (expectedRevision !== undefined && expectedRevision !== revision) return false
      const next = { ...current } as Record<string, unknown>
      for (const op of ops) {
        if (op.op === 'set') next[op.path[0]] = op.value
        else delete next[op.path[0]]
      }
      current = resolveConfig(next)
      revision += 1
      writeStored(storage, current)
      publish()
      return true
    },
  }
  return { scope, getConfig: () => current, subscribe: scope.subscribe }
}
```

`readStored/writeStored` 使用键 `dsh-prism-pets:config:v2`，JSON 解析和 storage 访问均捕获异常；不把异常当作保存失败，内存快照始终可用。

- [ ] **Step 4: 将 PetStage 改为订阅同一快照**

在 `src/client/index.ts` 创建唯一 store，并用 `useSyncExternalStore` 包装：

```tsx
function ReactivePetStage(props: Omit<PetStageProps, 'config'>) {
  const config = useSyncExternalStore(store.subscribe, store.getConfig, store.getConfig)
  return <PetStage {...props} config={config} />
}
```

overlay 注册 `ReactivePetStage`，不再把 Host 初始对象捕获为永久常量。设置表单改为 `new PetSettingsForm(store.scope)`；`inject` 移除 `configForms`。

- [ ] **Step 5: 注册设置侧边栏和详情页内联插槽**

Host 在 `apply` 中注册：

```ts
ctx.inject(['ui'], () => {
  const section = ctx.ui.settings.section({ ns: 'prism-pets', order: 80 })
  section.entry(ctx, 'client.js', 'settings.section')
  const detail = ctx.plugins.detail('@local/dsh-prism-pets')
  detail.slot('plugins.bundle.config', ctx, 'client.js', 'plugins.bundle.config')
})
```

Client 删除 `plugins.row.config` 注册，新增两个同组件插槽：两者都使用 `key: 'prism-pets'`、`locale: NS`、`inject: () => ({ ...form.inject(), view: 'page' })`，名称分别为 `settings.section` 和 `plugins.bundle.config`。在 `settings.section` 注册中增加 `icon: 'i:tabler:paw'`。

- [ ] **Step 6: 验证存储、类型和构建**

Run: `node --test --test-concurrency=1 tests/config-store.test.mjs tests/settings-form.test.mjs tests/build.test.mjs && npm run typecheck && npm run build`
Expected: 全部 PASS；构建包含两个新插槽，不再包含 `plugins.row.config`。

---

### Task 2: 自由多宠组合与旧配置迁移

**Files:**
- Modify: `src/config.ts`
- Modify: `src/host/index.ts`
- Modify: `src/client/PetSettings.tsx`
- Modify: `src/client/settings-form.ts`
- Modify: `src/client/locales.ts`
- Modify: `src/styles/pet-settings.css`
- Use: Tabler 开源图标 `i:tabler:paw`
- Test: `tests/config.test.mjs`
- Test: `tests/pet-stage.test.mjs`

**Interfaces:**
- Produces: `MASCOT_OPTIONS`、`mascotIdsFromSpec(value: unknown): MascotId[]`、`mascotSpecFromIds(ids: readonly MascotId[]): string`。
- `PrismPetsConfig.mascot` 改为经过规范化的字符串；空数组或空字符串回退 `r:c1`。
- Consumes: Prism 原生 `r:c1,k1,d1,w1+m` 子集语法。

- [ ] **Step 1: 写组合与迁移失败测试**

```js
assert.equal(mascotSpecFromIds(['c1', 'k1']), 'r:c1,k1')
assert.equal(mascotSpecFromIds(['c1', 'd1', 'w1', 'minis']), 'r:c1,d1,w1+m')
assert.deepEqual(mascotIdsFromSpec('quad-minis'), ['c1', 'k1', 'd1', 'w1', 'minis'])
assert.deepEqual(mascotIdsFromSpec('crab'), ['minis'])
assert.deepEqual(mascotIdsFromSpec([]), ['c1'])
assert.equal(resolveConfig({ mascot: 'r:k1,w1' }).mascot, 'r:k1,w1')
```

PetStage 测试在保存事件后将 `mascot` 从 `r:c1` 改为 `r:k1,w1`，断言 dispose 一次、第二次 mount 收到新 spec。

- [ ] **Step 2: 运行组合测试并确认失败**

Run: `node --test --test-concurrency=1 tests/config.test.mjs tests/pet-stage.test.mjs`
Expected: FAIL，因为当前只接受 `MASCOT_PRESETS`。

- [ ] **Step 3: 实现规范化与迁移**

```ts
export const MASCOT_OPTIONS = [
  { id: 'c1', legacy: 'r:c1' }, { id: 'k1', legacy: 'r:k1' },
  { id: 'd1', legacy: 'r:d1' }, { id: 'w1', legacy: 'r:w1' },
  { id: 'minis', legacy: 'minis' },
] as const
```

解析顺序固定为 `c1,k1,d1,w1,minis`，先去重；旧 `quad` 展开四个主角色，`quad-minis` 再追加 minis，`crab/minis` 映射 minis。输出仅在包含 minis 时添加 `+m`。Host 的 `mascot` Schema 改为 `Schema.string().default(DEFAULT_CONFIG.mascot).volatile()`，实际白名单由 `resolveConfig` 执行。

- [ ] **Step 4: 将角色下拉框替换为多选框**

```tsx
const selected = new Set(mascotIdsFromSpec(state.mascot.text))
for (const option of MASCOT_OPTIONS) {
  const checked = selected.has(option.id)
  const disabled = propsDisabled || (checked && selected.size === 1)
  // 原生 checkbox；切换后 edit('mascot', mascotSpecFromIds(nextIds))
}
```

最后一只的 checkbox 设置 `disabled=true` 和说明“至少选择一只宠物”；其他角色均可自由勾选。增加 `settings.mascots.c1/k1/d1/w1/minis` 中英文文案，并使用 Tabler 开源图标 `i:tabler:paw` 作为设置入口图标。

- [ ] **Step 5: 运行组合、迁移和引擎测试**

Run: `node --test --test-concurrency=1 tests/config.test.mjs tests/config-store.test.mjs tests/pet-stage.test.mjs tests/habitat.test.mjs`
Expected: 全部 PASS；保存后新组合无需刷新即可重建。

---

### Task 3: 任务清单高度自适应与 habitat 右移

**Files:**
- Create: `src/client/useComposerOffset.ts`
- Create: `tests/composer-offset.test.mjs`
- Modify: `src/client/PetStage.tsx`
- Modify: `src/styles/prism-pets.css`
- Modify: `src/vendor/prism-pet.css`

**Interfaces:**
- Produces: `useComposerOffset(stageRef: RefObject<HTMLElement | null>): number`，返回任务清单底边到输入卡片顶边的非负像素距离。
- Produces: `--dsh-prism-pets-habitat-right` CSS 变量，只改变引擎 habitat 的横向 right 值，不移动 DOM 或改变角色宿主宽度。

- [ ] **Step 1: 写几何计算失败测试**

使用 jsdom stub 创建 `div.task + div.card > div.overlay > div.stage`，模拟 `task.getBoundingClientRect()` 和 `card.getBoundingClientRect()`：

```js
taskRect = { bottom: 405 }
cardRect = { top: 405 }
assert.equal(readComposerOffset(stage), 0)
taskRect = { bottom: 360 }
assert.equal(readComposerOffset(stage), 45)
```

测试没有前一兄弟元素时返回 0，以及 ResizeObserver/MutationObserver 回调会更新 offset。

- [ ] **Step 2: 运行几何测试并确认失败**

Run: `node --test --test-concurrency=1 tests/composer-offset.test.mjs`
Expected: FAIL，因为几何读取模块尚不存在。

- [ ] **Step 3: 实现观察与清理**

```ts
export function readComposerOffset(stage: Element): number {
  const card = stage.closest('[class*="_card"]') ?? stage.parentElement?.parentElement
  const before = card?.previousElementSibling
  if (!card || !before) return 0
  return Math.max(0, card.getBoundingClientRect().top - before.getBoundingClientRect().bottom)
}
```

Hook 同时观察输入卡片和前一兄弟元素，使用 `ResizeObserver`，并用 `MutationObserver` 处理前一兄弟节点替换；effect 清理时断开两个 observer。PetStage 根元素仍使用 `bottom:100%`，额外设置 `transform: translate3d(0, calc(-1 * var(--dsh-prism-pets-task-offset)), 0)`，CSS 变量值为 `${offset}px`。

- [ ] **Step 4: 将 habitat 独立向右偏移**

habitat 是根 stage 的子元素，因此会随根 stage 一起上下移动。仅覆盖引擎写入的内联 `right:28px`，默认再向右移动 56px：

```css
.dsh-prism-pets__stage .ag-v2-habitat-prop {
  right: var(--dsh-prism-pets-habitat-right, -28px) !important;
}
```

不要移动引擎节点或改写其状态机。窄输入框将变量调整为 `-8px`，避免装饰越过输入卡片或遮住折叠按钮。

- [ ] **Step 5: 验证组合布局与清理**

Run: `node --test --test-concurrency=1 tests/composer-offset.test.mjs tests/pet-stage.test.mjs tests/habitat.test.mjs && npm run typecheck`
Expected: 全部 PASS；任务清单 0/45px 两种状态的宠物和 habitat 纵向坐标一致，habitat 仅横向偏移。

---

### Task 4: 真实 DSH 0.3.0-rc.5 验收与安装

**Files:**
- Create: `work/ego-composer-enhancements/*.mjs`（验收后清理）
- Create: `docs/images/composer-enhancements/*.png`
- Modify: `docs/VERIFICATION.md`

- [ ] **Step 1: 全量静态验证**

Run: `npm run typecheck && npm run build && node --test --test-concurrency=1 tests/*.test.mjs`
Expected: 全部 PASS，无 TypeScript 错误。

- [ ] **Step 2: 更新 desktop 链接插件并启动当前 GUI**

将最终构建同步到 `C:\Users\34479\.dsh\profiles\desktop\node_modules\@local\dsh-prism-pets`。当前会话中途不终止桌面进程；Host 元数据在与 desktop 相同版本的隔离 0.3.0-rc.5 profile 中验收，desktop 的 Client HMR 用于输入框交互验收。最终记录 desktop 新 Host 元数据需要下一次应用重启后加载。

- [ ] **Step 3: 验证两个设置入口**

在隔离 0.3.0-rc.5 GUI 实测两个 Host 入口，并在当前 desktop GUI 复核 Client 表单与输入框：

- 设置侧边栏出现 Prism Pets，点击后同一表单直接可见。
- 插件管理中进入本插件，详情内容下直接显示同一表单，不需要再点“修改配置”。
- 修改开关、缩放、habitat 和角色后只有一个保存按钮；放弃修改会还原草稿。

- [ ] **Step 4: 验证自由组合和立即生效**

依次保存 `Clawd + Cat`、`Dragon + Whale + minis`：输入框立即出现对应组合，canvas 数量增加；去掉一个角色立即移除对应实例；最后一只不可取消。刷新和重启后组合保持。

- [ ] **Step 5: 验证任务清单和 habitat 几何**

分别记录无任务清单、1 条 pending + 5 条 pending、全部 completed 三种状态。断言宠物与 habitat 的底部纵向位置相同，并随清单位于输入卡片或任务清单上沿；habitat 相比宠物额外向右偏移且不遮挡折叠按钮。保存截图到 `docs/images/composer-enhancements/`。

- [ ] **Step 6: 验证回归项**

输入 `测试？` 触发现有输入联动；拖拽宠物；切换会话确认实例不重复；禁用后 canvas、监听器和 observer 清理；控制台无本插件新增错误。

---

### Task 5: 文档、打包与清理

**Files:**
- Modify: `README.md`
- Modify: `docs/VERIFICATION.md`
- Modify: `docs/superpowers/specs/2026-12-25-prism-pets-composer-enhancements-design.md`（仅当实现证据需要澄清）
- Create: 最终 `dsh-prism-pets-0.1.0.tgz`

- [ ] **Step 1: 更新使用文档**

记录设置侧边栏和插件详情两个入口、角色多选规则、旧配置迁移、保存立即生效、任务清单自适应和 habitat 右移；写入实际测试数量、GUI 版本、截图路径和已知限制。

- [ ] **Step 2: 最终构建与打包**

Run: `npm run typecheck && npm run build && node --test --test-concurrency=1 tests/*.test.mjs && npm pack --pack-destination .`
Expected: 全部 PASS；记录 tgz 字节数和 SHA-256。

- [ ] **Step 3: 清理临时文件**

删除本轮 `work/` 下浏览器脚本、临时截图和探测文件，保留 `docs/images/` 最终验收图、源码、测试、文档和最终安装包。结束本轮 ego task space 和不再需要的后台 Host；不停止用户当前 GUI。

- [ ] **Step 4: 最终核对**

回读 README、实施计划和验收记录；确认 todo 全部 completed，源码目录无本轮临时脚本，desktop 链接指向最终源码，安装包可读取且内容完整；明确记录 desktop 的新 Host 设置入口将在下一次应用重启后出现。
