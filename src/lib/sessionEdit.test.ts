import { describe, expect, it } from 'vitest'
import type { Day, Exercise, ExerciseTemplate, Program } from '../db/types'
import { buildSession, setSetCompleted, setSetReps, setSetWeight } from './session'
import {
  addExercises, addSet, canRemoveLastSet, commonReps, diffWithProgram, planApply, removeExercise, removeLastSet, reorderExercises,
} from './sessionEdit'
import { patchExercise } from './session'

const tut = { preparazione: [], passi: [], erroriComuni: [], immagini: [] }
const ex = (id: string, tipo: 'forza' | 'cardio' = 'forza'): Exercise => ({ id, nome: id, gruppoMuscolare: 'X', tipo, tutorial: tut })
const exercises = new Map(['panca', 'lat', 'squat', 'tapis'].map((id) => [id, ex(id, id === 'tapis' ? 'cardio' : 'forza')]))
const program: Program = { id: 'p', nome: 'P', creatoIl: 0, ordine: 0 }
const day: Day = { id: 'd', programId: 'p', nome: 'A', ordine: 0 }
const templates = (): ExerciseTemplate[] => [
  { id: 'tA', dayId: 'd', exerciseId: 'panca', serie: 3, ripetizioni: 10, pesoKg: 20, ordine: 0 },
  { id: 'tB', dayId: 'd', exerciseId: 'lat', serie: 3, ripetizioni: 12, pesoKg: 30, recuperoSec: 60, ordine: 1 },
  { id: 'tC', dayId: 'd', exerciseId: 'squat', serie: 4, ripetizioni: 8, pesoKg: 40, ordine: 2 },
]
const fresh = () => buildSession('s', program, day, templates(), exercises, 0)
let n = 0
const makeId = () => `new${++n}`

describe('modifiche a un esercizio in sessione', () => {
  it('+ Serie copia l\'ultima, − Serie toglie l\'ultima se non è fatta', () => {
    let s = setSetWeight(fresh(), 0, 2, 25)
    s = addSet(s, 0, 1)
    expect(s.esercizi[0].serie.map((x) => [x.numero, x.pesoKg, x.completata])).toEqual([[1, 20, false], [2, 20, false], [3, 25, false], [4, 25, false]])
    s = removeLastSet(s, 0, 2)
    expect(s.esercizi[0].serie).toHaveLength(3)
  })

  it('− Serie non toglie una serie spuntata né l\'unica rimasta', () => {
    let s = setSetCompleted(fresh(), 0, 2, true, 1)
    expect(canRemoveLastSet(s.esercizi[0])).toBe(false)
    expect(removeLastSet(s, 0, 2).esercizi[0].serie).toHaveLength(3)
    s = removeLastSet(removeLastSet(fresh(), 0, 1), 0, 1)
    expect(removeLastSet(s, 0, 1).esercizi[0].serie).toHaveLength(1)
  })

  it('togliere l\'ultima serie non fatta quando le altre lo sono rende l\'esercizio fatto; aggiungerne una lo riapre', () => {
    let s = setSetCompleted(setSetCompleted(fresh(), 0, 0, true, 1), 0, 1, true, 1)
    s = removeLastSet(s, 0, 5)
    expect(s.esercizi[0]).toMatchObject({ completato: true, completatoIl: 5 })
    s = addSet(s, 0, 6)
    expect(s.esercizi[0].completato).toBe(false)
  })
})

describe('modifiche all\'elenco', () => {
  it('aggiunge in fondo, toglie ricordando i rimossi del programma, riordina', () => {
    let s = addExercises(fresh(), [ex('curl'), ex('tapis', 'cardio')], makeId)
    expect(s.esercizi.map((e) => e.nome)).toEqual(['panca', 'lat', 'squat', 'curl', 'tapis'])
    expect(s.esercizi[3].templateId).toBeUndefined()
    expect(s.esercizi[3].programma).toBeUndefined()
    expect(s.esercizi[3].serie).toHaveLength(3)
    expect(s.esercizi[4]).toMatchObject({ durataMinTarget: 20, serie: [] })
    const latId = s.esercizi[1].id
    s = removeExercise(s, latId)
    expect(s.rimossi).toMatchObject([{ templateId: 'tB', exerciseId: 'lat', nome: 'lat' }])
    s = removeExercise(s, s.esercizi[2].id) // curl, aggiunto: non va nei rimossi
    expect(s.rimossi).toHaveLength(1)
    s = reorderExercises(s, [s.esercizi[1].id, s.esercizi[0].id, s.esercizi[2].id])
    expect(s.esercizi.map((e) => e.nome)).toEqual(['squat', 'panca', 'tapis'])
  })
})

describe('togliere e rimettere lo stesso esercizio', () => {
  it('lo ripristina com\'era, senza voci di aggiunta o rimozione', () => {
    let s = setSetWeight(fresh(), 1, 0, 33)
    const lat = s.esercizi[1]
    s = removeExercise(s, lat.id)
    s = addExercises(s, [ex('lat')], makeId)
    expect(s.esercizi[2]).toEqual(lat)
    expect(s.rimossi).toEqual([])
    expect(diffWithProgram(s, templates()).map((m) => m.tipo).sort()).toEqual(['ordine', 'valori'])
  })
})

