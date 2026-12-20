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

/** Raccoglie più programmi (es. "Inverno 2026"). Dal 2026-12-20. */
export interface Group {
  id: string
  nome: string
  /** posizione tra i gruppi */
  ordine: number
}

export interface Program {
  id: string
  nome: string
  creatoIl: number
  /** gruppo di appartenenza; assente = "Senza gruppo" */
  groupId?: string
  /** posizione dentro il gruppo (o dentro "Senza gruppo") */
  ordine: number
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

/** Una serie di un esercizio di forza, con i valori effettivi. */
export interface SerieSessione {
  /** 1, 2, 3… */
  numero: number
  ripetizioniTarget?: number
  ripetizioniEffettive?: number
  pesoKg?: number
  completata: boolean
}

/** Valori del programma all'avvio della sessione (assente per gli esercizi aggiunti in sessione). */
export interface ValoriProgramma {
  serie?: number
  ripetizioni?: number
  pesoKg?: number
  recuperoSec?: number
  durataMin?: number
  distanzaKm?: number
}

/** Copia dei dati del programma del giorno, con i valori effettivi. */
export interface SessionExercise {
  /** identificativo stabile dentro la sessione */
  id: string
  templateId?: string
  exerciseId: string
  nome: string
  tipo: TipoEsercizio
  /** serie dell'esercizio di forza; vuoto per il cardio */
  serie: SerieSessione[]
  recuperoSec?: number
  durataMinTarget?: number
  durataEffettivaMin?: number
  distanzaKm?: number
  note?: string
  completato: boolean
  completatoIl?: number
  programma?: ValoriProgramma
}

export interface Session {
  id: string
  programId: string
  dayId: string
  programNome: string
  dayNome: string
  /** nome del gruppo all'avvio; assente nelle sessioni precedenti al 2026-12-20 o senza gruppo */
  groupNome?: string
  /** inizio, epoch ms */
  data: number
  finitaIl?: number
  stato: StatoSessione
  esercizi: SessionExercise[]
  /** esercizi del programma tolti durante la sessione */
  rimossi?: { templateId: string; exerciseId: string; nome: string; esercizio?: SessionExercise }[]
}

export interface Settings {
  recuperoDefaultSec: number
  /** passo dei pulsanti − / + del peso */
  passoPesoKg: number
  suono: boolean
  vibrazione: boolean
}

export const DEFAULT_SETTINGS: Settings = {
  recuperoDefaultSec: 90,
  passoPesoKg: 2.5,
  suono: true,
  vibrazione: true,
}

export interface KeyValue {
  key: string
  value: unknown
}
