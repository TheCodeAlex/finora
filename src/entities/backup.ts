import { type Data, verify } from './model'
import { filtered, initial } from './filter'
export const backup = (d: Data) => JSON.stringify(d, null, 2)
export function restore(text: string) {
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    throw Error('Файл не является резервной копией JSON.')
  }
  return verify(value)
}
function quote(value: string) {
  return '"' + (/^[\s]*[=+@-]/.test(value) ? "'" : '') + value.replaceAll('"', '""') + '"'
}
export function csv(d: Data) {
  const lines = ['Дата;Время;Название;Категория;Тип;Сумма;Валюта;Комментарий']
  const cats = new Map(d.categories.map((c) => [c.id, c.name]))
  for (const t of filtered(d.transactions, initial))
    lines.push(
      [
        t.date,
        t.occurredAt ?? '',
        quote(t.title),
        quote(cats.get(t.categoryId) ?? ''),
        t.type === 'income' ? 'Доход' : 'Расход',
        (t.type === 'income' ? '' : '-') + (t.amount / 100).toFixed(2).replace('.', ','),
        d.settings.currency,
        quote(t.description),
      ].join(';'),
    )
  return '\uFEFF' + lines.join('\r\n')
}
