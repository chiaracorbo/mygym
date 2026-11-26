import { useEffect, useState } from 'react'
import { fmtNum, parseNum } from '../lib/format'
import { Icon } from './Icon'

/** Campo numerico grande con pulsanti − / +. Accetta virgola o punto. */
export function NumberField({
  label,
  value,
  onChange,
  step = 1,
  min = 0,
  suffix,
  decimal = false,
}: {
  label: string
  value: number | undefined
  onChange: (v: number | undefined) => void
  step?: number
  min?: number
  suffix?: string
  decimal?: boolean
}) {
  const [text, setText] = useState(fmtNum(value))
  useEffect(() => { setText(fmtNum(value)) }, [value])
  const bump = (d: number) => {
    const next = Math.max(min, Math.round(((value ?? 0) + d) * 100) / 100)
    onChange(next)
  }
  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex items-center gap-1.5">
        <button type="button" className="icon-btn" aria-label={`Diminuisci ${label}`} onClick={() => bump(-step)}>
          <Icon name="minus" />
        </button>
        <div className="relative flex-1">
          <input
            className="field tabular text-center text-xl font-semibold"
            inputMode={decimal ? 'decimal' : 'numeric'}
            aria-label={label}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onBlur={() => {
              const n = parseNum(text)
              onChange(n === undefined ? undefined : Math.max(min, n))
            }}
          />
          {suffix && <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted">{suffix}</span>}
        </div>
        <button type="button" className="icon-btn" aria-label={`Aumenta ${label}`} onClick={() => bump(step)}>
          <Icon name="plus" />
        </button>
      </div>
    </div>
  )
}
