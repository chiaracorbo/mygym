import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { activeSession, db, templatesOf } from '../db/db'
import { endSession, saveSession } from '../db/sessions'
import type { Session, SessionExercise } from '../db/types'
import { fmtSessionExercise } from '../lib/format'
import { newId } from '../lib/id'
import { patchExercise, progress, setCompleted, setSetCompleted, setSetReps, setSetWeight, setsDone } from '../lib/session'
import { addExercises, addSet, canRemoveLastSet, cleanNote, removeExercise, removeLastSet, reorderExercises, type Modifica } from '../lib/sessionEdit'
import * as T from '../lib/timer'
import { useSettings } from '../lib/useSettings'
import { EndSessionSheet } from '../components/EndSessionSheet'
import { ExercisePicker } from '../components/ExercisePicker'
import { Icon } from '../components/Icon'
import { NoteField } from '../components/NoteField'
import { NumberField } from '../components/NumberField'
import { ProgressRing } from '../components/ProgressRing'
import { SetRow } from '../components/SetRow'
import { SortableList } from '../components/SortableList'
import { useTimer } from '../components/TimerProvider'

export default function SessionPage() {
  const navigate = useNavigate()
  const stored = useLiveQuery(() => activeSession(), [])
  const [s, setS] = useState<Session | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)
  const [picking, setPicking] = useState(false)
  const [ending, setEnding] = useState(false)
  const settings = useSettings()
  const timer = useTimer()
  // Esercizi della giornata così come sono ora nel programma (per "Salva anche nella giornata").
  const dayTemplates = useLiveQuery(async () => {
    if (!stored || !(await db.days.get(stored.dayId))) return new Map<string, string | undefined>()
    return new Map((await templatesOf(stored.dayId)).map((t) => [t.id, t.note]))
  }, [stored?.dayId])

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
  const idx = (id: string) => s.esercizi.findIndex((e) => e.id === id)

  function markDone(id: string, done: boolean) {
    const i = idx(id)
    const e = s!.esercizi[i]
    let next = setCompleted(s!, i, done, Date.now())
    if (done && e.tipo === 'cardio' && e.durataEffettivaMin === undefined) {
      const t = timer.timer
      const fromTimer = t && t.ref === e.id ? Math.round(T.elapsedMs(t, Date.now()) / 60_000) : undefined
      next = patchExercise(next, i, { durataEffettivaMin: fromTimer || e.durataMinTarget })
    }
    commit(next)
    if (done) {
      // apre il prossimo esercizio da fare
      setOpen(next.esercizi.find((x, j) => j > i && !x.completato)?.id ?? null)
    }
  }

  async function termina(applica: Modifica[]) {
    const done = await endSession(s!, applica)
    if (timer.timer) timer.stop()
    navigate(`/cronologia/${done.id}`, { replace: true })
  }

  return (
    <>
      <header className="flex items-center gap-4 pb-4 pt-6">
        <div className="min-w-0 flex-1">
          <p className="leading-snug text-muted">{s.groupNome ? `${s.groupNome} · ` : ''}{s.programNome}</p>
          <h1 className="text-3xl font-semibold leading-tight">{s.dayNome}</h1>
          <p className="tabular text-muted">
            {fatti}/{totale} esercizi
          </p>
        </div>
        <ProgressRing done={fatti} total={totale} />
        {!editing && (
          <button type="button" className="icon-btn" aria-label="Modifica l'elenco degli esercizi" onClick={() => setEditing(true)}>
            <Icon name="edit" />
          </button>
        )}
      </header>

      {editing ? (
        <EditList
          s={s}
          onReorder={(ids) => commit(reorderExercises(s, ids))}
          onRemove={(e) => {
            const fatto = e.completato || setsDone(e) > 0
            if (fatto && !confirm(`«${e.nome}» è già iniziato. Toglierlo dalla sessione?`)) return
            commit(removeExercise(s, e.id))
          }}
          onAdd={() => setPicking(true)}
          onDone={() => setEditing(false)}
        />
      ) : (
        <>
          <ol className="space-y-3">
            {s.esercizi.map((e, i) => (
              <ExerciseRow
                key={e.id}
                e={e}
                open={open === e.id}
                onToggleOpen={() => setOpen(open === e.id ? null : e.id)}
                onDone={(d) => markDone(e.id, d)}
                onPatch={(p) => commit(patchExercise(s, i, p))}
                dayNote={e.templateId && dayTemplates?.has(e.templateId) ? { note: dayTemplates.get(e.templateId) } : undefined}
                onSaveNoteToDay={(note) => db.templates.update(e.templateId!, { note: cleanNote(note) })}
                onSetDone={(k, d) => commit(setSetCompleted(s, i, k, d, Date.now()))}
                onSetWeight={(k, v) => commit(setSetWeight(s, i, k, v))}
                onSetReps={(k, v) => commit(setSetReps(s, i, k, v))}
                onAddSet={() => commit(addSet(s, i, Date.now()))}
                onRemoveSet={() => commit(removeLastSet(s, i, Date.now()))}
                step={settings.passoPesoKg}
                onRestSet={(k) => timer.startRest(e.recuperoSec ?? settings.recuperoDefaultSec, `${e.nome} · serie ${k + 1}`, e.id)}
                onCardio={() => timer.startCardio(e.durataMinTarget ?? 20, e.nome, e.id)}
                onStopwatch={() => timer.startStopwatch(e.nome, e.id)}
                defaultRestSec={settings.recuperoDefaultSec}
              />
            ))}
          </ol>
          {s.esercizi.length === 0 && <p className="card text-muted">Nessun esercizio. Tocca la matita per aggiungerne.</p>}

          <button type="button" className="btn-dark mt-6 h-14 w-full text-lg" onClick={() => setEnding(true)}>
            Termina allenamento
          </button>
        </>
      )}

      {picking && (
        <ExercisePicker
          onClose={() => setPicking(false)}
          onPick={(exs) => {
            commit(addExercises(s, exs, newId))
            setPicking(false)
          }}
        />
      )}
      {ending && <EndSessionSheet s={s} onCancel={() => setEnding(false)} onConfirm={termina} />}
    </>
  )
}

