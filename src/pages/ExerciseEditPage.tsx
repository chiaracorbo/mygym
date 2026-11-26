import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { db } from '../db/db'
import { GRUPPI } from '../db/library'
import type { Exercise, TipoEsercizio } from '../db/types'
import { newId } from '../lib/id'
import { toWebp } from '../lib/image'
import { Icon } from '../components/Icon'
import { PageHeader } from '../components/PageHeader'
import { StoredImg } from '../components/StoredImg'

const lines = (s: string) => s.split('\n').map((l) => l.trim()).filter(Boolean)

export default function ExerciseEditPage() {
  const { exerciseId } = useParams()
  const isNew = !exerciseId
  const navigate = useNavigate()
  const fileRef = useRef<HTMLInputElement>(null)
  const [ex, setEx] = useState<Exercise | null>(null)
  const [prep, setPrep] = useState('')
  const [passi, setPassi] = useState('')
  const [errori, setErrori] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  useEffect(() => {
    if (isNew) {
      setEx({ id: newId(), nome: '', gruppoMuscolare: 'Altro', tipo: 'forza', tutorial: { preparazione: [], passi: [], erroriComuni: [], immagini: [] } })
      return
    }
    db.exercises.get(exerciseId!).then((e) => {
      if (!e) return
      setEx(e)
      setPrep(e.tutorial.preparazione.join('\n'))
      setPassi(e.tutorial.passi.join('\n'))
      setErrori(e.tutorial.erroriComuni.join('\n'))
    })
  }, [exerciseId, isNew])

  if (!ex) return null
  const gruppi = GRUPPI.includes(ex.gruppoMuscolare) ? GRUPPI : [...GRUPPI, ex.gruppoMuscolare]

  async function salva() {
    if (!ex!.nome.trim()) return setErr('Il nome è obbligatorio.')
    const out: Exercise = {
      ...ex!,
      nome: ex!.nome.trim(),
      tutorial: { ...ex!.tutorial, preparazione: lines(prep), passi: lines(passi), erroriComuni: lines(errori) },
    }
    await db.exercises.put(out)
    navigate(`/libreria/${out.id}`, { replace: true })
  }

  async function aggiungiImmagini(files: FileList | null) {
    if (!files?.length) return
    setBusy(true)
    setErr('')
    try {
      const ids: string[] = []
      for (const f of Array.from(files)) {
        const { blob, width, height } = await toWebp(f)
        const id = newId()
        await db.images.add({ id, blob, width, height })
        ids.push(id)
      }
      const next = { ...ex!, tutorial: { ...ex!.tutorial, immagini: [...ex!.tutorial.immagini, ...ids] } }
      setEx(next)
      if (!isNew) await db.exercises.update(next.id, { tutorial: { ...next.tutorial } })
    } catch {
      setErr('Non sono riuscita a leggere questa immagine.')
    } finally {
      setBusy(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  async function rimuoviImmagine(id: string) {
    const next = { ...ex!, tutorial: { ...ex!.tutorial, immagini: ex!.tutorial.immagini.filter((x) => x !== id) } }
    setEx(next)
    await db.images.delete(id)
    if (!isNew) await db.exercises.update(next.id, { tutorial: next.tutorial })
  }

  async function elimina() {
    const usato = await db.templates.where('exerciseId').equals(ex!.id).count()
    if (usato > 0) return setErr(`Non posso eliminarlo: è usato in ${usato} giornate di programma.`)
    if (!confirm(`Eliminare «${ex!.nome}» dalla libreria?`)) return
    await db.images.bulkDelete(ex!.tutorial.immagini)
    await db.exercises.delete(ex!.id)
    navigate('/libreria', { replace: true })
  }

  return (
    <>
      <PageHeader title={isNew ? 'Nuovo esercizio' : 'Modifica esercizio'} back />
      <div className="space-y-4">
        <div>
          <label className="label" htmlFor="ex-nome">Nome</label>
          <input id="ex-nome" className="field text-lg font-semibold" value={ex.nome} onChange={(e) => setEx({ ...ex, nome: e.target.value })} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="ex-gruppo">Gruppo muscolare</label>
            <select id="ex-gruppo" className="field" value={ex.gruppoMuscolare} onChange={(e) => setEx({ ...ex, gruppoMuscolare: e.target.value })}>
              {gruppi.map((g) => <option key={g}>{g}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="ex-tipo">Tipo</label>
            <select id="ex-tipo" className="field" value={ex.tipo} onChange={(e) => setEx({ ...ex, tipo: e.target.value as TipoEsercizio })}>
              <option value="forza">Forza</option>
              <option value="cardio">Cardio</option>
            </select>
          </div>
        </div>
        <p className="text-sm text-muted">Tutorial facoltativo: un passo per riga.</p>
        <Area id="prep" label="Preparazione" value={prep} onChange={setPrep} />
        <Area id="passi" label="Esecuzione" value={passi} onChange={setPassi} />
        <Area id="errori" label="Errori comuni" value={errori} onChange={setErrori} />

        <div>
          <span className="label">Immagini (convertite in WebP, max 1200 px)</span>
          <div className="grid grid-cols-2 gap-3">
            {ex.tutorial.immagini.map((id) => (
              <div key={id} className="relative">
                <StoredImg id={id} alt="" />
                <button type="button" aria-label="Rimuovi immagine" className="icon-btn absolute right-2 top-2 bg-bg/80 text-danger" onClick={() => rimuoviImmagine(id)}>
                  <Icon name="trash" />
                </button>
              </div>
            ))}
          </div>
          <input ref={fileRef} type="file" accept="image/*" multiple className="sr-only" id="ex-img" onChange={(e) => aggiungiImmagini(e.target.files)} />
          <label htmlFor="ex-img" className="btn-dark mt-3 w-full cursor-pointer">
            <Icon name="image" /> {busy ? 'Elaborazione…' : 'Aggiungi immagine'}
          </label>
        </div>

        {err && <p className="text-danger" role="alert">{err}</p>}
        <button type="button" className="btn-lime h-14 w-full text-lg" onClick={salva}>Salva</button>
        {!isNew && (
          <button type="button" className="btn-danger w-full" onClick={elimina}>
            <Icon name="trash" /> Elimina dalla libreria
          </button>
        )}
      </div>
    </>
  )
}

function Area({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      <textarea id={id} className="field min-h-[110px] py-3" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  )
}
