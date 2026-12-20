import { describe, expect, it } from 'vitest'
import type { Group, Program } from '../db/types'
import { groupPrograms, migratePrograms, nextOrdine } from './groups'

const g = (id: string, ordine: number): Group => ({ id, nome: id, ordine })
const p = (id: string, ordine: number, groupId?: string): Program => ({ id, nome: id, creatoIl: 0, ordine, groupId })

describe('gruppi di programmi', () => {
  it('gruppi in ordine, programmi in ordine, "Senza gruppo" in fondo', () => {
    const out = groupPrograms([g('B', 1), g('A', 0)], [p('x', 1, 'A'), p('y', 0, 'A'), p('z', 0), p('w', 0, 'B')])
    expect(out.map((x) => [x.group?.id ?? null, x.programs.map((q) => q.id)])).toEqual([
      ['A', ['y', 'x']],
      ['B', ['w']],
      [null, ['z']],
    ])
  })

  it('"Senza gruppo" compare solo se ha programmi; i gruppi vuoti si possono nascondere', () => {
    expect(groupPrograms([g('A', 0)], []).map((x) => x.group?.id)).toEqual(['A'])
    expect(groupPrograms([g('A', 0)], [], { vuoti: false })).toEqual([])
  })

  it('un programma con un gruppo che non esiste più non sparisce', () => {
    expect(groupPrograms([], [p('x', 0, 'cancellato')])).toEqual([{ group: null, programs: [p('x', 0, 'cancellato')] }])
  })

  it('posizione in fondo al gruppo', () => {
    const ps = [p('a', 0, 'G'), p('b', 4, 'G'), p('c', 2)]
    expect(nextOrdine(ps, 'G')).toBe(5)
    expect(nextOrdine(ps, undefined)).toBe(3)
    expect(nextOrdine(ps, 'vuoto')).toBe(0)
  })

  it('migrazione: ordine per data di creazione, senza gruppo, idempotente', () => {
    const old = [
      { id: 'b', nome: 'b', creatoIl: 20 },
      { id: 'a', nome: 'a', creatoIl: 10 },
      { id: 'c', nome: 'c', creatoIl: 30 },
    ]
    const once = migratePrograms(old)
    expect(once.map((x) => [x.id, x.ordine, x.groupId])).toEqual([['b', 1, undefined], ['a', 0, undefined], ['c', 2, undefined]])
    expect(migratePrograms(once)).toEqual(once)
  })
})
