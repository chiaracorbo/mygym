import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { fmtDate } from '../lib/format'
import { progress } from '../lib/session'
import { Icon } from '../components/Icon'
import { PageHeader } from '../components/PageHeader'

export default function HistoryPage() {
  const sessions = useLiveQuery(() => db.sessions.orderBy('data').reverse().filter((s) => s.stato === 'completata').toArray(), [])
  if (!sessions) return null
  return (
    <>
      <PageHeader title="Cronologia" />
      {sessions.length === 0 && <p className="card text-muted">Ancora nessun allenamento completato.</p>}
      <ul className="space-y-2">
        {sessions.map((s) => {
          const { fatti, totale } = progress(s)
          return (
            <li key={s.id}>
              <Link to={`/cronologia/${s.id}`} className="flex min-h-[68px] items-center gap-3 rounded-tile bg-surface px-4 py-2 active:bg-raised">
                <span className="min-w-0 flex-1">
                  <span className="block text-sm text-muted first-letter:uppercase">{fmtDate(s.data)}</span>
                  <span className="block font-semibold leading-snug">{s.dayNome}</span>
                  <span className="block text-sm leading-snug text-muted">{s.groupNome ? `${s.groupNome} · ` : ''}{s.programNome}</span>
                </span>
                <span className="tabular chip bg-raised">{fatti}/{totale}</span>
                <Icon name="chevron" className="text-muted" />
              </Link>
            </li>
          )
        })}
      </ul>
    </>
  )
}
