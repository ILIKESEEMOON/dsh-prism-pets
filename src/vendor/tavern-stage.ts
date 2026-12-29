// Star Tavern on-demand stage bundle.
// Loads the atlas data, WebGL2 engine and host panel, then aliases the engine
// global to the name the panel resolves (`__agStarTavernStage`).
import './tavern-atlas-data.js'
import './octopath-stage-webgl.js'
import './dock-mascot-stage.js'

const g = globalThis as Record<string, unknown>
if (g.__agStarTavernStageWebGL && !g.__agStarTavernStage) {
  g.__agStarTavernStage = g.__agStarTavernStageWebGL
}
if (typeof window !== 'undefined') {
  const w = window as unknown as Record<string, unknown>
  if (w.__agStarTavernStageWebGL && !w.__agStarTavernStage) {
    w.__agStarTavernStage = w.__agStarTavernStageWebGL
  }
}

export {}
