import { test, expect } from 'vitest'
import { fresh, verify, balance, id, now, type Goal } from './model'
import { move, archive, progress, putGoal } from './goal'
const g: Goal = {
  id: id(),
  title: 'Компьютер',
  started: '2024-01-31',
  deadline: '2024-09-30',
  updatedAt: now(),
  createdAt: now(),
  color: '#445566',
  icon: 'pc',
  initialAmount: 2000000,
  targetAmount: 10000000,
  status: 'active',
  description: '',
}
test('неполный месяц, завершение и просрочка', () => {
  const d = fresh()
  expect(progress(d, g, g.started)).toMatchObject({ monthly: 1000000, percent: 20 })
  expect(progress(d, g, '2024-09-25').monthly).toBe(8000000)
  expect(progress(d, g, '2024-10-01').monthly).toBeUndefined()
  expect(progress(d, { ...g, targetAmount: 10000001 }, g.started).monthly).toBe(1000001)
})
test('лимит свободных средств, архив и снятие', () => {
  const d = fresh()
  putGoal(d, { ...g })
  expect(() => verify(d)).toThrow()
  d.settings.initialBalance = 10000000
  move(d, g.id, 'deposit', 8000000, g.started)
  expect(balance(verify(d))).toEqual({ total: 10000000, free: 0, reserved: 10000000 })
  expect(d.goals[0].status).toBe('completed')
  expect(() => move(d, g.id, 'withdrawal', 10000001, g.started)).toThrow()
  archive(d, g.id, g.started)
  expect(balance(verify(d)).free).toBe(10000000)
})
