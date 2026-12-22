import { expect, test } from 'vitest'
import { balance, cents, fresh, id, now, verify } from './model'
test('суммы без потери копеек', () => {
  expect(cents('1 234,56')).toBe(123456)
  expect(cents('0.29')).toBe(29)
  expect(() => cents('0.001')).toThrow()
  expect(() => cents('-1')).toThrow()
})
test('доходы и расходы входят в баланс один раз', () => {
  const d = fresh()
  d.settings.initialBalance = 45
  for (const c of [d.categories[0], d.categories[8]])
    d.transactions.push({
      id: id(),
      title: 'Тест',
      description: '',
      date: '2024-02-29',
      amount: c.type === 'income' ? 80 : 40,
      type: c.type,
      categoryId: c.id,
      createdAt: now(),
      updatedAt: now(),
    })
  expect(balance(verify(d)).total).toBe(85)
  d.transactions.push(d.transactions[0])
  expect(() => verify(d)).toThrow()
})
