export const PRISM_PETS_CONFIG_GLOBAL = '__DSH_PRISM_PETS_CONFIG__'
export const PRISM_PETS_SETTINGS_NS = 'prism-pets'
export const PRISM_PETS_ROW_KEY = 'dsh-prism-pets#prism-pets'

export const MASCOT_PRESETS = [
  'r:c1',
  'r:k1',
  'r:d1',
  'r:w1',
  'crab',
  'minis',
  'quad',
  'quad-minis',
] as const

export type MascotPreset = typeof MASCOT_PRESETS[number]
export const MASCOT_OPTIONS = [
  { id: 'c1', legacy: 'r:c1' },
  { id: 'k1', legacy: 'r:k1' },
  { id: 'd1', legacy: 'r:d1' },
  { id: 'w1', legacy: 'r:w1' },
  { id: 'minis', legacy: 'minis' },
] as const
export type MascotId = typeof MASCOT_OPTIONS[number]['id']

export interface PrismPetsConfig {
  enabled: boolean
  mascot: string
  scale: number
  habitat: boolean
  reducedMotion: boolean
  winter?: boolean
}

export function mascotIdsFromSpec(value: unknown): MascotId[] {
  let tokens: unknown[]
  if (Array.isArray(value)) tokens = value
  else if (value === 'quad') tokens = ['c1', 'k1', 'd1', 'w1']
  else if (value === 'quad-minis') tokens = ['c1', 'k1', 'd1', 'w1', 'minis']
  else if (value === 'crab' || value === 'minis') tokens = ['minis']
  else if (typeof value === 'string' && value.startsWith('r:')) {
    const [base, mini] = value.slice(2).split('+m')
    tokens = [...base.split(','), ...(mini === '' ? ['minis'] : [])]
  } else tokens = [value]
  const selected = new Set(tokens)
  const ids = MASCOT_OPTIONS.filter(option => selected.has(option.id)).map(option => option.id)
  return ids.length > 0 ? ids : ['c1']
}

export function mascotSpecFromIds(ids: readonly MascotId[]): string {
  const selected = mascotIdsFromSpec(ids)
  const base = selected.filter(id => id !== 'minis')
  const minis = selected.includes('minis')
  if (base.length === 0) return minis ? 'minis' : DEFAULT_CONFIG.mascot
  return `r:${base.join(',')}${minis ? '+m' : ''}`
}

export const DEFAULT_CONFIG: PrismPetsConfig = {
  enabled: true,
  mascot: 'r:c1',
  scale: 1,
  habitat: true,
  reducedMotion: false,
  winter: false,
}

export function resolveConfig(value: unknown): PrismPetsConfig {
  const input = typeof value === 'object' && value !== null && !Array.isArray(value)
    ? value as Partial<PrismPetsConfig>
    : {}
  return {
    enabled: typeof input.enabled === 'boolean' ? input.enabled : DEFAULT_CONFIG.enabled,
    mascot: mascotSpecFromIds(mascotIdsFromSpec(input.mascot ?? DEFAULT_CONFIG.mascot)),
    scale: typeof input.scale === 'number' && input.scale >= 0.75 && input.scale <= 1.25 ? input.scale : DEFAULT_CONFIG.scale,
    habitat: typeof input.habitat === 'boolean' ? input.habitat : DEFAULT_CONFIG.habitat,
    reducedMotion: typeof input.reducedMotion === 'boolean' ? input.reducedMotion : DEFAULT_CONFIG.reducedMotion,
    winter: typeof input.winter === 'boolean' ? input.winter : DEFAULT_CONFIG.winter,
  }
}
