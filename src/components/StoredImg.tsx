import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { Icon } from './Icon'

/** Immagine salvata in IndexedDB (disponibile offline). */
export function StoredImg({ id, alt }: { id: string; alt: string }) {
  const img = useLiveQuery(() => db.images.get(id), [id])
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    if (!img) return
    const u = URL.createObjectURL(img.blob)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [img])
  if (!url) return <ImagePlaceholder />
  return <img src={url} alt={alt} width={img?.width} height={img?.height} className="h-auto w-full rounded-tile bg-raised object-contain" />
}

/** Segnaposto neutro quando l'esercizio non ha immagini. */
export function ImagePlaceholder({ label = 'Nessuna immagine' }: { label?: string }) {
  return (
    <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 rounded-tile border-2 border-dashed border-line text-muted">
      <Icon name="image" size={36} />
      <span className="text-sm">{label}</span>
    </div>
  )
}
