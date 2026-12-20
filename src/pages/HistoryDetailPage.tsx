import { useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { fmtDate, fmtSessionExercise, fmtSet, fmtTarget, fmtTime } from '../lib/format'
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
          <h2 className="text-2xl font-semibold leading-tight">{s.dayNome}</h2>
          <p className="leading-snug text-muted">{s.groupNome ? `${s.groupNome} · ` : ''}{s.programNome}</p>
          <p className="tabular mt-1 text-sm text-muted">
            {fmtTime(s.data)}
            {s.finitaIl && ` – ${fmtTime(s.finitaIl)}`}
            {durata !== undefined && ` · ${durata} min`}
          </p>
        </div>
        <ProgressRing done={fatti} total={totale} />
      </section>
      <ul className="space-y-2">
        {s.esercizi.map((e) => (
          <li key={e.id} className="rounded-tile bg-surface px-4 py-3">
            <div className="flex items-center gap-3">
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${e.completato ? 'bg-lime text-lime-ink' : 'bg-raised text-muted'}`}>
                <Icon name={e.completato ? 'check' : 'minus'} size={18} />
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block font-medium leading-snug ${e.completato ? '' : 'text-muted'}`}>{e.nome}</span>
                {!e.programma && <span className="block text-sm text-lime">Aggiunto durante la sessione</span>}
                {e.tipo === 'cardio' && <span className="tabular block text-sm text-muted">{fmtSessionExercise(e)}</span>}
                {e.tipo === 'forza' && e.programma && (
                  <span className="tabular block text-sm text-muted">
                    Programma: {fmtTarget('forza', { serie: e.programma.serie, ripetizioni: e.programma.ripetizioni, pesoKg: e.programma.pesoKg })}
                  </span>
                )}
              </span>
              <span className="sr-only">{e.completato ? 'fatto' : 'non fatto'}</span>
            </div>
            {e.tipo === 'forza' && e.serie.length > 0 && (
              <ol className="tabular mt-2 grid grid-cols-2 gap-x-3 gap-y-1 pl-11 text-sm">
                {e.serie.map((x) => (
                  <li key={x.numero} className={x.completata ? '' : 'text-muted'}>
                    <span className="text-muted">S{x.numero}</span> {fmtSet(x)}
                    {x.completata ? <span className="sr-only"> completata</span> : <span className="sr-only"> non completata</span>}
                  </li>
                ))}
              </ol>
            )}
          </li>
        ))}
      </ul>
      {s.rimossi && s.rimossi.length > 0 && (
        <p className="mt-3 text-sm text-muted">Tolti durante la sessione: {s.rimossi.map((r) => r.nome).join(', ')}.</p>
      )}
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
