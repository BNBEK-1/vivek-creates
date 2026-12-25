import { useId, useRef, type ReactNode } from 'react'
import { Button } from './controls'

interface DialogProps {
  title: string
  trigger: string
  children: ReactNode
  className?: string
}

export function Dialog({ title, trigger, children, className }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  return (
    <>
      <Button
        variant="link"
        className={className}
        aria-haspopup="dialog"
        onClick={() => ref.current?.showModal()}
      >
        {trigger}
      </Button>
      <dialog
        ref={ref}
        className="card dialog"
        aria-labelledby={titleId}
        onClick={(event) => {
          if (event.target === event.currentTarget) ref.current?.close()
        }}
      >
        <div
          onClick={(event) => {
            if (
              event.target instanceof Element &&
              event.target.closest('a[href]')
            )
              ref.current?.close()
          }}
        >
          <div className="flex items-center justify-between gap-4">
            <h2 className="panel-heading" id={titleId}>
              {title}
            </h2>
            <Button
              variant="outline"
              aria-label="Close"
              className="size-11 p-0 text-xl"
              onClick={() => ref.current?.close()}
            >
              ×
            </Button>
          </div>
          {children}
        </div>
      </dialog>
    </>
  )
}
