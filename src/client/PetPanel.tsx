import { useState } from 'react'
import { PetSettings } from './PetSettings.tsx'
import { PetCodex } from './PetCodex.tsx'
import { PetTavern } from './PetTavern.tsx'
import type { PetSettingsInjected } from './settings-form.ts'

export interface PetPanelProps extends PetSettingsInjected {
  readonly t: (key: string) => string
  readonly usePetForm: <T>(selector: (state: any) => T) => T
}

type TabId = 'settings' | 'codex' | 'tavern'

const TABS: readonly TabId[] = ['settings', 'codex', 'tavern']

export function PetPanel(props: PetPanelProps) {
  const { t } = props
  const [tab, setTab] = useState<TabId>('settings')
  const mascot = props.usePetForm<string>(state => state.enabled.text === 'false' ? 'off' : state.mascot.text)

  return <div className="dsh-prism-pets-panel">
    <div className="dsh-prism-pets-panel__tabs" role="tablist" aria-label={t('panel.nav')}>
      {TABS.map(id => <button
        key={id}
        type="button"
        role="tab"
        aria-selected={tab === id}
        className={`dsh-prism-pets-panel__tab${tab === id ? ' is-active' : ''}`}
        onClick={() => { setTab(id) }}
      >{t(`panel.tab.${id}`)}</button>)}
    </div>

    <div className="dsh-prism-pets-panel__body">
      {tab === 'settings' && <PetSettings {...props} view="page" />}
      {tab === 'codex' && <PetCodex locale={typeof navigator !== 'undefined' ? navigator.language : 'en'} />}
      {tab === 'tavern' && <PetTavern t={t} mascot={mascot} commit={props.commit} />}
    </div>
  </div>
}
