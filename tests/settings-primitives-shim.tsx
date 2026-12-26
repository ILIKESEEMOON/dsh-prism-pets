import { createElement, type ReactNode } from 'react'

export function SettingsForm({ children, labels, onSave }: {
  readonly children: ReactNode
  readonly labels: { save: string }
  readonly onSave: () => void
}) {
  return <div>{children}<button type="button" onClick={onSave}>{labels.save}</button></div>
}

export function Switch({ checked, disabled, label, onChange }: {
  readonly checked: boolean
  readonly disabled?: boolean
  readonly label: string
  readonly onChange: (checked: boolean) => void
}) {
  return createElement('button', {
    type: 'button', role: 'switch', 'aria-checked': checked, 'aria-label': label, disabled,
    onClick: () => { onChange(!checked) },
  })
}
