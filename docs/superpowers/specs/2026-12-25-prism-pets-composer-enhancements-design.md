# Prism Pets 设置与输入框组合增强设计

- 日期：2026-12-25
- 状态：用户已批准；补充确认宠物与 habitat 必须整体上下移动
- 目标运行环境：DeepSeek Harness Desktop 0.3.0-rc.5
- 项目：`E:\DSH\dsh-prism-pets`

## 1. 目标与边界

本轮完成以下改动：

1. 在 DSH 设置侧边栏增加“Prism 桌宠”入口。
2. 进入插件详情后直接显示完整操作界面，不再要求点击配置入口。
3. 用户可多选任意角色组合，每种角色最多一只，至少保留一项。
4. 修复保存角色后舞台仍使用旧配置的问题，保存后立即切换，刷新后仍保持一致。
5. 输入框前方任务清单出现、展开、收起或消失时，宠物和 habitat 装饰作为同一个整体自动上下移动。
6. habitat 装饰在宠物右侧额外向右偏移约 56px，避开任务清单折叠按钮；宠物本体不做横向偏移。

继续排除像素酒馆、Prism 主题、控制坞、季节节日装饰、阵营特效和其他界面改造。不引入同一角色的重复实例。

## 2. 方案比较与选择

### 采用：原生设置区块 + 原生组合编码 + 客户端实时配置存储

- `settings.section` 提供设置侧边栏页面，并在组件详情页内联显示。
- `plugins.bundle.config` 在 bundle 详情页的说明与组件列表之间直接显示同一表单。
- 移除 `plugins.row.config`，避免继续出现需要点击的配置入口。
- 沿用 Prism 引擎的组合字符串，例如 `r:c1,k1+m`，无需迁移已有配置。
- 客户端配置存储在保存成功后立即通知舞台更新，Host 仍负责持久化。

### 不采用：只做 bundle 内联表单

`plugins.bundle.config` 单独使用只能满足插件详情内联，不能增加设置侧边栏入口。

### 不采用：独立设置窗口与固定预设组合

独立窗口仍需要额外点击；固定预设无法表达用户要求的任意组合。

## 3. 设置入口与页面复用

注册三个客户端插槽：

- `settings.section`：`id: 'prism-pets'`，提供侧边栏标题、顺序和图标，渲染完整设置页。
- `settings.section.icon`：使用与插件一致的像素宠物图标，保持侧边栏可识别性。
- `plugins.bundle.config`：`key: '@local/dsh-prism-pets'`，在插件 bundle 页面直接渲染同一表单。

`PluginManagerPage` 已在 bundle 详情页渲染 `plugins.bundle.config`，并会在 bundle 已有表单时抑制重复的 settings section。组件 row 详情页则通过 `settings.section` 渲染同一页面，因此两个入口都不会出现重复控件。

`PetSettingsForm` 的单个实例继续负责 draft、保存、放弃、错误和清理。设置侧边栏、bundle 页面和 row 页面共享同一注入状态，不为每个页面创建互相独立的草稿。

## 4. 自由角色组合与兼容

保留配置字段 `mascot: string`，Host Schema 从固定预设枚举改为字符串，解析层只接受 Prism 支持的受限组合编码：

- `c`：Clawd
- `k`：猫咪
- `d`：小龙
- `w`：鲸鱼
- `minis`：小螃蟹群

每种主角色为 0/1，最多四种；`minis` 可独立开关。至少选择主角色或 minis 中的一项。UI 使用多选框，最后一个已选项保持禁用，避免空阵容。

旧值按以下规则映射到多选状态：

- `r:c1`、`r:k1`、`r:d1`、`r:w1`：单角色。
- `crab`：`c + k`。
- `minis`：`c + k + minis`。
- `quad`：`c + k + d + w`。
- `quad-minis`：`c + k + d + w + minis`。
- 任意合法 `r:` 组合：按编码恢复多选状态。

