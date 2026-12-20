import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { describe, expect, it } from 'vitest'
import { GymDB } from '../db/db'
import type { Session } from '../db/types'
import { migrateExercise, migrateSession, type SessionExerciseV1 } from './migrations'

// Dati fittizi nella forma dello schema v1.
const forzaV1 = (over: Partial<SessionExerciseV1> = {}): SessionExerciseV1 => ({
  templateId: 't1', exerciseId: 'panca', nome: 'Panca', tipo: 'forza',
  serie: 3, ripetizioni: 10, pesoKgTarget: 20, pesoKgEffettivo: 22.5, recuperoSec: 120, note: 'lenta',
  completato: true, completatoIl: 50, ...over,
})
const cardioV1: SessionExerciseV1 = {
  templateId: 't2', exerciseId: 'tapis', nome: 'Tapis roulant', tipo: 'cardio',
  durataMinTarget: 20, durataEffettivaMin: 18, distanzaKm: 3, completato: false,
}
const sessionV1 = (id: string, stato: 'in_corso' | 'completata') => ({
  id, programId: 'p1', dayId: 'd1', programNome: 'Prova', dayNome: 'A', data: 10, stato,
  ...(stato === 'completata' ? { finitaIl: 99 } : {}),
  esercizi: [forzaV1(), forzaV1({ templateId: 't3', completato: false, completatoIl: undefined, pesoKgEffettivo: 40 }), cardioV1],
})

describe('migrazione sessioni v1 → v2 (funzione pura)', () => {
  it('copia il vecchio peso unico su tutte le serie', () => {
    const e = migrateExercise(forzaV1(), 'x')
    expect(e.serie).toEqual([1, 2, 3].map((n) => ({ numero: n, ripetizioniTarget: 10, ripetizioniEffettive: 10, pesoKg: 22.5, completata: true })))
    expect(e).toMatchObject({ id: 'x', completato: true, completatoIl: 50, recuperoSec: 120, note: 'lenta' })
    expect(e.programma).toEqual({ serie: 3, ripetizioni: 10, pesoKg: 20, recuperoSec: 120, durataMin: undefined, distanzaKm: undefined })
    expect(e).not.toHaveProperty('pesoKgEffettivo')
    expect(e).not.toHaveProperty('pesoKgTarget')
    expect(e).not.toHaveProperty('ripetizioni')
  })

  it('esercizio non fatto → serie non spuntate', () => {
    expect(migrateExercise(forzaV1({ completato: false }), 'x').serie.every((s) => !s.completata)).toBe(true)
  })

  it('senza numero di serie crea una serie sola, senza perdere il peso', () => {
    const e = migrateExercise(forzaV1({ serie: undefined }), 'x')
    expect(e.serie).toHaveLength(1)
    expect(e.serie[0].pesoKg).toBe(22.5)
  })

  it('il cardio resta com\'era, senza serie', () => {
    const e = migrateExercise(cardioV1, 'x')
    expect(e.serie).toEqual([])
    expect(e).toMatchObject({ durataMinTarget: 20, durataEffettivaMin: 18, distanzaKm: 3, completato: false })
  })

  it('è idempotente: una sessione già v2 non cambia', () => {
    const once = migrateSession(sessionV1('s', 'completata'))
    expect(migrateSession(once)).toEqual(once)
  })
})

