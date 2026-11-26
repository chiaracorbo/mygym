import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { activeSession, db } from '../db/db'
import { applyWeightToProgram, endSession, saveSession } from '../db/sessions'
import type { Session, SessionExercise } from '../db/types'
import { fmtNum, fmtTarget } from '../lib/format'
import { patchExercise, progress, setCompleted, weightChanged } from '../lib/session'
import * as T from '../lib/timer'
import { useSettings } from '../lib/useSettings'
import { Icon } from '../components/Icon'
import { NumberField } from '../components/NumberField'
import { ProgressRing } from '../components/ProgressRing'
import { useTimer } from '../components/TimerProvider'

export default function SessionPage() {
  const navigate = useNavigate()
  const stored = useLiveQuery(() => activeSession(), [])
  const [s, setS] = useState<Session | null>(null)
  const [open, setOpen] = useState<number | null>(null)
  const settings = useSettings()
  const timer = useTimer()

  // La copia locale segue il database; ogni modifica viene salvata subito.
  useEffect(() => {
    if (stored !== undefined) setS(stored ?? null)
  }, [stored])

  if (stored === undefined) return null
  if (!s) {
    return (
      <div className="pt-10 text-center">
        <h1 className="text-2xl font-semibold">Nessun allenamento in corso</h1>
        <Link to="/" className="btn-lime mt-6 h-14 px-8">Scegli la giornata</Link>
      </div>
    )
  }

  const commit = (next: Session) => {
    setS(next)
    void saveSession(next)
  }
  const { fatti, totale } = progress(s)

  function markDone(i: number, done: boolean) {
    const e = s!.esercizi[i]
    let next = setCompleted(s!, i, done, Date.now())
    if (done && e.tipo === 'cardio' && e.durataEffettivaMin === undefined) {
      const t = timer.timer
      const fromTimer = t && t.exerciseIndex === i ? Math.round(T.elapsedMs(t, Date.now()) / 60_000) : undefined
      next = patchExercise(next, i, { durataEffettivaMin: fromTimer || e.durataMinTarget })
    }
    commit(next)
    if (done) {
      if (e.tipo === 'forza' && settings.avvioAutomaticoRecupero) {
        timer.startRest(e.recuperoSec ?? settings.recuperoDefaultSec, e.nome, i)
      }
      // apre il prossimo esercizio da fare
      const nextIdx = next.esercizi.findIndex((x, j) => j > i && !x.completato)
      setOpen(nextIdx >= 0 ? nextIdx : null)
    }
  }

  async function termina() {
    const msg = fatti < totale ? `Hai fatto ${fatti} esercizi su ${totale}. Terminare e salvare nello storico?` : 'Terminare e salvare nello storico?'
    if (!confirm(msg)) return
    const done = await endSession(s!)
    if (timer.timer) timer.stop()
    navigate(`/cronologia/${done.id}`, { replace: true })
  }

  return (
    <>
      <header className="flex items-center gap-4 pb-4 pt-6">
        <div className="min-w-0 flex-1">
          <p className="truncate text-muted">{s.programNome}</p>
          <h1 className="truncate text-3xl font-semibold">{s.dayNome}</h1>
          <p className="tabular text-muted">
            {fatti}/{totale} esercizi
          </p>
        </div>
        <ProgressRing done={fatti} total={totale} />
      </header>

      <ol className="space-y-3">
        {s.esercizi.map((e, i) => (
          <ExerciseRow
            key={i}
            e={e}
            open={open === i}
            onToggleOpen={() => setOpen(open === i ? null : i)}
            onDone={(d) => markDone(i, d)}
            onPatch={(p) => commit(patchExercise(s, i, p))}
            onRest={() => timer.startRest(e.recuperoSec ?? settings.recuperoDefaultSec, e.nome, i)}
            onCardio={() => timer.startCardio(e.durataMinTarget ?? 20, e.nome, i)}
            onStopwatch={() => timer.startStopwatch(e.nome, i)}
            restSec={e.recuperoSec ?? settings.recuperoDefaultSec}
          />
        ))}
      </ol>

      <button type="button" className="btn-dark mt-6 h-14 w-full text-lg" onClick={termina}>
        Termina allenamento
      </button>
    </>
  )
}

