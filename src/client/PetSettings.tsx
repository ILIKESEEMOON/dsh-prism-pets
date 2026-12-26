import { useId, useState } from 'react'
import { Switch } from '@deepseek-ai/dsh-client-ui-primitives'
import { MASCOT_OPTIONS, mascotIdsFromSpec, mascotSpecFromIds, type PrismPetsConfig } from '../config.ts'
import type { PetSettingsInjected } from './settings-form.ts'
import { MascotPreview } from './MascotPreview.tsx'

const primaryMascots = MASCOT_OPTIONS.filter(option => option.id !== 'minis')

export interface PetSettingsProps extends PetSettingsInjected {
  readonly view?: 'summary' | 'page'
  readonly t: (key: string) => string
  readonly usePetForm: <T>(selector: (state: any) => T) => T
}

export function PetSettings(props: PetSettingsProps) {
  const { t } = props
  const id = useId()
  const [saveFailed, setSaveFailed] = useState(false)
  const state = props.usePetForm((value: any) => value)
  if (props.view === 'summary') return t('settings.enabled.title')
  if (state.available === false) return <p className="dsh-prism-pets-settings__status" role="status">{t('settings.unavailable')}</p>
  const disabled = !state.writable
  const selected = mascotIdsFromSpec(state.mascot.text)
  const commit = (field: keyof PrismPetsConfig, text: string) => {
    setSaveFailed(false)
    void props.commit(field, text).then(saved => {
      if (!saved) setSaveFailed(true)
    }, () => {
      setSaveFailed(true)
    })
  }
  const toggleMascot = (optionId: (typeof MASCOT_OPTIONS)[number]['id']) => {
    const checked = selected.includes(optionId)
    const next = checked ? selected.filter(value => value !== optionId) : [...selected, optionId]
    commit('mascot', mascotSpecFromIds(next))
  }
  return <div>
    {!state.writable ? <p className="dsh-prism-pets-settings__status" role="status">{t('settings.readOnly')}</p> : null}
    <div className="dsh-prism-pets-settings">
      <section className="dsh-prism-pets-settings__row dsh-prism-pets-settings__group">
        <div className="dsh-prism-pets-settings__text">
          <label className="dsh-prism-pets-settings__title" htmlFor={`${id}-enabled`}>{t('settings.enabled.title')}</label>
          <p className="dsh-prism-pets-settings__description">{t('settings.enabled.description')}</p>
        </div>
        <Switch checked={state.enabled.text === 'true'} disabled={disabled} label={t('settings.enabled.title')}
          onChange={(next: boolean) => { commit('enabled', next ? 'true' : 'false') }} />
      </section>
      <section className="dsh-prism-pets-settings__roster dsh-prism-pets-settings__group" aria-labelledby={`${id}-mascot`}>
        <div className="dsh-prism-pets-settings__rosterHeader">
          <h3 id={`${id}-mascot`}>{t('settings.mascot.title')}</h3>
          <span className="dsh-prism-pets-settings__beta">Beta</span>
        </div>
        <div className="dsh-prism-pets-settings__onStage">
          <h4>{t('settings.onStage')}</h4>
          <div className="dsh-prism-pets-settings__tags">
            {selected.map(optionId => <span key={optionId} className={`dsh-prism-pets-settings__tag is-${optionId}`}>
              <i aria-hidden="true" />
              {t(`settings.mascots.${optionId}`)}
            </span>)}
          </div>
        </div>
        <p className="dsh-prism-pets-settings__rosterHint">{t('settings.mascot.description')}</p>
        <div className="dsh-prism-pets-settings__mascots">
          {primaryMascots.map(option => {
            const checked = selected.includes(option.id)
            const toggleDisabled = disabled || (checked && selected.length === 1)
            return <button key={option.id} type="button"
              className={`dsh-prism-pets-settings__mascot is-${option.id}${checked ? ' is-selected' : ''}`}
              aria-pressed={checked} disabled={toggleDisabled}
              aria-label={`${t(`settings.mascots.${option.id}`)}: ${t(checked ? 'settings.removePet' : 'settings.addPet')}`}
              onClick={() => { toggleMascot(option.id) }}>
              <span className="dsh-prism-pets-settings__petAction" aria-hidden="true">
                {checked
                  ? <svg viewBox="0 0 16 16"><path d="m3.5 8.5 3 3 6-7" /></svg>
                  : <svg viewBox="0 0 16 16"><path d="M8 3v10M3 8h10" /></svg>}
              </span>
              <span className="dsh-prism-pets-settings__preview"><MascotPreview id={option.id} /></span>
              <strong>{t(`settings.mascots.${option.id}`)}</strong>
              <small>{t(checked ? 'settings.petAdded' : 'settings.addPet')}</small>
            </button>
          })}
        </div>
        <div className={`dsh-prism-pets-settings__minis${selected.includes('minis') ? ' is-selected' : ''}`}>
          <span className="dsh-prism-pets-settings__miniPreview"><MascotPreview id="minis" /></span>
          <span className="dsh-prism-pets-settings__miniText">
            <strong>{t('settings.mascots.minis')}</strong>
            <small>{t('settings.minisDescription')}</small>
          </span>
          <Switch checked={selected.includes('minis')} disabled={disabled || (selected.length === 1 && selected[0] === 'minis')}
            label={t('settings.mascots.minis')} onChange={() => { toggleMascot('minis') }} />
        </div>
      </section>
      <section className="dsh-prism-pets-settings__row dsh-prism-pets-settings__group">
        <div className="dsh-prism-pets-settings__text">
          <label className="dsh-prism-pets-settings__title" htmlFor={`${id}-scale`}>{t('settings.scale.title')}</label>
          <p className="dsh-prism-pets-settings__description">{t('settings.scale.description')}</p>
        </div>
        <div className="dsh-prism-pets-settings__rangeWrap">
          <input id={`${id}-scale`} className="dsh-prism-pets-settings__range" type="range" min="0.75" max="1.25" step="0.05"
            value={state.scale.text} disabled={disabled} onChange={event => { commit('scale', event.currentTarget.value) }} />
          <output htmlFor={`${id}-scale`}>{Math.round(Number(state.scale.text) * 100)}%</output>
        </div>
      </section>
      <section className="dsh-prism-pets-settings__row dsh-prism-pets-settings__group">
        <div className="dsh-prism-pets-settings__text">
          <label className="dsh-prism-pets-settings__title" htmlFor={`${id}-habitat`}>{t('settings.habitat.title')}</label>
          <p className="dsh-prism-pets-settings__description">{t('settings.habitat.description')}</p>
        </div>
        <Switch checked={state.habitat.text === 'true'} disabled={disabled} label={t('settings.habitat.title')}
          onChange={(next: boolean) => { commit('habitat', next ? 'true' : 'false') }} />
      </section>
      <section className="dsh-prism-pets-settings__row dsh-prism-pets-settings__group">
        <div className="dsh-prism-pets-settings__text">
          <label className="dsh-prism-pets-settings__title" htmlFor={`${id}-reduced`}>{t('settings.reducedMotion.title')}</label>
          <p className="dsh-prism-pets-settings__description">{t('settings.reducedMotion.description')}</p>
        </div>
        <Switch checked={state.reducedMotion.text === 'true'} disabled={disabled} label={t('settings.reducedMotion.title')}
          onChange={(next: boolean) => { commit('reducedMotion', next ? 'true' : 'false') }} />
      </section>
    </div>
    {saveFailed ? <p className="dsh-prism-pets-settings__status dsh-prism-pets-settings__status--failed" role="status">{t('settings.saveFailed')}</p> : null}
  </div>
}
