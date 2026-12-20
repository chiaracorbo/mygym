// Modifiche alla sessione in corso e confronto con il programma. Logica pura.
import type { Exercise, ExerciseTemplate, Session, SessionExercise } from '../db/types'
import { fmtNum } from './format'
import { makeSets, mapExercise, maxWeight, withDone } from './session'

// ── Modifiche a un esercizio

/** Aggiunge una serie copiando l'ultima (peso e ripetizioni), non spuntata. */
export function addSet(s: Session, index: number, now: number): Session {
  return mapExercise(s, index, (e) => {
    const last = e.serie[e.serie.length - 1]
    const nuova = last
      ? { ...last, numero: last.numero + 1, completata: false }
      : makeSets(1, e.programma?.ripetizioni, e.programma?.pesoKg)[0]
    return withDone({ ...e, serie: [...e.serie, nuova] }, false, now)
  })
}

/** Toglie l'ultima serie, se ne resta almeno una e se non è spuntata. */
export function removeLastSet(s: Session, index: number, now: number): Session {
  return mapExercise(s, index, (e) => {
    const last = e.serie[e.serie.length - 1]
    if (e.serie.length <= 1 || last.completata) return e
    const serie = e.serie.slice(0, -1)
    return withDone({ ...e, serie }, serie.every((x) => x.completata), now)
  })
}

export function canRemoveLastSet(e: SessionExercise) {
  return e.serie.length > 1 && !e.serie[e.serie.length - 1].completata
}

// ── Modifiche all'elenco

/**
 * Aggiunge esercizi dalla libreria in fondo alla sessione, con valori iniziali
 * 3×10 o 20 min. Se un esercizio era stato tolto oggi, torna com'era.
 */
export function addExercises(s: Session, exs: Exercise[], makeId: () => string): Session {
  let rimossi = [...(s.rimossi ?? [])]
  const nuovi: SessionExercise[] = exs.map((ex) => {
    const r = rimossi.find((x) => x.exerciseId === ex.id && x.esercizio)
    if (r) {
      rimossi = rimossi.filter((x) => x !== r)
      return r.esercizio!
    }
    return {
      id: makeId(),
      exerciseId: ex.id,
      nome: ex.nome,
      tipo: ex.tipo,
      serie: ex.tipo === 'forza' ? makeSets(3, 10, undefined) : [],
      durataMinTarget: ex.tipo === 'cardio' ? 20 : undefined,
      completato: false,
    }
  })
  return { ...s, esercizi: [...s.esercizi, ...nuovi], rimossi: s.rimossi ? rimossi : undefined }
}

/** Toglie un esercizio; se veniva dal programma lo ricorda, per poterlo togliere anche dal programma. */
export function removeExercise(s: Session, exId: string): Session {
  const e = s.esercizi.find((x) => x.id === exId)
  if (!e) return s
  return {
    ...s,
    esercizi: s.esercizi.filter((x) => x.id !== exId),
    rimossi: e.templateId
      ? [...(s.rimossi ?? []), { templateId: e.templateId, exerciseId: e.exerciseId, nome: e.nome, esercizio: e }]
      : s.rimossi,
  }
}

export function reorderExercises(s: Session, ids: string[]): Session {
  const byId = new Map(s.esercizi.map((e) => [e.id, e]))
  return { ...s, esercizi: ids.map((id) => byId.get(id)!).filter(Boolean) }
}

// ── Confronto con il programma

/** Ripetizioni più frequenti tra le serie (a parità, la più alta). */
export function commonReps(e: SessionExercise): number | undefined {
  const count = new Map<number, number>()
  for (const x of e.serie) if (x.ripetizioniEffettive !== undefined) count.set(x.ripetizioniEffettive, (count.get(x.ripetizioniEffettive) ?? 0) + 1)
  let best: number | undefined
  for (const [r, c] of count) if (best === undefined || c > count.get(best)! || (c === count.get(best)! && r > best)) best = r
  return best
}

/** Valori da scrivere nel programma per un esercizio della sessione. */
export function templateValues(e: SessionExercise): Partial<ExerciseTemplate> {
  if (e.tipo === 'cardio') return { durataMin: e.durataMinTarget, distanzaKm: e.distanzaKm, recuperoSec: e.recuperoSec }
  return { serie: e.serie.length, ripetizioni: commonReps(e), pesoKg: maxWeight(e), recuperoSec: e.recuperoSec }
}

export type Modifica =
  | { key: string; tipo: 'valori'; exId: string; templateId: string; nome: string; patch: Partial<ExerciseTemplate>; cambi: string[] }
  | { key: string; tipo: 'aggiunto'; exId: string; nome: string }
  | { key: string; tipo: 'rimosso'; templateId: string; nome: string }
  | { key: 'ordine'; tipo: 'ordine' }
  | { key: string; tipo: 'nota'; exId: string; templateId: string; nome: string; note?: string }

/** Nota normalizzata: spazi tolti, vuota = nessuna nota. */
export const cleanNote = (n: string | undefined) => n?.trim() || undefined

const same = (a: number | undefined, b: number | undefined) => (a ?? 0) === (b ?? 0)
const show = (v: number | undefined, unit = '') => (v === undefined ? '—' : `${fmtNum(v)}${unit}`)

