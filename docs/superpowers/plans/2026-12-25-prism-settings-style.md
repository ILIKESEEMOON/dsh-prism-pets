# Prism Settings Style Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将输入框桌宠设置页统一为 Prism 圆角卡片风格，并用透明镂空眼睛修复单色螃蟹图标的辨识度。

**Architecture:** 保留 `PetSettings` 的字段、状态与保存流程，只给五个现有设置区域增加共同的分组语义和样式。侧边栏图标改为组件内联的单色 SVG，用 `fillRule="evenodd"` 让眼睛成为真实透明区域；插件卡片 PNG 与宠物 Canvas 不动。

**Tech Stack:** React 18、TypeScript、原生 CSS、内联 SVG、Node 22、esbuild、node:test、jsdom。

## Global Constraints

- 四种宠物继续自由组合，配置始终至少保留一只宠物。
- 保留 `mascot`、`enabled`、`scale`、`habitat`、`reducedMotion` 的字段顺序、配置格式和保存行为。
- 只改设置页视觉、侧边栏图标、测试、版本和构建产物，不改宠物运行时算法或宿主源码。
- 使用 DSH 主题变量，支持深浅主题、窄屏和 `prefers-reduced-motion`。
- 不增加运行时依赖，不引入 UI 框架。
- 项目不是 Git 仓库，不创建提交。
- 实际页面由用户刷新或重启后验收；静态测试不作为已渲染视觉效果的证明。

---

### Task 1: 透明眼睛的单色螃蟹图标

**Files:**
- Modify: `tests/settings-ui.test.mjs:75-81`
- Modify: `src/client/ClawdIcon.tsx:1-21`

**Interfaces:**
- Consumes: 现有 `ClawdIcon()` 无参数 React 组件和 `settings.section.icon` 注册。
- Produces: 同一个 `ClawdIcon()`，输出带 `fill="currentColor"`、`fillRule="evenodd"` 和 `shapeRendering="crispEdges"` 的 SVG。

- [ ] **Step 1: 写失败的图标回归测试**

将原遮罩测试替换为：

```js
test('settings section icon preserves transparent eyes and follows text color', () => {
  const markup = renderToStaticMarkup(React.createElement(ClawdIcon))
  assert.match(markup, /^<svg/)
  assert.match(markup, /fill="currentColor"/)
  assert.match(markup, /fill-rule="evenodd"/)
  assert.match(markup, /shape-rendering="crispEdges"/)
  assert.match(markup, /M4 5h1v2H4zM11 5h1v2H11z/)
  assert.doesNotMatch(markup, /mask-image|<img/)
})
```

- [ ] **Step 2: 运行测试并确认旧实现失败**

Run:

```powershell
& 'C:\Users\34479\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe' --test --test-concurrency=1 tests/settings-ui.test.mjs
```

Expected: 新测试 FAIL，因为旧实现以 `<span>` 开头并使用 `mask-image`；原有阵容测试仍 PASS。

- [ ] **Step 3: 用偶奇填充路径实现镂空眼睛**

将 `src/client/ClawdIcon.tsx` 完整替换为：

```tsx
const bodyAndEyes = [
  'M2 3h12v2H2zM2 5h12v2H2zM2 7h12v1H2z',
  'M0 8h16v2H0zM2 10h12v1H2z',
  'M3 11h1v2H3zM5 11h1v2H5zM10 11h1v2H10zM12 11h1v2H12z',
  'M4 5h1v2H4zM11 5h1v2H11z',
].join('')

export function ClawdIcon() {
  return <svg
    aria-hidden="true"
    width="1em"
    height="1em"
    viewBox="0 0 16 16"
    fill="currentColor"
    fillRule="evenodd"
    shapeRendering="crispEdges"
  >
    <path d={bodyAndEyes} />
  </svg>
}
```

这些矩形来自 `icon.png` 的 16×16 像素结构；最后两个子路径是眼睛，在偶奇填充下形成透明孔洞。

