import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { allGroups, db, daysOf } from '../db/db'
import { moveProgram } from '../db/groups'
import { SENZA_GRUPPO } from '../lib/groups'
import { addDay, deleteDay, deleteProgram, duplicateProgram, saveOrder } from '../db/programs'
import { Icon } from '../components/Icon'
import { PageHeader } from '../components/PageHeader'
import { SortableList } from '../components/SortableList'

export default function ProgramEditPage() {
  const { programId = '' } = useParams()
  const navigate = useNavigate()
  const program = useLiveQuery(async () => (await db.programs.get(programId)) ?? null, [programId])
  const days = useLiveQuery(() => daysOf(programId), [programId]) ?? []
  const groups = useLiveQuery(() => allGroups(), []) ?? []
  const counts = useLiveQuery(async () => {
    const out: Record<string, number> = {}
    for (const d of await daysOf(programId)) out[d.id] = await db.templates.where('dayId').equals(d.id).count()
    return out
  }, [programId]) ?? {}
  const [nome, setNome] = useState('')
  useEffect(() => { setNome(program?.nome ?? '') }, [program?.nome])

  if (program === undefined) return null
  if (program === null) return <PageHeader title="Programma non trovato" back="/programmi" />

  return (
    <>
      <PageHeader title="Programma" back="/programmi" />
      <label className="label" htmlFor="nome-programma">Nome</label>
      <input
        id="nome-programma"
        className="field mb-4 text-lg font-semibold"
        value={nome}
        onChange={(e) => setNome(e.target.value)}
        onBlur={() => nome.trim() && db.programs.update(programId, { nome: nome.trim() })}
      />
      <label className="label" htmlFor="gruppo-programma">Gruppo</label>
      <select
        id="gruppo-programma"
        className="field mb-6 appearance-none text-base"
        value={program.groupId && groups.some((g) => g.id === program.groupId) ? program.groupId : ''}
        onChange={(e) => moveProgram(programId, e.target.value || undefined)}
      >
        {groups.map((g) => (
          <option key={g.id} value={g.id}>{g.nome}</option>
        ))}
        <option value="">{SENZA_GRUPPO}</option>
      </select>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-xl font-semibold">Giornate</h2>
        <button type="button" className="btn-dark" onClick={async () => navigate(`/programmi/${programId}/giornate/${await addDay(programId)}`)}>
          <Icon name="plus" /> Giornata
        </button>
      </div>
      <SortableList
        items={days}
        onReorder={(ids) => saveOrder('days', ids)}
        render={(d, handle) => (
          <div className="flex items-center gap-1 rounded-tile bg-surface p-2">
            {handle}
            <Link to={`/programmi/${programId}/giornate/${d.id}`} className="flex min-h-[56px] flex-1 items-center gap-3 px-1">
              <span className="flex-1">
                <span className="block font-semibold">{d.nome}</span>
                <span className="text-sm text-muted">{counts[d.id] ?? 0} esercizi</span>
              </span>
              <Icon name="chevron" className="text-muted" />
            </Link>
            <button
              type="button"
              className="icon-btn text-danger"
              aria-label={`Elimina ${d.nome}`}
              onClick={() => confirm(`Eliminare «${d.nome}» e i suoi esercizi?`) && deleteDay(d.id)}
            >
              <Icon name="trash" />
            </button>
          </div>
        )}
      />
      <div className="mt-8 grid grid-cols-2 gap-3">
        <button type="button" className="btn-dark" onClick={async () => { const id = await duplicateProgram(programId); if (id) navigate(`/programmi/${id}`) }}>
          <Icon name="copy" /> Duplica
        </button>
        <button
          type="button"
          className="btn-danger"
          onClick={async () => {
            if (confirm(`Eliminare il programma «${program.nome}»? Lo storico delle sessioni resta.`)) {
              await deleteProgram(programId)
              navigate('/programmi')
            }
          }}
        >
          <Icon name="trash" /> Elimina
        </button>
      </div>
    </>
  )
}
