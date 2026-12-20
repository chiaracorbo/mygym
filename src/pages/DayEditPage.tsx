import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, templatesOf } from '../db/db'
import { addExercisesToDay, saveOrder } from '../db/programs'
import type { Exercise, ExerciseTemplate } from '../db/types'
import { fmtTemplate } from '../lib/format'
import { ExercisePicker } from '../components/ExercisePicker'
import { Icon } from '../components/Icon'
import { NumberField } from '../components/NumberField'
import { PageHeader } from '../components/PageHeader'
import { SortableList } from '../components/SortableList'

export default function DayEditPage() {
  const { programId = '', dayId = '' } = useParams()
  const day = useLiveQuery(async () => (await db.days.get(dayId)) ?? null, [dayId])
  const templates = useLiveQuery(() => templatesOf(dayId), [dayId]) ?? []
  const exercises = useLiveQuery(() => db.exercises.toArray(), []) ?? []
  const exById = new Map(exercises.map((e) => [e.id, e]))
  const [nome, setNome] = useState('')
  const [picking, setPicking] = useState(false)
  const [open, setOpen] = useState<string | null>(null)
  useEffect(() => { setNome(day?.nome ?? '') }, [day?.nome])

  if (day === undefined) return null
  if (day === null) return <PageHeader title="Giornata non trovata" back={`/programmi/${programId}`} />

  return (
    <>
      <PageHeader title="Giornata" back={`/programmi/${programId}`} />
      <label className="label" htmlFor="nome-giornata">Nome giornata</label>
      <input
        id="nome-giornata"
        className="field mb-6 text-lg font-semibold"
        value={nome}
        onChange={(e) => setNome(e.target.value)}
        onBlur={() => nome.trim() && db.days.update(dayId, { nome: nome.trim() })}
      />
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-xl font-semibold">Esercizi ({templates.length})</h2>
        <button type="button" className="btn-lime" onClick={() => setPicking(true)}>
          <Icon name="plus" /> Aggiungi
        </button>
      </div>
      {templates.length === 0 && <p className="card text-muted">Nessun esercizio. Tocca «Aggiungi» e scegline anche più di uno insieme.</p>}
      <SortableList
        items={templates}
        onReorder={(ids) => saveOrder('templates', ids)}
        render={(t, handle) => {
          const ex = exById.get(t.exerciseId)
          const isOpen = open === t.id
          return (
            <div className="rounded-tile bg-surface p-2">
              <div className="flex items-center gap-1">
                {handle}
                <button
                  type="button"
                  className="flex min-h-[56px] flex-1 items-center gap-3 px-1 text-left"
                  aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? null : t.id)}
                >
                  <span className="flex-1">
                    <span className="block font-semibold leading-snug">{ex?.nome ?? 'Esercizio eliminato'}</span>
                    <span className="tabular text-muted">{ex ? fmtTemplate(ex.tipo, t) : ''}</span>
                  </span>
                  <Icon name="down" className={`text-muted transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>
              </div>
              {isOpen && ex && <TemplateEditor t={t} ex={ex} />}
            </div>
          )
        }}
      />
      {picking && (
        <ExercisePicker
          onClose={() => setPicking(false)}
          onPick={async (exs: Exercise[]) => {
            await addExercisesToDay(dayId, exs)
            setPicking(false)
          }}
        />
      )}
    </>
  )
}

function TemplateEditor({ t, ex }: { t: ExerciseTemplate; ex: Exercise }) {
  const set = (patch: Partial<ExerciseTemplate>) => db.templates.update(t.id, patch)
  const [note, setNote] = useState(t.note ?? '')
  return (
    <div className="space-y-4 px-2 pb-3 pt-2">
      {ex.tipo === 'forza' ? (
        <>
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Serie" value={t.serie} onChange={(v) => set({ serie: v })} />
            <NumberField label="Ripetizioni" value={t.ripetizioni} onChange={(v) => set({ ripetizioni: v })} />
          </div>
          <NumberField label="Peso" suffix="kg" decimal step={2.5} value={t.pesoKg} onChange={(v) => set({ pesoKg: v })} />
        </>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <NumberField label="Durata" suffix="min" value={t.durataMin} onChange={(v) => set({ durataMin: v })} step={5} />
          <NumberField label="Distanza" suffix="km" decimal step={0.5} value={t.distanzaKm} onChange={(v) => set({ distanzaKm: v })} />
        </div>
      )}
      <NumberField label="Recupero (vuoto = predefinito)" suffix="s" step={15} value={t.recuperoSec} onChange={(v) => set({ recuperoSec: v })} />
      <div>
        <label className="label" htmlFor={`note-${t.id}`}>Note</label>
        <input id={`note-${t.id}`} className="field" value={note} onChange={(e) => setNote(e.target.value)} onBlur={() => set({ note: note.trim() || undefined })} />
      </div>
      <div className="flex gap-3">
        <Link to={`/libreria/${ex.id}`} className="btn-dark flex-1">
          <Icon name="info" /> Tutorial
        </Link>
        <button type="button" className="btn-danger flex-1" onClick={() => db.templates.delete(t.id)}>
          <Icon name="trash" /> Rimuovi
        </button>
      </div>
    </div>
  )
}
