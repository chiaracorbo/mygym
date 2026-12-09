import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { exportAll, importAll } from '../db/backupIo'
import { setKv, KV, updateSettings } from '../db/db'
import { createSampleProgram } from '../db/programs'
import { backupFileName, parseBackup } from '../lib/backup'
import { useSettings } from '../lib/useSettings'
import { Icon } from '../components/Icon'
import { NumberField } from '../components/NumberField'
import { PageHeader } from '../components/PageHeader'
import { useTimer } from '../components/TimerProvider'

export default function SettingsPage() {
  const s = useSettings()
  const navigate = useNavigate()
  const timer = useTimer()
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  async function esporta() {
    const file = await exportAll()
    const blob = new Blob([JSON.stringify(file)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = backupFileName(new Date())
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setMsg({ ok: true, text: 'Backup creato. Salvalo in un posto sicuro (es. Drive o email a te stessa).' })
  }

  async function importa(files: FileList | null) {
    const f = files?.[0]
    if (fileRef.current) fileRef.current.value = ''
    if (!f) return
    try {
      const data = parseBackup(await f.text())
      const n = `${data.programs.length} programmi, ${data.sessions.length} sessioni, ${data.exercises.length} esercizi`
      if (!confirm(`Il backup contiene ${n}. Sostituire TUTTI i dati attuali? Non si può annullare.`)) return
      timer.stop()
      await importAll(data)
      setMsg({ ok: true, text: `Dati importati: ${n}.` })
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : 'Importazione non riuscita.' })
    }
  }

  return (
    <>
      <PageHeader title="Impostazioni" />
      <section className="card mb-4 space-y-4">
        <h2 className="text-xl font-semibold">Timer</h2>
        <NumberField label="Recupero predefinito" suffix="s" step={15} min={5} value={s.recuperoDefaultSec} onChange={(v) => updateSettings({ recuperoDefaultSec: v ?? 90 })} />
        <Toggle label="Avvia il recupero quando segno «Fatto»" checked={s.avvioAutomaticoRecupero} onChange={(v) => updateSettings({ avvioAutomaticoRecupero: v })} />
        <div>
          <span className="label">Passo dei pulsanti − / + del peso</span>
          <div role="radiogroup" aria-label="Passo del peso" className="grid grid-cols-2 gap-2">
            {[1, 2.5].map((v) => (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={s.passoPesoKg === v}
                onClick={() => updateSettings({ passoPesoKg: v })}
                className={`min-h-touch rounded-full font-semibold ${s.passoPesoKg === v ? 'bg-lime text-lime-ink' : 'bg-raised'}`}
              >
                {v === 1 ? '1 kg' : '2,5 kg'}
              </button>
            ))}
          </div>
        </div>
        <Toggle label="Suono a fine tempo" checked={s.suono} onChange={(v) => updateSettings({ suono: v })} />
        <Toggle label="Vibrazione a fine tempo" checked={s.vibrazione} onChange={(v) => updateSettings({ vibrazione: v })} />
        <p className="text-sm text-muted">
          Con il telefono bloccato o l'app in background l'allarme non è garantito: il tempo resta comunque giusto quando torni nell'app.
        </p>
        <button type="button" className="btn-ghost -ml-3 text-sm text-muted" onClick={() => setKv(KV.avvisoTimerVisto, false)}>
          Mostra di nuovo l'avviso nel timer
        </button>
      </section>

      <section className="card mb-4 space-y-3">
        <h2 className="text-xl font-semibold">Backup dei dati</h2>
        <p className="text-muted">I dati vivono solo in questo browser. Esportali ogni tanto: se cancelli i dati del browser o cambi telefono, li recuperi da qui.</p>
        <button type="button" className="btn-lime w-full" onClick={esporta}>
          <Icon name="download" /> Esporta JSON
        </button>
        <input ref={fileRef} id="backup-file" type="file" accept="application/json,.json" className="sr-only" onChange={(e) => importa(e.target.files)} />
        <label htmlFor="backup-file" className="btn-dark w-full cursor-pointer">
          <Icon name="upload" /> Importa JSON
        </label>
        {msg && (
          <p role="status" className={msg.ok ? 'text-lime' : 'text-danger'}>
            {msg.text}
          </p>
        )}
      </section>

      <section className="card space-y-3">
        <h2 className="text-xl font-semibold">Prova</h2>
        <button type="button" className="btn-dark w-full" onClick={async () => navigate(`/programmi/${await createSampleProgram()}`)}>
          Crea un programma di esempio
        </button>
        <p className="text-sm text-muted">MyGym · codice e tutorial con licenza MIT.</p>
      </section>
    </>
  )
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex min-h-touch w-full items-center gap-3 text-left">
      <span className="flex-1">{label}</span>
      <span className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${checked ? 'bg-lime' : 'bg-line'}`}>
        <span className={`absolute top-1 h-6 w-6 rounded-full transition-all ${checked ? 'left-7 bg-lime-ink' : 'left-1 bg-ink'}`} />
      </span>
    </button>
  )
}
