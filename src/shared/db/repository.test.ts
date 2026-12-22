import 'fake-indexeddb/auto'
import { expect, test } from 'vitest'
import { localRepository } from './repository'
test('повторное открытие и откат ошибочного изменения', async () => {
  const r = localRepository('test')
  await r.update((d) => {
    d.settings.initialBalance = 100
  })
  await expect(
    r.update((d) => {
      d.settings.initialBalance = 0.1
    }),
  ).rejects.toThrow()
  const amount = await new Promise<number>((resolve, reject) => {
    const stop = localRepository('test').watch((d) => {
      resolve(d.settings.initialBalance)
      stop()
    }, reject)
  })
  expect(amount).toBe(100)
})
