import {
  SettingsFormModel,
  type SettingsFieldState,
  type SettingsFormActions,
  type SettingsFormScope,
  type SettingsFormShell,
} from '@deepseek-ai/dsh-client-ui-primitives'
import type { SnapshotStore } from '@deepseek-ai/dsh-client-store'
import { mascotIdsFromSpec, mascotSpecFromIds, type PrismPetsConfig } from '../config.ts'

export interface PetFormState extends SettingsFormShell {
  enabled: SettingsFieldState
  mascot: SettingsFieldState
  scale: SettingsFieldState
  habitat: SettingsFieldState
  reducedMotion: SettingsFieldState
}

export interface PetSettingsInjected extends SettingsFormActions {
  hooks: { petForm: SnapshotStore<PetFormState> }
}

export class PetSettingsForm {
  private readonly form: SettingsFormModel<PrismPetsConfig>
  private readonly state: SnapshotStore<PetFormState>

  constructor(scope: SettingsFormScope<PrismPetsConfig>) {
    this.form = new SettingsFormModel(scope, [
      {
        field: 'enabled',
        format: value => value === true ? 'true' : 'false',
        parse: text => text === 'true' ? { kind: 'set', value: true } : text === 'false' ? { kind: 'set', value: false } : undefined,
      },
      {
        field: 'mascot',
        format: String,
        parse: text => text === mascotSpecFromIds(mascotIdsFromSpec(text))
          ? { kind: 'set', value: text }
          : undefined,
      },
      {
        field: 'scale',
        format: String,
        parse: text => {
          const value = Number(text)
          return Number.isFinite(value) && value >= 0.75 && value <= 1.25 ? { kind: 'set', value } : undefined
        },
      },
      {
        field: 'reducedMotion',
        format: value => value === true ? 'true' : 'false',
        parse: text => text === 'true' ? { kind: 'set', value: true } : text === 'false' ? { kind: 'set', value: false } : undefined,
      },
      {
        field: 'habitat',
        format: value => value === true ? 'true' : 'false',
        parse: text => text === 'true' ? { kind: 'set', value: true } : text === 'false' ? { kind: 'set', value: false } : undefined,
      },
    ])
    this.state = this.form.bind(() => ({
      ...this.form.shell(),
      enabled: this.form.field('enabled'),
      mascot: this.form.field('mascot'),
      scale: this.form.field('scale'),
      habitat: this.form.field('habitat'),
      reducedMotion: this.form.field('reducedMotion'),
    }))
  }

  inject(): PetSettingsInjected {
    return { hooks: { petForm: this.state }, ...this.form.actions() }
  }

  dispose(): void {
    this.form.dispose()
  }
}
