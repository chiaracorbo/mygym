import { useLiveQuery } from 'dexie-react-hooks'
import { db, KV } from '../db/db'
import { fmtClock } from '../lib/format'
import * as T from '../lib/timer'
import { Icon } from './Icon'
import { markTimerNoticeSeen, useTimer } from './TimerProvider'

const TITOLI = { recupero: 'Recupero', cardio: 'Cardio', cronometro: 'Cronometro' }

/** Timer sempre visibile sopra la navigazione, su ogni schermata, finché è attivo. */
export function TimerDock() {
  const { timer, now, toggle, adjust, reset, stop } = useTimer()
  const noticeSeen = useLiveQuery(async () => (await db.kv.get(KV.avvisoTimerVisto))?.value === true, [])
  if (!timer) return null

  const finished = T.isFinished(timer, now)
  const running = T.isRunning(timer) && !finished
  const ms = timer.kind === 'cronometro' ? T.elapsedMs(timer, now) : T.remainingMs(timer, now)
  const progress = timer.kind === 'cronometro' || timer.durationMs === 0 ? 0 : 1 - ms / timer.durationMs
  const tone = finished ? 'bg-lime text-lime-ink' : 'bg-raised text-ink'
  const btn = finished ? 'bg-lime-ink/10 text-lime-ink' : 'bg-surface text-ink'

  return (
    <section
      aria-label="Timer attivo"
      className="fixed inset-x-0 z-40 px-3"
      style={{ bottom: 'calc(env(safe-area-inset-bottom) + 80px)' }}
    >
      <div className={`mx-auto max-w-xl overflow-hidden rounded-card shadow-2xl shadow-black/60 ${tone}`}>
        {noticeSeen === false && (
          <div className="flex items-center gap-2 border-b border-line/60 bg-surface px-4 py-2 text-sm text-muted">
            <span className="flex-1">Con il telefono bloccato o l'app in background l'allarme non è garantito.</span>
            <button type="button" className="min-h-touch shrink-0 rounded-full px-3 font-semibold text-lime" onClick={markTimerNoticeSeen}>
              Ho capito
            </button>
          </div>
        )}
        <div className="relative px-4 pb-3 pt-2">
          {timer.kind !== 'cronometro' && (
            <div className="absolute inset-x-0 top-0 h-1 bg-black/20" aria-hidden="true">
              <div className={`h-full ${finished ? 'bg-lime-ink' : 'bg-lime'}`} style={{ width: `${Math.min(100, progress * 100)}%` }} />
            </div>
          )}
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              {/* Prima l'esercizio e la serie, che su schermi stretti sono l'informazione utile. */}
              <p className={`truncate text-sm ${finished ? 'text-lime-ink/80' : 'text-muted'}`} title={`${TITOLI[timer.kind]}${timer.label ? ` · ${timer.label}` : ''}`}>
                {timer.label && <span className="sr-only">{TITOLI[timer.kind]}: </span>}
                {finished ? `Finito · ${timer.label || TITOLI[timer.kind]}` : timer.label || TITOLI[timer.kind]}
              </p>
              <p className="tabular text-5xl font-semibold leading-tight" role="timer" aria-live="off">
                {fmtClock(ms)}
              </p>
            </div>
            {timer.kind === 'recupero' && !finished && (
              <>
                <button type="button" className={`h-14 w-14 rounded-full text-lg font-semibold ${btn}`} aria-label="Togli 15 secondi" onClick={() => adjust(-15)}>
                  −15
                </button>
                <button type="button" className={`h-14 w-14 rounded-full text-lg font-semibold ${btn}`} aria-label="Aggiungi 15 secondi" onClick={() => adjust(15)}>
                  +15
                </button>
              </>
            )}
            {timer.kind !== 'recupero' && (
              <>
                <button type="button" className={`flex h-14 w-14 items-center justify-center rounded-full ${btn}`} aria-label="Azzera" onClick={reset}>
                  <Icon name="reset" />
                </button>
                <button
                  type="button"
                  className={`flex h-14 w-14 items-center justify-center rounded-full ${finished ? btn : 'bg-lime text-lime-ink'}`}
                  aria-label={running ? 'Pausa' : 'Avvia'}
                  onClick={toggle}
                >
                  <Icon name={running ? 'pause' : 'play'} />
                </button>
              </>
            )}
            <button
              type="button"
              className={`flex h-14 shrink-0 items-center justify-center rounded-full px-4 font-semibold ${btn}`}
              aria-label={timer.kind === 'recupero' && !finished ? 'Salta il recupero' : 'Chiudi il timer'}
              onClick={stop}
            >
              {timer.kind === 'recupero' && !finished ? 'Salta' : <Icon name="close" />}
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
