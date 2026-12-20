import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from './db'
import { createGroup, deleteGroup, duplicateGroup, moveProgram } from './groups'
import { createProgram, duplicateProgram } from './programs'

const inGroup = async (groupId: string | undefined) =>
  (await db.programs.toArray()).filter((p) => p.groupId === groupId).sort((a, b) => a.ordine - b.ordine).map((p) => p.nome)

beforeEach(async () => {
  await Promise.all([db.groups.clear(), db.programs.clear(), db.days.clear(), db.templates.clear()])
})

describe('operazioni sui gruppi (dati fittizi)', () => {
  it('duplica il gruppo subito dopo l\'originale, con copie indipendenti dei programmi', async () => {
    const g1 = await createGroup('Inverno 2026')
    const g2 = await createGroup('Estate')
    const ppl = await createProgram('Push Pull Leg', 3, g1)
    await createProgram('Full body', 1, g1)
    await db.templates.add({ id: 't', dayId: (await db.days.where('programId').equals(ppl).first())!.id, exerciseId: 'panca', serie: 3, ordine: 0 })

    const copy = (await duplicateGroup(g1))!
    expect((await db.groups.orderBy('ordine').toArray()).map((g) => g.nome)).toEqual(['Inverno 2026', 'Inverno 2026 (copia)', 'Estate'])
    expect(await inGroup(copy)).toEqual(['Push Pull Leg', 'Full body'])
    expect(await db.days.count()).toBe(8)
    expect(await db.templates.count()).toBe(2)
    expect(await inGroup(g1)).toEqual(['Push Pull Leg', 'Full body'])
    expect(await inGroup(g2)).toEqual([])
  })

  it('eliminare un gruppo sposta i programmi in fondo a "Senza gruppo" senza eliminarli', async () => {
    await createProgram('Vecchio')
    const g = await createGroup('Inverno')
    await createProgram('A', 1, g)
    await createProgram('B', 1, g)
    await deleteGroup(g)
    expect(await db.groups.count()).toBe(0)
    expect(await inGroup(undefined)).toEqual(['Vecchio', 'A', 'B'])
    expect(await db.days.count()).toBe(3)
  })

  it('spostare e duplicare un programma lo mette in fondo al gruppo', async () => {
    const g = await createGroup('Inverno')
    const a = await createProgram('A')
    await createProgram('B', 1, g)
    await moveProgram(a, g)
    expect(await inGroup(g)).toEqual(['B', 'A'])
    await duplicateProgram(a)
    expect(await inGroup(g)).toEqual(['B', 'A', 'A (copia)'])
    await moveProgram(a, undefined)
    expect(await inGroup(undefined)).toEqual(['A'])
  })
})
