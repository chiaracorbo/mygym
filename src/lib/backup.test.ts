import { describe, expect, it } from 'vitest'
import type { BackupData } from './backup'
import { backupFileName, base64ToBytes, buildBackup, bytesToBase64, parseBackup } from './backup'

const sample = (): BackupData => ({
  exercises: [{ id: 'e1', nome: 'Panca', gruppoMuscolare: 'Petto', tipo: 'forza', tutorial: { preparazione: ['a'], passi: ['b'], erroriComuni: [], immagini: ['img1'] } }],
  groups: [{ id: 'g1', nome: 'Inverno', ordine: 0 }],
  programs: [{ id: 'p1', nome: 'Prova', creatoIl: 1, groupId: 'g1', ordine: 0 }],
  days: [{ id: 'd1', programId: 'p1', nome: 'A', ordine: 0 }],
  templates: [{ id: 't1', dayId: 'd1', exerciseId: 'e1', serie: 2, ripetizioni: 10, pesoKg: 20, ordine: 0 }],
  sessions: [
    {
      id: 's1', programId: 'p1', dayId: 'd1', programNome: 'Prova', dayNome: 'A', data: 5, finitaIl: 9, stato: 'completata',
      esercizi: [
        {
          id: 's1-0', templateId: 't1', exerciseId: 'e1', nome: 'Panca', tipo: 'forza', completato: true,
          serie: [
            { numero: 1, ripetizioniTarget: 10, ripetizioniEffettive: 10, pesoKg: 20, completata: true },
            { numero: 2, ripetizioniTarget: 10, ripetizioniEffettive: 8, pesoKg: 22.5, completata: true },
          ],
          programma: { serie: 2, ripetizioni: 10, pesoKg: 20 },
        },
      ],
    },
  ],
  kv: [{ key: 'settings', value: { recuperoDefaultSec: 60 } }, { key: 'timer', value: { endAt: 1 } }],
  images: [{ id: 'img1', width: 2, height: 1, mime: 'image/webp', base64: bytesToBase64(new Uint8Array([0, 1, 254, 255])) }],
})

describe('backup JSON', () => {
  it('esporta e reimporta tutti i dati senza perdite, pesi per serie compresi', () => {
    const file = buildBackup(sample(), new Date('2026-11-26T10:00:00Z'))
    const back = parseBackup(JSON.stringify(file))
    const expected = sample()
    expected.kv = expected.kv.filter((k) => k.key !== 'timer')
    expect(back).toEqual(expected)
  })

  it('non esporta lo stato del timer', () => {
    const file = buildBackup(sample(), new Date())
    expect(file.dati.kv.map((k) => k.key)).toEqual(['settings'])
    expect(file).toMatchObject({ app: 'mygym', formato: 3 })
  })

  it('converte le sessioni di un backup di formato 1 (peso unico)', () => {
    const v1 = {
      app: 'mygym', formato: 1, esportatoIl: '2026-11-30T10:00:00Z',
      dati: {
        sessions: [{
          id: 'old', programId: 'p1', dayId: 'd1', programNome: 'Prova', dayNome: 'A', data: 1, stato: 'completata',
          esercizi: [{ templateId: 't1', exerciseId: 'e1', nome: 'Panca', tipo: 'forza', serie: 3, ripetizioni: 8, pesoKgTarget: 20, pesoKgEffettivo: 25, completato: true }],
        }],
      },
    }
    const d = parseBackup(JSON.stringify(v1))
    const e = d.sessions[0].esercizi[0]
    expect(e.serie).toHaveLength(3)
    expect(e.serie.every((x) => x.pesoKg === 25 && x.ripetizioniEffettive === 8 && x.completata)).toBe(true)
    expect(e.programma).toMatchObject({ serie: 3, ripetizioni: 8, pesoKg: 20 })
  })

  it('le immagini restano identiche byte per byte', () => {
    const back = parseBackup(JSON.stringify(buildBackup(sample(), new Date())))
    expect(Array.from(base64ToBytes(back.images[0].base64))).toEqual([0, 1, 254, 255])
  })

  it('rifiuta file non validi con messaggi chiari', () => {
    expect(() => parseBackup('non json')).toThrow(/JSON valido/)
    expect(() => parseBackup('{"app":"altro"}')).toThrow(/non è un backup/)
    expect(() => parseBackup('{"app":"mygym","formato":99,"dati":{}}')).toThrow(/più recente/)
    expect(() => parseBackup('{"app":"mygym","formato":2,"dati":{"programs":{}}}')).toThrow(/programs/)
    expect(() => parseBackup('{"app":"mygym","formato":2,"dati":{"days":[{"nome":"x"}]}}')).toThrow(/identificativo/)
  })

  it('accetta sezioni mancanti come vuote', () => {
    const d = parseBackup('{"app":"mygym","formato":2,"dati":{"programs":[{"id":"p","nome":"x","creatoIl":0}]}}')
    expect(d.programs).toEqual([{ id: 'p', nome: 'x', creatoIl: 0, ordine: 0 }])
    expect(d.groups).toEqual([])
    expect(d.sessions).toEqual([])
  })

  it('nome file con la data', () => {
    expect(backupFileName(new Date('2026-11-26T10:00:00Z'))).toBe('mygym-backup-2026-11-26.json')
  })
})
