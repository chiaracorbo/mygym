import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, templatesOf } from '../db/db'
import type { Session } from '../db/types'
import { progress } from '../lib/session'
import { diffWithProgram, type Modifica } from '../lib/sessionEdit'
import { Icon } from './Icon'

function describe(m: Modifica): string {
  switch (m.tipo) {
    case 'valori':
      return `${m.nome}: ${m.cambi.join(', ')}`
    case 'aggiunto':
      return `Aggiungi «${m.nome}» al programma`
    case 'rimosso':
      return `Togli «${m.nome}» dal programma`
    case 'ordine':
      return 'Usa l\'ordine degli esercizi di oggi'
    case 'nota':
      return m.note ? `${m.nome}: salva la nota di oggi` : `${m.nome}: togli la nota`
  }
}

/**
 * Riepilogo prima di chiudere la sessione. Elenca le differenze dal programma,
 * tutte non spuntate: il programma cambia solo per le voci che spunto.
 */
export function EndSessionSheet({ s, onCancel, onConfirm }: { s: Session; onCancel: () => void; onConfirm: (applica: Modifica[]) => void }) {
  const diff = useLiveQuery(async () => ((await db.days.get(s.dayId)) ? diffWithProgram(s, await templatesOf(s.dayId)) : []), [s])
  const [chosen, setChosen] = useState<Set<string>>(new Set())
  const [busy, setBusy] = useState(false)
  const { fatti, totale } = progress(s)
  const all = diff ?? []
  const allOn = all.length > 0 && all.every((m) => chosen.has(m.key))
  const toggle = (k: string) => setChosen((c) => { const n = new Set(c); if (n.has(k)) n.delete(k); else n.add(k); return n })

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/70" role="dialog" aria-modal="true" aria-labelledby="termina-titolo">
      <div className="mx-auto max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-t-card bg-surface px-5 pt-5" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 20px)' }}>
        <h2 id="termina-titolo" className="text-2xl font-semibold">Termina allenamento</h2>
        <p className="tabular mt-1 text-muted">
          {totale === 0 ? 'Nessun esercizio in elenco.' : fatti === totale ? totale === 1 ? 'Hai fatto l\'esercizio.' : `Hai fatto tutti i ${totale} esercizi.` : `Hai fatto ${fatti} ${fatti === 1 ? 'esercizio' : 'esercizi'} su ${totale}.`}
        </p>

        {all.length > 0 && (
          <section className="mt-5">
            <div className="mb-2 flex items-center justify-between gap-3">
              <h3 className="font-semibold">Applica anche al programma?</h3>
              <button
                type="button"
                className="min-h-touch shrink-0 rounded-full px-3 text-sm font-semibold text-lime"
                onClick={() => setChosen(allOn ? new Set() : new Set(all.map((m) => m.key)))}
              >
                {allOn ? 'Nessuna' : 'Seleziona tutte'}
              </button>
            </div>
            <p className="mb-3 text-sm text-muted">Le modifiche di oggi vanno comunque nello storico. Il programma cambia solo per le voci che spunti.</p>
            <ul className="space-y-2">
              {all.map((m) => {
                const on = chosen.has(m.key)
                return (
                  <li key={m.key}>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={on}
                      onClick={() => toggle(m.key)}
                      className={`flex min-h-[56px] w-full items-center gap-3 rounded-tile px-3 py-2 text-left ${on ? 'bg-lime/15' : 'bg-raised'}`}
                    >
                      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${on ? 'bg-lime text-lime-ink' : 'border-2 border-line text-transparent'}`}>
                        <Icon name="check" size={18} />
                      </span>
                      <span className="tabular">{describe(m)}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        )}

        <div className="mt-6 grid grid-cols-2 gap-3">
          <button type="button" className="btn-dark h-14" onClick={onCancel}>
            Continua
          </button>
          <button
            type="button"
            className="btn-lime h-14 text-lg"
            disabled={busy || diff === undefined}
            onClick={() => {
              setBusy(true)
              onConfirm(all.filter((m) => chosen.has(m.key)))
            }}
          >
            Termina
          </button>
        </div>
      </div>
    </div>
  )
}