function ExerciseRow({
  e,
  open,
  onToggleOpen,
  onDone,
  onPatch,
  onRest,
  onCardio,
  onStopwatch,
  restSec,
}: {
  e: SessionExercise
  open: boolean
  onToggleOpen: () => void
  onDone: (done: boolean) => void
  onPatch: (p: Partial<SessionExercise>) => void
  onRest: () => void
  onCardio: () => void
  onStopwatch: () => void
  restSec: number
}) {
  const templateExists = useLiveQuery(async () => (e.templateId ? (await db.templates.get(e.templateId)) !== undefined : false), [e.templateId])
  const [applied, setApplied] = useState(false)
  const target =
    e.tipo === 'forza'
      ? fmtTarget('forza', { serie: e.serie, ripetizioni: e.ripetizioni, pesoKg: e.pesoKgEffettivo })
      : fmtTarget('cardio', { durataMin: e.durataEffettivaMin ?? e.durataMinTarget, distanzaKm: e.distanzaKm })
  const panelId = `dettagli-${e.exerciseId}-${e.templateId ?? ''}`

  return (
    <li className={`rounded-card transition-colors ${e.completato ? 'bg-surface/60' : 'bg-surface'} ${open ? 'ring-1 ring-line' : ''}`}>
      <div className="flex items-center gap-2 p-2">
        <button
          type="button"
          aria-label={e.completato ? `Segna ${e.nome} come da fare` : `Segna ${e.nome} come fatto`}
          aria-pressed={e.completato}
          onClick={() => onDone(!e.completato)}
          className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full ${e.completato ? 'bg-lime text-lime-ink' : 'border-2 border-line text-transparent'}`}
        >
          <Icon name="check" size={28} />
        </button>
        <button type="button" className="min-h-[56px] min-w-0 flex-1 text-left" aria-expanded={open} aria-controls={panelId} onClick={onToggleOpen}>
          <span className={`block truncate text-lg font-semibold ${e.completato ? 'text-muted line-through decoration-2' : ''}`}>{e.nome}</span>
          <span className="tabular block text-muted">
            {target} · {e.completato ? 'fatto' : 'da fare'}
          </span>
        </button>
        <Link to={`/libreria/${e.exerciseId}`} aria-label={`Tutorial di ${e.nome}`} className="icon-btn">
          <Icon name="info" />
        </Link>
      </div>

      {open && (
        <div id={panelId} className="space-y-4 px-4 pb-4 pt-1">
          {e.note && <p className="text-muted">Nota: {e.note}</p>}
          {e.tipo === 'forza' ? (
            <>
              <NumberField label="Peso usato oggi" suffix="kg" decimal step={2.5} value={e.pesoKgEffettivo} onChange={(v) => { setApplied(false); onPatch({ pesoKgEffettivo: v }) }} />
              {weightChanged(e) && templateExists && !applied && (
                <button
                  type="button"
                  className="btn-dark w-full text-sm"
                  onClick={async () => {
                    await applyWeightToProgram(e.templateId!, e.pesoKgEffettivo)
                    setApplied(true)
                  }}
                >
                  Aggiorna il programma con questo peso (era {fmtNum(e.pesoKgTarget) || '0'} kg)
                </button>
              )}
              {applied && <p className="text-sm text-lime" role="status">Programma aggiornato.</p>}
              <button type="button" className="btn-dark h-14 w-full" onClick={onRest}>
                <Icon name="timer" /> Avvia recupero · {restSec} s
              </button>
            </>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <NumberField label="Minuti fatti" suffix="min" value={e.durataEffettivaMin} onChange={(v) => onPatch({ durataEffettivaMin: v })} />
                <NumberField label="Distanza" suffix="km" decimal step={0.5} value={e.distanzaKm} onChange={(v) => onPatch({ distanzaKm: v })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <button type="button" className="btn-dark h-14" onClick={onCardio}>
                  <Icon name="timer" /> {e.durataMinTarget ?? 20} min
                </button>
                <button type="button" className="btn-dark h-14" onClick={onStopwatch}>
                  <Icon name="play" size={20} /> Cronometro
                </button>
              </div>
            </>
          )}
          <button
            type="button"
            onClick={() => onDone(!e.completato)}
            className={`flex h-20 w-full items-center justify-center gap-2 rounded-full text-2xl font-semibold ${e.completato ? 'bg-raised text-ink' : 'bg-lime text-lime-ink active:bg-lime-soft'}`}
          >
            {e.completato ? 'Annulla «fatto»' : <><Icon name="check" size={28} /> Fatto</>}
          </button>
        </div>
      )}
    </li>
  )
}