describe('confronto con il programma e applicazione', () => {
  it('nessuna modifica → nessuna voce', () => {
    expect(diffWithProgram(fresh(), templates())).toEqual([])
  })

  it('le ripetizioni più frequenti (a parità la più alta)', () => {
    let s = setSetReps(fresh(), 0, 2, 8)
    expect(commonReps(s.esercizi[0])).toBe(10)
    s = setSetReps(s, 0, 1, 8)
    expect(commonReps(s.esercizi[0])).toBe(8)
    s = setSetReps(s, 0, 0, 12)
    s = setSetReps(s, 0, 1, 9)
    expect(commonReps(s.esercizi[0])).toBe(12)
  })

  it('valori: peso più alto, serie, ripetizioni e recupero', () => {
    let s = setSetWeight(fresh(), 0, 2, 22.5)
    s = addSet(s, 0, 0)
    s = patchExercise(s, 1, { recuperoSec: 90 })
    const d = diffWithProgram(s, templates())
    expect(d).toHaveLength(2)
    expect(d[0]).toMatchObject({ tipo: 'valori', templateId: 'tA', patch: { serie: 4, pesoKg: 22.5 }, cambi: ['serie 3 → 4', 'peso 20 kg → 22,5 kg'] })
    expect(d[1]).toMatchObject({ tipo: 'valori', templateId: 'tB', patch: { recuperoSec: 90 }, cambi: ['recupero 60 s → 90 s'] })
  })

  it('aggiunti, rimossi e ordine', () => {
    let s = fresh()
    s = removeExercise(s, s.esercizi[1].id) // tolgo lat
    s = addExercises(s, [ex('curl')], makeId)
    s = reorderExercises(s, [s.esercizi[1].id, s.esercizi[0].id, s.esercizi[2].id]) // squat, panca, curl
    const d = diffWithProgram(s, templates())
    expect(d.map((m) => m.tipo).sort()).toEqual(['aggiunto', 'ordine', 'rimosso'])
  })

  it('applica solo le voci scelte, senza riordinare se l\'ordine non è scelto', () => {
    let s = fresh()
    s = removeExercise(s, s.esercizi[1].id)
    s = addExercises(s, [ex('curl')], () => 'sx')
    s = reorderExercises(s, [s.esercizi[1].id, s.esercizi[0].id, s.esercizi[2].id])
    s = setSetWeight(s, 0, 0, 50) // squat
    const d = diffWithProgram(s, templates())
    const pick = (t: string) => d.filter((m) => m.tipo === t)

    // solo l'aggiunta: in fondo, nessuna cancellazione, ordine invariato
    const p1 = planApply(s, templates(), pick('aggiunto'), () => 'tNEW')
    expect(p1).toMatchObject({ updates: [], deletes: [], order: ['tA', 'tB', 'tC', 'tNEW'] })
    expect(p1.adds[0]).toMatchObject({ id: 'tNEW', dayId: 'd', exerciseId: 'curl', serie: 3, ripetizioni: 10, ordine: 3 })

    // tutto: valori, rimozione, aggiunta e ordine della sessione
    const p2 = planApply(s, templates(), d, () => 'tNEW')
    expect(p2.updates).toEqual([{ id: 'tC', patch: { pesoKg: 50 } }])
    expect(p2.deletes).toEqual(['tB'])
    expect(p2.order).toEqual(['tC', 'tA', 'tNEW'])
  })

  it('ordine scelto ma esercizio rimosso non applicato: resta nel programma al suo posto', () => {
    let s = fresh()
    s = removeExercise(s, s.esercizi[1].id) // lat fuori dalla sessione
    s = reorderExercises(s, [s.esercizi[1].id, s.esercizi[0].id]) // squat, panca
    const d = diffWithProgram(s, templates()).filter((m) => m.tipo === 'ordine')
    expect(planApply(s, templates(), d, makeId).order).toEqual(['tC', 'tB', 'tA'])
  })

  it('nota diversa dalla giornata: voce propria, applicata solo se scelta (anche per il cardio)', () => {
    let s = patchExercise(fresh(), 0, { note: '  gomiti stretti ' })
    s = patchExercise(s, 1, { note: 'uguale' })
    const tpl = templates().map((t) => (t.id === 'tB' ? { ...t, note: 'uguale' } : t))
    const d = diffWithProgram(s, tpl)
    expect(d).toEqual([{ key: `nota-${s.esercizi[0].id}`, tipo: 'nota', exId: s.esercizi[0].id, templateId: 'tA', nome: 'panca', note: 'gomiti stretti' }])
    expect(planApply(s, tpl, d, makeId).updates).toEqual([{ id: 'tA', patch: { note: 'gomiti stretti' } }])
    expect(planApply(s, tpl, [], makeId).updates).toEqual([])
    // cancellare la nota in sessione propone di toglierla dalla giornata
    const tolta = patchExercise(s, 1, { note: '' })
    expect(diffWithProgram(tolta, tpl).find((m) => m.tipo === 'nota' && m.templateId === 'tB')).toMatchObject({ note: undefined })
  })
})
