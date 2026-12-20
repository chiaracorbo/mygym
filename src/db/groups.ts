import { newId } from '../lib/id'
import { copyName } from '../lib/groups'
import { db } from './db'
import { copyProgram, endOfGroup } from './programs'

export async function createGroup(nome: string): Promise<string> {
  const id = newId()
  await db.transaction('rw', db.groups, async () => {
    const last = await db.groups.orderBy('ordine').last()
    await db.groups.add({ id, nome: nome.trim() || 'Nuovo gruppo', ordine: last ? last.ordine + 1 : 0 })
  })
  return id
}

export async function renameGroup(id: string, nome: string) {
  if (nome.trim()) await db.groups.update(id, { nome: nome.trim() })
}

/** Copia il gruppo subito dopo l'originale, con una copia di ogni programma (giornate ed esercizi compresi). */
export async function duplicateGroup(id: string): Promise<string | undefined> {
  return db.transaction('rw', [db.groups, db.programs, db.days, db.templates], async () => {
    const src = await db.groups.get(id)
    if (!src) return undefined
    const groups = await db.groups.orderBy('ordine').toArray()
    const newGroupId = newId()
    const ordered = groups.flatMap((g) => (g.id === id ? [g.id, newGroupId] : [g.id]))
    await db.groups.add({ id: newGroupId, nome: copyName(src.nome), ordine: 0 })
    for (let i = 0; i < ordered.length; i++) await db.groups.update(ordered[i], { ordine: i })
    const programs = (await db.programs.where('groupId').equals(id).toArray()).sort((a, b) => a.ordine - b.ordine)
    for (let i = 0; i < programs.length; i++) await copyProgram(programs[i], { nome: programs[i].nome, groupId: newGroupId, ordine: i })
    return newGroupId
  })
}

/** Elimina il gruppo ma non i programmi: finiscono in fondo a "Senza gruppo", nel loro ordine. */
export async function deleteGroup(id: string) {
  await db.transaction('rw', db.groups, db.programs, async () => {
    const programs = (await db.programs.where('groupId').equals(id).toArray()).sort((a, b) => a.ordine - b.ordine)
    let next = await endOfGroup(undefined)
    for (const p of programs) await db.programs.update(p.id, { groupId: undefined, ordine: next++ })
    await db.groups.delete(id)
  })
}

/** Sposta un programma in un altro gruppo (o in "Senza gruppo"), in fondo. */
export async function moveProgram(programId: string, groupId: string | undefined) {
  await db.transaction('rw', db.programs, async () => {
    const p = await db.programs.get(programId)
    if (!p || (p.groupId ?? undefined) === groupId) return
    await db.programs.update(programId, { groupId, ordine: await endOfGroup(groupId) })
  })
}
