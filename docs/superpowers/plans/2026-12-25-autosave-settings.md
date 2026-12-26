# 设置变更即保存 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 移除保存按钮，让全部桌宠设置在用户操作控件时立即写入现有配置并生效。

**Architecture:** `PetSettingsForm` 保留现有字段解析与快照模型，新增单字段 `commit`，直接调用当前 `SettingsFormScope.mutate`。`PetSettings` 改用普通容器和该提交动作，不再经过 staged edit、`saving` 锁或保存按钮。

**Tech Stack:** TypeScript、React 18、Node.js 22+、node:test、JSDOM、esbuild、DSH Client UI Primitives。

## Global Constraints

- 不新增依赖，不增加防抖、计时器或自动保存队列。
- 保留字段校验、只读、不可用与保存失败提示。
- 连续操作不得被 `saving` 状态阻塞。
- 版本升至 `0.2.9`，本次修改不自动执行 git commit 或 git push。
- 修改前先写测试并看到预期失败；交付前运行完整测试、类型检查、构建和安装内容核验。

---

### Task 1: 单字段直接提交

**Files:**
- Modify: `src/client/settings-form.ts`
- Test: `tests/settings-form.test.mjs`

**Interfaces:**
- Consumes: `SettingsFormScope<PrismPetsConfig>`、`SettingsFieldSpec`、现有 `createPrismPetsConfigStore()`。
- Produces: `commit(field: keyof PrismPetsConfig, text: string): Promise<boolean>`；`inject()` 返回 `{ hooks, commit }`。

- [ ] **Step 1: 用直接提交测试替换手工保存测试**

在 `tests/settings-form.test.mjs` 中保留构建设置，将唯一测试改为：

```js
test('control changes commit immediately and consecutive changes never wait for a saving lock', async () => {
  const dom = new JSDOM('', { url: 'https://prism-pets.test' })
  const config = createPrismPetsConfigStore(dom.window.localStorage)
  const form = new PetSettingsForm(config.scope)
  const injected = form.inject()
  assert.equal(typeof injected.commit, 'function')
  assert.equal(await injected.commit('mascot', 'r:k1'), true)
  assert.equal(config.getConfig().mascot, 'r:k1')
  assert.equal(injected.hooks.petForm.getSnapshot().dirty, false)
  assert.equal(await injected.commit('scale', '1.2'), true)
  assert.equal(config.getConfig().scale, 1.2)
  assert.equal(await injected.commit('enabled', 'false'), true)
  assert.equal(config.getConfig().enabled, false)
  assert.equal(await injected.commit('scale', 'invalid'), false)
  assert.equal(config.getConfig().scale, 1.2)
  form.dispose()
  dom.window.close()
})
```

- [ ] **Step 2: 验证旧实现按预期失败**

Run: `node --test --test-concurrency=1 tests/settings-form.test.mjs`

Expected: FAIL，`typeof injected.commit` 实际为 `undefined`，证明旧模型只有手工 `edit/save`。

- [ ] **Step 3: 实现最小直接提交接口**

在 `src/client/settings-form.ts` 中导入 `SettingsFieldSpec`，让 `PetSettingsInjected` 只包含 `hooks` 与 `commit`。把现有字段数组保存为 `private readonly specs`，构造器保留 `scope`，并增加：

```ts
export interface PetSettingsInjected {
  hooks: { petForm: SnapshotStore<PetFormState> }
  commit: (field: keyof PrismPetsConfig, text: string) => Promise<boolean>
}

commit = async (field: keyof PrismPetsConfig, text: string): Promise<boolean> => {
  const write = this.specs.find(spec => spec.field === field)?.parse(text)
  const snapshot = this.scope.getSnapshot()
  if (!write || snapshot.status !== 'ready' || !snapshot.writable) return false
  return this.scope.mutate([
    write.kind === 'set'
      ? { op: 'set', path: [field], value: write.value }
      : { op: 'unset', path: [field] },
  ], snapshot.revision)
}
```

`inject()` 返回 `{ hooks: { petForm: this.state }, commit: this.commit }`。现有 `SettingsFormModel` 继续提供字段文本和快照，不再向组件暴露 staged actions。

- [ ] **Step 4: 验证直接提交测试通过**

Run: `node --test --test-concurrency=1 tests/settings-form.test.mjs`

Expected: 1/1 PASS；连续三次写入和非法缩放拒绝均有断言覆盖。

---

### Task 2: 设置控件直接提交并移除保存外壳

**Files:**
- Modify: `src/client/PetSettings.tsx`
- Modify: `tests/settings-primitives-shim.tsx`
- Modify: `tests/settings-ui.test.mjs`
- Modify: `src/client/locales.ts`
- Modify: `src/styles/pet-settings.css`
- Delete: `tests/settings-accent.test.mjs`

**Interfaces:**
- Consumes: Task 1 的 `props.commit(field, text): Promise<boolean>`。
- Produces: 所有控件调用 `commit`；页面不含 `settings.save` 按钮；状态提示使用 `.dsh-prism-pets-settings__status`。

- [ ] **Step 1: 让测试外壳呈现旧保存按钮**

将 `tests/settings-primitives-shim.tsx` 的 `SettingsForm` 改为：

```tsx
export function SettingsForm({ children, labels, onSave }: {
  readonly children: ReactNode
  readonly labels: { save: string }
  readonly onSave: () => void
}) {
  return <div>{children}<button type="button" onClick={onSave}>{labels.save}</button></div>
}
```

