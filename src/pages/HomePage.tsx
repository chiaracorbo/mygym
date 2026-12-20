import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { activeSession, allGroups, db, getKv, KV, templatesOf } from '../db/db'
import { discardSession, startSession } from '../db/sessions'
import type { Day } from '../db/types'
import { fmtTemplate } from '../lib/format'
import { groupPrograms, SENZA_GRUPPO } from '../lib/groups'
import { progress, suggestDay } from '../lib/session'
import { Icon } from '../components/Icon'
import { ProgressRing } from '../components/ProgressRing'

/** Chiave di un gruppo nella home: il suo id, o '' per "Senza gruppo". */
const keyOf = (groupId: string | null | undefined) => groupId ?? ''

export default function HomePage() {
  const navigate = useNavigate()
  const active = useLiveQuery(() => activeSession(), [])
  const sections = useLiveQuery(async () => groupPrograms(await allGroups(), await db.programs.toArray(), { vuoti: false }), [])
  const lastProgram = useLiveQuery(async () => (await getKv<string>(KV.ultimoProgramma)) ?? null, [])
  const history = useLiveQuery(() => db.sessions.where('stato').equals('completata').toArray(), []) ?? []
  const [groupKey, setGroupKey] = useState<string>()
  const [sel, setSel] = useState<{ programId: string; dayId: string }>()

  // Gruppo predefinito: quello dell'ultimo programma usato, altrimenti il primo.
  useEffect(() => {
    if (!sections?.length || lastProgram === undefined) return
    if (groupKey !== undefined && sections.some((x) => keyOf(x.group?.id) === groupKey)) return
    const withLast = sections.find((x) => x.programs.some((p) => p.id === lastProgram))
    setGroupKey(keyOf((withLast ?? sections[0]).group?.id))
  }, [sections, lastProgram, groupKey])

  const section = sections?.find((x) => keyOf(x.group?.id) === groupKey)
  const programIds = useMemo(() => section?.programs.map((p) => p.id) ?? [], [section])

  // Giornate dei programmi del gruppo, con il numero di esercizi.
  const groupDays = useLiveQuery(async () => {
    const days = await db.days.where('programId').anyOf(programIds).toArray()
    const ts = await db.templates.where('dayId').anyOf(days.map((d) => d.id)).toArray()
    const count = new Map<string, number>()
    for (const t of ts) count.set(t.dayId, (count.get(t.dayId) ?? 0) + 1)
    return { days, count }
  }, [programIds.join()])

  const byProgram = useMemo(() => {
    const m = new Map<string, Day[]>()
    for (const id of programIds) m.set(id, (groupDays?.days ?? []).filter((d) => d.programId === id).sort((a, b) => a.ordine - b.ordine))
    return m
  }, [programIds, groupDays])

  // Giornata predefinita: nel programma usato per ultimo (o nel primo del gruppo), la successiva all'ultima fatta.
  useEffect(() => {
    if (!groupDays || !section) return
    if (sel && byProgram.get(sel.programId)?.some((d) => d.id === sel.dayId)) return
    const prog = section.programs.find((p) => p.id === lastProgram && byProgram.get(p.id)?.length) ?? section.programs.find((p) => byProgram.get(p.id)?.length)
    const day = prog ? suggestDay(byProgram.get(prog.id)!, history, prog.id) : undefined
    setSel(prog && day ? { programId: prog.id, dayId: day.id } : undefined)
  }, [groupDays, section, byProgram, sel, lastProgram, history])

  const preview = useLiveQuery(async () => {
    if (!sel) return []
    const ts = await templatesOf(sel.dayId)
    const exs = new Map((await db.exercises.bulkGet(ts.map((t) => t.exerciseId))).filter(Boolean).map((e) => [e!.id, e!]))
    return ts.map((t) => ({ t, ex: exs.get(t.exerciseId) }))
  }, [sel?.dayId]) ?? []

  if (active === undefined || sections === undefined) return null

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

  if (sections.length === 0) {
    return (
      <>
        <Header />
        <section className="card">
          <h2 className="text-xl font-semibold">Nessun programma</h2>
          <p className="mt-1 text-muted">Crea il primo programma per iniziare.</p>
          <Link to="/programmi" className="btn-lime mt-4 h-14 w-full">Vai ai programmi</Link>
        </section>
      </>
    )
  }

  const program = section?.programs.find((p) => p.id === sel?.programId)
  const day = sel ? byProgram.get(sel.programId)?.find((d) => d.id === sel.dayId) : undefined

  return (
    <>
      <Header />
      {sections.length > 1 && (
        <div role="radiogroup" aria-label="Gruppo" className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1">
          {sections.map(({ group }) => {
            const k = keyOf(group?.id)
            const on = k === groupKey
            return (
              <button
                key={k || 'senza'}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => {
                  setGroupKey(k)
                  setSel(undefined)
                }}
                className={`min-h-touch max-w-[70vw] shrink-0 rounded-full px-5 py-2 font-semibold leading-tight ${on ? 'bg-ink text-bg' : 'bg-surface text-ink active:bg-raised'}`}
              >
                {group?.nome ?? SENZA_GRUPPO}
              </button>
            )
          })}
        </div>
      )}

      <div className="space-y-5">
        {section?.programs.map((p) => {
          const days = byProgram.get(p.id) ?? []
          return (
            <section key={p.id} aria-label={p.nome}>
              <h2 className="mb-2 text-sm font-semibold uppercase leading-snug tracking-wide text-muted">{p.nome}</h2>
              {days.length === 0 ? (
                <p className="card text-muted">Nessuna giornata. <Link className="text-lime underline" to={`/programmi/${p.id}`}>Aggiungine una</Link></p>
              ) : (
                <div role="radiogroup" aria-label={`Giornate di ${p.nome}`} className="space-y-2">
                  {days.map((d, i) => {
                    const on = sel?.dayId === d.id
                    const n = groupDays?.count.get(d.id) ?? 0
                    return (
                      <button
                        key={d.id}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => setSel({ programId: p.id, dayId: d.id })}
                        className={`flex min-h-[60px] w-full items-center gap-3 rounded-tile px-3 py-2 text-left ${on ? 'bg-raised ring-2 ring-lime' : 'bg-surface active:bg-raised'}`}
                      >
                        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-semibold ${on ? 'bg-lime text-lime-ink' : 'bg-raised'}`}>
                          {String.fromCharCode(65 + i)}
                        </span>
                        <span className="min-w-0 flex-1 font-semibold leading-snug">{d.nome}</span>
                        <span className="tabular shrink-0 text-sm text-muted">
                          {n} {n === 1 ? 'esercizio' : 'esercizi'}
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}
            </section>
          )
        })}
      </div>

      {day && program && (
        <section className="mt-5 rounded-card bg-lime p-5 text-lime-ink">
          <p className="text-sm font-medium leading-snug opacity-70">{program.nome}</p>
          <h2 className="text-3xl font-semibold leading-tight">{day.nome}</h2>
          <p className="opacity-70">{preview.length} {preview.length === 1 ? 'esercizio' : 'esercizi'}</p>
          <button
            type="button"
            disabled={preview.length === 0}
            onClick={async () => {
              await startSession(program.id, day.id)
              navigate('/sessione')
            }}
            className="mt-5 flex h-16 w-full items-center justify-center gap-2 rounded-full bg-bg text-xl font-semibold text-ink disabled:opacity-50"
          >
            <Icon name="play" /> Inizia
          </button>
        </section>
      )}

      {day && (
        <ul className="mt-5 space-y-2">
          {preview.map(({ t, ex }) => (
            <li key={t.id} className="flex min-h-[56px] items-center justify-between gap-3 rounded-tile bg-surface px-4">
              <span className="min-w-0 py-2 font-medium leading-snug">{ex?.nome}</span>
              <span className="tabular shrink-0 text-muted">{ex ? fmtTemplate(ex.tipo, t) : ''}</span>
            </li>
          ))}
          {preview.length === 0 && program && (
            <li className="card text-muted">
              Questa giornata è vuota. <Link className="text-lime underline" to={`/programmi/${program.id}/giornate/${day.id}`}>Aggiungi esercizi</Link>
            </li>
          )}
        </ul>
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
