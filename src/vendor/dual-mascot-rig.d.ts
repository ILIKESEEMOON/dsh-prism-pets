export interface DualMascotState {
  mascot?: string
  reducedMotion?: boolean
  streaming?: boolean
  streamTier?: number
  hasError?: boolean
  camp?: string
  winter?: boolean
}

export interface DualMascotRig {
  setState(next: DualMascotState): void
  onUserType(text: string): void
  dispose(): void
}

export interface DualMascotMountOptions extends DualMascotState {
  habitat?: boolean
  listen?: boolean
  window?: Window
}

export declare const mascotArt: {
  drawMainActor(
    context: CanvasRenderingContext2D,
    kind: 'clawd' | 'cat' | 'dragon' | 'whale',
    poseKey: string,
    tickIndex: number,
    offsetX: number,
    offsetY: number,
    pixelSize: number,
    options?: { noShadow?: boolean },
  ): number
  drawMiniCrab(
    context: CanvasRenderingContext2D,
    id: string,
    frameKey: string,
    offsetX: number,
    offsetY: number,
    pixelSize: number,
  ): number
}

export declare function mountDualMascotStage(host: Element, options?: DualMascotMountOptions): DualMascotRig
