import 'fake-indexeddb/auto'
import { test, expect } from 'vitest'
import { localRepository } from './repository'
test('первый запуск без записей', async () => {
  const r = localRepository('empty')
  const n = await new Promise<number>((resolve, reject) => {
    const stop = r.watch((d) => {
      resolve(d.transactions.length)
      stop()
    }, reject)
  })
  expect(n).toBe(0)
})
