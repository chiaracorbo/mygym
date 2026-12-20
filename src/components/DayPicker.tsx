import type { Day } from '../db/types'

/** Selettore orizzontale delle giornate a capsule, quella scelta in lime. */
export function DayPicker({ days, value, onChange }: { days: Day[]; value?: string; onChange: (id: string) => void }) {
  return (
    <div role="radiogroup" aria-label="Giornata" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
      {days.map((d, i) => {
        const on = d.id === value
        return (
          <button
            key={d.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(d.id)}
            className={`flex min-h-[84px] min-w-[72px] max-w-[140px] shrink-0 flex-col items-center justify-center gap-1.5 rounded-full px-3 py-2 transition-colors ${
              on ? 'bg-lime text-lime-ink' : 'bg-surface text-ink active:bg-raised'
            }`}
          >
            <span className={`flex h-9 w-9 items-center justify-center rounded-full text-base font-semibold ${on ? 'bg-bg text-ink' : 'bg-raised'}`}>
              {String.fromCharCode(65 + i)}
            </span>
            <span className="line-clamp-2 text-center text-xs font-medium leading-tight">{d.nome}</span>
          </button>
        )
      })}
    </div>
  )
}
