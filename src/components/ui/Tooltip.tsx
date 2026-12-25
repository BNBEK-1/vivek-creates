import { useId, useState, type ReactElement } from 'react'

interface TooltipProps {
  text: string
  children: (descriptionId: string) => ReactElement
}

export function Tooltip({ text, children }: TooltipProps) {
  const id = useId()
  const [dismissed, setDismissed] = useState(false)
  return (
    <span
      className="tooltip-wrap"
      onPointerEnter={() => setDismissed(false)}
      onFocus={() => setDismissed(false)}
      onKeyDown={(event) => {
        if (event.key === 'Escape') setDismissed(true)
      }}
    >
      {children(id)}
      <span role="tooltip" id={id} hidden={dismissed}>
        {text}
      </span>
    </span>
  )
}
