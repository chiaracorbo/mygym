import Dexie, { type Table } from 'dexie'
import { LIBRARY } from './library'
import { migrateSession } from '../lib/migrations'
import { migratePrograms } from '../lib/groups'
import { DEFAULT_SETTINGS, type Day, type Exercise, type ExerciseTemplate, type Group, type KeyValue, type Program, type Session, type Settings, type StoredImage } from './types'

export class GymDB extends Dexie {
  exercises!: Table<Exercise, string>
  images!: Table<StoredImage, string>
  groups!: Table<Group, string>
  programs!: Table<Program, string>
  days!: Table<Day, string>
  templates!: Table<ExerciseTemplate, string>
  sessions!: Table<Session, string>
  kv!: Table<KeyValue, string>

  constructor(name = 'mygym') {
    super(name)
    this.version(1).stores({
      exercises: 'id, nome, gruppoMuscolare, tipo',
      images: 'id',
      programs: 'id, creatoIl',
      days: 'id, programId, ordine',
      templates: 'id, dayId, exerciseId, ordine',
      sessions: 'id, stato, data',
      kv: 'key',
    })
    // v2: ogni esercizio di forza della sessione ha le sue serie (peso e ripetizioni per serie).
    this.version(2)
      .stores({})
      .upgrade((tx) =>
        tx
          .table('sessions')
          .toCollection()
          .modify((s, ref) => {
            ref.value = migrateSession(s)
          }),
      )
    // v3 (2026-12-20): gruppi di programmi. I programmi esistenti restano senza gruppo
    // e ricevono un ordine in base alla data di creazione.
    this.version(3)
      .stores({ groups: 'id, ordine', programs: 'id, creatoIl, groupId, ordine' })
      .upgrade(async (tx) => {
        const t = tx.table('programs')
        const migrated = migratePrograms(await t.toArray())
        await t.bulkPut(migrated)
      })
    this.on('populate', (tx) => {
      tx.table('exercises').bulkAdd(LIBRARY)
    })
  }
}

export const db = new GymDB()

// ── Chiavi del key-value store
export const KV = {
  settings: 'settings',
  timer: 'timer',
  avvisoTimerVisto: 'avvisoTimerVisto',
  ultimoProgramma: 'ultimoProgramma',
} as const

export async function getKv<T>(key: string): Promise<T | undefined> {
  return (await db.kv.get(key))?.value as T | undefined
}

export async function setKv(key: string, value: unknown) {
  await db.kv.put({ key, value })
}

export function withDefaults(s: Partial<Settings> | undefined): Settings {
  return { ...DEFAULT_SETTINGS, ...(s ?? {}) }
}

export async function getSettings(): Promise<Settings> {
  return withDefaults(await getKv<Partial<Settings>>(KV.settings))
}

export async function updateSettings(patch: Partial<Settings>) {
  const cur = await getSettings()
  await setKv(KV.settings, { ...cur, ...patch })
}

/** Gruppi in ordine. */
export async function allGroups() {
  return db.groups.orderBy('ordine').toArray()
}

/** Giornate di un programma, ordinate. */
export async function daysOf(programId: string) {
  return (await db.days.where('programId').equals(programId).toArray()).sort((a, b) => a.ordine - b.ordine)
}

/** Esercizi di una giornata, ordinati. */
export async function templatesOf(dayId: string) {
  return (await db.templates.where('dayId').equals(dayId).toArray()).sort((a, b) => a.ordine - b.ordine)
}

/** Sessione in corso, oppure null (mai undefined, che per useLiveQuery significa "sto caricando"). */
export async function activeSession() {
  return (await db.sessions.where('stato').equals('in_corso').first()) ?? null
}
