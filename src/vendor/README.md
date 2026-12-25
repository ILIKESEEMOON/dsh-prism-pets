# Vendored Prism mascot engine

- Project: [RMvdesi/obsidian-prism](https://github.com/RMvdesi/obsidian-prism)
- Upstream version: 1.1.3
- Pinned commit: `f4de4e9c1a3a15b01a41a40c882fcd48825fea8f`
- Upstream author: RMvdesi
- License: GPL-3.0-only; the complete license is in the project-root `LICENSE`.
- Original engine: `dual-mascot-rig.js` at the pinned commit.
- Copied SHA-256 before local patches: recorded in `UPSTREAM.sha256`.

The engine contains encoded pixel art, animation, interaction, state logic and native habitat artwork. DSH mounts the actor stage with optional habitat props. The Prism tavern, themes, dock, seasonal decoration, camp effects and aura layers are not bundled.

Local changes are listed in `LOCAL_PATCHES.md`. The DSH integration remains outside this directory except for the extracted actor CSS in `prism-pet.css`.
