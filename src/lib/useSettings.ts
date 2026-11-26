import { useLiveQuery } from 'dexie-react-hooks'
import { db, KV, withDefaults } from '../db/db'
import type { Settings } from '../db/types'

export function useSettings(): Settings {
  const row = useLiveQuery(() => db.kv.get(KV.settings), [])
  return withDefaults(row?.value as Partial<Settings> | undefined)
}
