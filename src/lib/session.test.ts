import { describe, expect, it } from 'vitest'
import type { Day, Exercise, ExerciseTemplate, Program, Session } from '../db/types'
import {
  buildSession, finishSession, maxWeight, progress, setCompleted, setSetCompleted, setSetReps, setSetWeight, suggestDay, weightChanged,
} from './session'

const program: Program = { id: 'p1', nome: 'Programma prova', creatoIl: 0 }
const day: Day = { id: 'd1', programId: 'p1', nome: 'Giornata A', ordine: 0 }
const tut = { preparazione: [], passi: [], erroriComuni: [], immagini: [] }
const exercises = new Map<string, Exercise>([
  ['panca', { id: 'panca', nome: 'Panca', gruppoMuscolare: 'Petto', tipo: 'forza', tutorial: tut }],
  ['tapis', { id: 'tapis', nome: 'Tapis roulant', gruppoMuscolare: 'Cardio', tipo: 'cardio', tutorial: tut }],
])
const templates = (): ExerciseTemplate[] => [
  { id: 't2', dayId: 'd1', exerciseId: 'tapis', durataMin: 20, distanzaKm: 3, ordine: 1 },
  { id: 't1', dayId: 'd1', exerciseId: 'panca', serie: 3, ripetizioni: 10, pesoKg: 20, recuperoSec: 120, ordine: 0 },
]
const fresh = () => buildSession('s1', program, day, templates(), exercises, 1000)

describe('sessione', () => {
  it('copia i dati del programma in ordine, con una voce per serie', () => {
    const s = fresh()
    expect(s).toMatchObject({ programNome: 'Programma prova', dayNome: 'Giornata A', stato: 'in_corso', data: 1000 })
    expect(s.esercizi.map((e) => e.nome)).toEqual(['Panca', 'Tapis roulant'])
    expect(s.esercizi[0].serie).toEqual([1, 2, 3].map((n) => ({ numero: n, ripetizioniTarget: 10, ripetizioniEffettive: 10, pesoKg: 20, completata: false })))
    expect(s.esercizi[0].programma).toMatchObject({ serie: 3, ripetizioni: 10, pesoKg: 20, recuperoSec: 120 })
    expect(s.esercizi[1]).toMatchObject({ tipo: 'cardio', durataMinTarget: 20, distanzaKm: 3, serie: [] })
    expect(new Set(s.esercizi.map((e) => e.id)).size).toBe(2)
  })

  it('le modifiche successive al programma non alterano la sessione', () => {
    const ts = templates()
    const s = buildSession('s1', program, day, ts, exercises, 0)
    ts[1].pesoKg = 99
    expect(s.esercizi[0].serie[0].pesoKg).toBe(20)
    expect(s.esercizi[0].programma?.pesoKg).toBe(20)
  })

  it('spuntare tutte le serie rende l\'esercizio fatto, togliere una spunta lo riapre', () => {
    let s = fresh()
    s = setSetCompleted(s, 0, 0, true, 1)
    s = setSetCompleted(s, 0, 1, true, 2)
    expect(s.esercizi[0].completato).toBe(false)
    s = setSetCompleted(s, 0, 2, true, 3)
    expect(s.esercizi[0]).toMatchObject({ completato: true, completatoIl: 3 })
    s = setSetCompleted(s, 0, 1, false, 4)
    expect(s.esercizi[0]).toMatchObject({ completato: false, completatoIl: undefined })
  })

  it('"Fatto" completa tutte le serie rimaste in un colpo ed è reversibile', () => {
    let s = setSetCompleted(fresh(), 0, 0, true, 1)
    s = setCompleted(s, 0, true, 5)
    expect(s.esercizi[0].serie.every((x) => x.completata)).toBe(true)
    expect(progress(s)).toEqual({ fatti: 1, totale: 2 })
    s = setCompleted(s, 0, false, 6)
    expect(s.esercizi[0].serie.some((x) => x.completata)).toBe(false)
    expect(progress(s)).toEqual({ fatti: 0, totale: 2 })
  })

  it('il peso cambiato su una serie passa alle successive non fatte con lo stesso peso', () => {
    let s = setSetCompleted(fresh(), 0, 2, true, 1) // serie 3 già fatta
    s = setSetWeight(s, 0, 0, 22.5)
    expect(s.esercizi[0].serie.map((x) => x.pesoKg)).toEqual([22.5, 22.5, 20])
    s = setSetWeight(s, 0, 1, 25)
    expect(s.esercizi[0].serie.map((x) => x.pesoKg)).toEqual([22.5, 25, 20])
    // una serie già personalizzata non viene sovrascritta
    s = setSetCompleted(s, 0, 2, false, 2)
    s = setSetWeight(s, 0, 2, 30)
    s = setSetWeight(s, 0, 0, 24)
    expect(s.esercizi[0].serie.map((x) => x.pesoKg)).toEqual([24, 25, 30])
  })

  it('ripetizioni effettive separate dal target', () => {
    const s = setSetReps(fresh(), 0, 2, 8)
    expect(s.esercizi[0].serie[2]).toMatchObject({ ripetizioniTarget: 10, ripetizioniEffettive: 8 })
    expect(s.esercizi[0].serie[1].ripetizioniEffettive).toBe(10)
  })

  it('peso massimo: tra le serie fatte, altrimenti tra tutte', () => {
    let s = setSetWeight(fresh(), 0, 2, 30)
    expect(maxWeight(s.esercizi[0])).toBe(30)
    s = setSetCompleted(s, 0, 0, true, 1)
    expect(maxWeight(s.esercizi[0])).toBe(20)
    expect(weightChanged(s.esercizi[0])).toBe(false)
    s = setSetWeight(s, 0, 0, 25)
    expect(weightChanged(s.esercizi[0])).toBe(true)
  })

  it('finishSession produce una copia indipendente per lo storico, con i pesi di ogni serie', () => {
    const s = setSetWeight(setCompleted(fresh(), 0, true, 1), 0, 1, 22.5)
    const done: Session = finishSession(s, 3_600_000)
    expect(done).toMatchObject({ stato: 'completata', finitaIl: 3_600_000, id: 's1' })
    s.esercizi[0].serie[0].pesoKg = 999
    expect(done.esercizi[0].serie.map((x) => x.pesoKg)).toEqual([20, 22.5, 20])
  })

  it('suggerisce la giornata successiva all\'ultima fatta', () => {
    const days: Day[] = [day, { id: 'd2', programId: 'p1', nome: 'B', ordine: 1 }]
    expect(suggestDay(days, [], 'p1')?.id).toBe('d1')
    const hist = [finishSession(buildSession('s', program, day, [], exercises, 10), 20)]
    expect(suggestDay(days, hist, 'p1')?.id).toBe('d2')
  })
})
