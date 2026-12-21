import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { activeSession, daysOf, db, templatesOf } from '../db/db'
import { startSession } from '../db/sessions'
import { fmtTemplate } from '../lib/format'
import { groupKeyOf } from '../lib/groups'
import { suggestDay } from '../lib/session'
import { DayPicker } from '../components/DayPicker'
import { Icon } from '../components/Icon'
import { PageHeader } from '../components/PageHeader'

/** Allenamento, livello 3 di 3: giornate del programma a schede, esercizi della giornata e "Inizia". */
export default function TrainProgramPage() {
  const { programId = '' } = useParams()
  const navigate = useNavigate()
  const program = useLiveQuery(async () => (await db.programs.get(programId)) ?? null, [programId])
  const days = useLiveQuery(() => daysOf(programId), [programId])
  const history = useLiveQuery(() => db.sessions.where('stato').equals('completata').toArray(), [])
  const active = useLiveQuery(() => activeSession(), [])
  const [dayId, setDayId] = useState<string>()

  // Giornata predefinita: la successiva all'ultima fatta in questo programma.
  useEffect(() => {
    if (!days?.length || !history || (dayId && days.some((d) => d.id === dayId))) return
    setDayId(suggestDay(days, history, programId)?.id)
  }, [days, history, dayId, programId])

  const preview = useLiveQuery(async () => {
    if (!dayId) return []
    const ts = await templatesOf(dayId)
    const exs = new Map((await db.exercises.bulkGet(ts.map((t) => t.exerciseId))).filter(Boolean).map((e) => [e!.id, e!]))
    return ts.map((t) => ({ t, ex: exs.get(t.exerciseId) }))
  }, [dayId])

  if (program === undefined || days === undefined || active === undefined) return null
  if (program === null) return <PageHeader title="Programma non trovato" back="/" />
  const back = `/allenamento/gruppo/${groupKeyOf(program.groupId)}`
  const day = days.find((d) => d.id === dayId)
  const n = preview?.length ?? 0

  return (
    <>
      <PageHeader title={program.nome} back={back} />
      {days.length === 0 ? (
        <p className="card text-muted">
          Questo programma non ha giornate. <Link className="text-lime underline" to={`/programmi/${program.id}`}>Aggiungine una</Link>
        </p>
      ) : (
        <div className="mt-3">
          <DayPicker days={days} value={dayId} onChange={setDayId} />
        </div>
      )}

      {day && (
        <section className="mt-4 rounded-card bg-lime p-5 text-lime-ink">
          <h2 className="text-3xl font-semibold leading-tight">{day.nome}</h2>
          <p className="opacity-70">{n} {n === 1 ? 'esercizio' : 'esercizi'}</p>
          {active ? (
            <Link to="/sessione" className="mt-5 flex min-h-16 w-full items-center justify-center gap-2 rounded-full bg-bg px-4 py-3 text-center text-lg font-semibold leading-tight text-ink">
              <Icon name="play" /> Riprendi «{active.dayNome}» in corso
            </Link>
          ) : (
            <button
              type="button"
              disabled={n === 0}
              onClick={async () => {
                await startSession(program.id, day.id)
                navigate('/sessione')
              }}
              className="mt-5 flex h-16 w-full items-center justify-center gap-2 rounded-full bg-bg text-xl font-semibold text-ink disabled:opacity-50"
            >
              <Icon name="play" /> Inizia
            </button>
          )}
        </section>
      )}

      {day && (
        <ul className="mt-5 space-y-2">
          {preview?.map(({ t, ex }) => (
            <li key={t.id} className="flex min-h-[56px] items-center justify-between gap-3 rounded-tile bg-surface px-4">
              <span className="min-w-0 py-2 font-medium leading-snug">{ex?.nome}</span>
              <span className="tabular shrink-0 text-muted">{ex ? fmtTemplate(ex.tipo, t) : ''}</span>
            </li>
          ))}
          {preview && n === 0 && (
            <li className="card text-muted">
              Questa giornata è vuota. <Link className="text-lime underline" to={`/programmi/${program.id}/giornate/${day.id}`}>Aggiungi esercizi</Link>
            </li>
          )}
        </ul>
      )}
    </>
  )
}
