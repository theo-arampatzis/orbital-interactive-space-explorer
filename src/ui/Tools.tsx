import { useState } from 'react'
import { CompareDialog } from './CompareDialog'
import { EclipsesDialog } from './EclipsesDialog'

/** The buttons that open a window of their own. */
export function Tools() {
  const [open, setOpen] = useState<'eclipses' | 'compare' | null>(null)
  const close = () => setOpen(null)

  return (
    <div className="tools">
      <button type="button" className="outlined" onClick={() => setOpen('eclipses')}>
        Eclipses
      </button>
      <button type="button" className="outlined" onClick={() => setOpen('compare')}>
        Compare
      </button>
      {open === 'eclipses' && <EclipsesDialog onClose={close} />}
      {open === 'compare' && <CompareDialog onClose={close} />}
    </div>
  )
}
