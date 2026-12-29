const COMPOSER_SELECTOR = [
  '[data-testid="agent-input-box"]',
  '[data-testid="composer-card"]',
  '[data-testid="queued-card"]',
].join(',')

const EDITOR_SELECTOR = [
  '[data-lexical-editor="true"]',
  'textarea',
  '[contenteditable="true"]',
  '[role="textbox"]',
].join(',')

export function bindInput(stage: Element, onText: (text: string) => void): () => void {
  let composer = stage.closest(COMPOSER_SELECTOR)
  if (!composer) {
    for (let ancestor = stage.parentElement; ancestor; ancestor = ancestor.parentElement) {
      if (ancestor.querySelector(EDITOR_SELECTOR)) {
        composer = ancestor
        break
      }
    }
  }
  const editor = composer?.querySelector(EDITOR_SELECTOR)
  if (!editor) return () => {}
  const handleInput = (): void => {
    const element = editor as HTMLElement & { value?: unknown }
    const text = element.tagName === 'TEXTAREA' || element.tagName === 'INPUT'
      ? typeof element.value === 'string' ? element.value : ''
      : element.textContent ?? ''
    onText(text)
  }
  editor.addEventListener('input', handleInput)
  return () => { editor.removeEventListener('input', handleInput) }
}

export function mapSessionToStreaming(snapshot: unknown): boolean {
  if (typeof snapshot !== 'object' || snapshot === null) return false
  const state = snapshot as { running?: unknown, phase?: unknown }
  return state.running === true || ['running', 'stopping', 'restarting', 'scheduling'].includes(String(state.phase))
}

const ERROR_PHASES = new Set(['error', 'failed', 'crashed'])

export function mapSessionToError(snapshot: unknown): boolean {
  if (typeof snapshot !== 'object' || snapshot === null) return false
  const state = snapshot as { phase?: unknown }
  return ERROR_PHASES.has(String(state.phase))
}

const HIGH_TIER_PHASES = new Set(['running', 'compacting'])

export function mapSessionToStreamTier(snapshot: unknown): number {
  if (!mapSessionToStreaming(snapshot)) return 1
  if (typeof snapshot !== 'object' || snapshot === null) return 2
  const state = snapshot as { phase?: unknown }
  return HIGH_TIER_PHASES.has(String(state.phase)) ? 3 : 2
}

export function mapSessionToCamp(snapshot: unknown): string | undefined {
  if (typeof snapshot !== 'object' || snapshot === null) return undefined
  const state = snapshot as { camp?: unknown, modelCamp?: unknown }
  const camp = state.camp ?? state.modelCamp
  return typeof camp === 'string' && camp.length > 0 ? camp : undefined
}
