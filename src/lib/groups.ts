// Gruppi di programmi: logica pura (ordinamento, raggruppamento, migrazione).
import type { Group, Program } from '../db/types'

export const SENZA_GRUPPO = 'Senza gruppo'

export interface GruppoConProgrammi {
  /** null = "Senza gruppo" (non è un record: non si rinomina né si elimina) */
  group: Group | null
  programs: Program[]
}

const byOrdine = <T extends { ordine: number }>(a: T, b: T) => a.ordine - b.ordine

/**
 * Gruppi in ordine, ciascuno con i suoi programmi in ordine; "Senza gruppo"
 * in fondo e solo se contiene programmi. Un programma il cui gruppo non esiste
 * più finisce in "Senza gruppo", così non sparisce mai.
 */
export function groupPrograms(groups: Group[], programs: Program[], { vuoti = true } = {}): GruppoConProgrammi[] {
  const ids = new Set(groups.map((g) => g.id))
  const out: GruppoConProgrammi[] = [...groups].sort(byOrdine).map((group) => ({
    group,
    programs: programs.filter((p) => p.groupId === group.id).sort(byOrdine),
  }))
  const senza = programs.filter((p) => !p.groupId || !ids.has(p.groupId)).sort(byOrdine)
  if (senza.length) out.push({ group: null, programs: senza })
  return vuoti ? out : out.filter((x) => x.programs.length > 0)
}

/** Posizione in fondo al gruppo indicato. */
export function nextOrdine(programs: Program[], groupId: string | undefined): number {
  const inGroup = programs.filter((p) => (p.groupId ?? undefined) === (groupId ?? undefined))
  return inGroup.length ? Math.max(...inGroup.map((p) => p.ordine ?? 0)) + 1 : 0
}

/**
 * Migrazione v2 → v3: i programmi senza `ordine` lo ricevono in base alla
 * data di creazione e restano senza gruppo. Idempotente.
 */
export function migratePrograms<T extends Omit<Program, 'ordine'> & { ordine?: number }>(programs: T[]): Program[] {
  const sorted = [...programs].sort((a, b) => a.creatoIl - b.creatoIl)
  let next = Math.max(-1, ...programs.filter((p) => typeof p.ordine === 'number').map((p) => p.ordine!)) + 1
  const ordine = new Map(sorted.map((p) => [p.id, typeof p.ordine === 'number' ? p.ordine : next++]))
  return programs.map((p) => ({ ...p, ordine: ordine.get(p.id)! }))
}

/** Nome di un gruppo per le copie: "Inverno 2026 (copia)". */
export const copyName = (nome: string) => `${nome} (copia)`

/** Chiave di un gruppo nell'indirizzo della pagina: il suo id, o "senza" per "Senza gruppo". */
export const SENZA_KEY = 'senza'
export const groupKeyOf = (groupId: string | null | undefined) => groupId || SENZA_KEY
