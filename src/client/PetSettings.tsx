import { useId, useRef, useState } from 'react'
import { Switch } from '@deepseek-ai/dsh-client-ui-primitives'
import { MASCOT_OPTIONS, mascotIdsFromSpec, mascotSpecFromIds, type PrismPetsConfig } from '../config.ts'
import type { PetSettingsInjected } from './settings-form.ts'
import { MascotPreview } from './MascotPreview.tsx'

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
  const selected = mascotIdsFromSpec(state.mascot.text)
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
    <div className="dsh-prism-pets-settings">
      <div className="dsh-prism-pets-settings__workspace">
        <section className="dsh-prism-pets-settings__roster" aria-labelledby={`${id}-mascot`}>
          <h3 id={`${id}-mascot`}>{t('settings.mascot.title')}</h3>
          <p className="dsh-prism-pets-settings__description">{t('settings.mascot.description')}</p>
          <div className="dsh-prism-pets-settings__mascots">
            {MASCOT_OPTIONS.map(option => {
              const checked = selected.includes(option.id)
              const locked = checked && selected.length === 1 && !disabled
              return <button key={option.id} type="button"
                className={`dsh-prism-pets-settings__mascot is-${option.id}${checked ? ' is-selected' : ''}${locked ? ' is-locked' : ''}`}
                aria-pressed={checked} disabled={disabled || locked}
                aria-label={`${t(`settings.mascots.${option.id}`)}: ${t(checked ? 'settings.removePet' : 'settings.addPet')}`}
                onClick={() => { toggleMascot(option.id) }}>
                <span className="dsh-prism-pets-settings__preview" aria-hidden="true"><MascotPreview id={option.id} /></span>
                <span className="dsh-prism-pets-settings__mascotText">
                  <strong>{t(`settings.mascots.${option.id}`)}</strong>
                </span>
                <span className="dsh-prism-pets-settings__petAction" aria-hidden="true">
                  {checked
                    ? <svg viewBox="0 0 16 16"><path d="m3.5 8.5 3 3 6-7" /></svg>
                    : <svg viewBox="0 0 16 16"><path d="M8 3v10M3 8h10" /></svg>}
                </span>
              </button>
            })}
          </div>
        </section>

        <aside className="dsh-prism-pets-settings__preferences" aria-labelledby={`${id}-preferences`}>
          <h3 id={`${id}-preferences`}>{t('settings.preferences.title')}</h3>
          <div className="dsh-prism-pets-settings__preferencesList">
            <div className="dsh-prism-pets-settings__preference dsh-prism-pets-settings__preference--scale">
              <label className="dsh-prism-pets-settings__title" htmlFor={`${id}-scale`}>{t('settings.scale.title')}</label>
              <div className="dsh-prism-pets-settings__preferenceControl">
                <input id={`${id}-scale`} className="dsh-prism-pets-settings__range" type="range" min="0.75" max="1.25" step="0.05"
                  value={state.scale.text} disabled={disabled} onChange={event => { commit('scale', event.currentTarget.value) }} />
                <output className="dsh-prism-pets-settings__scaleOutput" htmlFor={`${id}-scale`}>{Math.round(Number(state.scale.text) * 100)}%</output>
              </div>
            </div>
            <div className="dsh-prism-pets-settings__preference">
              <span className="dsh-prism-pets-settings__title">{t('settings.habitat.title')}</span>
              <div className="dsh-prism-pets-settings__preferenceControl">
                <Switch checked={state.habitat.text === 'true'} disabled={disabled} label={t('settings.habitat.title')}
                  onChange={(next: boolean) => { commit('habitat', next ? 'true' : 'false') }} />
              </div>
            </div>
            <div className="dsh-prism-pets-settings__preference">
              <span className="dsh-prism-pets-settings__title">{t('settings.reducedMotion.title')}</span>
              <div className="dsh-prism-pets-settings__preferenceControl">
                <Switch checked={state.reducedMotion.text === 'true'} disabled={disabled} label={t('settings.reducedMotion.title')}
                  onChange={(next: boolean) => { commit('reducedMotion', next ? 'true' : 'false') }} />
              </div>
            </div>
          </div>
        </aside>
      </div>
      {state.writable ? <p className={`dsh-prism-pets-settings__footer${saveState === 'failed' ? ' dsh-prism-pets-settings__footer--failed' : ''}`} role="status">{saveMessage}</p> : null}
    </div>
  </div>
}
