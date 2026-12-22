import { test, expect } from 'vitest'
import { fresh, verify, balance } from './model'
import { addCategory, putTx, removeTx } from './transaction'
test('добавление, изменение и удаление расхода', () => {
  const d = fresh()
  const t = putTx(d, {
    title: 'Книга',
    categoryId: addCategory(d, 'expense', 'Книги'),
    type: 'expense',
    amount: 250,
    date: '2026-03-01',
    description: '',
  })
  expect(balance(verify(d)).free).toBe(-250)
  putTx(d, { ...t, amount: 300 }, t)
  expect(balance(d).total).toBe(-300)
  removeTx(d, t)
  expect(balance(d).total).toBe(0)
})
