import { test, expect } from 'vitest'
import { fresh } from './model'
import { backup, restore, csv } from './backup'
import { putTx } from './transaction'
test('копия восстанавливает данные, CSV экранирует комментарий', () => {
  const d = fresh()
  putTx(d, {
    type: 'expense',
    amount: 1234,
    categoryId: d.categories[8].id,
    title: '=1+1',
    date: '2025-01-02',
    description: '"пример";',
  })
  expect(restore(backup(d))).toEqual(d)
  expect(csv(d)).toContain('-12,34;RUB;"""пример"";"')
  expect(csv(d)).toContain("'=1+1")
  expect(() => restore('{}')).toThrow()
  expect(() => restore('bad')).toThrow()
})