- [ ] **Step 2: 添加无按钮与直接提交的失败测试**

在 `tests/settings-ui.test.mjs` 的第一个测试中：

- state 增加 `available: true`。
- 增加 `commits = []`，props 同时提供 `commit: (key, value) => { commits.push([key, value]); return Promise.resolve(true) }`。
- 初始渲染后断言没有文本为 `settings.save` 的按钮。
- 点击猫咪卡片后断言 `commits.at(-1)` 等于 `['mascot', 'r:c1,k1']`，并断言 `edits.length === 0`。
- 后续宠物卡片和迷你螃蟹断言改为检查 `commits`。

核心断言：

```js
assert.equal([...dom.window.document.querySelectorAll('button')]
  .some(button => button.textContent === 'settings.save'), false)
assert.deepEqual(commits.at(-1), ['mascot', 'r:c1,k1'])
assert.equal(edits.length, 0)
```

- [ ] **Step 3: 验证旧 UI 按预期失败**

Run: `node --test --test-concurrency=1 tests/settings-ui.test.mjs`

Expected: FAIL；旧实现存在保存按钮且只调用 `edit`，新断言能同时捕获两个问题。

- [ ] **Step 4: 实现自动提交和普通状态容器**

在 `src/client/PetSettings.tsx` 中：

- 从 `react` 导入 `useState`，从原语包只导入 `Switch`。
- 增加 `const [saveFailed, setSaveFailed] = useState(false)`。
- 使用 `const disabled = !state.writable`，不因 `state.saving` 禁用控件。
- 定义统一的 `commit(field, text)`：清除旧失败状态，调用 `props.commit`，失败或 Promise reject 时 `setSaveFailed(true)`。
- 所有 `props.edit(...)` 替换为该 `commit(...)`。
- 非 available 时返回 `role="status"` 的不可用提示；可用时返回普通外层 `div`，只读提示在控件前，失败提示在控件后，均使用 `role="status"`。
- 删除 `SettingsForm` 的 labels、`onSave`、`onDiscard` 属性以及保存页脚。

- [ ] **Step 5: 删除保存按钮专用代码并更新文案**

从 `src/styles/pet-settings.css` 删除全部 `.dsh-prism-pets-settings ~ div > button` 规则及 reduced-motion 中对它的引用。新增：

```css
.dsh-prism-pets-settings__status {
  margin: 0 0 12px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
}
.dsh-prism-pets-settings__status--failed {
  margin: 12px 0 0;
  color: var(--dsw-alias-text-danger, #b42318);
}
```

从 `src/client/locales.ts` 删除 `settings.save`、`settings.saving`，把中英文 `settings.saveFailed` 分别改为“设置未保存，请重试。”和“Settings were not saved. Try again.”。删除只验证旧保存按钮的 `tests/settings-accent.test.mjs`。

- [ ] **Step 6: 验证 UI 测试和类型检查通过**

Run: `node --test --test-concurrency=1 tests/settings-ui.test.mjs`

Run: `npm run typecheck`

Expected: 两个 UI 测试通过，TypeScript 无错误；无保存按钮、保存文案或旧保存 CSS 选择器残留。

---

### Task 3: 版本、文档、完整验证与正式安装

**Files:**
- Modify: `package.json`
- Modify: `package-lock.json`（仅当锁文件存在且记录根版本）
- Modify: `README.md`
- Create: `E:\DSH\local-dsh-prism-pets-0.2.9.tgz`
- Verify: `client.js`、`client.css`、`cordis.patch.yml`

**Interfaces:**
- Consumes: Tasks 1–2 的完整实现。
- Produces: DSH Prism Pets `0.2.9` 可安装目录与 npm 包。

- [ ] **Step 1: 更新版本与说明**

把 `package.json` 根版本改为 `0.2.9`。在 `README.md` 设置说明中明确“控件变更立即保存，无保存按钮”，新增：

```md
## 0.2.9

- 移除保存按钮；开关、宠物组合、场景装饰、减少动态效果和缩放变更后立即保存。
- 连续调整缩放不再经过保存锁，保留只读、不可用和保存失败提示。
- 发布包：`local-dsh-prism-pets-0.2.9.tgz`。
```

- [ ] **Step 2: 运行完整验证**

Run: `npm test`

Run: `npm run typecheck`

Run: `npm run build`

Expected: 全部测试通过、类型检查退出码 0、构建成功；确认测试总数较 0.2.8 减少旧保存按钮专项测试且新增自动保存覆盖。

- [ ] **Step 3: 检查产物和包内容**

Run: `npm pack --pack-destination E:\DSH`

Expected: 生成 `E:\DSH\local-dsh-prism-pets-0.2.9.tgz`，包含源码、测试、LICENSE、NOTICE、THIRD_PARTY_NOTICES.md、设计文档与实现计划；`client.js`/`client.css` 不含保存按钮样式，包版本为 0.2.9。

- [ ] **Step 4: 接入正式插件目录**

使用 `plugin_manager` 的 `set_bundle`，目标为本项目目录 `E:\DSH\dsh-prism-pets`，`enabled: true`。读取 `list_plugins` 确认正式目录和 bundle 均为 enabled，并核对正式 `client.js` 与本项目构建产物 SHA-256 一致。

- [ ] **Step 5: 清理与交付**

确认 `.release-work` 等本轮临时目录不存在；保留项目源码、测试、文档和 0.2.9 发布包。报告测试结果、类型检查、包路径、正式目录及哈希。不要创建 git commit 或推送 GitHub。
