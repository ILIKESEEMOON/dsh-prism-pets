import { createElement, useSyncExternalStore } from 'react'
import { PRISM_PETS_ROW_KEY, PRISM_PETS_SETTINGS_NS } from '../config.ts'
import { PetStage, type PetStageProps } from './PetStage.tsx'
import { PetSettings } from './PetSettings.tsx'
import { PetSettingsForm } from './settings-form.ts'
import { createPrismPetsConfigStore } from './config-store.ts'
import { ClawdIcon } from './ClawdIcon.tsx'
import { en, NS, zh } from './locales.ts'
import '../vendor/prism-pet.css'
import '../styles/prism-pets.css'
import '../styles/pet-settings.css'

export const inject = ['slots', 'locale']

export function apply(ctx: any): void {
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'prism-pets: locales')
  const t = ctx.locale.bind(NS)
  const store = createPrismPetsConfigStore()
  const ReactivePetStage = (props: Omit<PetStageProps, 'config'>) => {
    const config = useSyncExternalStore(store.subscribe, store.getConfig, store.getConfig)
    return createElement(PetStage, { ...props, config })
  }
  ctx.slots.inject('conversation.input.overlay', () => ctx.slots.register({
    name: 'conversation.input.overlay',
    id: 'prism-pets',
    order: 10,
  }, ReactivePetStage))

  const form = new PetSettingsForm(store.scope)
  ctx.effect(() => () => { form.dispose() }, 'prism-pets: settings form')
  ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
    name: 'settings.section.icon',
    id: 'prism-pets',
  }, ClawdIcon))
  for (const [name, key] of [
    ['settings.section', PRISM_PETS_SETTINGS_NS],
    ['plugins.bundle.config', PRISM_PETS_ROW_KEY],
  ] as const) {
    ctx.slots.inject(name, () => ctx.slots.register({
      name,
      id: key,
      key: name === 'plugins.bundle.config' ? '@local/dsh-prism-pets' : key,
      ...(name === 'settings.section' ? { label: () => t('settings.enabled.title') } : {}),
      locale: NS,
      inject: () => form.inject(),
    }, PetSettings))
  }
}
