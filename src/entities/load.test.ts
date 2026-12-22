import { test, expect } from 'vitest'
import { analytics } from './analytics'
import { filtered, initial } from './filter'
import { fresh, verify, now, id } from './model'
import { putTx } from './transaction'
import { updateSub, schedule, pay, calendar, costs } from './subscription'
import { subCategory } from './model'
test('журнал из 10 000 операций', () => {
  const d = fresh()
  for (let i = 0; i < 10000; i++) {
    putTx(d, {
      title: 'Книга ' + i,
      date: '2026-03-' + String((i % 28) + 1).padStart(2, '0'),
      amount: 2,
      description: '',
      type: 'expense',
      categoryId: d.categories[8].id,
    })
  }
  const start = performance.now()
  const x = verify(d)
  expect(analytics(x, '30 дней', '2026-03-30').sum.expense).toBe(20000)
  expect(filtered(x.transactions, { ...initial, q: 'книга 9' }).length).toBe(1111)
  console.log('10k validation, aggregation and search (ms)', Math.round(performance.now() - start))
}, 15000)
test('пользовательский интервал и наступление даты после запуска', () => {
  const d = fresh()
  updateSub(
    d,
    {
      id: id(),
      name: 'Тест',
      createdAt: now(),
      updatedAt: now(),
      categoryId: subCategory,
      description: '',
      nextPaymentDate: '2024-02-28',
      anchor: 28,
      amount: 900,
      billingInterval: 'Свой интервал',
      status: 'Активна',
      days: 2,
    },
    '2024-02-27',
  )
  expect(d.occurrences).toHaveLength(0)
  schedule(d, '2024-02-28')
  expect(d.occurrences).toHaveLength(1)
  pay(d, d.occurrences[0].id, '2024-02-28')
  expect(verify(d).subscriptions[0].nextPaymentDate).toBe('2024-03-01')
  expect(calendar(d, '2024-03')).toHaveLength(16)
  expect(costs(d).year).toBe(164250)
  d.occurrences[0].status = 'pending'
  expect(() => verify(d)).toThrow()
})
