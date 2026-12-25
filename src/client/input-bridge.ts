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
