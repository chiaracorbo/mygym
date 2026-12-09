import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { db, getKv, KV, setKv } from '../db/db'
import { acquireWakeLock, beep, primeAudio, releaseWakeLock, vibrate } from '../lib/alarm'
import * as T from '../lib/timer'
import { useNow } from '../lib/useNow'
import { useSettings } from '../lib/useSettings'

interface TimerApi {
  timer: T.TimerState | null
  now: number
  /** Avvia un recupero; sostituisce qualsiasi timer attivo. */
  startRest: (sec: number, label: string, ref?: string) => void
  startCardio: (min: number, label: string, ref?: string) => void
  startStopwatch: (label: string, ref?: string) => void
  toggle: () => void
  adjust: (sec: number) => void
  reset: () => void
  stop: () => void
}

const Ctx = createContext<TimerApi | null>(null)

/** Se l'app torna in primo piano molto dopo la fine, non suona in ritardo. */
const MAX_LATE_ALERT_MS = 5000

export function TimerProvider({ children }: { children: ReactNode }) {
  const [timer, setTimer] = useState<T.TimerState | null>(null)
  const loaded = useRef(false)
  const settings = useSettings()
  const running = timer ? T.isRunning(timer) : false
  const now = useNow(timer !== null)

  // Ripristino dopo chiusura/riapertura dell'app.
  useEffect(() => {
    getKv<T.TimerState | null>(KV.timer).then((t) => {
      loaded.current = true
      if (t) setTimer(t)
    })
  }, [])

  // Salvataggio a ogni modifica.
  const update = useCallback((next: T.TimerState | null) => {
    setTimer(next)
    void setKv(KV.timer, next)
  }, [])

  // Fine tempo: suono + vibrazione, solo con app in primo piano.
  useEffect(() => {
    if (!timer || timer.alerted || !T.isFinished(timer, now)) return
    const late = timer.endAt !== null && now - timer.endAt > MAX_LATE_ALERT_MS
    if (document.visibilityState === 'visible' && !late) {
      if (settings.suono) beep()
      if (settings.vibrazione) vibrate()
    }
    update({ ...timer, alerted: true })
  }, [timer, now, settings.suono, settings.vibrazione, update])

  // Schermo acceso mentre il timer corre (riacquisito al ritorno in primo piano).
  const countdownActive = running && !(timer && T.isFinished(timer, now))
  useEffect(() => {
    if (!countdownActive) {
      void releaseWakeLock()
      return
    }
    void acquireWakeLock()
    const onVis = () => document.visibilityState === 'visible' && void acquireWakeLock()
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [countdownActive])

  const api: TimerApi = {
    timer,
    now,
    startRest: (sec, label, i) => {
      primeAudio()
      update(T.startCountdown('recupero', sec * 1000, Date.now(), label, i))
    },
    startCardio: (min, label, i) => {
      primeAudio()
      update(T.startCountdown('cardio', min * 60_000, Date.now(), label, i))
    },
    startStopwatch: (label, i) => {
      primeAudio()
      update(T.startStopwatch(Date.now(), label, i))
    },
    toggle: () => {
      if (!timer) return
      primeAudio()
      const n = Date.now()
      update(T.isRunning(timer) && !T.isFinished(timer, n) ? T.pause(timer, n) : T.isFinished(timer, n) ? T.reset(timer) : T.resume(timer, n))
    },
    adjust: (sec) => timer && update(T.adjust(timer, sec * 1000, Date.now())),
    reset: () => timer && update(T.reset(timer)),
    stop: () => update(null),
  }

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}

export function useTimer(): TimerApi {
  const v = useContext(Ctx)
  if (!v) throw new Error('useTimer fuori da TimerProvider')
  return v
}

export async function markTimerNoticeSeen() {
  await db.kv.put({ key: KV.avvisoTimerVisto, value: true })
}