/** Modalità "Modifica elenco": riordino, rimozione, aggiunta. Vale solo per questa sessione. */
function EditList({
  s,
  onReorder,
  onRemove,
  onAdd,
  onDone,
}: {
  s: Session
  onReorder: (ids: string[]) => void
  onRemove: (e: SessionExercise) => void
  onAdd: () => void
  onDone: () => void
}) {
  return (
    <section aria-label="Modifica elenco">
      <p className="mb-3 text-muted">Le modifiche valgono per oggi. A fine allenamento potrai applicarle anche al programma.</p>
      <SortableList
        items={s.esercizi}
        onReorder={onReorder}
        render={(e, handle) => (
          <div className="flex items-center gap-1 rounded-tile bg-surface p-2">
            {handle}
            <span className="min-w-0 flex-1 px-1">
              <span className="block font-semibold leading-snug">{e.nome}</span>
              <span className="tabular block text-sm text-muted">
                {fmtSessionExercise(e)}
                {!e.templateId && ' · aggiunto oggi'}
              </span>
            </span>
            <button type="button" className="icon-btn text-danger" aria-label={`Togli ${e.nome} dalla sessione`} onClick={() => onRemove(e)}>
              <Icon name="trash" />
            </button>
          </div>
        )}
      />
      <div className="mt-4 grid grid-cols-2 gap-3">
        <button type="button" className="btn-dark h-14" onClick={onAdd}>
          <Icon name="plus" /> Esercizio
        </button>
        <button type="button" className="btn-lime h-14 text-lg" onClick={onDone}>
          Fine
        </button>
      </div>
    </section>
  )
}

