// Modello dati (vedi docs/brief.md, sezione "Modello dati").

export type TipoEsercizio = 'forza' | 'cardio'

export interface Tutorial {
  preparazione: string[]
  /** Passi dell'esecuzione */
  passi: string[]
  erroriComuni: string[]
  /** id delle immagini nella tabella `images` */
  immagini: string[]
}

export interface Exercise {
  id: string
  nome: string
  gruppoMuscolare: string
  tipo: TipoEsercizio
  tutorial: Tutorial
  /** true per gli esercizi della libreria iniziale */
  predefinito?: boolean
}

export interface StoredImage {
  id: string
  blob: Blob
  width: number
  height: number
}

export interface Program {
  id: string
  nome: string
  creatoIl: number
}

export interface Day {
  id: string
  programId: string
  nome: string
  ordine: number
}

export interface ExerciseTemplate {
  id: string
  dayId: string
  exerciseId: string
  serie?: number
  ripetizioni?: number
  pesoKg?: number
  recuperoSec?: number
  durataMin?: number
  distanzaKm?: number
  note?: string
  ordine: number
}

export type StatoSessione = 'in_corso' | 'completata'

/** Copia dei dati del programma del giorno, con i valori effettivi. */
export interface SessionExercise {
  templateId?: string
  exerciseId: string
  nome: string
  tipo: TipoEsercizio
  serie?: number
  ripetizioni?: number
  pesoKgTarget?: number
  pesoKgEffettivo?: number
  recuperoSec?: number
  durataMinTarget?: number
  durataEffettivaMin?: number
  distanzaKm?: number
  note?: string
  completato: boolean
  completatoIl?: number
}

export interface Session {
  id: string
  programId: string
  dayId: string
  programNome: string
  dayNome: string
  /** inizio, epoch ms */
  data: number
  finitaIl?: number
  stato: StatoSessione
  esercizi: SessionExercise[]
}

export interface Settings {
  recuperoDefaultSec: number
  avvioAutomaticoRecupero: boolean
  suono: boolean
  vibrazione: boolean
}

export const DEFAULT_SETTINGS: Settings = {
  recuperoDefaultSec: 90,
  avvioAutomaticoRecupero: true,
  suono: true,
  vibrazione: true,
}

export interface KeyValue {
  key: string
  value: unknown
}
