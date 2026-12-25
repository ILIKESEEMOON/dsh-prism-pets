import { createElement, type ReactNode } from 'react'

export function SettingsForm({ children }: { readonly children: ReactNode }) {
  return <div>{children}</div>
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
