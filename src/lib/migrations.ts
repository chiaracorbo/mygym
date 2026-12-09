// Migrazioni dei dati delle sessioni. Logica pura, usata sia dall'aggiornamento
// dello schema Dexie sia dall'importazione di backup vecchi.
import type { Session, SessionExercise, SerieSessione } from '../db/types'

/** Forma di un esercizio di sessione nello schema v1 (peso unico, numero di serie). */
export interface SessionExerciseV1 {
  templateId?: string
  exerciseId: string
  nome: string
  tipo: 'forza' | 'cardio'
  serie?: number
  ripetizioni?: number
  pesoKgTarget?: number
  pesoKgEffettivo?: number
  recuperoSec?: number
  durataMinTarget?: number
  durataEffettivaMin?: number
  distanzaKm?: number
  note?: string
  completato: boolean
  completatoIl?: number
}

type AnyExercise = SessionExerciseV1 | SessionExercise

function isV2(e: AnyExercise): e is SessionExercise {
  return Array.isArray((e as SessionExercise).serie)
}

/**
 * v1 → v2: il vecchio peso unico va su tutte le serie, le ripetizioni diventano
 * target ed effettive, "fatto" diventa la spunta di ogni serie. Senza numero di
 * serie si crea una serie sola, per non perdere il peso. Già v2: invariato.
 */
export function migrateExercise(e: AnyExercise, fallbackId: string): SessionExercise {
  if (isV2(e)) return { ...e, id: e.id ?? fallbackId }
  const { serie, ripetizioni, pesoKgTarget, pesoKgEffettivo, ...rest } = e
  const sets: SerieSessione[] = []
  if (e.tipo === 'forza') {
    const n = serie && serie > 0 ? Math.round(serie) : 1
    for (let i = 1; i <= n; i++) {
      sets.push({ numero: i, ripetizioniTarget: ripetizioni, ripetizioniEffettive: ripetizioni, pesoKg: pesoKgEffettivo, completata: e.completato })
    }
  }
  return {
    ...rest,
    id: fallbackId,
    serie: sets,
    programma:
      e.templateId === undefined
        ? undefined
        : { serie, ripetizioni, pesoKg: pesoKgTarget, recuperoSec: e.recuperoSec, durataMin: e.durataMinTarget, distanzaKm: e.distanzaKm },
  }
}

export function migrateSession(s: Omit<Session, 'esercizi'> & { esercizi: AnyExercise[] }): Session {
  return { ...s, esercizi: s.esercizi.map((e, i) => migrateExercise(e, `${s.id}-${i}`)) }
}
