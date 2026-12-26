# Verification record

Date: 2026-12-25

## Automated checks

- `npm run typecheck`: passed.
- `npm test`: 22 tests passed, 0 failed.
- Coverage includes configuration normalization, volatile Host injection, input bridging, composer-top geometry, mount/dispose behavior, click/drag support, real Prism Canvas, CSS injection, roster changes and reduced motion.
- Habitat checks cover the engine default, explicit enable/disable, disposal, all 11 native modes, and public previews for cactus, lamp, coffee, books and crystal.

## Real GUI acceptance

Acceptance ran in the isolated DSH Host with the locally linked plugin and no other third-party plugins.

- The pet bottom edge and composer top edge were both measured at `405px`.
- Default scene: one mascot, one native habitat prop and three canvases.
- The observed afternoon decoration was `vinyl`, from the native time-based pool.
- The settings page displayed the enable, roster, scale, habitat and reduced-motion controls.
- Saving habitat off and refreshing produced zero habitat props. Saving it on and refreshing restored one prop.
- The composer accepted native text input without layout growth or obstruction.
- Disable/unmount tests confirmed event, observer, animation and Canvas cleanup.

Screenshots:

- [Input with pet and habitat](assets/input-habitat-on.png)
- [Prism Pets settings](assets/prism-pets-settings-habitat.png)

## Installation state

- `@local/dsh-prism-pets` 0.2.1 is installed and enabled in the desktop profile.
- Desktop is linked to `E:\DSH\dsh-prism-pets`; plugin management returned `restart-required` with reason `no-hmr` for the linked package.
- The current desktop process was left running to avoid interrupting this session. Restart DSH to load the final Host Schema and habitat field.
- DSH `app.asar` and the desktop `cordis.patch.yml` were not edited.

## Composer enhancements — 0.2.0

- `npm run typecheck`: passed.
- `npm test`: 29 tests passed, 0 failed.
- Real DSH 0.3.0-rc.5 acceptance used the isolated `web` profile on port `58927`.
- Settings sidebar shows the named `输入框桌宠` entry and the user-provided Clawd PNG icon. The settings form renders five independent mascot checkboxes.
- Plugin detail 0.2.0 shows the same complete form inline above the component list; the package card also uses the Clawd icon.
- Saving Clawd + Cat immediately produced two mascot actors and one habitat prop. The persisted value was `{"enabled":true,"mascot":"r:c1,k1","scale":1,"habitat":true,"reducedMotion":false}` under `dsh-prism-pets:config:v2`.
- On the actual desktop window, the pet and habitat moved above the task list; the habitat retained its `56px` rightward offset.
- Slot validation fixed `settings.section` / `settings.section.icon` ids, the section `label`, and the package-name key for `plugins.bundle.config`.

New screenshot:

- [Settings with Clawd icon and mascot checkboxes](assets/rc5-settings-clawd.png)

## Transparent Clawd artwork — 0.2.2

- Rebuilt `icon.png` from the user-provided 16×16 Clawd silhouette as a 256×256 RGBA image with transparent background, `#D87757` body, and `#000000` eyes (622 bytes; 36,864 fully transparent pixels and 28,672 opaque pixels).
- The package manifest exports `./icon.png` and declares top-level `icon: ./icon.png`.
- The settings navigation embeds the same PNG as a data URL with pixelated rendering.
- Typecheck and all tests pass; the packed artifact is `local-dsh-prism-pets-0.2.2.tgz`.
- Opened **设置 → 输入框桌宠** in the running formal DSH desktop window. The Prism Pets row displays the new transparent orange pixel Clawd glyph, and the live form shows the existing selections: Clawd and 鲸鱼; 场景装饰 is on.
- The formal profile links `@local/dsh-prism-pets` to the project. The installed PNG, embedded client PNG, and project PNG are identical. The observed glyph measures about 21 × 13 screen pixels, smaller than the earlier rounded icon. No source or package was changed by this verification pass; the formal window already showed the new glyph when first inspected.
- [Formal desktop settings after reload](assets/prism-pets-settings-final.png)

## Prism settings style — 0.2.4

- Package version is `0.2.4`; the release archive is `E:\DSH\local-dsh-prism-pets-0.2.4.tgz`.
- The required full TypeScript check exited `0`.
- The required full test command passed `31` tests with `0` failures.
- The production build exited `0`. `client.js` contains the inline `currentColor` / even-odd Clawd SVG and transparent-eye path; `client.css` contains the five-group shared card rules, the `<=560px` narrow-screen rules, and reduced-motion rules.
- The build artifact test now asserts the Task 1 inline SVG instead of the obsolete PNG data URL left over from the pre-Task 1 mask implementation. The approved Task 1/2 source files and `tests/settings-ui.test.mjs` remain unchanged.
- The running user window was not refreshed or restarted. Rendered light/dark, narrow-screen, focus, and reduced-motion acceptance remains with the controller/user.

## Plugin display metadata — 0.2.9

- Plugin cards read localized `meta.title` and `meta.description` from the package's `locale/*.json` resources. The Chinese and English display names are both `dsh-prism-pets`; the package name, module id, host row and settings key use the same name.
- The package description provides Chinese fallback text. `locale/zh.json` and `locale/en.json` provide the plugin list text; the existing in-plugin Chinese settings title remains unchanged.
- The user-provided screenshot below shows the observed input area. The image is a supplied interface reference; this pass checks metadata and package resources without claiming that the live plugin list was refreshed.

![Input area with the whale, Clawd, and a campfire](assets/composer-pets-input.png)
