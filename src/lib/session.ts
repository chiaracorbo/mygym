// Logica pura della sessione: copia dei dati del programma, serie e passaggio allo storico.
import type { Day, Exercise, ExerciseTemplate, Program, SerieSessione, Session, SessionExercise } from '../db/types'

export function makeSets(n: number | undefined, ripetizioni: number | undefined, pesoKg: number | undefined): SerieSessione[] {
  const count = n && n > 0 ? Math.round(n) : 1
  return Array.from({ length: count }, (_, i) => ({
    numero: i + 1,
    ripetizioniTarget: ripetizioni,
    ripetizioniEffettive: ripetizioni,
    pesoKg,
    completata: false,
  }))
}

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
    .map((t, i) => {
      const ex = exercises.get(t.exerciseId)
      const tipo = ex?.tipo ?? (t.durataMin !== undefined ? 'cardio' : 'forza')
      return {
        id: `${id}-${i}`,
        templateId: t.id,
        exerciseId: t.exerciseId,
        nome: ex?.nome ?? 'Esercizio',
        tipo,
        serie: tipo === 'forza' ? makeSets(t.serie, t.ripetizioni, t.pesoKg) : [],
        recuperoSec: t.recuperoSec,
        durataMinTarget: t.durataMin,
        durataEffettivaMin: undefined,
        distanzaKm: t.distanzaKm,
        note: t.note,
        completato: false,
        programma: {
          serie: t.serie,
          ripetizioni: t.ripetizioni,
          pesoKg: t.pesoKg,
          recuperoSec: t.recuperoSec,
          durataMin: t.durataMin,
          distanzaKm: t.distanzaKm,
        },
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

function mapExercise(s: Session, index: number, fn: (e: SessionExercise) => SessionExercise): Session {
  return { ...s, esercizi: s.esercizi.map((e, i) => (i === index ? fn(e) : e)) }
}

function withDone(e: SessionExercise, completato: boolean, now: number): SessionExercise {
  if (e.completato === completato) return e
  return { ...e, completato, completatoIl: completato ? now : undefined }
}

/** "Fatto" sull'esercizio: completa (o annulla) tutte le serie in un colpo. */
export function setCompleted(s: Session, index: number, completato: boolean, now: number): Session {
  return mapExercise(s, index, (e) =>
    withDone({ ...e, serie: e.serie.map((x) => ({ ...x, completata: completato })) }, completato, now),
  )
}

/** Spunta di una serie; quando sono tutte spuntate l'esercizio è fatto. */
export function setSetCompleted(s: Session, index: number, setIndex: number, completata: boolean, now: number): Session {
  return mapExercise(s, index, (e) => {
    const serie = e.serie.map((x, k) => (k === setIndex ? { ...x, completata } : x))
    return withDone({ ...e, serie }, serie.length > 0 && serie.every((x) => x.completata), now)
  })
}

/**
 * Peso di una serie. Le serie successive non ancora fatte che avevano lo stesso
 * peso di questa lo seguono ("pre-compilato dalla serie precedente").
 */
export function setSetWeight(s: Session, index: number, setIndex: number, pesoKg: number | undefined): Session {
  return mapExercise(s, index, (e) => {
    const prev = e.serie[setIndex]?.pesoKg
    const serie = e.serie.map((x, k) => {
      if (k === setIndex) return { ...x, pesoKg }
      if (k > setIndex && !x.completata && x.pesoKg === prev) return { ...x, pesoKg }
      return x
    })
    return { ...e, serie }
  })
}

export function setSetReps(s: Session, index: number, setIndex: number, ripetizioniEffettive: number | undefined): Session {
  return mapExercise(s, index, (e) => ({
    ...e,
    serie: e.serie.map((x, k) => (k === setIndex ? { ...x, ripetizioniEffettive } : x)),
  }))
}

export function patchExercise(s: Session, index: number, patch: Partial<SessionExercise>): Session {
  return mapExercise(s, index, (e) => ({ ...e, ...patch }))
}

export function progress(s: Session) {
  return { fatti: s.esercizi.filter((e) => e.completato).length, totale: s.esercizi.length }
}

export function setsDone(e: SessionExercise) {
  return e.serie.filter((x) => x.completata).length
}

/** Peso più alto tra le serie fatte (o tra tutte, se nessuna è fatta). */
export function maxWeight(e: SessionExercise): number | undefined {
  const done = e.serie.filter((x) => x.completata)
  const ws = (done.length ? done : e.serie).map((x) => x.pesoKg).filter((w): w is number => w !== undefined)
  return ws.length ? Math.max(...ws) : undefined
}

/** Chiude la sessione per lo storico: copia profonda con stato "completata". */
export function finishSession(s: Session, now: number): Session {
  return { ...structuredClone(s), stato: 'completata', finitaIl: now }
}

/** Il peso usato differisce da quello del programma? */
export function weightChanged(e: SessionExercise): boolean {
  return e.tipo === 'forza' && e.templateId !== undefined && (maxWeight(e) ?? 0) !== (e.programma?.pesoKg ?? 0)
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
