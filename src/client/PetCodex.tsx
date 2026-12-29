import { useEffect, useRef } from 'react'

export interface PetCodexProps {
  readonly locale: string
}

interface CodexPanelHandle {
  sync: () => void
  dispose: () => void
}

export function PetCodex({ locale }: PetCodexProps) {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const panelRef = useRef<CodexPanelHandle | null>(null)

  useEffect(() => {
    const host = hostRef.current
    const win = typeof window !== 'undefined' ? window : undefined
    const api = win?.__agPrismMascotCodexUi
    if (!host || !api || typeof api.mountCodexPanel !== 'function') return
    const panel = api.mountCodexPanel({
      container: host,
      getLang: () => locale,
      showClose: false,
      showHint: true,
    })
    panelRef.current = panel
    return () => {
      panel?.dispose()
      panelRef.current = null
    }
  }, [locale])

  return (
    <div className="dsh-prism-pets-codex">
      <div ref={hostRef} className="dsh-prism-pets-codex__host" />
    </div>
  )
}

declare global {
  interface Window {
    __agPrismMascotCodexUi?: {
      mountCodexPanel: (opts: {
        container: HTMLElement
        getLang: () => string
        showClose?: boolean
        showHint?: boolean
      }) => CodexPanelHandle
    }
  }
}
