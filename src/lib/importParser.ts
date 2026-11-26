// Parser dell'import rapido. Logica pura, senza dipendenze dal browser.
//
// Formati accettati, una riga per esercizio:
//   Panca piana manubri, 3x10, 24kg
//   Tapis roulant, 20min, 3km
//   Lat machine; 4×8; 40 kg; 120s; presa larga
// Separatori: virgola, punto e virgola o tabulazione (CSV/TSV).
// Una riga "Giornata A:" o "# Giornata A" apre una nuova giornata.

export type TipoRiga = 'forza' | 'cardio'

export interface ParsedRow {
  /** numero di riga nel testo originale (da 1) */
  riga: number
  testo: string
  giornata: string
  nome: string
  tipo: TipoRiga
  serie?: number
  ripetizioni?: number
  pesoKg?: number
  recuperoSec?: number
  durataMin?: number
  distanzaKm?: number
  note?: string
  /** false se la riga non è stata riconosciuta del tutto */
  ok: boolean
  /** motivi per cui la riga va controllata */
  problemi: string[]
}

export interface ParseResult {
  righe: ParsedRow[]
  giornate: string[]
}

const NUM = '(\\d+(?:[.,]\\d+)?)'
const RE = {
  serieRip: /^(\d+)\s*[x×*]\s*(\d+)$/i,
  peso: new RegExp(`^${NUM}\\s*kg$`, 'i'),
  durata: new RegExp(`^${NUM}\\s*(?:min|minuti|m|')$`, 'i'),
  distanza: new RegExp(`^${NUM}\\s*km$`, 'i'),
  recupero: /^(\d+)\s*(?:s|sec|secondi|")$/i,
  giornataHash: /^#+\s*(.+)$/,
  giornataColon: /^([^,;\t]+):\s*$/,
}

const num = (s: string) => Number(s.replace(',', '.'))
const DEFAULT_DAY = 'Giornata A'
const HEADER_NAMES = new Set(['esercizio', 'nome', 'nome esercizio'])

/**
 * Divide una riga nei campi. Con ";" o tabulazioni la virgola resta libera per i
 * decimali; con sole virgole, "37,5 kg" viene ricomposto in un unico campo.
 */
export function splitFields(line: string): string[] {
  const clean = (a: string[]) => a.map((f) => f.trim()).filter(Boolean)
  if (/[;\t]/.test(line)) return clean(line.split(/[;\t]/))
  const parts = line.split(',')
  const out: string[] = []
  for (const p of parts) {
    const prev = out[out.length - 1]
    if (prev !== undefined && /^\s*\d+$/.test(prev) && /^\d+\s*(kg|km|min|m|')\s*$/i.test(p)) {
      out[out.length - 1] = `${prev.trim()},${p.trim()}`
    } else out.push(p)
  }
  return clean(out)
}

export function parseImport(text: string): ParseResult {
  const righe: ParsedRow[] = []
  const giornate: string[] = []
  let giornata = DEFAULT_DAY

  text.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim()
    if (!line) return

    const day = line.match(RE.giornataHash) ?? line.match(RE.giornataColon)
    if (day) {
      giornata = day[1].trim()
      if (!giornate.includes(giornata)) giornate.push(giornata)
      return
    }

    const fields = splitFields(line)
    const [nome = '', ...rest] = fields
    if (HEADER_NAMES.has(nome.toLowerCase())) return // intestazione CSV

    if (!giornate.includes(giornata)) giornate.push(giornata)
    const row: ParsedRow = { riga: i + 1, testo: raw, giornata, nome, tipo: 'forza', ok: true, problemi: [] }
    const extra: string[] = []

    for (const f of rest) {
      let m: RegExpMatchArray | null
      if ((m = f.match(RE.serieRip))) {
        row.serie = Number(m[1])
        row.ripetizioni = Number(m[2])
      } else if ((m = f.match(RE.peso))) row.pesoKg = num(m[1])
      else if ((m = f.match(RE.distanza))) row.distanzaKm = num(m[1])
      else if ((m = f.match(RE.recupero))) row.recuperoSec = Number(m[1])
      else if ((m = f.match(RE.durata))) row.durataMin = num(m[1])
      else extra.push(f)
    }

    if (row.durataMin !== undefined || (row.distanzaKm !== undefined && row.serie === undefined)) row.tipo = 'cardio'

    if (!nome || /^\d/.test(nome)) row.problemi.push('Nome esercizio mancante')
    if (row.tipo === 'forza' && row.serie === undefined) row.problemi.push('Serie × ripetizioni non trovate (es. 3x10)')
    if (row.tipo === 'cardio' && row.durataMin === undefined) row.problemi.push('Durata non trovata (es. 20min)')
    if (extra.length) {
      // Testo libero: lo teniamo come nota, ma lo segnaliamo se sembra un valore scritto male.
      const sospetti = extra.filter((e) => /\d/.test(e))
      if (sospetti.length) row.problemi.push(`Valori non riconosciuti: ${sospetti.join(', ')}`)
      row.note = extra.join(', ')
    }
    row.ok = row.problemi.length === 0
    righe.push(row)
  })

  return { righe, giornate }
}
