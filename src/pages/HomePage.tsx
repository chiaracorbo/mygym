import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { activeSession, allGroups, db } from '../db/db'
import { discardSession } from '../db/sessions'
import { groupKeyOf, groupPrograms, SENZA_GRUPPO } from '../lib/groups'
import { progress } from '../lib/session'
import { Icon } from '../components/Icon'
import { ProgressRing } from '../components/ProgressRing'

/**
 * Home, livello 1 di 3: elenco dei gruppi. Tocco un gruppo → i suoi programmi →
 * il programma con giornate ed esercizi e "Inizia".
 */
export default function HomePage() {
  const active = useLiveQuery(() => activeSession(), [])
  const sections = useLiveQuery(async () => groupPrograms(await allGroups(), await db.programs.toArray(), { vuoti: false }), [])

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

  return (
    <>
      <Header />
      <h2 className="mb-3 text-xl font-semibold">Gruppi</h2>
      <ul className="space-y-3">
        {sections.map(({ group, programs }) => (
          <li key={groupKeyOf(group?.id)}>
            <Link
              to={`/allenamento/gruppo/${groupKeyOf(group?.id)}`}
              className="flex min-h-[72px] items-center gap-3 rounded-card bg-surface px-5 py-3 active:bg-raised"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-semibold leading-snug">{group?.nome ?? SENZA_GRUPPO}</span>
                <span className="block text-sm leading-snug text-muted">
                  {programs.length} {programs.length === 1 ? 'programma' : 'programmi'} · {programs.map((p) => p.nome).join(', ')}
                </span>
              </span>
              <Icon name="chevron" className="shrink-0 text-muted" />
            </Link>
          </li>
        ))}
      </ul>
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
