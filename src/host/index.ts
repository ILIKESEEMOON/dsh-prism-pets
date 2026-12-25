import Schema from '@deepseek-ai/schemastery'
import { DEFAULT_CONFIG, PRISM_PETS_CONFIG_GLOBAL, resolveConfig } from '../config.ts'

export { PRISM_PETS_CONFIG_GLOBAL } from '../config.ts'

export const Config = Schema.object({
  enabled: Schema.boolean().default(DEFAULT_CONFIG.enabled).volatile(),
  mascot: Schema.string().default(DEFAULT_CONFIG.mascot).volatile(),
  scale: Schema.number().min(0.75).max(1.25).default(DEFAULT_CONFIG.scale).volatile(),
  habitat: Schema.boolean().default(DEFAULT_CONFIG.habitat).volatile(),
  reducedMotion: Schema.boolean().default(DEFAULT_CONFIG.reducedMotion).volatile(),
})

function currentValue(config: Record<string, any>, field: string): unknown {
  const value = config[field]
  return typeof value?.get === 'function' ? value.get() : value
}

export function apply(ctx: any, config: unknown): void {
  const source = config as Record<string, any>
  ctx.inject(['ui'], () => {
    const section = ctx.ui.settings.section({ ns: 'prism-pets', order: 80 })
    section.entry(ctx, 'client.js', 'settings.section', { id: 'prism-pets' })
    const detail = ctx.plugins.detail('@local/dsh-prism-pets')
    detail.slot('plugins.bundle.config', ctx, 'client.js', 'plugins.bundle.config')
  })
  ctx.on('webserver/index-inject', (table: Array<Record<string, unknown>>) => {
    table.push({
      kind: 'global',
      name: PRISM_PETS_CONFIG_GLOBAL,
      value: resolveConfig({
        enabled: currentValue(source, 'enabled'),
        mascot: currentValue(source, 'mascot'),
        scale: currentValue(source, 'scale'),
        habitat: currentValue(source, 'habitat'),
        reducedMotion: currentValue(source, 'reducedMotion'),
      }),
    })
  })
}