describe('migrazione dello schema Dexie v1 → v2', () => {
  it('converte sia la sessione in corso sia lo storico, e lascia stare il resto', async () => {
    const name = 'mygym-test-migrazione'
    // 1. database com'era in v1, con dati fittizi
    const old = new Dexie(name)
    old.version(1).stores({
      exercises: 'id, nome, gruppoMuscolare, tipo', images: 'id', programs: 'id, creatoIl',
      days: 'id, programId, ordine', templates: 'id, dayId, exerciseId, ordine', sessions: 'id, stato, data', kv: 'key',
    })
    await old.open()
    await old.table('sessions').bulkAdd([sessionV1('in-corso', 'in_corso'), sessionV1('storico', 'completata')])
    await old.table('programs').add({ id: 'p1', nome: 'Prova', creatoIl: 1 })
    old.close()

    // 2. riapertura con lo schema attuale: parte l'upgrade
    const db = new GymDB(name)
    await db.open()
    expect(db.verno).toBe(3)
    const sessions: Session[] = await db.sessions.orderBy('id').toArray()
    expect(sessions.map((s) => s.id)).toEqual(['in-corso', 'storico'])
    const [corso, storico] = sessions
    expect(corso.stato).toBe('in_corso')
    expect(storico).toMatchObject({ stato: 'completata', finitaIl: 99 })
    for (const s of sessions) {
      expect(s.esercizi[0].serie.map((x) => x.pesoKg)).toEqual([22.5, 22.5, 22.5])
      expect(s.esercizi[1].serie.map((x) => x.pesoKg)).toEqual([40, 40, 40])
      expect(s.esercizi[1].serie.every((x) => !x.completata)).toBe(true)
      expect(s.esercizi[2].serie).toEqual([])
      expect(new Set(s.esercizi.map((e) => e.id)).size).toBe(3)
    }
    // l'indice per stato funziona ancora (la sessione in corso si ritrova)
    expect((await db.sessions.where('stato').equals('in_corso').first())?.id).toBe('in-corso')
    expect(await db.programs.count()).toBe(1)
    db.close()
  })
})

describe('migrazione dello schema Dexie v2 → v3 (gruppi)', () => {
  it('conserva programmi, giornate, esercizi, sessione in corso e storico; i programmi finiscono in "Senza gruppo"', async () => {
    const name = 'mygym-test-migrazione-v3'
    // database com'era in v2 (Dexie salva la versione ×10), con dati fittizi
    const old = new Dexie(name)
    old.version(2).stores({
      exercises: 'id, nome, gruppoMuscolare, tipo', images: 'id', programs: 'id, creatoIl',
      days: 'id, programId, ordine', templates: 'id, dayId, exerciseId, ordine', sessions: 'id, stato, data', kv: 'key',
    })
    await old.open()
    await old.table('programs').bulkAdd([
      { id: 'pB', nome: 'Full body', creatoIl: 200 },
      { id: 'pA', nome: 'Push Pull Leg', creatoIl: 100 },
    ])
    await old.table('days').bulkAdd([
      { id: 'd1', programId: 'pA', nome: 'Push', ordine: 0 },
      { id: 'd2', programId: 'pA', nome: 'Pull', ordine: 1 },
      { id: 'd3', programId: 'pB', nome: 'Unica', ordine: 0 },
    ])
    await old.table('templates').bulkAdd([
      { id: 't1', dayId: 'd1', exerciseId: 'panca', serie: 3, ripetizioni: 10, pesoKg: 20, note: 'lenta', ordine: 0 },
      { id: 't2', dayId: 'd3', exerciseId: 'squat', serie: 4, ripetizioni: 8, ordine: 0 },
    ])
    const corso = migrateSession(sessionV1('in-corso', 'in_corso'))
    const storico = migrateSession(sessionV1('storico', 'completata'))
    await old.table('sessions').bulkAdd([corso, storico])
    await old.table('kv').put({ key: 'ultimoProgramma', value: 'pB' })
    old.close()

    const db = new GymDB(name)
    await db.open()
    expect(db.verno).toBe(3)
    const programs = await db.programs.orderBy('ordine').toArray()
    expect(programs.map((p) => [p.id, p.ordine, p.groupId])).toEqual([['pA', 0, undefined], ['pB', 1, undefined]])
    expect(await db.groups.count()).toBe(0)
    expect(await db.days.count()).toBe(3)
    expect(await db.templates.get('t1')).toMatchObject({ note: 'lenta', pesoKg: 20 })
    // le sessioni non cambiano: niente nome del gruppo inventato per il passato
    expect(await db.sessions.get('in-corso')).toEqual(corso)
    expect(await db.sessions.get('storico')).toEqual(storico)
    expect((await db.sessions.where('stato').equals('in_corso').first())?.id).toBe('in-corso')
    expect((await db.kv.get('ultimoProgramma'))?.value).toBe('pB')
    // il nuovo indice per gruppo funziona
    await db.groups.add({ id: 'g', nome: 'Inverno 2026', ordine: 0 })
    await db.programs.update('pB', { groupId: 'g' })
    expect((await db.programs.where('groupId').equals('g').toArray()).map((p) => p.id)).toEqual(['pB'])
    db.close()
  })
})
