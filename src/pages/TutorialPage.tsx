import { Link, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { Icon } from '../components/Icon'
import { PageHeader } from '../components/PageHeader'
import { ImagePlaceholder, StoredImg } from '../components/StoredImg'

/** Tutorial di un esercizio: tutto da IndexedDB, quindi disponibile offline. */
export default function TutorialPage() {
  const { exerciseId = '' } = useParams()
  const ex = useLiveQuery(async () => (await db.exercises.get(exerciseId)) ?? null, [exerciseId])
  if (ex === undefined) return null
  if (ex === null) return <PageHeader title="Esercizio non trovato" back />
  const { preparazione, passi, erroriComuni, immagini } = ex.tutorial
  const vuoto = !preparazione.length && !passi.length && !erroriComuni.length

  return (
    <>
      <PageHeader
        title={ex.nome}
        back
        action={
          <Link to={`/libreria/${ex.id}/modifica`} className="icon-btn" aria-label="Modifica esercizio">
            <Icon name="edit" />
          </Link>
        }
      />
      <p className="mb-4 flex gap-2">
        <span className="chip bg-surface">{ex.gruppoMuscolare}</span>
        <span className="chip bg-surface">{ex.tipo === 'forza' ? 'Forza' : 'Cardio'}</span>
      </p>
      <div className="mb-5 space-y-3">
        {immagini.length ? immagini.map((id) => <StoredImg key={id} id={id} alt={`Esecuzione di ${ex.nome}`} />) : <ImagePlaceholder />}
      </div>
      {vuoto && (
        <p className="card text-muted">
          Nessun tutorial. <Link to={`/libreria/${ex.id}/modifica`} className="text-lime underline">Scrivine uno</Link>.
        </p>
      )}
      <Section title="Preparazione" items={preparazione} />
      <Section title="Esecuzione" items={passi} numbered />
      <Section title="Errori comuni" items={erroriComuni} warn />
    </>
  )
}

function Section({ title, items, numbered, warn }: { title: string; items: string[]; numbered?: boolean; warn?: boolean }) {
  if (!items.length) return null
  return (
    <section className="card mb-3">
      <h2 className="mb-3 text-xl font-semibold">{title}</h2>
      <ol className="space-y-3 text-lg leading-snug">
        {items.map((t, i) => (
          <li key={i} className="flex gap-3">
            <span
              aria-hidden="true"
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-base font-semibold ${warn ? 'bg-raised text-danger' : numbered ? 'bg-lime text-lime-ink' : 'bg-raised'}`}
            >
              {warn ? '!' : numbered ? i + 1 : '•'}
            </span>
            <span>{t}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}
