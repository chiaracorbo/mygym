export function ProgressRing({ done, total, size = 84, dark = false }: { done: number; total: number; size?: number; dark?: boolean }) {
  const stroke = 8
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const ratio = total > 0 ? done / total : 0
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`${done} di ${total} esercizi fatti`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className={dark ? 'stroke-lime-ink/15' : 'stroke-raised'} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - ratio)}
          className={`transition-[stroke-dashoffset] duration-500 ${dark ? 'stroke-lime-ink' : 'stroke-lime'}`}
        />
      </svg>
      <span className={`tabular absolute inset-0 flex items-center justify-center text-lg font-semibold ${dark ? 'text-lime-ink' : ''}`}>
        {done}/{total}
      </span>
    </div>
  )
}
