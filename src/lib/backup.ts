// Esportazione/importazione JSON di tutti i dati. Logica pura (nessun accesso a IndexedDB).
import { migrateSession } from './migrations'
import { migratePrograms } from './groups'
import type { Day, Exercise, ExerciseTemplate, Group, KeyValue, Program, Session } from '../db/types'

export const BACKUP_APP = 'mygym'
/**
 * 2: sessioni con peso per serie (dal 2026-12-09).
 * 3: gruppi di programmi e ordine dei programmi (dal 2026-12-20).
 * I backup dei formati precedenti vengono convertiti all'importazione.
 */
export const BACKUP_FORMATO = 3

export interface ImageRecord {
  id: string
  width: number
  height: number
  mime: string
  /** contenuto in base64 */
  base64: string
}

export interface BackupData {
  exercises: Exercise[]
  groups: Group[]
  programs: Program[]
  days: Day[]
  templates: ExerciseTemplate[]
  sessions: Session[]
  kv: KeyValue[]
  images: ImageRecord[]
}

export interface BackupFile {
  app: typeof BACKUP_APP
  formato: number
  esportatoIl: string
  dati: BackupData
}

/** Chiavi di stato temporaneo che non ha senso trasferire su un altro telefono. */
const KV_ESCLUSE = new Set(['timer'])

export function buildBackup(data: BackupData, now: Date): BackupFile {
  return {
    app: BACKUP_APP,
    formato: BACKUP_FORMATO,
    esportatoIl: now.toISOString(),
    dati: { ...data, kv: data.kv.filter((k) => !KV_ESCLUSE.has(k.key)) },
  }
}

export function backupFileName(now: Date): string {
  const d = now.toISOString().slice(0, 10)
  return `mygym-backup-${d}.json`
}

const TABELLE = ['exercises', 'groups', 'programs', 'days', 'templates', 'sessions', 'kv', 'images'] as const

/** Legge e valida un file di backup. Lancia un Error con un messaggio in italiano. */
export function parseBackup(text: string): BackupData {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error('Il file non è un JSON valido.')
  }
  const f = raw as Partial<BackupFile>
  if (!f || typeof f !== 'object' || f.app !== BACKUP_APP) throw new Error('Questo file non è un backup di MyGym.')
  if (typeof f.formato !== 'number' || f.formato > BACKUP_FORMATO) {
    throw new Error('Il backup viene da una versione più recente dell\'app. Aggiorna l\'app e riprova.')
  }
  const d = f.dati as Partial<BackupData> | undefined
  if (!d || typeof d !== 'object') throw new Error('Il backup non contiene dati.')
  for (const t of TABELLE) {
    const v = d[t]
    if (v !== undefined && !Array.isArray(v)) throw new Error(`Sezione «${t}» non valida.`)
    for (const row of (v ?? []) as { id?: unknown; key?: unknown }[]) {
      const ok = t === 'kv' ? typeof row?.key === 'string' : typeof row?.id === 'string'
      if (!ok) throw new Error(`Sezione «${t}»: c'è un elemento senza identificativo.`)
    }
  }
  return {
    exercises: d.exercises ?? [],
    groups: d.groups ?? [],
    // formato 1-2: niente gruppi; i programmi ricevono un ordine e restano "Senza gruppo"
    programs: migratePrograms(d.programs ?? []),
    days: d.days ?? [],
    templates: d.templates ?? [],
    // formato 1: peso unico per esercizio → una voce per serie
    sessions: (d.sessions ?? []).map((x) => migrateSession(x)),
    kv: (d.kv ?? []).filter((k) => !KV_ESCLUSE.has(k.key)),
    images: d.images ?? [],
  }
}

export function bytesToBase64(bytes: Uint8Array): string {
  let bin = ''
  const CHUNK = 0x8000
  for (let i = 0; i < bytes.length; i += CHUNK) bin += String.fromCharCode(...bytes.subarray(i, i + CHUNK))
  return btoa(bin)
}

export function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}