function ExerciseRow({
  e,
  open,
  onToggleOpen,
  onDone,
  onPatch,
  dayNote,
  onSaveNoteToDay,
  onSetDone,
  onSetWeight,
  onSetReps,
  onAddSet,
  onRemoveSet,
  step,
  onRestSet,
  onCardio,
  onStopwatch,
  defaultRestSec,
}: {
  e: SessionExercise
  open: boolean
  onToggleOpen: () => void
  onDone: (done: boolean) => void
  onPatch: (p: Partial<SessionExercise>) => void
  /** nota attuale della giornata; assente se l'esercizio non è nel programma */
  dayNote?: { note?: string }
  onSaveNoteToDay: (note: string | undefined) => void
  onSetDone: (setIndex: number, done: boolean) => void
  onSetWeight: (setIndex: number, kg: number | undefined) => void
  onSetReps: (setIndex: number, reps: number | undefined) => void
  onAddSet: () => void
  onRemoveSet: () => void
  step: number
  /** avvia il recupero dopo la serie indicata (sostituisce il timer attivo) */
  onRestSet: (setIndex: number) => void
  onCardio: () => void
  onStopwatch: () => void
  defaultRestSec: number
}) {
  const restSec = e.recuperoSec ?? defaultRestSec
  const done = setsDone(e)
  const stato = e.completato ? 'fatto' : e.tipo === 'forza' && done > 0 ? `${done}/${e.serie.length} serie` : 'da fare'
  const panelId = `dettagli-${e.id}`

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
          {/* Chiusa: massimo 2 righe. Aperta: il nome intero, senza tagli. */}
          <span className={`text-lg font-semibold leading-snug ${open ? 'block' : 'line-clamp-2'} ${e.completato ? 'text-muted line-through decoration-2' : ''}`}>{e.nome}</span>
          <span className="tabular block text-muted">
            {e.note && <Icon name="note" size={18} className="mr-1 inline-block -translate-y-px align-middle" />}
            {e.note && <span className="sr-only">Ha una nota. </span>}
            {fmtSessionExercise(e)} · {stato}
          </span>
        </button>
        <Link to={`/libreria/${e.exerciseId}`} aria-label={`Tutorial di ${e.nome}`} className="icon-btn">
          <Icon name="info" />
        </Link>
      </div>

      {open && (
        <div id={panelId} className="space-y-4 px-4 pb-4 pt-1">
          <ExerciseNote e={e} dayNote={dayNote} onSave={(note) => onPatch({ note })} onSaveToDay={onSaveNoteToDay} />
          {e.tipo === 'forza' ? (
            <>
              <div className="space-y-2">
                {e.serie.map((x, k) => (
                  <SetRow
                    key={x.numero}
                    set={x}
                    step={step}
                    onWeight={(v) => onSetWeight(k, v)}
                    onReps={(v) => onSetReps(k, v)}
                    onDone={(d) => onSetDone(k, d)}
                    extra={
                      <button
                        type="button"
                        onClick={() => onRestSet(k)}
                        aria-label={`Avvia il recupero di ${restSec} secondi dopo la serie ${x.numero}`}
                        className="flex h-12 shrink-0 items-center gap-1.5 rounded-full bg-surface px-4 font-semibold active:bg-line"
                      >
                        <Icon name="timer" size={20} /> Recupero
                      </button>
                    }
                  />
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <button type="button" className="btn-dark" onClick={onAddSet}>
                  <Icon name="plus" /> Serie
                </button>
                <button type="button" className="btn-dark" disabled={!canRemoveLastSet(e)} onClick={onRemoveSet}>
                  <Icon name="minus" /> Serie
                </button>
              </div>
              <NumberField
                label={`Recupero${e.recuperoSec === undefined ? ' (predefinito)' : ''}`}
                suffix="s"
                step={15}
                min={0}
                value={restSec}
                onChange={(v) => onPatch({ recuperoSec: v })}
              />
            </>
          ) : (
            <>
              <div className="grid gap-3 min-[420px]:grid-cols-2">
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
            {e.completato ? 'Annulla «fatto»' : <><Icon name="check" size={28} /> {e.tipo === 'forza' && e.serie.length > 1 ? 'Fatto, tutte le serie' : 'Fatto'}</>}
          </button>
        </div>
      )}
    </li>
  )
}

/**
 * Nota dell'esercizio in sessione: si salva sulla sessione (e quindi nello
 * storico). La giornata cambia solo con "Salva anche nella giornata" o con la
 * voce nel riepilogo di "Termina".
 */
function ExerciseNote({
  e,
  dayNote,
  onSave,
  onSaveToDay,
}: {
  e: SessionExercise
  dayNote?: { note?: string }
  onSave: (note: string | undefined) => void
  onSaveToDay: (note: string | undefined) => void
}) {
  const [draft, setDraft] = useState(e.note ?? '')
  const [saved, setSaved] = useState(false)
  useEffect(() => setDraft(e.note ?? ''), [e.note])
  const diversa = dayNote !== undefined && cleanNote(draft) !== cleanNote(dayNote.note)
  return (
    <div className="space-y-2">
      <NoteField
        id={`nota-${e.id}`}
        value={e.note}
        onDraft={(t) => {
          setDraft(t)
          setSaved(false)
        }}
        onSave={onSave}
      />
      {diversa && (
        <button
          type="button"
          className="btn-dark w-full"
          onClick={() => {
            onSave(cleanNote(draft))
            onSaveToDay(cleanNote(draft))
            setSaved(true)
          }}
        >
          {cleanNote(draft) ? 'Salva anche nella giornata' : 'Togli la nota anche dalla giornata'}
        </button>
      )}
      {saved && !diversa && <p className="text-sm text-lime" role="status">Salvata anche nella giornata.</p>}
    </div>
  )
}

