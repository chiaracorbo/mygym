import type { ExerciseTemplate, SerieSessione, SessionExercise, TipoEsercizio } from '../db/types'

export function fmtNum(n: number | undefined): string {
  if (n === undefined || Number.isNaN(n)) return ''
  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, '').replace('.', ',')
}

/** Es. "3×10 · 24 kg" oppure "20 min · 3 km" */
export function fmtTarget(
  tipo: TipoEsercizio,
  v: { serie?: number; ripetizioni?: number; pesoKg?: number; durataMin?: number; distanzaKm?: number },
): string {
  const parts: string[] = []
  if (tipo === 'cardio') {
    if (v.durataMin) parts.push(`${fmtNum(v.durataMin)} min`)
    if (v.distanzaKm) parts.push(`${fmtNum(v.distanzaKm)} km`)
  } else {
    if (v.serie || v.ripetizioni) parts.push(`${v.serie ?? '?'}×${v.ripetizioni ?? '?'}`)
    if (v.pesoKg) parts.push(`${fmtNum(v.pesoKg)} kg`)
  }
  return parts.join(' · ') || '—'
}

export function fmtTemplate(tipo: TipoEsercizio, t: ExerciseTemplate) {
  return fmtTarget(tipo, t)
}

/** Riassunto di un esercizio della sessione, es. "3×10 · 24 kg" o "3 serie · 8–10 rip · 24–26 kg". */
export function fmtSessionExercise(e: SessionExercise) {
  if (e.tipo === 'cardio') {
    return fmtTarget('cardio', { durataMin: e.durataEffettivaMin ?? e.durataMinTarget, distanzaKm: e.distanzaKm })
  }
  const range = (vals: (number | undefined)[], unit = '') => {
    const v = vals.filter((x): x is number => x !== undefined)
    if (!v.length) return ''
    const lo = Math.min(...v)
    const hi = Math.max(...v)
    return (lo === hi ? fmtNum(lo) : `${fmtNum(lo)}–${fmtNum(hi)}`) + unit
  }
  const reps = range(e.serie.map((x) => x.ripetizioniEffettive))
  const kg = range(e.serie.map((x) => x.pesoKg), ' kg')
  const n = e.serie.length
  const head = reps && !reps.includes('–') ? `${n}×${reps}` : `${n} serie${reps ? ` · ${reps} rip` : ''}`
  return [head, kg].filter(Boolean).join(' · ')
}

/** Una serie, es. "10 × 24 kg". */
export function fmtSet(x: SerieSessione) {
  const reps = x.ripetizioniEffettive ?? '?'
  return x.pesoKg ? `${reps} × ${fmtNum(x.pesoKg)} kg` : `${reps} rip`
}

export function fmtClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

export function fmtDate(ts: number): string {
  return new Date(ts).toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
}

export function fmtTime(ts: number): string {
  return new Date(ts).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })
}

/** Normalizza un nome per i confronti (minuscolo, senza accenti e spazi doppi). */
export function normalizeName(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

/** Accetta numeri con virgola o punto; stringa vuota → undefined. */
export function parseNum(s: string): number | undefined {
  const t = s.trim().replace(',', '.')
  if (t === '') return undefined
  const n = Number(t)
  return Number.isFinite(n) ? n : undefined
}
