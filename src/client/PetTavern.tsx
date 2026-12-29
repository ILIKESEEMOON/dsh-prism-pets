import { useEffect, useRef } from 'react'
import { mascotArt } from '../vendor/dual-mascot-rig.js'
import type { PetSettingsInjected } from './settings-form.ts'

interface StageHandle {
  wrap: HTMLElement
  syncRoster: () => void
  dispose: () => void
}

interface TavernPanelApi {
  openStage: (ctx: unknown, opts: Record<string, unknown>) => StageHandle
}

declare global {
  interface Window {
    __agStarTavernPanel?: TavernPanelApi
  }
}

const ROSTER_KEYS = ['c', 'k', 'd', 'w'] as const

interface Roster {
  c: number
  k: number
  d: number
  w: number
  minis: boolean
}

function parseRosterSpec(spec: unknown): Roster {
  const out: Roster = { c: 0, k: 0, d: 0, w: 0, minis: false }
  if (typeof spec !== 'string') return out
  if (spec === 'crab') { out.c = 1; return out }
  if (spec === 'minis') { out.minis = true; return out }
  if (spec === 'quad') { out.c = out.k = out.d = out.w = 1; return out }
  if (spec === 'quad-minis') { out.c = out.k = out.d = out.w = 1; out.minis = true; return out }
  if (spec === 'off') return out
  const body = spec.startsWith('r:') ? spec.slice(2) : spec
  const [base, mini] = body.split('+m')
  for (const tok of base.split(',')) {
    const key = tok.trim().charAt(0) as 'c' | 'k' | 'd' | 'w'
    if ((ROSTER_KEYS as readonly string[]).includes(key)) out[key] = 1
  }
  if (mini === '') out.minis = true
  return out
}

function encodeRosterSpec(r: Roster): string {
  const base = ROSTER_KEYS.filter(k => r[k] > 0)
  if (base.length === 0) return r.minis ? 'minis' : 'off'
  const head = base.map(k => `${k}1`).join(',')
  return `r:${head}${r.minis ? '+m' : ''}`
}

export interface PetTavernProps {
  readonly t: (key: string) => string
  readonly mascot: string
  readonly commit: PetSettingsInjected['commit']
}

export function PetTavern({ t, mascot, commit }: PetTavernProps) {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const stageRef = useRef<StageHandle | null>(null)
  const config = useRef({ mascot })

  useEffect(() => {
    if (config.current.mascot === mascot) return
    config.current.mascot = mascot
    stageRef.current?.syncRoster()
  }, [mascot])

  useEffect(() => {
    const host = hostRef.current
    const win = typeof window !== 'undefined' ? window : undefined
    const api = win?.__agStarTavernPanel
    if (!host || !api || typeof api.openStage !== 'function') return
    const ctx = { win, doc: win.document, state: { config: config.current } }
    const stage = api.openStage(ctx, {
      mascotArt,
      tr: (key: string) => t(`tavern.${key}`),
      parseRosterSpec,
      encodeRosterSpec,
      applyMascotConfig: (_ctx: unknown, encoded: string) => { ctx.state.config.mascot = encoded },
      onRosterUpdated: (encoded: string) => {
        void (encoded === 'off' ? commit('enabled', 'false') : commit('mascot', encoded))
      },
      inlineFallbackHost: host,
    })
    stageRef.current = stage
    return () => {
      stage?.dispose()
      stageRef.current = null
    }
  }, [t, commit])

  return (
    <div className="dsh-prism-pets-tavern">
      <div ref={hostRef} className="dsh-prism-pets-tavern__host" />
    </div>
  )
}
