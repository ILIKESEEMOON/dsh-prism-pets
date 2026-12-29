# Local patches

Upstream: RMvdesi/obsidian-prism 1.1.3, commit `f4de4e9c1a3a15b01a41a40c882fcd48825fea8f`.

## DSH-001: actor-only habitat opt-in

- Modification date: 2026-12-25
- Modified by: ILIKESEEMOON
- Derivative work: DSH Prism Pets

`mountDualMascotStage(host, options)` now creates the habitat prop only when `options.habitat === true`.

- Default mounts create no `.ag-v2-habitat-prop` and do not add the global habitat light stylesheet.
- Habitat-derived actor lighting returns zero when the prop is absent.
- Habitat rendering returns early when the prop is absent.
- Disposal releases the habitat stylesheet only for a mount that acquired it.
- Explicit `{ habitat: true }` retains the upstream behavior.
- The DSH adapter explicitly passes `habitat: true` by default and exposes a setting to disable it.

No animation frames, palettes, click/drag handling, typing reactions, streaming state or roster logic are intentionally changed.

Verification: `node --test --test-force-exit --test-name-pattern habitat tests/habitat.test.mjs` covers the engine default, explicit opt-in, disposal and the native decoration pool.

## DSH-002: shared tavern roster and sleeping pets

Modified by ILIKESEEMOON on 2026-12-29 for DSH Prism Pets 0.3.0.

The Obsidian Prism tavern panel (`dock-mascot-stage.js`) accepts the composer's art module and synchronizes roster changes with the DSH settings form. The WebGL stage (`octopath-stage-webgl.js`) and Canvas fallback draw inactive pets in place. `dual-mascot-rig.js` adds sleeping mini-crab sprites. The DSH adapter also bundles the upstream tavern atlas, codex, bond, hop and winter modules. See the repository's GPL-3.0-only license and upstream notices.
