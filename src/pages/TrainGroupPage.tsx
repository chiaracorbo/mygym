import { Link, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { allGroups, db } from '../db/db'
import { groupKeyOf, groupPrograms, SENZA_GRUPPO } from '../lib/groups'
import { Icon } from '../components/Icon'
import { PageHeader } from '../components/PageHeader'

/** Allenamento, livello 2 di 3: i programmi di un gruppo. */
export default function TrainGroupPage() {
  const { groupKey = '' } = useParams()
  const sections = useLiveQuery(async () => groupPrograms(await allGroups(), await db.programs.toArray()), [])
  const days = useLiveQuery(() => db.days.toArray(), []) ?? []
  if (sections === undefined) return null
  const section = sections.find((x) => groupKeyOf(x.group?.id) === groupKey)
  const title = section ? (section.group?.nome ?? SENZA_GRUPPO) : 'Gruppo non trovato'

  return (
    <>
      <PageHeader title={title} back="/" />
      {section && section.programs.length === 0 && <p className="card text-muted">Questo gruppo non ha programmi.</p>}
      <ul className="space-y-3">
        {section?.programs.map((p) => {
          const n = days.filter((d) => d.programId === p.id).length
          return (
            <li key={p.id}>
              <Link to={`/allenamento/programma/${p.id}`} className="flex min-h-[72px] items-center gap-3 rounded-card bg-surface px-5 py-3 active:bg-raised">
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-semibold leading-snug">{p.nome}</span>
                  <span className="block text-sm text-muted">
                    {n} {n === 1 ? 'giornata' : 'giornate'}
                  </span>
                </span>
                <Icon name="chevron" className="shrink-0 text-muted" />
              </Link>
            </li>
          )
        })}
      </ul>
    </>
  )
}
