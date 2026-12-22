import { expect, test } from 'vitest'
import { advance, calendar, costs, pay, schedule, updateSub } from './subscription'
import { fresh, id, now, subCategory, verify, type Sub } from './model'
import { removeTx } from './transaction'
const sub: Sub = {
  id: id(),
  name: 'Тест',
  createdAt: now(),
  updatedAt: now(),
  categoryId: subCategory,
  description: '',
  nextPaymentDate: '2024-01-31',
  anchor: 31,
  amount: 900,
  billingInterval: 'Ежемесячно',
  status: 'Активна',
  days: 1,
}
test('конец месяца, февраль и повторное подтверждение', () => {
  const d = fresh()
  updateSub(d, { ...sub }, '2024-01-31')
  schedule(d, '2024-01-31')
  expect(d.occurrences).toHaveLength(1)
  const oid = d.occurrences[0].id
  pay(d, oid, '2024-02-29')
  pay(d, oid, '2024-02-29')
  expect(verify(d).transactions).toHaveLength(1)
  expect(d.subscriptions[0].nextPaymentDate).toBe('2024-02-29')
  expect(advance(d.subscriptions[0])).toBe('2024-03-31')
  removeTx(d, d.transactions[0])
  pay(d, oid, '2024-03-31')
  expect(verify(d).transactions).toHaveLength(0)
})
test('периоды, прогноз и пауза', () => {
  const d = fresh()
  d.subscriptions = [
    { ...sub, billingInterval: 'Еженедельно' },
    { ...sub, id: id(), status: 'Приостановлена' },
  ]
  expect(costs(d).year).toBe(46800)
  expect(calendar(d, '2024-02')).toHaveLength(4)
  expect(advance({ ...sub, billingInterval: 'Ежеквартально' })).toBe('2024-04-30')
  expect(
    advance({ ...sub, billingInterval: 'Ежегодно', nextPaymentDate: '2024-02-29', anchor: 29 }),
  ).toBe('2025-02-28')
})