- [ ] **Step 4: 运行测试并确认通过**

Run:

```powershell
& 'C:\Users\34479\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe' --test --test-concurrency=1 tests/settings-ui.test.mjs
```

Expected: 2 项测试全部 PASS。

---

### Task 2: 五个设置区域统一为 Prism 分组卡片

**Files:**
- Modify: `tests/settings-ui.test.mjs:31-73`
- Modify: `src/client/PetSettings.tsx:39-120`
- Modify: `src/styles/pet-settings.css:1-245`

**Interfaces:**
- Consumes: `PetSettingsProps`、`usePetForm`、`props.edit`、`MASCOT_OPTIONS` 和现有五个设置字段。
- Produces: 五个 `.dsh-prism-pets-settings__group`，其中阵容保留 `__roster`，四个普通设置保留 `__row`；所有现有 class 钩子继续可用。

- [ ] **Step 1: 写失败的分组结构测试**

在阵容测试 `render()` 之后加入：

```js
assert.equal(dom.window.document.querySelectorAll('.dsh-prism-pets-settings__group').length, 5)
assert.equal(dom.window.document.querySelectorAll('.dsh-prism-pets-settings__row.dsh-prism-pets-settings__group').length, 4)
assert.equal(dom.window.document.querySelectorAll('.dsh-prism-pets-settings__roster.dsh-prism-pets-settings__group').length, 1)
assert.equal(dom.window.document.querySelectorAll('.dsh-prism-pets-settings__mascot').length, 4)
assert.equal(dom.window.document.querySelectorAll('.dsh-prism-pets-settings__tag').length, 1)
```

- [ ] **Step 2: 运行测试并确认当前结构失败**

Run:

```powershell
& 'C:\Users\34479\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe' --test --test-concurrency=1 tests/settings-ui.test.mjs
```

Expected: 分组数量断言 FAIL，当前为 0 个共同分组；图标测试继续 PASS。

- [ ] **Step 3: 给现有五个区域增加共同分组语义**

在 `PetSettings.tsx` 中做以下最小结构变更，保留各区域现有子节点和事件处理，只调整容器标签及 class：

```tsx
// 启用桌宠、显示大小、场景装饰、动态效果四处使用同一个容器形式：
<section className="dsh-prism-pets-settings__row dsh-prism-pets-settings__group">

// 阵容使用：
<section className="dsh-prism-pets-settings__roster dsh-prism-pets-settings__group" aria-labelledby={`${id}-mascot`}>
```

将上述五个容器对应的结束标签由 `</div>` 改为 `</section>`。四个普通区域的内部 `__text`、标题、说明、`Switch`、滑杆和百分比节点原样保留；阵容内部的 header、tags、四张卡片和 minis 节点原样保留。

- [ ] **Step 4: 提取共同卡片样式并统一控件细节**

将共同样式放在普通行和阵容规则之前：

```css
.dsh-prism-pets-settings__group {
  padding: 18px;
  background: var(--dsw-alias-bg-module-platform, var(--dsw-alias-bg-container));
  border: 1px solid var(--dsw-alias-border-l3);
  border-radius: 16px;
}

.dsh-prism-pets-settings__row.dsh-prism-pets-settings__group {
  min-height: 76px;
}

.dsh-prism-pets-settings__title {
  display: block;
  font-weight: 600;
}

.dsh-prism-pets-settings__rangeWrap output {
  padding: 2px 8px;
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-container);
  border: 1px solid var(--dsw-alias-border-l3);
  border-radius: 999px;
}

.dsh-prism-pets-settings__range:focus-visible {
  outline: 2px solid var(--dsw-alias-focus, #2563eb);
  outline-offset: 4px;
}
```

删除 `__roster` 中重复的 `padding`、`background`、`border`、`border-radius` 声明，保留 `overflow: hidden`。将 Beta 的固定浅色改为：

