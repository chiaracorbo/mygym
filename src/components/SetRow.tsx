import { useEffect, useState } from 'react'
import type { SerieSessione } from '../db/types'
import { fmtNum, parseNum } from '../lib/format'
import { Icon } from './Icon'

/**
 * Una serie nella riga espansa: peso con − / + e campo numerico, ripetizioni
 * effettive, spunta. Su due righe per restare comoda a 360 px con target da 48 px.
 */
export function SetRow({
  set,
  step,
  onWeight,
  onReps,
  onDone,
  extra,
}: {
  set: SerieSessione
  step: number
  onWeight: (kg: number | undefined) => void
  onReps: (reps: number | undefined) => void
  onDone: (done: boolean) => void
  /** pulsanti aggiuntivi accanto alla spunta (es. Recupero) */
  extra?: React.ReactNode
}) {
  const label = `serie ${set.numero}`
  const bump = (d: number) => onWeight(Math.max(0, Math.round(((set.pesoKg ?? 0) + d) * 100) / 100))
  return (
    <div className={`rounded-tile p-3 ${set.completata ? 'bg-lime/10' : 'bg-raised'}`}>
      <div className="flex items-center gap-2">
        <span className="flex-1 font-semibold">Serie {set.numero}</span>
        {extra}
        <button
          type="button"
          aria-label={set.completata ? `Togli la spunta alla ${label}` : `Segna la ${label} come completata`}
          aria-pressed={set.completata}
          onClick={() => onDone(!set.completata)}
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${set.completata ? 'bg-lime text-lime-ink' : 'border-2 border-line text-transparent'}`}
        >
          <Icon name="check" size={26} />
        </button>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <button type="button" className="icon-btn bg-surface" aria-label={`Togli ${fmtNum(step)} kg alla ${label}`} onClick={() => bump(-step)}>
          <Icon name="minus" />
        </button>
        <NumInput value={set.pesoKg} onCommit={onWeight} label={`Peso ${label} in kg`} suffix="kg" decimal className="w-24" />
        <button type="button" className="icon-btn bg-surface" aria-label={`Aggiungi ${fmtNum(step)} kg alla ${label}`} onClick={() => bump(step)}>
          <Icon name="plus" />
        </button>
        <NumInput value={set.ripetizioniEffettive} onCommit={onReps} label={`Ripetizioni ${label}`} suffix="rip" className="ml-auto w-[84px]" />
      </div>
    </div>
  )
}

function NumInput({
  value,
  onCommit,
  label,
  suffix,
  decimal,
  className = '',
}: {
  value: number | undefined
  onCommit: (v: number | undefined) => void
  label: string
  suffix: string
  decimal?: boolean
  className?: string
}) {
  const [text, setText] = useState(fmtNum(value))
  useEffect(() => {
    setText(fmtNum(value))
  }, [value])
  return (
    <label className={`relative block ${className}`}>
      <span className="sr-only">{label}</span>
      <input
        className="field tabular bg-surface pl-2 pr-9 text-center text-lg font-semibold"
        inputMode={decimal ? 'decimal' : 'numeric'}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onFocus={(e) => e.target.select()}
        onBlur={() => {
          const n = parseNum(text)
          onCommit(n === undefined ? undefined : Math.max(0, n))
        }}
      />
      <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-sm text-muted">{suffix}</span>
    </label>
  )
}
