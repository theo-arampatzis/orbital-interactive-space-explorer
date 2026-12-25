import { useState } from 'react'
import { EclipsesDialog } from './EclipsesDialog'

/** The buttons that open a window of their own. */
export function Tools() {
  const [open, setOpen] = useState<'eclipses' | null>(null)
  const close = () => setOpen(null)

  return (
    <div className="tools">
      <button type="button" className="outlined" onClick={() => setOpen('eclipses')}>
        Eclipses
      </button>
      {open === 'eclipses' && <EclipsesDialog onClose={close} />}
    </div>
  )
}
