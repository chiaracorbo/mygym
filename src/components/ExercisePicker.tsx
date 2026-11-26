import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { findOrCreateExercise } from '../db/programs'
import type { Exercise } from '../db/types'
import { normalizeName } from '../lib/format'
import { Icon } from './Icon'

/** Pannello a schermo intero per scegliere uno o più esercizi dalla libreria. */
export function ExercisePicker({ onClose, onPick }: { onClose: () => void; onPick: (exs: Exercise[]) => void }) {
  const all = useLiveQuery(() => db.exercises.orderBy('nome').toArray(), []) ?? []
  const [q, setQ] = useState('')
  const [sel, setSel] = useState<string[]>([])
  const filtered = useMemo(() => {
    const k = normalizeName(q)
    return k ? all.filter((e) => normalizeName(e.nome).includes(k) || normalizeName(e.gruppoMuscolare).includes(k)) : all
  }, [all, q])
  const exact = all.some((e) => normalizeName(e.nome) === normalizeName(q))
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))

  async function createAndSelect(tipo: 'forza' | 'cardio') {
    const ex = await findOrCreateExercise(q, tipo)
    setSel((s) => [...s, ex.id])
    setQ('')
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-bg" role="dialog" aria-modal="true" aria-label="Scegli esercizi">
      <div className="mx-auto flex w-full max-w-xl items-center gap-3 px-4 pt-4">
        <button type="button" className="icon-btn" aria-label="Chiudi" onClick={onClose}>
          <Icon name="close" />
        </button>
        <input autoFocus className="field" placeholder="Cerca o scrivi un nome nuovo" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="mx-auto w-full max-w-xl flex-1 overflow-y-auto px-4 pb-32 pt-3">
        {q.trim() && !exact && (
          <div className="mb-3 flex gap-2">
            <button type="button" className="btn-dark flex-1 text-sm" onClick={() => createAndSelect('forza')}>
              + «{q.trim()}» forza
            </button>
            <button type="button" className="btn-dark flex-1 text-sm" onClick={() => createAndSelect('cardio')}>
              + cardio
            </button>
          </div>
        )}
        <ul className="space-y-2">
          {filtered.map((e) => {
            const on = sel.includes(e.id)
            return (
              <li key={e.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(e.id)}
                  className={`flex min-h-[56px] w-full items-center gap-3 rounded-tile px-4 text-left ${on ? 'bg-lime text-lime-ink' : 'bg-surface'}`}
                >
                  <span className="flex-1">
                    <span className="block font-medium">{e.nome}</span>
                    <span className={`text-sm ${on ? 'text-lime-ink/70' : 'text-muted'}`}>{e.gruppoMuscolare}</span>
                  </span>
                  {on && <span className="tabular font-semibold">{sel.indexOf(e.id) + 1}</span>}
                </button>
              </li>
            )
          })}
        </ul>
      </div>
      <div className="fixed inset-x-0 bottom-0 border-t border-line bg-bg px-4 py-3" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 12px)' }}>
        <button
          type="button"
          disabled={sel.length === 0}
          className="btn-lime mx-auto flex h-14 w-full max-w-xl text-lg"
          onClick={() => onPick(sel.map((id) => all.find((e) => e.id === id)!).filter(Boolean))}
        >
          Aggiungi {sel.length > 0 ? `(${sel.length})` : ''}
        </button>
      </div>
    </div>
  )
}
