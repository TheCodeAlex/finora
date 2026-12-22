import {
  addDays,
  addMonths,
  addYears,
  differenceInCalendarDays,
  differenceInCalendarMonths,
  differenceInCalendarYears,
  format,
  parseISO,
  startOfMonth,
  startOfYear,
  subDays,
  subMonths,
} from 'date-fns'
import { dateText, periods, totals, type Data, type Period } from './model'
export function analytics(d: Data, period: Period, today: string) {
  const end = parseISO(today),
    i = periods.indexOf(period)
  const first = d.transactions.reduce((min, t) => (t.date < min ? t.date : min), today)
  const start = [
    end,
    subDays(end, 6),
    subDays(end, 29),
    startOfMonth(subMonths(end, 11)),
    parseISO(first),
  ][i]
  const from = format(start, 'yyyy-MM-dd')
  const days = differenceInCalendarDays(end, start)
  const mode = i === 0 ? 'hour' : i === 3 ? 'month' : days < 62 ? 'day' : days < 1100 ? 'month' : 'year'
  const size =
    mode === 'hour'
      ? 24
      : mode === 'day'
        ? days + 1
        : mode === 'month'
          ? differenceInCalendarMonths(end, start) + 1
          : differenceInCalendarYears(end, start) + 1
  const step = Math.max(1, Math.ceil(size / 80))
  const points = Array.from({ length: Math.ceil(size / step) }, (_, j) => {
    const k = j * step
    const date =
      mode === 'year'
        ? addYears(startOfYear(start), k)
        : mode === 'month'
          ? addMonths(startOfMonth(start), k)
          : addDays(start, k)
    const iso = format(date, 'yyyy-MM-dd'),
      label =
        mode === 'hour'
          ? String(j).padStart(2, '0') + ':00'
          : mode === 'day'
            ? dateText(iso, 'd MMM')
            : mode === 'month'
              ? dateText(iso, 'LLL yy')
              : dateText(iso, 'yyyy') +
                (step > 1 ? '–' + Math.min(date.getFullYear() + step - 1, end.getFullYear()) : '')
    return {
      label,
      full: mode === 'day' ? dateText(iso) : mode === 'hour' ? dateText(today) + ' · ' + label : label,
      income: 0,
      expense: 0,
      balance: 0,
      count: 0,
    }
  })
  let running = d.settings.initialBalance
  const rows = d.transactions.filter((t) => {
    if (t.date < from) running += t.type === 'income' ? t.amount : -t.amount
    return t.date >= from && t.date <= today
  })
  const categories = new Map<string, number>()
  for (const t of rows) {
    if (t.type === 'expense')
      categories.set(t.categoryId, t.amount + (categories.get(t.categoryId) ?? 0))
    if (mode === 'hour' && !t.occurredAt) continue
    const date = parseISO(t.date)
    const index =
      mode === 'hour'
        ? Number(t.occurredAt!.slice(0, 2))
        : mode === 'day'
          ? differenceInCalendarDays(date, start)
          : mode === 'month'
            ? differenceInCalendarMonths(date, start)
            : differenceInCalendarYears(date, start)
    const point = points[Math.floor(index / step)]
    point[t.type] += t.amount
    point.count++
  }
  for (const p of points) {
    running += p.income - p.expense
    p.balance = running
  }
  const slices = d.categories
    .filter((c) => categories.has(c.id))
    .map((c) => ({ ...c, value: categories.get(c.id)! }))
    .sort((a, b) => b.value - a.value)
  return {
    points,
    slices,
    sum: totals(rows),
    has: points.some((p) => p.count),
    untimed: mode === 'hour' && rows.some((t) => !t.occurredAt),
  }
}
