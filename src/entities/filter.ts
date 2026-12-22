import { type Tx, cents } from './model'
export const initial = {
  q: '',
  type: '',
  category: '',
  from: '',
  to: '',
  min: '',
  max: '',
  order: 'new',
}
export function filtered(rows: Tx[], f: typeof initial) {
  const min = f.min ? cents(f.min, true) : 0,
    max = f.max ? cents(f.max, true) : Infinity
  if (min > max || min < 0 || max < 0) throw Error('Проверьте диапазон сумм.')
  if (f.from && f.to && f.from > f.to) throw Error('Начало периода позже окончания.')
  const q = f.q.toLowerCase().trim()
  return rows
    .filter(
      (t) =>
        (!f.type || f.type === t.type) &&
        (!f.category || f.category === t.categoryId) &&
        (!f.from || t.date >= f.from) &&
        (!f.to || t.date <= f.to) &&
        t.amount >= min &&
        t.amount <= max &&
        t.title.toLowerCase().includes(q),
    )
    .reverse()
    .sort((a, b) => {
      const diff = b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)
      return f.order === 'old'
        ? -diff
        : f.order === 'high'
          ? b.amount - a.amount || diff
          : f.order === 'low'
            ? a.amount - b.amount || diff
            : diff
    })
}
