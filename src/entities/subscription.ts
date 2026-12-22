import {
  addMonths,
  addDays,
  parseISO,
  format,
  getDaysInMonth,
  setDate,
  differenceInCalendarDays,
  differenceInCalendarMonths,
} from 'date-fns'
import { type Data, type Sub, intervals, id, now, subCategory } from './model'
import { putTx } from './transaction'
export function advance(s: Sub) {
  const date = parseISO(s.nextPaymentDate),
    i = intervals.indexOf(s.billingInterval)
  const month = addMonths(date, [0, 1, 3, 12, 0][i])
  return format(
    i === 0 || i === 4
      ? addDays(date, i === 0 ? 7 : s.days)
      : setDate(month, Math.min(s.anchor, getDaysInMonth(month))),
    'yyyy-MM-dd',
  )
}
export function active(d: Data) {
  return d.subscriptions
    .filter((s) => s.status === 'Активна')
    .sort((a, b) => a.nextPaymentDate.localeCompare(b.nextPaymentDate))
}
export function costs(d: Data) {
  const list = active(d)
  const year = list.reduce(
    (n, s) => n + s.amount * [52, 12, 4, 1, 365 / s.days][intervals.indexOf(s.billingInterval)],
    0,
  )
  return { list, year: Math.round(year), month: Math.round(year / 12) }
}
export function delay(date: string, today: string) {
  const days = differenceInCalendarDays(parseISO(date), parseISO(today))
  return days < 0
    ? 'Просрочено на ' + -days + ' дн.'
    : days === 0
      ? 'Сегодня'
      : days === 1
        ? 'Завтра'
        : 'Через ' + days + ' дн.'
}
export function due(d: Data, day: string) {
  return active(d).filter(
    (s) =>
      s.nextPaymentDate <= day &&
      !d.occurrences.some((o) => o.subscriptionId === s.id && o.scheduledDate === s.nextPaymentDate),
  )
}
export function schedule(d: Data, day: string) {
  d.occurrences = d.occurrences.filter(
    (o) =>
      o.status === 'paid' ||
      d.subscriptions.some(
        (s) =>
          s.id === o.subscriptionId &&
          s.status === 'Активна' &&
          s.nextPaymentDate === o.scheduledDate &&
          s.amount === o.amount,
      ),
  )
  for (const s of due(d, day))
    d.occurrences.push({
      id: id(),
      subscriptionId: s.id,
      scheduledDate: s.nextPaymentDate,
      amount: s.amount,
      status: 'pending',
    })
}
export function updateSub(d: Data, s: Sub, day: string) {
  if (
    d.occurrences.some(
      (o) => o.subscriptionId === s.id && o.status === 'paid' && o.scheduledDate >= s.nextPaymentDate,
    )
  )
    throw Error('Следующая дата должна быть позже оплаченных периодов.')
  d.subscriptions = d.subscriptions.filter((x) => x.id !== s.id).concat(s)
  schedule(d, day)
}
export function pay(d: Data, oid: string, day: string) {
  const o = d.occurrences.find((o) => o.id === oid && o.status === 'pending')
  if (!o || o.scheduledDate > day) return
  const s = d.subscriptions.find(
    (s) => s.id === o.subscriptionId && s.nextPaymentDate === o.scheduledDate && s.status === 'Активна',
  )
  if (!s) return
  const tx = putTx(d, {
    type: 'expense',
    title: s.name,
    description: s.description,
    date: o.scheduledDate,
    amount: o.amount,
    categoryId: subCategory,
  })
  tx.subscriptionId = s.id
  tx.subscriptionOccurrenceId = o.id
  o.status = 'paid'
  o.transactionId = tx.id
  s.nextPaymentDate = advance(s)
  s.updatedAt = now()
  schedule(d, day)
}
export function calendar(d: Data, month: string) {
  const days: { date: string; sub: Sub }[] = []
  if (!/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(month) || month > '9998-12') return days
  for (const sub of active(d)) {
    const s = { ...sub }
    if (s.nextPaymentDate.slice(0, 7) < month) {
      const i = intervals.indexOf(s.billingInterval),
        distance = differenceInCalendarDays(parseISO(month + '-01'), parseISO(s.nextPaymentDate))
      if (i === 0 || i === 4) {
        const n = i === 0 ? 7 : s.days
        s.nextPaymentDate = format(
          addDays(parseISO(s.nextPaymentDate), Math.ceil(distance / n) * n),
          'yyyy-MM-dd',
        )
      } else {
        const step = [0, 1, 3, 12][i]
        const diff = differenceInCalendarMonths(parseISO(month + '-01'), parseISO(s.nextPaymentDate))
        const next = addMonths(parseISO(s.nextPaymentDate), Math.ceil(diff / step) * step)
        s.nextPaymentDate = format(setDate(next, Math.min(s.anchor, getDaysInMonth(next))), 'yyyy-MM-dd')
      }
    }
    while (s.nextPaymentDate.slice(0, 7) === month) {
      days.push({ date: s.nextPaymentDate, sub })
      s.nextPaymentDate = advance(s)
    }
  }
  return days.sort((a, b) => a.date.localeCompare(b.date))
}
