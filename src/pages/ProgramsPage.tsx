import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { allGroups, db } from '../db/db'
import { createGroup, deleteGroup, duplicateGroup, renameGroup } from '../db/groups'
import { createProgram, createSampleProgram, deleteProgram, duplicateProgram, saveOrder } from '../db/programs'
import type { Group, Program } from '../db/types'
import { groupPrograms, SENZA_GRUPPO } from '../lib/groups'
import { Icon } from '../components/Icon'
import { PageHeader } from '../components/PageHeader'
import { Sheet } from '../components/Sheet'
import { SortableList } from '../components/SortableList'

export default function ProgramsPage() {
  const navigate = useNavigate()
  const groups = useLiveQuery(() => allGroups(), [])
  const programs = useLiveQuery(() => db.programs.toArray(), [])
  const days = useLiveQuery(() => db.days.toArray(), []) ?? []
  const [riordina, setRiordina] = useState(false)
  const [editing, setEditing] = useState<{ id: string; nuovo?: boolean } | null>(null)

  if (!groups || !programs) return null
  const sections = groupPrograms(groups, programs)
  const editingGroup = editing ? groups.find((g) => g.id === editing.id) : undefined

  async function nuovo(groupId?: string) {
    navigate(`/programmi/${await createProgram('Nuovo programma', 3, groupId)}`)
  }

  return (
    <>
      <PageHeader title="Programmi" />
      <div className="mb-5 grid grid-cols-2 gap-3">
        <button type="button" className="btn-lime h-14" onClick={() => nuovo()}>
          <Icon name="plus" /> Programma
        </button>
        <Link to="/importa" className="btn-dark h-14">
          <Icon name="upload" /> Import rapido
        </Link>
        <button type="button" className="btn-dark h-14" onClick={async () => setEditing({ id: await createGroup('Nuovo gruppo'), nuovo: true })}>
          <Icon name="plus" /> Gruppo
        </button>
        <button
          type="button"
          className={riordina ? 'btn-lime h-14' : 'btn-dark h-14'}
          aria-pressed={riordina}
          disabled={!riordina && programs.length + groups.length < 2}
          onClick={() => setRiordina(!riordina)}
        >
          {riordina ? 'Fine' : <><Icon name="grip" /> Riordina</>}
        </button>
      </div>

      {programs.length === 0 && groups.length === 0 && (
        <div className="card text-muted">
          <p>Nessun programma. Creane uno nuovo, incollane uno con l'import rapido oppure prova l'app con un programma di esempio inventato.</p>
          <button type="button" className="btn-dark mt-4 w-full" onClick={async () => navigate(`/programmi/${await createSampleProgram()}`)}>
            Crea programma di esempio
          </button>
        </div>
      )}

      {riordina ? (
        <Reorder groups={groups} sections={sections} />
      ) : (
        <div className="space-y-7">
          {sections.map(({ group, programs: ps }) => (
            <section key={group?.id ?? 'senza'} aria-label={group?.nome ?? SENZA_GRUPPO}>
              {(group || groups.length > 0) && (
                <div className="mb-3 flex items-center gap-2">
                  <h2 className="line-clamp-2 min-w-0 flex-1 text-xl font-semibold leading-snug">{group?.nome ?? SENZA_GRUPPO}</h2>
                  {group && (
                    <>
                      <button type="button" className="icon-btn" aria-label={`Nuovo programma in ${group.nome}`} onClick={() => nuovo(group.id)}>
                        <Icon name="plus" />
                      </button>
                      <button type="button" className="icon-btn" aria-label={`Modifica il gruppo ${group.nome}`} onClick={() => setEditing({ id: group.id })}>
                        <Icon name="edit" />
                      </button>
                    </>
                  )}
                </div>
              )}
              {ps.length === 0 && <p className="card text-muted">Nessun programma. Creane uno con + oppure sposta qui un programma dalla sua pagina.</p>}
              <ul className="space-y-3">
                {ps.map((p) => (
                  <ProgramRow key={p.id} p={p} giornate={days.filter((d) => d.programId === p.id).length} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {editing && editingGroup && (
        <GroupSheet
          group={editingGroup}
          nuovo={editing.nuovo}
          count={programs.filter((p) => p.groupId === editingGroup.id).length}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  )
}

function ProgramRow({ p, giornate }: { p: Program; giornate: number }) {
  return (
    <li className="card flex items-center gap-2 p-3 pl-5">
      <Link to={`/programmi/${p.id}`} className="min-h-touch min-w-0 flex-1 py-1">
        <span className="block text-lg font-semibold leading-snug">{p.nome}</span>
        <span className="text-sm text-muted">
          {giornate} {giornate === 1 ? 'giornata' : 'giornate'}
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
}

/** Modalità "Riordina": prima i gruppi tra loro, poi i programmi dentro ogni gruppo. */
function Reorder({ groups, sections }: { groups: Group[]; sections: ReturnType<typeof groupPrograms> }) {
  return (
    <div className="space-y-7">
      {groups.length > 1 && (
        <section>
          <h2 className="mb-3 text-xl font-semibold">Ordine dei gruppi</h2>
          <SortableList
            items={groups}
            onReorder={(ids) => saveOrder('groups', ids)}
            render={(g, handle) => (
              <div className="flex min-h-[56px] items-center gap-1 rounded-tile bg-surface p-2">
                {handle}
                <span className="min-w-0 flex-1 px-1 font-semibold leading-snug">{g.nome}</span>
              </div>
            )}
          />
        </section>
      )}
      {sections
        .filter((x) => x.programs.length > 1)
        .map(({ group, programs }) => (
          <section key={group?.id ?? 'senza'}>
            <h2 className="mb-3 text-xl font-semibold leading-snug">{group ? `Programmi di «${group.nome}»` : SENZA_GRUPPO}</h2>
            <SortableList
              items={programs}
              onReorder={(ids) => saveOrder('programs', ids)}
              render={(p, handle) => (
                <div className="flex min-h-[56px] items-center gap-1 rounded-tile bg-surface p-2">
                  {handle}
                  <span className="min-w-0 flex-1 px-1 font-semibold leading-snug">{p.nome}</span>
                </div>
              )}
            />
          </section>
        ))}
      <p className="text-sm text-muted">Per spostare un programma in un altro gruppo, aprilo e cambia «Gruppo».</p>
    </div>
  )
}

function GroupSheet({ group, nuovo, count, onClose }: { group: Group; nuovo?: boolean; count: number; onClose: () => void }) {
  const [nome, setNome] = useState(group.nome)
  useEffect(() => setNome(group.nome), [group.nome])
  const salva = () => renameGroup(group.id, nome)
  return (
    <Sheet title={nuovo ? 'Nuovo gruppo' : 'Gruppo'} onClose={() => { void salva(); onClose() }}>
      <label className="label" htmlFor="nome-gruppo">Nome</label>
      <input
        id="nome-gruppo"
        className="field text-lg font-semibold"
        value={nome}
        autoFocus={nuovo}
        onFocus={(e) => nuovo && e.target.select()}
        onChange={(e) => setNome(e.target.value)}
        onBlur={salva}
        onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
      />
      <div className="mt-5 grid grid-cols-2 gap-3">
        <button
          type="button"
          className="btn-dark h-14"
          onClick={async () => {
            await salva()
            await duplicateGroup(group.id)
            onClose()
          }}
        >
          <Icon name="copy" /> Duplica
        </button>
        <button
          type="button"
          className="btn-danger h-14"
          onClick={async () => {
            const msg =
              count === 0
                ? `Eliminare il gruppo «${group.nome}»?`
                : count === 1
                  ? `Eliminare il gruppo «${group.nome}»? Il programma che contiene non viene eliminato: passa in «${SENZA_GRUPPO}».`
                  : `Eliminare il gruppo «${group.nome}»? I ${count} programmi che contiene non vengono eliminati: passano in «${SENZA_GRUPPO}».`
            if (!confirm(msg)) return
            await deleteGroup(group.id)
            onClose()
          }}
        >
          <Icon name="trash" /> Elimina
        </button>
      </div>
      <button type="button" className="btn-lime mt-3 h-14 w-full text-lg" onClick={() => { void salva(); onClose() }}>
        Fatto
      </button>
    </Sheet>
  )
}
