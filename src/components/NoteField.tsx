import { useEffect, useRef, useState } from 'react'

/**
 * Campo note su più righe che cresce col testo. Testo a 17px (sotto i 16px
 * iOS e Android ingrandiscono la pagina quando il campo prende il fuoco).
 * Salva quando esco dal campo.
 */
export function NoteField({
  id,
  value,
  onSave,
  onDraft,
  placeholder = 'Es. sedile al 4, gomiti stretti',
}: {
  id: string
  value: string | undefined
  onSave: (note: string | undefined) => void
  /** testo mentre scrivo, prima del salvataggio */
  onDraft?: (note: string) => void
  placeholder?: string
}) {
  const [text, setText] = useState(value ?? '')
  const ref = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    if (document.activeElement !== ref.current) setText(value ?? '')
  }, [value])
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight + 2}px`
  }, [text])
  return (
    <div>
      <label className="label" htmlFor={id}>Note</label>
      <textarea
        ref={ref}
        id={id}
        rows={2}
        className="field block resize-none py-3 text-[17px] leading-snug"
        placeholder={placeholder}
        value={text}
        onChange={(e) => {
          setText(e.target.value)
          onDraft?.(e.target.value)
        }}
        onBlur={() => onSave(text.trim() || undefined)}
      />
    </div>
  )
}
