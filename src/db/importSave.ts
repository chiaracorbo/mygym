import { newId } from '../lib/id'
import { normalizeName } from '../lib/format'
import type { ParsedRow } from '../lib/importParser'
import { db, daysOf, templatesOf } from './db'
import { endOfGroup, findOrCreateExercise } from './programs'

/**
 * Salva le righe dell'import. Se programId è dato, aggiunge le giornate a quel
 * programma (riusando quelle con lo stesso nome), altrimenti crea un programma nuovo.
 */
export async function saveImport(rows: ParsedRow[], opts: { programId?: string; nuovoNome?: string }): Promise<string> {
  let programId = opts.programId
  if (!programId) {
    programId = newId()
    await db.programs.add({ id: programId, nome: opts.nuovoNome?.trim() || 'Programma importato', creatoIl: Date.now(), ordine: await endOfGroup(undefined) })
  }
  const days = await daysOf(programId)
  const dayIdByName = new Map(days.map((d) => [normalizeName(d.nome), d.id]))
  let ordineGiornata = days.length

  for (const r of rows) {
    const key = normalizeName(r.giornata)
    let dayId = dayIdByName.get(key)
    if (!dayId) {
      dayId = newId()
      await db.days.add({ id: dayId, programId, nome: r.giornata, ordine: ordineGiornata++ })
      dayIdByName.set(key, dayId)
    }
    const ex = await findOrCreateExercise(r.nome, r.tipo)
    const ordine = (await templatesOf(dayId)).length
    await db.templates.add({
      id: newId(),
      dayId,
      exerciseId: ex.id,
      ...(r.tipo === 'forza'
        ? { serie: r.serie, ripetizioni: r.ripetizioni, pesoKg: r.pesoKg }
        : { durataMin: r.durataMin, distanzaKm: r.distanzaKm }),
      recuperoSec: r.recuperoSec,
      note: r.note,
      ordine,
    })
  }
  return programId
}
