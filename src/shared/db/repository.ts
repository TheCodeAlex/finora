import Dexie, { liveQuery, type Table } from 'dexie'
import { type Data, fresh, verify } from '../../entities/model'
export type Change = (d: Data) => void
export interface Repository {
  watch: (next: (data: Data) => void, error: (e: unknown) => void) => () => void
  update: (fn: Change) => Promise<void>
}
export function localRepository(name = 'finora'): Repository {
  const db = new Dexie(name)
  db.version(1).stores({ ledger: '' })
  db.version(2)
    .stores({ ledger: '' })
    .upgrade((tx) =>
      tx
        .table('ledger')
        .toCollection()
        .modify((row) => {
          row.settings.grid ??= true
        }),
    )
  const table: Table<Data, string> = db.table('ledger')
  const read = async () => await table.get('local')
  const update = async (fn: Change) =>
    db.transaction('rw', table, async () => {
      const d = (await read()) ?? fresh()
      fn(d)
      await table.put(verify(d), 'local')
    })
  return {
    update,
    watch(next, error) {
      let disposed = false
      let sub: { unsubscribe: () => void } | undefined
      void db
        .transaction('rw', table, async () => {
          if (!(await read())) await table.put(fresh(), 'local')
        })
        .then(() => {
          if (!disposed) sub = liveQuery(async () => verify(await read())).subscribe({ next, error })
        })
        .catch(error)
      return () => {
        disposed = true
        sub?.unsubscribe()
      }
    },
  }
}
