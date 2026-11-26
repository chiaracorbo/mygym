// Logica pura della sessione: copia dei dati del programma e passaggio allo storico.
import type { Day, Exercise, ExerciseTemplate, Program, Session, SessionExercise } from '../db/types'

/**
 * Crea una sessione copiando i dati del programma del giorno. La copia è
 * indipendente: modifiche future al programma non toccano la sessione.
 */
export function buildSession(
  id: string,
  program: Program,
  day: Day,
  templates: ExerciseTemplate[],
  exercises: Map<string, Exercise>,
  now: number,
): Session {
  const esercizi: SessionExercise[] = [...templates]
    .sort((a, b) => a.ordine - b.ordine)
    .map((t) => {
      const ex = exercises.get(t.exerciseId)
      const tipo = ex?.tipo ?? (t.durataMin !== undefined ? 'cardio' : 'forza')
      return {
        templateId: t.id,
        exerciseId: t.exerciseId,
        nome: ex?.nome ?? 'Esercizio',
        tipo,
        serie: t.serie,
        ripetizioni: t.ripetizioni,
        pesoKgTarget: t.pesoKg,
        pesoKgEffettivo: t.pesoKg,
        recuperoSec: t.recuperoSec,
        durataMinTarget: t.durataMin,
        durataEffettivaMin: undefined,
        distanzaKm: t.distanzaKm,
        note: t.note,
        completato: false,
      }
    })
  return {
    id,
    programId: program.id,
    dayId: day.id,
    programNome: program.nome,
    dayNome: day.nome,
    data: now,
    stato: 'in_corso',
    esercizi: structuredClone(esercizi),
  }
}

export function setCompleted(s: Session, index: number, completato: boolean, now: number): Session {
  return {
    ...s,
    esercizi: s.esercizi.map((e, i) => (i === index ? { ...e, completato, completatoIl: completato ? now : undefined } : e)),
  }
}

export function patchExercise(s: Session, index: number, patch: Partial<SessionExercise>): Session {
  return { ...s, esercizi: s.esercizi.map((e, i) => (i === index ? { ...e, ...patch } : e)) }
}

export function progress(s: Session) {
  return { fatti: s.esercizi.filter((e) => e.completato).length, totale: s.esercizi.length }
}

/** Chiude la sessione per lo storico: copia profonda con stato "completata". */
export function finishSession(s: Session, now: number): Session {
  return { ...structuredClone(s), stato: 'completata', finitaIl: now }
}

/** Il peso effettivo differisce da quello del programma? */
export function weightChanged(e: SessionExercise): boolean {
  return e.tipo === 'forza' && e.templateId !== undefined && (e.pesoKgEffettivo ?? 0) !== (e.pesoKgTarget ?? 0)
}

/** Giornata suggerita: quella dopo l'ultima completata dello stesso programma. */
export function suggestDay(days: Day[], history: Session[], programId: string): Day | undefined {
  const sorted = [...days].sort((a, b) => a.ordine - b.ordine)
  if (sorted.length === 0) return undefined
  const last = history
    .filter((s) => s.programId === programId && s.stato === 'completata')
    .sort((a, b) => b.data - a.data)[0]
  if (!last) return sorted[0]
  const i = sorted.findIndex((d) => d.id === last.dayId)
  return i < 0 ? sorted[0] : sorted[(i + 1) % sorted.length]
}
