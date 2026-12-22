import { test, expect } from 'vitest'
import { analytics } from './analytics'
import { fresh, periods, balance } from './model'
import { putTx } from './transaction'
test('дата и время, остаток до периода, текущий баланс', () => {
  const d = fresh()
  for (const [date, occurredAt] of [['2024-01-30'], ['2024-02-29'], ['2024-02-29', '12:34']])
    putTx(d, {
      date,
      occurredAt,
      title: 'Такси',
      amount: 1200,
      type: 'expense',
      categoryId: d.categories[8].id,
      description: '',
    })
  const a = periods.map((p) => analytics(d, p, '2024-02-29'))
  expect(a.map((x) => x.points.length)).toEqual([24, 7, 30, 12, 31])
  expect(a[0].sum.expense).toBe(2400)
  expect(a[0].points[12].expense).toBe(1200)
  expect(a[0].points[23].balance).toBe(-2400)
  expect(a[2].points[29].balance).toBe(-3600)
  expect(a[4].slices[0].value).toBe(3600)
  expect(balance(d).total).toBe(-3600)
})
