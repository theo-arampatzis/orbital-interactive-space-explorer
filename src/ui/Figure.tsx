import type { ReactNode } from 'react'

interface Props {
  label: string
  note?: string
  children: ReactNode
}

/** One figure, with an optional second line that helps to picture it. */
export function Figure({ label, note, children }: Props) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        {children}
        {note && <small>{note}</small>}
      </dd>
    </div>
  )
}
