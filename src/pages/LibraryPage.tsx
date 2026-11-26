import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { normalizeName } from '../lib/format'
import { Icon } from '../components/Icon'
import { PageHeader } from '../components/PageHeader'

export default function LibraryPage() {
  const all = useLiveQuery(() => db.exercises.orderBy('nome').toArray(), []) ?? []
  const [q, setQ] = useState('')
  const [gruppo, setGruppo] = useState<string | null>(null)
  const gruppi = useMemo(() => [...new Set(all.map((e) => e.gruppoMuscolare))].sort((a, b) => a.localeCompare(b, 'it')), [all])
  const list = all.filter(
    (e) => (!gruppo || e.gruppoMuscolare === gruppo) && (!q || normalizeName(e.nome).includes(normalizeName(q))),
  )

  return (
    <>
      <PageHeader
        title="Libreria"
        action={
          <Link to="/libreria/nuovo" className="icon-btn bg-lime text-lime-ink" aria-label="Nuovo esercizio">
            <Icon name="plus" />
          </Link>
        }
      />
      <input className="field mb-3" type="search" placeholder="Cerca esercizio" aria-label="Cerca esercizio" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4">
        {[null, ...gruppi].map((g) => (
          <button
            key={g ?? 'tutti'}
            type="button"
            aria-pressed={gruppo === g}
            onClick={() => setGruppo(g)}
            className={`min-h-touch shrink-0 rounded-full px-4 font-medium ${gruppo === g ? 'bg-lime text-lime-ink' : 'bg-surface'}`}
          >
            {g ?? 'Tutti'}
          </button>
        ))}
      </div>
      <ul className="space-y-2">
        {list.map((e) => (
          <li key={e.id}>
            <Link to={`/libreria/${e.id}`} className="flex min-h-[60px] items-center gap-3 rounded-tile bg-surface px-4 active:bg-raised">
              <span className="flex-1">
                <span className="block font-medium">{e.nome}</span>
                <span className="text-sm text-muted">
                  {e.gruppoMuscolare}
                  {e.tutorial.passi.length === 0 && ' · senza tutorial'}
                </span>
              </span>
              <Icon name="chevron" className="text-muted" />
            </Link>
          </li>
        ))}
        {list.length === 0 && <li className="card text-muted">Nessun esercizio trovato.</li>}
      </ul>
    </>
  )
}
