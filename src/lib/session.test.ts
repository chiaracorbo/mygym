import { describe, expect, it } from 'vitest'
import type { Day, Exercise, ExerciseTemplate, Program, Session } from '../db/types'
import { buildSession, finishSession, patchExercise, progress, setCompleted, suggestDay, weightChanged } from './session'

const program: Program = { id: 'p1', nome: 'Programma prova', creatoIl: 0 }
const day: Day = { id: 'd1', programId: 'p1', nome: 'Giornata A', ordine: 0 }
const exercises = new Map<string, Exercise>([
  ['panca', { id: 'panca', nome: 'Panca', gruppoMuscolare: 'Petto', tipo: 'forza', tutorial: { preparazione: [], passi: [], erroriComuni: [], immagini: [] } }],
  ['tapis', { id: 'tapis', nome: 'Tapis roulant', gruppoMuscolare: 'Cardio', tipo: 'cardio', tutorial: { preparazione: [], passi: [], erroriComuni: [], immagini: [] } }],
])
const templates = (): ExerciseTemplate[] => [
  { id: 't2', dayId: 'd1', exerciseId: 'tapis', durataMin: 20, distanzaKm: 3, ordine: 1 },
  { id: 't1', dayId: 'd1', exerciseId: 'panca', serie: 3, ripetizioni: 10, pesoKg: 20, recuperoSec: 120, ordine: 0 },
]

describe('sessione', () => {
  it('copia i dati del programma in ordine', () => {
    const s = buildSession('s1', program, day, templates(), exercises, 1000)
    expect(s).toMatchObject({ programNome: 'Programma prova', dayNome: 'Giornata A', stato: 'in_corso', data: 1000 })
    expect(s.esercizi.map((e) => e.nome)).toEqual(['Panca', 'Tapis roulant'])
    expect(s.esercizi[0]).toMatchObject({ serie: 3, ripetizioni: 10, pesoKgTarget: 20, pesoKgEffettivo: 20, completato: false })
    expect(s.esercizi[1]).toMatchObject({ tipo: 'cardio', durataMinTarget: 20, distanzaKm: 3 })
  })

  it('le modifiche successive al programma non alterano la sessione', () => {
    const ts = templates()
    const s = buildSession('s1', program, day, ts, exercises, 0)
    ts[1].pesoKg = 99
    program.nome = 'Rinominato'
    expect(s.esercizi[0].pesoKgTarget).toBe(20)
    expect(s.programNome).toBe('Programma prova')
    program.nome = 'Programma prova'
  })

  it('fatto è reversibile e aggiorna l\'avanzamento', () => {
    let s = buildSession('s1', program, day, templates(), exercises, 0)
    s = setCompleted(s, 0, true, 5)
    expect(progress(s)).toEqual({ fatti: 1, totale: 2 })
    expect(s.esercizi[0].completatoIl).toBe(5)
    s = setCompleted(s, 0, false, 6)
    expect(progress(s)).toEqual({ fatti: 0, totale: 2 })
    expect(s.esercizi[0].completatoIl).toBeUndefined()
  })

  it('il peso effettivo resta separato dal target', () => {
    let s = buildSession('s1', program, day, templates(), exercises, 0)
    s = patchExercise(s, 0, { pesoKgEffettivo: 22.5 })
    expect(s.esercizi[0]).toMatchObject({ pesoKgTarget: 20, pesoKgEffettivo: 22.5 })
    expect(weightChanged(s.esercizi[0])).toBe(true)
    expect(weightChanged(s.esercizi[1])).toBe(false)
  })

  it('finishSession produce una copia indipendente per lo storico', () => {
    const s = setCompleted(buildSession('s1', program, day, templates(), exercises, 0), 0, true, 1)
    const done: Session = finishSession(s, 3_600_000)
    expect(done).toMatchObject({ stato: 'completata', finitaIl: 3_600_000, id: 's1' })
    s.esercizi[0].nome = 'cambiato'
    expect(done.esercizi[0].nome).toBe('Panca')
    expect(done.esercizi[0].completato).toBe(true)
  })

  it('suggerisce la giornata successiva all\'ultima fatta', () => {
    const days: Day[] = [day, { id: 'd2', programId: 'p1', nome: 'B', ordine: 1 }]
    expect(suggestDay(days, [], 'p1')?.id).toBe('d1')
    const hist = [{ ...finishSession(buildSession('s', program, day, [], exercises, 10), 20) }]
    expect(suggestDay(days, hist, 'p1')?.id).toBe('d2')
  })
})
