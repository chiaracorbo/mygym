// Logica pura del timer. Il tempo si calcola SEMPRE da timestamp salvati
// (fine prevista o istante di partenza), mai contando i tick: così resta
// corretto anche se il browser sospende la pagina o l'app viene chiusa.

export type TimerKind = 'recupero' | 'cardio' | 'cronometro'

export interface TimerState {
  kind: TimerKind
  /** etichetta mostrata (es. nome esercizio) */
  label: string
  /** indice dell'esercizio nella sessione, se collegato */
  exerciseIndex?: number
  /** durata impostata per i conti alla rovescia (ms) */
  durationMs: number
  /** conto alla rovescia in corso: istante di fine (epoch ms) */
  endAt: number | null
  /** conto alla rovescia in pausa: ms rimanenti */
  pausedRemainingMs: number | null
  /** cronometro in corso: istante di partenza della tratta attuale */
  startedAt: number | null
  /** cronometro: ms accumulati nelle tratte precedenti */
  accumulatedMs: number
  /** true dopo che è stato dato l'allarme di fine */
  alerted: boolean
}

export function startCountdown(kind: 'recupero' | 'cardio', durationMs: number, now: number, label = '', exerciseIndex?: number): TimerState {
  return {
    kind,
    label,
    exerciseIndex,
    durationMs,
    endAt: now + durationMs,
    pausedRemainingMs: null,
    startedAt: null,
    accumulatedMs: 0,
    alerted: false,
  }
}

export function startStopwatch(now: number, label = '', exerciseIndex?: number): TimerState {
  return {
    kind: 'cronometro',
    label,
    exerciseIndex,
    durationMs: 0,
    endAt: null,
    pausedRemainingMs: null,
    startedAt: now,
    accumulatedMs: 0,
    alerted: false,
  }
}

export function isRunning(t: TimerState): boolean {
  return t.kind === 'cronometro' ? t.startedAt !== null : t.endAt !== null
}

/** Millisecondi rimanenti di un conto alla rovescia (mai negativi). */
export function remainingMs(t: TimerState, now: number): number {
  if (t.kind === 'cronometro') return 0
  if (t.endAt !== null) return Math.max(0, t.endAt - now)
  return Math.max(0, t.pausedRemainingMs ?? t.durationMs)
}

/** Millisecondi trascorsi del cronometro. */
export function elapsedMs(t: TimerState, now: number): number {
  if (t.kind !== 'cronometro') return t.durationMs - remainingMs(t, now)
  return t.accumulatedMs + (t.startedAt !== null ? Math.max(0, now - t.startedAt) : 0)
}

export function isFinished(t: TimerState, now: number): boolean {
  return t.kind !== 'cronometro' && t.endAt !== null && now >= t.endAt
}

export function pause(t: TimerState, now: number): TimerState {
  if (t.kind === 'cronometro') {
    if (t.startedAt === null) return t
    return { ...t, accumulatedMs: elapsedMs(t, now), startedAt: null }
  }
  if (t.endAt === null) return t
  return { ...t, pausedRemainingMs: remainingMs(t, now), endAt: null }
}

export function resume(t: TimerState, now: number): TimerState {
  if (t.kind === 'cronometro') return t.startedAt !== null ? t : { ...t, startedAt: now }
  if (t.endAt !== null) return t
  return { ...t, endAt: now + (t.pausedRemainingMs ?? t.durationMs), pausedRemainingMs: null, alerted: false }
}

/** Aggiunge o toglie tempo a un conto alla rovescia (es. +15 s / −15 s). */
export function adjust(t: TimerState, deltaMs: number, now: number): TimerState {
  if (t.kind === 'cronometro') return t
  const left = Math.max(0, remainingMs(t, now) + deltaMs)
  const durationMs = Math.max(0, t.durationMs + deltaMs)
  if (t.endAt !== null) return { ...t, durationMs, endAt: now + left, alerted: left > 0 ? false : t.alerted }
  return { ...t, durationMs, pausedRemainingMs: left }
}

/** Riporta il timer all'inizio, fermo. */
export function reset(t: TimerState): TimerState {
  if (t.kind === 'cronometro') return { ...t, startedAt: null, accumulatedMs: 0 }
  return { ...t, endAt: null, pausedRemainingMs: t.durationMs, alerted: false }
}
