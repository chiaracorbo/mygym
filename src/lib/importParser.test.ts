import { describe, expect, it } from 'vitest'
import { parseImport } from './importParser'

describe('parseImport', () => {
  it('riconosce una riga di forza', () => {
    const { righe } = parseImport('Panca piana manubri, 3x10, 24kg')
    expect(righe).toHaveLength(1)
    expect(righe[0]).toMatchObject({ nome: 'Panca piana manubri', tipo: 'forza', serie: 3, ripetizioni: 10, pesoKg: 24, ok: true })
  })

  it('riconosce una riga cardio', () => {
    const { righe } = parseImport('Tapis roulant, 20min, 3km')
    expect(righe[0]).toMatchObject({ nome: 'Tapis roulant', tipo: 'cardio', durataMin: 20, distanzaKm: 3, ok: true })
  })

  it('accetta ×, spazi, decimali con virgola, punto e virgola e recupero', () => {
    const { righe } = parseImport('Lat machine; 4 × 8; 37,5 kg; 120s')
    expect(righe[0]).toMatchObject({ serie: 4, ripetizioni: 8, pesoKg: 37.5, recuperoSec: 120, ok: true })
  })

  it('ricompone i decimali con virgola anche quando il separatore è la virgola', () => {
    const { righe } = parseImport('Panca, 3x10, 22,5kg\nCyclette, 30min, 12,5 km')
    expect(righe[0]).toMatchObject({ pesoKg: 22.5, ok: true })
    expect(righe[1]).toMatchObject({ distanzaKm: 12.5, ok: true })
  })

  it('accetta CSV con tabulazioni e salta l\'intestazione', () => {
    const { righe } = parseImport('Esercizio\tSerie\nSquat\t5x5\t60kg')
    expect(righe).toHaveLength(1)
    expect(righe[0]).toMatchObject({ nome: 'Squat', serie: 5, ripetizioni: 5, pesoKg: 60 })
  })

  it('divide in giornate con "Nome:" o "# Nome"', () => {
    const r = parseImport('Giornata A:\nPanca, 3x10\n# Gambe\nSquat, 4x8\nLeg press, 3x12')
    expect(r.giornate).toEqual(['Giornata A', 'Gambe'])
    expect(r.righe.map((x) => x.giornata)).toEqual(['Giornata A', 'Gambe', 'Gambe'])
  })

  it('segnala le righe non riconosciute senza scartarle', () => {
    const { righe } = parseImport('Panca piana\nCurl, 3 per 10, 12kg\nTapis, 3km')
    expect(righe).toHaveLength(3)
    expect(righe[0].ok).toBe(false)
    expect(righe[0].problemi[0]).toMatch(/Serie/)
    expect(righe[1].ok).toBe(false)
    expect(righe[1].problemi.join()).toMatch(/3 per 10/)
    expect(righe[2]).toMatchObject({ tipo: 'cardio', ok: false })
  })

  it('tiene il testo libero come nota', () => {
    const { righe } = parseImport('Croci ai cavi, 3x12, lente')
    expect(righe[0]).toMatchObject({ ok: true, note: 'lente' })
  })

  it('ignora le righe vuote e conserva il numero di riga', () => {
    const { righe } = parseImport('\n\nSquat, 3x5\n')
    expect(righe[0].riga).toBe(3)
  })
})
