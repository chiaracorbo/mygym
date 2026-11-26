import { useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { fmtDate, fmtNum, fmtSessionExercise, fmtTime } from '../lib/format'
import { progress } from '../lib/session'
import { Icon } from '../components/Icon'
import { PageHeader } from '../components/PageHeader'
import { ProgressRing } from '../components/ProgressRing'

export default function HistoryDetailPage() {
  const { sessionId = '' } = useParams()
  const navigate = useNavigate()
  const s = useLiveQuery(async () => (await db.sessions.get(sessionId)) ?? null, [sessionId])
  if (s === undefined) return null
  if (s === null) return <PageHeader title="Sessione non trovata" back="/cronologia" />
  const { fatti, totale } = progress(s)
  const durata = s.finitaIl ? Math.round((s.finitaIl - s.data) / 60_000) : undefined

  return (
    <>
      <PageHeader title="Sessione" back="/cronologia" />
      <section className="card mb-4 flex items-center gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-sm text-muted first-letter:uppercase">{fmtDate(s.data)}</p>
          <h2 className="truncate text-2xl font-semibold">{s.dayNome}</h2>
          <p className="truncate text-muted">{s.programNome}</p>
          <p className="tabular mt-1 text-sm text-muted">
            {fmtTime(s.data)}
            {s.finitaIl && ` – ${fmtTime(s.finitaIl)}`}
            {durata !== undefined && ` · ${durata} min`}
          </p>
        </div>
        <ProgressRing done={fatti} total={totale} />
      </section>
      <ul className="space-y-2">
        {s.esercizi.map((e, i) => (
          <li key={i} className="flex min-h-[60px] items-center gap-3 rounded-tile bg-surface px-4 py-2">
            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${e.completato ? 'bg-lime text-lime-ink' : 'bg-raised text-muted'}`}>
              <Icon name={e.completato ? 'check' : 'minus'} size={18} />
            </span>
            <span className="min-w-0 flex-1">
              <span className={`block truncate font-medium ${e.completato ? '' : 'text-muted'}`}>{e.nome}</span>
              <span className="tabular block text-sm text-muted">
                {fmtSessionExercise(e)}
                {e.tipo === 'forza' && e.pesoKgTarget !== e.pesoKgEffettivo && ` (programma: ${fmtNum(e.pesoKgTarget) || '0'} kg)`}
              </span>
            </span>
            <span className="sr-only">{e.completato ? 'fatto' : 'non fatto'}</span>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="btn-danger mt-6 w-full"
        onClick={async () => {
          if (!confirm('Eliminare questa sessione dallo storico?')) return
          await db.sessions.delete(s.id)
          navigate('/cronologia', { replace: true })
        }}
      >
        <Icon name="trash" /> Elimina dallo storico
      </button>
    </>
  )
}
