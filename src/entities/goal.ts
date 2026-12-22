import { addMonths, differenceInCalendarMonths, differenceInCalendarDays, parseISO } from 'date-fns'
import { type Data, type Goal, id, savings, now } from './model'
export function progress(d: Data, g: Goal, day: string) {
  const saved = savings(d, g),
    left = g.targetAmount - saved
  const start = parseISO(day),
    end = g.deadline ? parseISO(g.deadline) : undefined
  const days = end ? differenceInCalendarDays(end, start) : undefined
  let months = 0
  if (end && end >= start) {
    months = differenceInCalendarMonths(end, start)
    if (addMonths(start, months) < end) months++
    months = Math.max(1, months)
  }
  return {
    saved,
    left,
    days,
    percent: Math.min(left ? 99 : 100, Math.floor((saved * 100) / g.targetAmount)),
    monthly: months ? Math.ceil(left / months) : undefined,
  }
}
export function move(
  d: Data,
  gid: string,
  type: 'deposit' | 'withdrawal',
  amount: number,
  date: string,
) {
  const g = d.goals.find((g) => g.id === gid)
  if (!g || g.status === 'archived') throw Error('Цель недоступна.')
  const current = savings(d, g)
  if (type === 'withdrawal' && amount > current) throw Error('Сумма превышает накопления.')
  if (type === 'deposit' && current + amount > g.targetAmount)
    throw Error('Сумма превышает остаток до цели.')
  d.movements.push({ goalId: gid, id: id(), date, amount, type })
  g.status = savings(d, g) === g.targetAmount ? 'completed' : 'active'
  g.updatedAt = now()
}
export function putGoal(d: Data, g: Goal) {
  g.status = savings(d, g) === g.targetAmount ? 'completed' : 'active'
  d.goals = d.goals.filter((x) => x.id !== g.id).concat(g)
}
export function archive(d: Data, gid: string, day: string) {
  const g = d.goals.find((g) => g.id === gid)
  if (!g) return
  if (g.status === 'archived') {
    g.status = 'active'
  } else {
    const n = savings(d, g)
    if (n) move(d, gid, 'withdrawal', n, day)
    g.status = 'archived'
  }
  g.updatedAt = now()
}
