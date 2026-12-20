import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { activeSession, allGroups, daysOf, db, getKv, KV, templatesOf } from '../db/db'
import { discardSession, startSession } from '../db/sessions'
import { fmtTemplate } from '../lib/format'
import { groupPrograms, SENZA_GRUPPO } from '../lib/groups'
import { progress, suggestDay } from '../lib/session'
import { DayPicker } from '../components/DayPicker'
import { Icon } from '../components/Icon'
import { ProgressRing } from '../components/ProgressRing'
import { Sheet } from '../components/Sheet'

export default function HomePage() {
  const navigate = useNavigate()
  const active = useLiveQuery(() => activeSession(), [])
  const sections = useLiveQuery(async () => groupPrograms(await allGroups(), await db.programs.toArray(), { vuoti: false }), [])
  const programs = sections?.flatMap((x) => x.programs)
  const [programId, setProgramId] = useState<string>()
  const [dayId, setDayId] = useState<string>()
  const [scelta, setScelta] = useState(false)

  // Programma predefinito: l'ultimo usato (e quindi il suo gruppo), altrimenti il primo.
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

  if (active === undefined || programs === undefined || sections === undefined) return null

  if (active) {
    const { fatti, totale } = progress(active)
    return (
      <>
        <Header />
        <section className="rounded-card bg-lime p-5 text-lime-ink">
          <div className="flex items-center gap-4">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium opacity-70">Allenamento in corso</p>
              <h2 className="text-2xl font-semibold leading-tight">{active.dayNome}</h2>
              <p className="leading-snug opacity-70">{active.programNome}</p>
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
        <ProgramSelector
          sections={sections}
          programId={programId}
          open={scelta}
          onOpen={() => setScelta(true)}
          onClose={() => setScelta(false)}
          onChange={(id) => {
            setProgramId(id)
            setDayId(undefined)
            setScelta(false)
          }}
        />
      )}
      {days.length > 0 ? (
        <>
          <DayPicker days={days} value={dayId} onChange={setDayId} />
          {day && (
            <section className="mt-4 rounded-card bg-lime p-5 text-lime-ink">
              <p className="text-sm font-medium opacity-70">{programs.find((p) => p.id === programId)?.nome}</p>
              <h2 className="text-3xl font-semibold leading-tight">{day.nome}</h2>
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
                <span className="min-w-0 py-2 font-medium leading-snug">{ex?.nome}</span>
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

/**
 * Pulsante "Gruppo · Programma" che apre un pannello con i gruppi e i loro
 * programmi. Di solito resta com'è: la home riapre l'ultimo programma usato.
 */
function ProgramSelector({
  sections,
  programId,
  open,
  onOpen,
  onClose,
  onChange,
}: {
  sections: ReturnType<typeof groupPrograms>
  programId?: string
  open: boolean
  onOpen: () => void
  onClose: () => void
  onChange: (id: string) => void
}) {
  const cur = sections.find((x) => x.programs.some((p) => p.id === programId))
  const program = cur?.programs.find((p) => p.id === programId)
  const conGruppi = sections.some((x) => x.group)
  return (
    <>
      <button
        type="button"
        onClick={onOpen}
        aria-haspopup="dialog"
        className="mb-4 flex min-h-[56px] w-full items-center gap-3 rounded-tile bg-surface px-4 py-2 text-left active:bg-raised"
      >
        <span className="min-w-0 flex-1">
          {cur?.group && <span className="block text-sm leading-snug text-muted">{cur.group.nome}</span>}
          <span className="block font-semibold leading-snug">{program?.nome ?? 'Scegli il programma'}</span>
        </span>
        <span className="sr-only">Cambia programma</span>
        <Icon name="down" className="shrink-0 text-muted" />
      </button>
      {open && (
        <Sheet title="Programma" onClose={onClose}>
          <div className="space-y-5">
            {sections.map(({ group, programs }) => (
              <section key={group?.id ?? 'senza'}>
                {conGruppi && <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">{group?.nome ?? SENZA_GRUPPO}</h3>}
                <div role="radiogroup" aria-label={group?.nome ?? SENZA_GRUPPO} className="space-y-2">
                  {programs.map((p) => {
                    const on = p.id === programId
                    return (
                      <button
                        key={p.id}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => onChange(p.id)}
                        className={`flex min-h-[56px] w-full items-center gap-3 rounded-tile px-4 py-2 text-left font-semibold leading-snug ${on ? 'bg-lime text-lime-ink' : 'bg-raised text-ink active:bg-line'}`}
                      >
                        <span className="min-w-0 flex-1">{p.nome}</span>
                        {on && <Icon name="check" className="shrink-0" />}
                      </button>
                    )
                  })}
                </div>
              </section>
            ))}
          </div>
        </Sheet>
      )}
    </>
  )
}

