import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { activeSession, daysOf, db, getKv, KV, templatesOf } from '../db/db'
import { discardSession, startSession } from '../db/sessions'
import { fmtTemplate } from '../lib/format'
import { progress, suggestDay } from '../lib/session'
import { DayPicker } from '../components/DayPicker'
import { Icon } from '../components/Icon'
import { ProgressRing } from '../components/ProgressRing'

export default function HomePage() {
  const navigate = useNavigate()
  const active = useLiveQuery(() => activeSession(), [])
  const programs = useLiveQuery(() => db.programs.orderBy('creatoIl').toArray(), [])
  const [programId, setProgramId] = useState<string>()
  const [dayId, setDayId] = useState<string>()

  // Programma predefinito: l'ultimo usato, altrimenti il primo.
  useEffect(() => {
    if (!programs?.length || (programId && programs.some((p) => p.id === programId))) return
    getKv<string>(KV.ultimoProgramma).then((last) => setProgramId(programs.find((p) => p.id === last)?.id ?? programs[0].id))
  }, [programs, programId])

  const days = useLiveQuery(() => (programId ? daysOf(programId) : []), [programId]) ?? []
  const history = useLiveQuery(() => db.sessions.where('stato').equals('completata').toArray(), []) ?? []

  // Giornata predefinita: la successiva all'ultima fatta.
  useEffect(() => {
    if (!programId || days.length === 0 || (dayId && days.some((d) => d.id === dayId))) return
    setDayId(suggestDay(days, history, programId)?.id)
  }, [programId, days, dayId, history])

  const preview = useLiveQuery(async () => {
    if (!dayId) return []
    const ts = await templatesOf(dayId)
    const exs = new Map((await db.exercises.bulkGet(ts.map((t) => t.exerciseId))).filter(Boolean).map((e) => [e!.id, e!]))
    return ts.map((t) => ({ t, ex: exs.get(t.exerciseId) }))
  }, [dayId]) ?? []

  if (active === undefined || programs === undefined) return null

  if (active) {
    const { fatti, totale } = progress(active)
    return (
      <>
        <Header />
        <section className="rounded-card bg-lime p-5 text-lime-ink">
          <div className="flex items-center gap-4">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium opacity-70">Allenamento in corso</p>
              <h2 className="truncate text-2xl font-semibold">{active.dayNome}</h2>
              <p className="truncate opacity-70">{active.programNome}</p>
            </div>
            <ProgressRing done={fatti} total={totale} dark />
          </div>
          <Link to="/sessione" className="mt-5 flex h-16 items-center justify-center gap-2 rounded-full bg-bg text-lg font-semibold text-ink">
            <Icon name="play" /> Riprendi
          </Link>
        </section>
        <button
          type="button"
          className="btn-ghost mt-4 w-full text-muted"
          onClick={() => confirm('Annullare l\'allenamento in corso? Non verrà salvato nello storico.') && discardSession(active.id)}
        >
          Annulla allenamento
        </button>
      </>
    )
  }

  if (programs.length === 0) {
    return (
      <>
        <Header />
        <section className="card">
          <h2 className="text-xl font-semibold">Nessun programma</h2>
          <p className="mt-1 text-muted">Crea il primo programma o incollalo con l'import rapido.</p>
          <Link to="/programmi" className="btn-lime mt-4 h-14 w-full">Vai ai programmi</Link>
        </section>
      </>
    )
  }

  const day = days.find((d) => d.id === dayId)

  return (
    <>
      <Header />
      {programs.length > 1 && (
        <div role="radiogroup" aria-label="Programma" className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4">
          {programs.map((p) => (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={p.id === programId}
              onClick={() => {
                setProgramId(p.id)
                setDayId(undefined)
              }}
              className={`min-h-touch shrink-0 rounded-full px-5 font-medium ${p.id === programId ? 'bg-ink text-bg' : 'bg-surface text-ink'}`}
            >
              {p.nome}
            </button>
          ))}
        </div>
      )}
      {days.length > 0 ? (
        <>
          <DayPicker days={days} value={dayId} onChange={setDayId} />
          {day && (
            <section className="mt-4 rounded-card bg-lime p-5 text-lime-ink">
              <p className="text-sm font-medium opacity-70">{programs.find((p) => p.id === programId)?.nome}</p>
              <h2 className="text-3xl font-semibold">{day.nome}</h2>
              <p className="opacity-70">{preview.length} esercizi</p>
              <button
                type="button"
                disabled={preview.length === 0}
                onClick={async () => {
                  await startSession(programId!, day.id)
                  navigate('/sessione')
                }}
                className="mt-5 flex h-16 w-full items-center justify-center gap-2 rounded-full bg-bg text-xl font-semibold text-ink disabled:opacity-50"
              >
                <Icon name="play" /> Inizia
              </button>
            </section>
          )}
          <ul className="mt-5 space-y-2">
            {preview.map(({ t, ex }) => (
              <li key={t.id} className="flex min-h-[56px] items-center justify-between gap-3 rounded-tile bg-surface px-4">
                <span className="truncate font-medium">{ex?.nome}</span>
                <span className="tabular shrink-0 text-muted">{ex ? fmtTemplate(ex.tipo, t) : ''}</span>
              </li>
            ))}
            {day && preview.length === 0 && (
              <li className="card text-muted">
                Questa giornata è vuota. <Link className="text-lime underline" to={`/programmi/${programId}/giornate/${day.id}`}>Aggiungi esercizi</Link>
              </li>
            )}
          </ul>
        </>
      ) : (
        <p className="card text-muted">Questo programma non ha giornate.</p>
      )}
    </>
  )
}

function Header() {
  const today = new Date().toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' })
  return (
    <header className="pb-4 pt-6">
      <p className="text-muted first-letter:uppercase">{today}</p>
      <h1 className="text-3xl font-semibold">Allenamento</h1>
    </header>
  )
}