```css
.dsh-prism-pets-settings__beta {
  color: var(--dsw-alias-label-secondary);
  background: var(--dsw-alias-bg-container);
  border: 1px solid var(--dsw-alias-border-l3);
}
```

保留现有间距、字号、宠物色和 Beta 的其余声明。窄屏补充：

```css
@media (max-width: 560px) {
  .dsh-prism-pets-settings__row.dsh-prism-pets-settings__group {
    flex-wrap: wrap;
  }

  .dsh-prism-pets-settings__rangeWrap {
    width: 100%;
  }

  .dsh-prism-pets-settings__range {
    flex: 1;
  }
}
```

- [ ] **Step 5: 运行设置页测试并确认通过**

Run:

```powershell
& 'C:\Users\34479\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe' --test --test-concurrency=1 tests/settings-ui.test.mjs
```

Expected: 2 项测试全部 PASS，仍验证四种宠物自由添加移除和小螃蟹群独立切换。

---

### Task 3: 全量验证、0.2.4 构建与交付

**Files:**
- Modify: `package.json:3`
- Modify: `client.js`、`client.css`、`index.js`（由构建生成）
- Create: `E:\DSH\local-dsh-prism-pets-0.2.4.tgz`（由打包生成）
- Modify: `README.md`、`docs/VERIFICATION.md`（若文件存在，则记录 0.2.4；不存在则不新建空泛文档）

**Interfaces:**
- Consumes: Task 1 的 SVG 图标和 Task 2 的五个分组。
- Produces: 版本 `0.2.4` 的可安装包及可复核的测试、构建和配置证据。

- [ ] **Step 1: 更新版本并运行类型检查与全量测试**

将 `package.json` 的 `"version"` 改为 `"0.2.4"`，然后运行：

```powershell
& 'C:\Users\34479\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe' 'C:\Users\34479\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\pnpm\bin\pnpm.mjs' --dir 'E:\DSH\dsh-prism-pets' run typecheck
& 'C:\Users\34479\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe' 'C:\Users\34479\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\pnpm\bin\pnpm.mjs' --dir 'E:\DSH\dsh-prism-pets' test
```

Expected: TypeScript 无错误；全部测试 PASS，失败数 0。

- [ ] **Step 2: 进行一次 UI/UX 审查**

使用一个子代理审查用户目标、项目路径、设计规格和本次改动，检查设置发现性、四宠添加移除、最后一只宠物禁用反馈、保存行为和视觉一致性。只修复本次设置页范围内有证据的问题，并重跑受影响测试。

- [ ] **Step 3: 构建并打包 0.2.4**

```powershell
& 'C:\Users\34479\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe' 'C:\Users\34479\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\pnpm\bin\pnpm.mjs' --dir 'E:\DSH\dsh-prism-pets' run build
& 'C:\Users\34479\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe' 'C:\Users\34479\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\pnpm\bin\pnpm.mjs' --dir 'E:\DSH\dsh-prism-pets' pack --pack-destination 'E:\DSH'
```

Expected: 生成 `E:\DSH\local-dsh-prism-pets-0.2.4.tgz`；`client.js` 包含偶奇填充 SVG，`client.css` 包含共同分组、窄屏和 reduced-motion 规则。

- [ ] **Step 4: 核对包内容、哈希和正式配置**

使用 `tar -tf` 核对包内有 `package/package.json`、`package/client.js`、`package/client.css` 和 `package/icon.png`；用 `Get-FileHash -Algorithm SHA256` 记录安装包哈希。通过 `plugin_manager(action="list_plugins")` 核对正式配置中的 `@local/dsh-prism-pets` 条目和来源，不重启或刷新用户窗口。

- [ ] **Step 5: 清理并交付**

检查项目及 `E:\DSH` 下本轮临时文件；若有临时脚本、截图或诊断产物，先列明再移到回收站并复查。保留正式源码、测试、设计文档、实施计划、构建产物和安装包。交付安装包链接、测试结果和配置证据，并明确实际深浅主题效果等待用户刷新或重启后查看。
