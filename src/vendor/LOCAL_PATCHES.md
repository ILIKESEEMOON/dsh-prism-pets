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
