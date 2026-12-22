import { id, now, colors, type Data, type Tx, type Kind } from './model'
export function addCategory(
  d: Data,
  type: Kind,
  name: string,
  color = colors[d.categories.length % colors.length],
) {
  const category = { id: id(), name: name.trim(), type, color, icon: 'tag', isDefault: false }
  if (!category.name) throw Error('Введите название категории.')
  d.categories.push(category)
  return category.id
}
export function putTx(
  d: Data,
  values: Pick<Tx, 'date' | 'amount' | 'type' | 'categoryId' | 'description' | 'title' | 'occurredAt'>,
  prev?: Tx,
) {
  if (!values.title.trim()) throw Error('Укажите название операции.')
  const tx = {
    id: id(),
    createdAt: now(),
    ...prev,
    ...values,
    title: values.title.trim(),
    updatedAt: now(),
  }
  if (prev) {
    const i = d.transactions.findIndex((t) => t.id === prev.id && t.updatedAt === prev.updatedAt)
    if (i < 0) throw Error('Операция изменилась в другой вкладке. Откройте её заново.')
    d.transactions[i] = tx
  } else d.transactions.push(tx)
  return tx
}
export function removeTx(d: Data, t: Tx) {
  d.transactions = d.transactions.filter((r) => r.id !== t.id)
  const o = d.occurrences.find((r) => r.transactionId === t.id)
  if (o) delete o.transactionId
}
