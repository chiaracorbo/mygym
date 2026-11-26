import { describe, expect, it } from 'vitest'
import { adjust, elapsedMs, isFinished, isRunning, pause, remainingMs, reset, resume, startCountdown, startStopwatch } from './timer'

const T0 = 1_700_000_000_000

describe('timer a conto alla rovescia', () => {
  it('calcola il residuo dal timestamp di fine', () => {
    const t = startCountdown('recupero', 90_000, T0)
    expect(t.endAt).toBe(T0 + 90_000)
    expect(remainingMs(t, T0)).toBe(90_000)
    expect(remainingMs(t, T0 + 30_000)).toBe(60_000)
  })

  it('resta corretto dopo una lunga sospensione (app chiusa e riaperta)', () => {
    const t = startCountdown('recupero', 90_000, T0)
    // stato salvato e riletto: JSON come in IndexedDB
    const riletto = JSON.parse(JSON.stringify(t))
    expect(remainingMs(riletto, T0 + 75_000)).toBe(15_000)
    expect(isFinished(riletto, T0 + 89_999)).toBe(false)
    expect(isFinished(riletto, T0 + 90_000)).toBe(true)
    expect(remainingMs(riletto, T0 + 10 * 60_000)).toBe(0)
  })

  it('+15 s / −15 s spostano la fine', () => {
    let t = startCountdown('recupero', 90_000, T0)
    t = adjust(t, 15_000, T0 + 10_000)
    expect(remainingMs(t, T0 + 10_000)).toBe(95_000)
    t = adjust(t, -15_000, T0 + 10_000)
    expect(remainingMs(t, T0 + 10_000)).toBe(80_000)
  })

  it('−15 s non va sotto zero', () => {
    const t = adjust(startCountdown('recupero', 10_000, T0), -15_000, T0)
    expect(remainingMs(t, T0)).toBe(0)
    expect(isFinished(t, T0)).toBe(true)
  })

  it('pausa e ripresa conservano il residuo', () => {
    let t = startCountdown('cardio', 20 * 60_000, T0)
    t = pause(t, T0 + 60_000)
    expect(isRunning(t)).toBe(false)
    expect(remainingMs(t, T0 + 10 * 60_000)).toBe(19 * 60_000)
    t = resume(t, T0 + 10 * 60_000)
    expect(remainingMs(t, T0 + 11 * 60_000)).toBe(18 * 60_000)
  })

  it('reset riporta alla durata iniziale, fermo', () => {
    const t = reset(startCountdown('cardio', 60_000, T0))
    expect(isRunning(t)).toBe(false)
    expect(remainingMs(t, T0 + 999_999)).toBe(60_000)
  })
})

describe('cronometro libero', () => {
  it('somma le tratte tra pause', () => {
    let t = startStopwatch(T0)
    expect(elapsedMs(t, T0 + 5_000)).toBe(5_000)
    t = pause(t, T0 + 5_000)
    expect(elapsedMs(t, T0 + 60_000)).toBe(5_000)
    t = resume(t, T0 + 60_000)
    expect(elapsedMs(t, T0 + 62_000)).toBe(7_000)
    expect(isFinished(t, T0 + 1e9)).toBe(false)
  })
})
