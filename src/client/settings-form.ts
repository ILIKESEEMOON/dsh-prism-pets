import {
  SettingsFormModel,
  type SettingsFieldSpec,
  type SettingsFieldState,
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
  winter: SettingsFieldState
}

export interface PetSettingsInjected {
  hooks: { petForm: SnapshotStore<PetFormState> }
  commit: (field: keyof PrismPetsConfig, text: string) => Promise<boolean>
}

export class PetSettingsForm {
  private readonly form: SettingsFormModel<PrismPetsConfig>
  private readonly state: SnapshotStore<PetFormState>
  private readonly specs: SettingsFieldSpec[]

  constructor(private readonly scope: SettingsFormScope<PrismPetsConfig>) {
    this.specs = [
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
      {
        field: 'winter',
        format: value => value === true ? 'true' : 'false',
        parse: text => text === 'true' ? { kind: 'set', value: true } : text === 'false' ? { kind: 'set', value: false } : undefined,
      },
    ]
    this.form = new SettingsFormModel(scope, this.specs)
    this.state = this.form.bind(() => ({
      ...this.form.shell(),
      enabled: this.form.field('enabled'),
      mascot: this.form.field('mascot'),
      scale: this.form.field('scale'),
      habitat: this.form.field('habitat'),
      reducedMotion: this.form.field('reducedMotion'),
      winter: this.form.field('winter'),
    }))
  }

  commit = async (field: keyof PrismPetsConfig, text: string): Promise<boolean> => {
    const write = this.specs.find(spec => spec.field === field)?.parse(text)
    const snapshot = this.scope.getSnapshot()
    if (!write || snapshot.status !== 'ready' || !snapshot.writable) return false
    if (field === 'mascot' && write.kind === 'set' && snapshot.value?.enabled === false) {
      return this.scope.mutate([
        { op: 'set', path: ['mascot'], value: write.value },
        { op: 'set', path: ['enabled'], value: true },
      ], snapshot.revision)
    }
    return this.scope.mutate([
      write.kind === 'set'
        ? { op: 'set', path: [field], value: write.value }
        : { op: 'unset', path: [field] },
    ], snapshot.revision)
  }

  inject(): PetSettingsInjected {
    return { hooks: { petForm: this.state }, commit: this.commit }
  }

  dispose(): void {
    this.form.dispose()
  }
}
