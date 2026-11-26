import { newId } from '../lib/id'
import { buildSession, finishSession } from '../lib/session'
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
  const s = buildSession(newId(), program, day, templates, exercises, Date.now())
  await db.sessions.add(s)
  await setKv(KV.ultimoProgramma, programId)
  return s
}

/** Salvataggio immediato a ogni modifica. */
export async function saveSession(s: Session) {
  await db.sessions.put(s)
}

export async function endSession(s: Session): Promise<Session> {
  const done = finishSession(s, Date.now())
  await db.sessions.put(done)
  return done
}

export async function discardSession(id: string) {
  await db.sessions.delete(id)
}

/** "Aggiorna il programma con questo peso": l'unico modo in cui la sessione modifica il programma. */
export async function applyWeightToProgram(templateId: string, pesoKg: number | undefined) {
  await db.templates.update(templateId, { pesoKg })
}
