import { Link, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { createProgram, createSampleProgram, deleteProgram, duplicateProgram } from '../db/programs'
import { Icon } from '../components/Icon'
import { PageHeader } from '../components/PageHeader'

export default function ProgramsPage() {
  const navigate = useNavigate()
  const programs = useLiveQuery(() => db.programs.orderBy('creatoIl').reverse().toArray(), [])
  const days = useLiveQuery(() => db.days.toArray(), []) ?? []

  async function nuovo() {
    const id = await createProgram('Nuovo programma', 3)
    navigate(`/programmi/${id}`)
  }

  return (
    <>
      <PageHeader title="Programmi" />
      <div className="mb-5 grid grid-cols-2 gap-3">
        <button type="button" className="btn-lime h-14" onClick={nuovo}>
          <Icon name="plus" /> Nuovo
        </button>
        <Link to="/importa" className="btn-dark h-14">
          <Icon name="upload" /> Import rapido
        </Link>
      </div>
      {programs && programs.length === 0 && (
        <div className="card text-muted">
          <p>Nessun programma. Creane uno nuovo, incollane uno con l'import rapido oppure prova l'app con un programma di esempio inventato.</p>
          <button type="button" className="btn-dark mt-4 w-full" onClick={async () => navigate(`/programmi/${await createSampleProgram()}`)}>
            Crea programma di esempio
          </button>
        </div>
      )}
      <ul className="space-y-3">
        {programs?.map((p) => {
          const n = days.filter((d) => d.programId === p.id).length
          return (
            <li key={p.id} className="card flex items-center gap-2 p-3 pl-5">
              <Link to={`/programmi/${p.id}`} className="min-h-touch flex-1 py-1">
                <span className="block text-lg font-semibold">{p.nome}</span>
                <span className="text-sm text-muted">
                  {n} {n === 1 ? 'giornata' : 'giornate'}
                </span>
              </Link>
              <button type="button" className="icon-btn" aria-label={`Duplica ${p.nome}`} onClick={() => duplicateProgram(p.id)}>
                <Icon name="copy" />
              </button>
              <button
                type="button"
                className="icon-btn text-danger"
                aria-label={`Elimina ${p.nome}`}
                onClick={() => {
                  if (confirm(`Eliminare il programma «${p.nome}»? Lo storico delle sessioni resta.`)) deleteProgram(p.id)
                }}
              >
                <Icon name="trash" />
              </button>
            </li>
          )
        })}
      </ul>
    </>
  )
}
