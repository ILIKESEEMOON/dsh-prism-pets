import { useId, useRef, useState, type CSSProperties } from 'react'
import { Switch } from '@deepseek-ai/dsh-client-ui-primitives'
import { MASCOT_OPTIONS, mascotIdsFromSpec, mascotSpecFromIds, type PrismPetsConfig } from '../config.ts'
import type { PetSettingsInjected } from './settings-form.ts'
import { MascotPreview } from './MascotPreview.tsx'

const icons = {
  scale: 'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5M5 5l5 5m9 9-5-5m5-9-5 5m-4 4-5 5',
  habitat: 'M2.5 18.5 9 8l4.5 7 3-4.5 5 8H2.5ZM15 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0Z',
  reducedMotion: 'M3 7h6m-7 5h5m-4 5h6m1-5a5.5 5.5 0 1 0 11 0 5.5 5.5 0 1 0-11 0Z',
  winter: 'M12 2v20M3.34 7l17.32 10M3.34 17 20.66 7M9 4l3 3 3-3M9 20l3-3 3 3M3.5 10.5 7.7 9.4 6.6 5.3M17.4 18.7l-1.1-4.1 4.2-1.1M3.5 13.5l4.2 1.1-1.1 4.1M17.4 5.3l-1.1 4.1 4.2 1.1',
}

function SettingIcon({ name }: { name: keyof typeof icons }) {
  return <svg className={`dsh-prism-pets-settings__icon is-${name}`} aria-hidden="true" viewBox="0 0 24 24">
    <path d={icons[name]} />
  </svg>
}

export interface PetSettingsProps extends PetSettingsInjected {
  readonly view?: 'summary' | 'page'
  readonly t: (key: string) => string
  readonly usePetForm: <T>(selector: (state: any) => T) => T
}

export function PetSettings(props: PetSettingsProps) {
  const { t } = props
  const id = useId()
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle')
  const saveSequence = useRef(0)
  const state = props.usePetForm((value: any) => value)
  if (props.view === 'summary') return t('settings.enabled.title')
  if (state.available === false) return <p className="dsh-prism-pets-settings__status" role="status">{t('settings.unavailable')}</p>
  const disabled = !state.writable
  const selected = state.enabled.text === 'false' ? [] : mascotIdsFromSpec(state.mascot.text)
  const percent = Math.round(Number(state.scale.text) * 100)
  const commit = (field: keyof PrismPetsConfig, text: string) => {
    const sequence = ++saveSequence.current
    setSaveState('saving')
    const settle = (saved: boolean) => {
      if (sequence !== saveSequence.current) return
      setSaveState(saved ? 'saved' : 'failed')
    }
    void props.commit(field, text).then(saved => {
      settle(saved)
    }, () => {
      settle(false)
    })
  }
  const toggleMascot = (optionId: (typeof MASCOT_OPTIONS)[number]['id']) => {
    const next = selected.includes(optionId)
      ? selected.filter(value => value !== optionId)
      : [...selected, optionId]
    commit('mascot', mascotSpecFromIds(next))
  }
  const saveMessage = t(saveState === 'failed'
    ? 'settings.saveFailed'
    : saveState === 'saving'
      ? 'settings.saving'
      : saveState === 'saved'
        ? 'settings.saved'
        : 'settings.saveHint')
  return <div>
    {!state.writable ? <p className="dsh-prism-pets-settings__status" role="status">{t('settings.readOnly')}</p> : null}
    <div className="dsh-prism-pets-settings" data-reduced-motion={state.reducedMotion.text}>
      <div className="dsh-prism-pets-settings__workspace">
        <section className="dsh-prism-pets-settings__roster" aria-labelledby={`${id}-mascot`}>
          <h3 id={`${id}-mascot`}>{t('settings.mascot.title')}</h3>
          <p className="dsh-prism-pets-settings__description">{t(selected.length ? 'settings.mascot.description' : 'settings.mascot.empty')}</p>
          <div className="dsh-prism-pets-settings__mascots">
            {MASCOT_OPTIONS.map(option => {
              const checked = selected.includes(option.id)
              const locked = checked && selected.length === 1 && !disabled
              return <button key={option.id} type="button"
                className={`dsh-prism-pets-settings__mascot is-${option.id}${checked ? ' is-selected' : ''}${locked ? ' is-locked' : ''}`}
                aria-pressed={checked} disabled={disabled || locked}
                aria-label={`${t(`settings.mascots.${option.id}`)}: ${t(locked ? 'settings.lastPet' : checked ? 'settings.removePet' : 'settings.addPet')}`}
                title={locked ? t('settings.lastPet') : undefined}
                onClick={() => { toggleMascot(option.id) }}>
                <span className="dsh-prism-pets-settings__preview" aria-hidden="true">
                  <MascotPreview id={option.id} />
                  <svg className="dsh-prism-pets-settings__petAction" viewBox="0 0 16 16"><path d="m3.5 8.5 3 3 6-7" /></svg>
                </span>
                <span className="dsh-prism-pets-settings__mascotText">
                  <strong>{t(`settings.mascots.${option.id}`)}</strong>
                </span>
              </button>
            })}
          </div>
        </section>

        <aside className="dsh-prism-pets-settings__preferences" aria-labelledby={`${id}-preferences`}>
          <h3 id={`${id}-preferences`}>{t('settings.preferences.title')}</h3>
          <div className="dsh-prism-pets-settings__preferencesList">
            <div className="dsh-prism-pets-settings__preference dsh-prism-pets-settings__preference--scale">
              <SettingIcon name="scale" />
              <label className="dsh-prism-pets-settings__title" htmlFor={`${id}-scale`}>{t('settings.scale.title')}</label>
              <div className="dsh-prism-pets-settings__preferenceControl">
                <input id={`${id}-scale`} className="dsh-prism-pets-settings__range" type="range" min="0.75" max="1.25" step="0.05"
                  aria-valuetext={`${percent}%`} style={{ '--pet-fill': `${(percent - 75) * 2}%` } as CSSProperties}
                  value={state.scale.text} disabled={disabled} onChange={event => { commit('scale', event.currentTarget.value) }} />
                <output className="dsh-prism-pets-settings__scaleOutput" htmlFor={`${id}-scale`}>{percent}%</output>
              </div>
            </div>
            {(['habitat', 'reducedMotion', 'winter'] as const).map(field =>
              <div className="dsh-prism-pets-settings__preference" key={field}>
                <SettingIcon name={field} />
                <div className="dsh-prism-pets-settings__title">
                  {t(`settings.${field}.title`)}
                  <p id={`${id}-${field}`}>{t(`settings.${field}.description`)}</p>
                </div>
                <Switch checked={state[field].text === 'true'} disabled={disabled} label={t(`settings.${field}.title`)}
                  describedBy={`${id}-${field}`} onChange={(next: boolean) => { commit(field, String(next)) }} />
              </div>)}
          </div>
        </aside>
      </div>
      {state.writable ? <p className={`dsh-prism-pets-settings__footer${saveState === 'failed' ? ' dsh-prism-pets-settings__footer--failed' : ''}`} role="status">{saveMessage}</p> : null}
    </div>
  </div>
}
