import { createElement, useSyncExternalStore } from 'react'
import { PRISM_PETS_ROW_KEY } from '../config.ts'
import { PetStage, type PetStageProps } from './PetStage.tsx'
import { PetSettings } from './PetSettings.tsx'
import { PetPanel } from './PetPanel.tsx'
import { PetSettingsForm } from './settings-form.ts'
import { createPrismPetsConfigStore } from './config-store.ts'
import { ClawdIcon } from './ClawdIcon.tsx'
import { en, NS, zh } from './locales.ts'
import '../vendor/mascot-winter-decor.js'
import '../vendor/mascot-bond-core.js'
import '../vendor/mascot-hop-transition.js'
import '../vendor/mascot-bond-i18n.js'
import '../vendor/mascot-codex-ui.js'
import '../vendor/tavern-stage.ts'
import '../vendor/prism-pet.css'
import '../styles/prism-pets.css'
import '../styles/pet-settings.css'
import '../styles/pet-panel.css'

export const inject = ['slots', 'locale']

const PANEL_ID = 'prism-pets'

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

  // Main sidebar entry + main panel (three tabs: settings / codex / tavern).
  const panelInjected = form.inject()
  const petForm = panelInjected.hooks.petForm
  const usePetForm = <T,>(selector: (state: any) => T): T =>
    useSyncExternalStore(petForm.subscribe, () => selector(petForm.getSnapshot()))
  const ReactivePanel = () => createElement(PetPanel, { ...panelInjected, t, usePetForm })
  ctx.slots.inject('main', () => ctx.slots.register({
    name: 'main',
    key: PANEL_ID,
    locale: NS,
    inject: () => ({ t }),
  }, ReactivePanel))
  ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
    name: 'sidebar.panellist',
    id: PANEL_ID,
    order: 50,
    label: () => t('panel.nav'),
    locale: NS,
  }, (owner: { size?: number } = {}) => createElement('span', {
    style: { fontSize: `${owner.size ?? 16}px`, display: 'inline-flex' },
  }, createElement(ClawdIcon))))

  // Bundle detail page still inlines the settings form.
  ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({
    name: 'plugins.bundle.config',
    id: PRISM_PETS_ROW_KEY,
    key: 'dsh-prism-pets',
    locale: NS,
    inject: () => form.inject(),
  }, PetSettings))
}