无效、重复或越界编码回退到 `r:c1`。新值保存为规范顺序 `r:c1,k1,d1,w1+m` 的相应子集，避免同一组合产生多种文本表示。

## 5. 保存后即时切换

当前问题来自 `src/client/index.ts` 在启动时执行一次 `resolveConfig()`，随后把常量注入 `PetStage`。设置保存虽然更新了 Host 值，但舞台仍读取旧常量。

新增客户端配置存储，提供：

- `getSnapshot()`：返回当前规范配置。
- `subscribe(listener)`：订阅保存后的变化。
- `set(value)`：解析并发布新配置。

`PetStage` 通过 `useSyncExternalStore` 读取配置。`PetSettingsForm` 保存成功后，从表单当前字段构造配置并调用 `set()`；保存失败时不发布。角色变化沿用现有 dispose/remount 路径，scale 和 reducedMotion 保持组件内即时更新。

页面刷新时仍从 Host 注入的 `window.__DSH_PRISM_PETS_CONFIG__` 建立初始存储，因此即时行为与持久化行为一致。

## 6. 任务清单高度与 habitat 横向位置

舞台仍挂载在 `conversation.input.overlay`，不改变输入框布局高度。

新增锚点观察器：

1. 从舞台找到所属输入卡片。
2. 观察输入卡片的前一个可见兄弟元素；任务清单在 DSH DOM 中位于该位置。
3. 使用 `ResizeObserver` 监听卡片和前方元素高度，使用 `MutationObserver` 监听兄弟节点增删及目标更换。
4. 将 `--dsh-prism-pets-anchor-offset` 设置为 `cardRect.top - previousRect.top`；前方没有可见元素时为 `0px`。
5. 舞台使用 `bottom: calc(100% + var(--dsh-prism-pets-anchor-offset))`。

因此任务清单出现时，舞台底边对齐任务清单顶边；任务清单消失后，舞台底边回到输入卡片顶边。宠物和 habitat 都在同一舞台内，纵向位置始终一致。清理函数断开两个观察器并移除内联偏移。

habitat 使用独立的 CSS `translate: 56px 0`，不覆盖引擎已有的 `transform`。窄窗口下减小偏移，避免装饰超出可用区域。纵向移动使用短过渡，减少动态效果模式下关闭过渡。

## 7. 错误处理与资源清理

- 非法角色组合回退到单只 Clawd，不创建空舞台。
- 保存失败保留草稿，不更新实时配置存储。
- 设置区块缺少声明时不重复注册；插件禁用时释放表单和观察器。
- 会话切换、输入框卸载、阵容切换和插件热更新继续释放事件监听、RAF、计时器、ResizeObserver、MutationObserver 和 Canvas。
- 不修改 DSH `app.asar` 或用户 profile 的 `cordis.patch.yml`。

## 8. 验收标准

自动化测试覆盖：

- 设置区块和 bundle 内联注册，旧 row config 不再注册。
- 所有旧预设及任意合法组合的双向转换、非法输入回退、至少一项约束。
- 保存成功后舞台立即重建，保存失败不切换，刷新后的初始配置一致。
- 任务清单出现、展开、收起、消失时的偏移计算和观察器清理。
- habitat 横向偏移与宠物纵向同步，既有输入联动、habitat 开关和生命周期测试不回归。

真实 GUI 验收：

1. 设置侧边栏出现“Prism 桌宠”，点击后直接显示设置页。
2. 插件 bundle 详情页无需再点击配置按钮即可操作。
3. 自由选择多种角色并保存，舞台立即显示相同组合；刷新后保持一致。
4. 任务清单出现和展开时，宠物与 habitat 都位于清单上方；消失后回落到输入框顶部。
5. habitat 位于宠物右侧目标区域，不遮挡折叠按钮。
6. 原生输入、模型选择、权限、发送按钮和任务清单操作保持可用。

最终更新 README、实施计划和 `docs/VERIFICATION.md`，重新构建安装包，清理本轮临时脚本、截图、日志和隔离宿主。
