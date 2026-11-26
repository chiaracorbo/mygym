import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { saveImport } from '../db/importSave'
import { fmtNum, normalizeName, parseNum } from '../lib/format'
import { parseImport, type ParsedRow } from '../lib/importParser'
import { Icon } from '../components/Icon'
import { PageHeader } from '../components/PageHeader'

const ESEMPIO = `Giornata A:
Panca piana manubri, 3x10, 24kg
Lat machine, 3x12, 35kg, 90s
Tapis roulant, 20min, 3km`

type Row = ParsedRow & { incluso: boolean }

function validate(r: Row): Row {
  const problemi: string[] = []
  if (!r.nome.trim()) problemi.push('Nome esercizio mancante')
  if (r.tipo === 'forza' && (!r.serie || !r.ripetizioni)) problemi.push('Servono serie e ripetizioni')
  if (r.tipo === 'cardio' && !r.durataMin) problemi.push('Serve la durata')
  return { ...r, problemi, ok: problemi.length === 0 }
}

export default function ImportPage() {
  const navigate = useNavigate()
  const programs = useLiveQuery(() => db.programs.toArray(), []) ?? []
  const library = useLiveQuery(() => db.exercises.toArray(), []) ?? []
  const known = useMemo(() => new Set(library.map((e) => normalizeName(e.nome))), [library])
  const [text, setText] = useState('')
  const [rows, setRows] = useState<Row[] | null>(null)
  const [target, setTarget] = useState<string>('nuovo')
  const [nome, setNome] = useState('Programma importato')
  const [saving, setSaving] = useState(false)

  const analizza = () => {
    // All'analisi le righe con problemi restano visibili ma escluse finché non le sistemi.
    setRows(parseImport(text).righe.map((r) => ({ ...r, incluso: r.ok })))
  }
  const patch = (i: number, p: Partial<Row>) =>
    setRows((rs) => rs!.map((r, j) => (j === i ? validate({ ...r, ...p, incluso: p.incluso ?? r.incluso }) : r)))

  const inclusi = rows?.filter((r) => r.incluso && r.ok) ?? []
  const esclusi = (rows?.length ?? 0) - inclusi.length

  async function salva() {
    setSaving(true)
    const id = await saveImport(inclusi, target === 'nuovo' ? { nuovoNome: nome } : { programId: target })
    navigate(`/programmi/${id}`)
  }

  return (
    <>
      <PageHeader title="Import rapido" back="/programmi" />
      {!rows ? (
        <>
          <p className="mb-3 text-muted">
            Una riga per esercizio: nome, serie×ripetizioni, peso. Per il cardio: nome, minuti, km. Una riga che finisce con «:» apre una nuova giornata.
          </p>
          <textarea
            className="field min-h-[260px] py-3 font-mono text-base"
            aria-label="Testo da importare"
            placeholder={ESEMPIO}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <div className="mt-4 grid grid-cols-2 gap-3">
            <button type="button" className="btn-dark" onClick={() => setText(ESEMPIO)}>Inserisci esempio</button>
            <button type="button" className="btn-lime" disabled={!text.trim()} onClick={analizza}>Anteprima</button>
          </div>
        </>
      ) : (
        <>
          <div className="card mb-4 space-y-3">
            <label className="label" htmlFor="dest">Dove salvare</label>
            <select id="dest" className="field" value={target} onChange={(e) => setTarget(e.target.value)}>
              <option value="nuovo">Nuovo programma</option>
              {programs.map((p) => (
                <option key={p.id} value={p.id}>Aggiungi a «{p.nome}»</option>
              ))}
            </select>
            {target === 'nuovo' && <input className="field" aria-label="Nome del nuovo programma" value={nome} onChange={(e) => setNome(e.target.value)} />}
          </div>
          <ul className="space-y-3">
            {rows.map((r, i) => (
              <li key={i} className={`rounded-tile p-3 ${r.ok ? 'bg-surface' : 'border-2 border-danger/70 bg-surface'}`}>
                <div className="mb-2 flex items-center gap-2 text-sm text-muted">
                  <span>Riga {r.riga} · {r.giornata}</span>
                  {r.nome && !known.has(normalizeName(r.nome)) && <span className="chip bg-raised text-ink">nuovo in libreria</span>}
                  <label className="ml-auto flex min-h-touch items-center gap-2 text-ink">
                    <input type="checkbox" className="h-6 w-6 accent-lime" checked={r.incluso} onChange={(e) => patch(i, { incluso: e.target.checked })} />
                    Includi
                  </label>
                </div>
                <input className="field mb-2 font-semibold" aria-label={`Nome esercizio riga ${r.riga}`} value={r.nome} onChange={(e) => patch(i, { nome: e.target.value })} />
                <div className="flex gap-2">
                  <select className="field w-28 shrink-0" aria-label="Tipo" value={r.tipo} onChange={(e) => patch(i, { tipo: e.target.value as Row['tipo'] })}>
                    <option value="forza">Forza</option>
                    <option value="cardio">Cardio</option>
                  </select>
                  {r.tipo === 'forza' ? (
                    <>
                      <Mini label="Serie" v={r.serie} on={(v) => patch(i, { serie: v })} />
                      <Mini label="Rip." v={r.ripetizioni} on={(v) => patch(i, { ripetizioni: v })} />
                      <Mini label="kg" v={r.pesoKg} on={(v) => patch(i, { pesoKg: v })} />
                    </>
                  ) : (
                    <>
                      <Mini label="min" v={r.durataMin} on={(v) => patch(i, { durataMin: v })} />
                      <Mini label="km" v={r.distanzaKm} on={(v) => patch(i, { distanzaKm: v })} />
                    </>
                  )}
                </div>
                {r.problemi.length > 0 && (
                  <p className="mt-2 text-sm text-danger">
                    {r.problemi.join(' · ')} — testo originale: «{r.testo.trim()}»
                  </p>
                )}
                {r.note && <p className="mt-2 text-sm text-muted">Nota: {r.note}</p>}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-muted" role="status">
            {inclusi.length} esercizi da salvare{esclusi === 1 ? ', 1 riga esclusa o da sistemare' : esclusi > 1 ? `, ${esclusi} righe escluse o da sistemare` : ''}.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <button type="button" className="btn-dark" onClick={() => setRows(null)}>
              <Icon name="back" /> Testo
            </button>
            <button type="button" className="btn-lime" disabled={inclusi.length === 0 || saving} onClick={salva}>
              Salva
            </button>
          </div>
        </>
      )}
    </>
  )
}

function Mini({ label, v, on }: { label: string; v: number | undefined; on: (v: number | undefined) => void }) {
  return (
    <label className="min-w-0 flex-1">
      <span className="sr-only">{label}</span>
      <input
        className="field tabular px-2 text-center"
        inputMode="decimal"
        placeholder={label}
        defaultValue={fmtNum(v)}
        onBlur={(e) => on(parseNum(e.target.value))}
      />
    </label>
  )
}
