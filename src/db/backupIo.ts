import { base64ToBytes, buildBackup, bytesToBase64, type BackupData, type BackupFile } from '../lib/backup'
import { db } from './db'

export async function exportAll(): Promise<BackupFile> {
  const images = await db.images.toArray()
  const data: BackupData = {
    exercises: await db.exercises.toArray(),
    groups: await db.groups.toArray(),
    programs: await db.programs.toArray(),
    days: await db.days.toArray(),
    templates: await db.templates.toArray(),
    sessions: await db.sessions.toArray(),
    kv: await db.kv.toArray(),
    images: await Promise.all(
      images.map(async (img) => ({
        id: img.id,
        width: img.width,
        height: img.height,
        mime: img.blob.type || 'image/webp',
        base64: bytesToBase64(new Uint8Array(await img.blob.arrayBuffer())),
      })),
    ),
  }
  return buildBackup(data, new Date())
}

/** Sostituisce tutti i dati con quelli del backup, in un'unica transazione. */
export async function importAll(d: BackupData) {
  const tables = [db.exercises, db.groups, db.programs, db.days, db.templates, db.sessions, db.kv, db.images]
  await db.transaction('rw', tables, async () => {
    for (const t of tables) await t.clear()
    await db.exercises.bulkAdd(d.exercises)
    await db.groups.bulkAdd(d.groups)
    await db.programs.bulkAdd(d.programs)
    await db.days.bulkAdd(d.days)
    await db.templates.bulkAdd(d.templates)
    await db.sessions.bulkAdd(d.sessions)
    await db.kv.bulkAdd(d.kv)
    await db.images.bulkAdd(
      d.images.map((i) => ({ id: i.id, width: i.width, height: i.height, blob: new Blob([base64ToBytes(i.base64)], { type: i.mime }) })),
    )
  })
}
