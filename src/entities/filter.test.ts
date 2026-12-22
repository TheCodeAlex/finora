import { expect, test } from 'vitest'
import { filtered, initial } from './filter'
import { fresh } from './model'
import { putTx } from './transaction'
test('поиск, сортировка, включительные границы', () => {
  const d = fresh()
  for (const amount of [300, 250, 1010])
    putTx(d, {
      type: 'income',
      amount,
      date: '2024-01-31',
      title: 'Проект',
      categoryId: d.categories[0].id,
      description: '',
    })
  expect(
    filtered(d.transactions, {
      ...initial,
      from: '2024-01-31',
      to: '2024-01-31',
      q: 'ПРО',
      min: '2,50',
      max: '3',
      order: 'low',
    }).map((t) => t.amount),
  ).toEqual([250, 300])
  expect(filtered(d.transactions, { ...initial, type: 'expense' })).toHaveLength(0)
})
