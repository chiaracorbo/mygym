/** Lato lungo massimo delle immagini salvate. */
export const MAX_SIDE = 1200

/** Dimensioni ridotte mantenendo le proporzioni (logica pura). */
export function fitWithin(w: number, h: number, max = MAX_SIDE) {
  const scale = Math.min(1, max / Math.max(w, h))
  return { width: Math.round(w * scale), height: Math.round(h * scale) }
}

/** Converte un file immagine in WebP ridimensionato (lato lungo ≤ 1200 px). */
export async function toWebp(file: File): Promise<{ blob: Blob; width: number; height: number }> {
  const bitmap = await createImageBitmap(file)
  const { width, height } = fitWithin(bitmap.width, bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/webp', 0.8))
  if (!blob) throw new Error('Conversione immagine non riuscita')
  return { blob, width, height }
}
