import { useEffect, useRef, type ReactNode } from 'react'

interface Props {
  title: string
  onClose: () => void
  children: ReactNode
}

/**
 * A window over the page. The browser's own dialog element keeps the Tab key inside, closes on
 * Esc, and gives the focus back afterwards.
 */
export function Dialog({ title, onClose, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const element = dialog.current!
    element.showModal()
    return () => element.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      className="panel"
      aria-label={title}
      // While developing, React opens each window twice, and the news that the first was closed comes
      // after the second has opened.
      onClose={() => !dialog.current?.open && onClose()}
      // Esc closes only this window. Without this it would also leave the selected body.
      onKeyDown={(event) => event.stopPropagation()}
      // The space around the window counts as the dialog itself.
      onClick={(event) => event.target === dialog.current && onClose()}
    >
      <div className="dialog-body">
        <div className="facts-title">
          <h2>{title}</h2>
          <button type="button" className="outlined" onClick={onClose}>
            Close
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
