import { useEffect, useState } from 'react'

export function readComposerOffset(stage: Element): number {
  const card = stage.closest('[class*="_card"]')
  const before = card?.previousElementSibling
  if (!card || !before || before === stage || before.contains(stage)) return 0
  const cardRect = card.getBoundingClientRect()
  const beforeRect = before.getBoundingClientRect()
  if (beforeRect.height <= 0) return 0
  return Math.max(0, Math.round(cardRect.top - beforeRect.bottom))
}

export function observeComposerOffset(stage: Element, onChange: (offset: number) => void): () => void {
  const card = stage.closest('[class*="_card"]')
  const parent = card?.parentElement
  if (!card || !parent) {
    onChange(0)
    return () => {}
  }
  const view = stage.ownerDocument.defaultView
  const raf = view?.requestAnimationFrame?.bind(view) ?? globalThis.requestAnimationFrame
  const cancel = view?.cancelAnimationFrame?.bind(view) ?? globalThis.cancelAnimationFrame
  let frame = 0
  let disposed = false
  const notify = (): void => {
    if (!disposed) onChange(readComposerOffset(stage))
  }
  const schedule = (): void => {
    if (frame || disposed) return
    frame = raf(() => { frame = 0; notify() })
  }
  const Resize = view?.ResizeObserver ?? globalThis.ResizeObserver
  const Mutation = view?.MutationObserver ?? globalThis.MutationObserver
  const resize = new Resize(schedule)
  let observedBefore: Element | null = null
  const observeTargets = (): void => {
    const before = card.previousElementSibling
    if (before === observedBefore) return
    observedBefore = before
    resize.disconnect()
    resize.observe(card)
    if (before) resize.observe(before)
  }
  const mutation = new Mutation(() => { observeTargets(); schedule() })
  observeTargets()
  mutation.observe(parent, { childList: true })
  view?.addEventListener('resize', schedule)
  notify()
  return () => {
    disposed = true
    if (frame) cancel(frame)
    frame = 0
    resize.disconnect()
    mutation.disconnect()
    view?.removeEventListener('resize', schedule)
  }
}

export function useComposerOffset(stage: Element | null): number {
  const [offset, setOffset] = useState(0)
  useEffect(() => stage ? observeComposerOffset(stage, setOffset) : undefined, [stage])
  return offset
}
