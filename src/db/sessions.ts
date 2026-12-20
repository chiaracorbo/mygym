import { newId } from '../lib/id'
import { buildSession, finishSession } from '../lib/session'
import { planApply, type Modifica } from '../lib/sessionEdit'
import { activeSession, db, KV, setKv, templatesOf } from './db'
import type { Session } from './types'

export async function startSession(programId: string, dayId: string): Promise<Session> {
  const existing = await activeSession()
  if (existing) return existing
  const program = await db.programs.get(programId)
  const day = await db.days.get(dayId)
  if (!program || !day) throw new Error('Programma o giornata non trovati')
  const templates = await templatesOf(dayId)
  const exercises = new Map((await db.exercises.toArray()).map((e) => [e.id, e]))
  const group = program.groupId ? await db.groups.get(program.groupId) : undefined
  const s = buildSession(newId(), program, day, templates, exercises, Date.now(), group?.nome)
  await db.sessions.add(s)
  await setKv(KV.ultimoProgramma, programId)
  return s
}

/** Salvataggio immediato a ogni modifica. */
export async function saveSession(s: Session) {
  await db.sessions.put(s)
}

/**
 * Chiude la sessione e la mette nello storico. Le modifiche scelte nel
 * riepilogo ("Applica anche al programma") vengono scritte nel programma
 * nella stessa transazione; le altre restano solo nella sessione.
 */
export async function endSession(s: Session, applica: Modifica[] = []): Promise<Session> {
  const done = finishSession(s, Date.now())
  await db.transaction('rw', db.sessions, db.templates, db.days, async () => {
    await db.sessions.put(done)
    if (!applica.length || !(await db.days.get(s.dayId))) return
    const plan = planApply(s, await templatesOf(s.dayId), applica, newId)
    for (const u of plan.updates) await db.templates.update(u.id, u.patch)
    await db.templates.bulkDelete(plan.deletes)
    await db.templates.bulkAdd(plan.adds)
    for (let i = 0; i < plan.order.length; i++) await db.templates.update(plan.order[i], { ordine: i })
  })
  return done
}

export async function discardSession(id: string) {
  await db.sessions.delete(id)
}