/**
 * Differenze tra la sessione e il programma attuale della giornata.
 * `templates` sono gli esercizi della giornata così come sono ora nel programma.
 */
export function diffWithProgram(s: Session, templates: ExerciseTemplate[]): Modifica[] {
  const byId = new Map(templates.map((t) => [t.id, t]))
  const out: Modifica[] = []

  for (const e of s.esercizi) {
    const t = e.templateId ? byId.get(e.templateId) : undefined
    if (!t) {
      out.push({ key: `agg-${e.id}`, tipo: 'aggiunto', exId: e.id, nome: e.nome })
      continue
    }
    if (cleanNote(e.note) !== cleanNote(t.note)) {
      out.push({ key: `nota-${e.id}`, tipo: 'nota', exId: e.id, templateId: t.id, nome: e.nome, note: cleanNote(e.note) })
    }
    if (e.tipo !== 'forza') continue
    const v = templateValues(e)
    const patch: Partial<ExerciseTemplate> = {}
    const cambi: string[] = []
    if (!same(v.serie, t.serie)) { patch.serie = v.serie; cambi.push(`serie ${show(t.serie)} → ${show(v.serie)}`) }
    if (!same(v.ripetizioni, t.ripetizioni)) { patch.ripetizioni = v.ripetizioni; cambi.push(`ripetizioni ${show(t.ripetizioni)} → ${show(v.ripetizioni)}`) }
    if (!same(v.pesoKg, t.pesoKg)) { patch.pesoKg = v.pesoKg; cambi.push(`peso ${show(t.pesoKg, ' kg')} → ${show(v.pesoKg, ' kg')}`) }
    if (v.recuperoSec !== t.recuperoSec) {
      patch.recuperoSec = v.recuperoSec
      cambi.push(`recupero ${t.recuperoSec === undefined ? 'predefinito' : `${t.recuperoSec} s`} → ${v.recuperoSec === undefined ? 'predefinito' : `${v.recuperoSec} s`}`)
    }
    if (cambi.length) out.push({ key: `val-${e.id}`, tipo: 'valori', exId: e.id, templateId: t.id, nome: e.nome, patch, cambi })
  }

  for (const r of s.rimossi ?? []) {
    if (byId.has(r.templateId) && !s.esercizi.some((e) => e.templateId === r.templateId)) {
      out.push({ key: `rim-${r.templateId}`, tipo: 'rimosso', templateId: r.templateId, nome: r.nome })
    }
  }

  const seq = s.esercizi.map((e) => e.templateId).filter((id): id is string => !!id && byId.has(id))
  const inSeq = new Set(seq)
  const prog = [...templates].sort((a, b) => a.ordine - b.ordine).map((t) => t.id).filter((id) => inSeq.has(id))
  if (seq.join() !== prog.join()) out.push({ key: 'ordine', tipo: 'ordine' })

  return out
}

export interface ApplyPlan {
  updates: { id: string; patch: Partial<ExerciseTemplate> }[]
  deletes: string[]
  adds: ExerciseTemplate[]
  /** ordine finale di tutti gli esercizi della giornata */
  order: string[]
}

/** Traduce le modifiche scelte in operazioni sul programma. */
export function planApply(s: Session, templates: ExerciseTemplate[], chosen: Modifica[], makeId: () => string): ApplyPlan {
  const keys = new Set(chosen.map((m) => m.key))
  const sel = chosen
  const updates = sel.flatMap((m) =>
    m.tipo === 'valori' ? [{ id: m.templateId, patch: m.patch }] : m.tipo === 'nota' ? [{ id: m.templateId, patch: { note: m.note } }] : [],
  )
  const deletes = sel.flatMap((m) => (m.tipo === 'rimosso' ? [m.templateId] : []))
  const addedFor = new Map<string, ExerciseTemplate>()
  for (const m of sel) {
    if (m.tipo !== 'aggiunto') continue
    const e = s.esercizi.find((x) => x.id === m.exId)
    if (!e) continue
    addedFor.set(e.id, { id: makeId(), dayId: s.dayId, exerciseId: e.exerciseId, ...templateValues(e), note: cleanNote(e.note), ordine: 0 })
  }

  const remaining = [...templates].sort((a, b) => a.ordine - b.ordine).filter((t) => !deletes.includes(t.id))
  let order: string[]
  if (keys.has('ordine')) {
    // ordine della sessione, poi gli esercizi del programma che non erano in sessione al loro posto
    const remIds = new Set(remaining.map((t) => t.id))
    order = s.esercizi.flatMap((e) => (e.templateId && remIds.has(e.templateId) ? [e.templateId] : addedFor.has(e.id) ? [addedFor.get(e.id)!.id] : []))
    remaining.forEach((t, i) => {
      if (!order.includes(t.id)) order.splice(Math.min(i, order.length), 0, t.id)
    })
  } else {
    order = [...remaining.map((t) => t.id), ...[...addedFor.values()].map((t) => t.id)]
  }
  const adds = [...addedFor.values()].map((t) => ({ ...t, ordine: order.indexOf(t.id) }))
  return { updates, deletes, adds, order }
}
