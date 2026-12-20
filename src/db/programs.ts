import { newId } from '../lib/id'
import { normalizeName } from '../lib/format'
import { copyName, nextOrdine } from '../lib/groups'
import { db, daysOf, templatesOf } from './db'
import type { Day, Exercise, ExerciseTemplate, Program, TipoEsercizio } from './types'

/** Posizione in fondo al gruppo (da chiamare dentro una transazione che include `programs`). */
export async function endOfGroup(groupId: string | undefined) {
  return nextOrdine(await db.programs.toArray(), groupId)
}

export async function createProgram(nome: string, numGiornate = 1, groupId?: string): Promise<string> {
  const id = newId()
  await db.transaction('rw', db.programs, db.days, async () => {
    await db.programs.add({ id, nome, creatoIl: Date.now(), groupId, ordine: await endOfGroup(groupId) })
    for (let i = 0; i < numGiornate; i++) {
      await db.days.add({ id: newId(), programId: id, nome: `Giornata ${String.fromCharCode(65 + i)}`, ordine: i })
    }
  })
  return id
}

export async function deleteProgram(programId: string) {
  await db.transaction('rw', db.programs, db.days, db.templates, async () => {
    const days = await db.days.where('programId').equals(programId).toArray()
    for (const d of days) await db.templates.where('dayId').equals(d.id).delete()
    await db.days.where('programId').equals(programId).delete()
    await db.programs.delete(programId)
  })
}

/**
 * Copia un programma con giornate ed esercizi (da chiamare dentro una
 * transazione su programs, days e templates).
 */
export async function copyProgram(src: Program, target: { nome: string; groupId?: string; ordine?: number }): Promise<string> {
  const id = newId()
  await db.programs.add({ id, nome: target.nome, creatoIl: Date.now(), groupId: target.groupId, ordine: target.ordine ?? (await endOfGroup(target.groupId)) })
  for (const d of await daysOf(src.id)) {
    const dayId = newId()
    await db.days.add({ ...d, id: dayId, programId: id })
    const ts = await templatesOf(d.id)
    await db.templates.bulkAdd(ts.map((t) => ({ ...t, id: newId(), dayId })))
  }
  return id
}

/** Duplica un programma nello stesso gruppo, in fondo. */
export async function duplicateProgram(programId: string): Promise<string | undefined> {
  return db.transaction('rw', db.programs, db.days, db.templates, async () => {
    const src = await db.programs.get(programId)
    if (!src) return undefined
    return copyProgram(src, { nome: copyName(src.nome), groupId: src.groupId })
  })
}

export async function addDay(programId: string, nome?: string): Promise<string> {
  const days = await daysOf(programId)
  const id = newId()
  await db.days.add({
    id,
    programId,
    nome: nome ?? `Giornata ${String.fromCharCode(65 + days.length)}`,
    ordine: days.length,
  })
  return id
}

export async function deleteDay(dayId: string) {
  await db.transaction('rw', db.days, db.templates, async () => {
    await db.templates.where('dayId').equals(dayId).delete()
    await db.days.delete(dayId)
  })
}

/** Salva un nuovo ordine (array di id) per giornate, esercizi, programmi di un gruppo o gruppi. */
export async function saveOrder(table: 'days' | 'templates' | 'programs' | 'groups', ids: string[]) {
  const t = { days: db.days, templates: db.templates, programs: db.programs, groups: db.groups }[table] as unknown as typeof db.days
  await db.transaction('rw', t, async () => {
    for (let i = 0; i < ids.length; i++) await t.update(ids[i], { ordine: i })
  })
}

export function defaultTemplate(ex: Exercise, dayId: string, ordine: number): ExerciseTemplate {
  return ex.tipo === 'cardio'
    ? { id: newId(), dayId, exerciseId: ex.id, durataMin: 20, ordine }
    : { id: newId(), dayId, exerciseId: ex.id, serie: 3, ripetizioni: 10, ordine }
}

export async function addExercisesToDay(dayId: string, exercises: Exercise[]) {
  const existing = await templatesOf(dayId)
  await db.templates.bulkAdd(exercises.map((ex, i) => defaultTemplate(ex, dayId, existing.length + i)))
}

/** Trova un esercizio in libreria per nome, oppure lo crea. */
export async function findOrCreateExercise(nome: string, tipo: TipoEsercizio): Promise<Exercise> {
  const key = normalizeName(nome)
  const all = await db.exercises.toArray()
  const found = all.find((e) => normalizeName(e.nome) === key)
  if (found) return found
  const ex: Exercise = {
    id: newId(),
    nome: nome.trim(),
    gruppoMuscolare: tipo === 'cardio' ? 'Cardio' : 'Altro',
    tipo,
    tutorial: { preparazione: [], passi: [], erroriComuni: [], immagini: [] },
  }
  await db.exercises.add(ex)
  return ex
}

/** Programma di esempio con dati inventati, utile per provare l'app. */
export async function createSampleProgram(): Promise<string> {
  const plan: Record<string, [string, number, number, number][]> = {
    'Giornata A · Spinta': [
      ['panca-piana-manubri', 3, 10, 10], ['panca-inclinata-manubri', 3, 10, 8], ['croci-cavi', 3, 12, 5],
      ['lento-avanti-manubri', 3, 10, 6], ['alzate-laterali', 3, 12, 4], ['push-down-cavi', 3, 12, 10],
      ['french-press', 3, 10, 8], ['plank', 3, 1, 0],
    ],
    'Giornata B · Tirata': [
      ['lat-machine', 3, 10, 30], ['rematore-manubrio', 3, 10, 10], ['pulley-basso', 3, 12, 25],
      ['face-pull', 3, 15, 10], ['curl-manubri', 3, 10, 6], ['curl-martello', 3, 10, 6],
      ['crunch', 3, 15, 0], ['stacco-rumeno', 3, 10, 20],
    ],
    'Giornata C · Gambe': [
      ['squat-bilanciere', 4, 8, 30], ['leg-press', 3, 12, 60], ['affondi-manubri', 3, 10, 6],
      ['leg-curl', 3, 12, 20], ['leg-extension', 3, 12, 20], ['hip-thrust', 3, 10, 30],
      ['calf-in-piedi', 3, 15, 20], ['cyclette', 0, 0, 0],
    ],
  }
  const programId = newId()
  await db.transaction('rw', db.programs, db.days, db.templates, async () => {
    await db.programs.add({ id: programId, nome: 'Esempio · Spinta Tirata Gambe', creatoIl: Date.now(), ordine: await endOfGroup(undefined) })
    let o = 0
    for (const [dayName, rows] of Object.entries(plan)) {
      const day: Day = { id: newId(), programId, nome: dayName, ordine: o++ }
      await db.days.add(day)
      await db.templates.bulkAdd(
        rows.map(([exerciseId, serie, ripetizioni, pesoKg], i) =>
          exerciseId === 'cyclette'
            ? { id: newId(), dayId: day.id, exerciseId, durataMin: 15, ordine: i }
            : { id: newId(), dayId: day.id, exerciseId, serie, ripetizioni, pesoKg: pesoKg || undefined, ordine: i },
        ),
      )
    }
  })
  return programId
}

export type { Program }
