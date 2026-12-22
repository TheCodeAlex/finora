import { useState } from 'react'
import { ReceiptText, ArrowDownLeft, ArrowUpRight, Pencil, Trash2 } from 'lucide-react'
import { action, useCash, useData } from '../../app/store'
import { dateText, type Tx } from '../../entities/model'
import { removeTx } from '../../entities/transaction'
import { TxForm } from '../../features/transaction'
import { Button, Empty, IconButton, Tile } from '../../shared/ui'
export function Rows({ items }: { items: Tx[] }) {
  const [edit, set] = useState<Tx>()
  const [limit, more] = useState(40)
  const money = useCash(),
    d = useData()
  if (!items.length) return <Empty icon={ReceiptText}>Операций пока нет</Empty>
  return (
    <div>
      {items.slice(0, limit).map((t) => {
        const plus = t.type === 'income'
        return (
          <div className="entry" key={t.id}>
            <small>
              {dateText(t.date)} {t.occurredAt}
            </small>
            <div className="row">
              <Tile
                icon={plus ? ArrowDownLeft : ArrowUpRight}
                color={plus ? 'var(--green)' : 'var(--red)'}
              />
              <div>
                <b>{t.title}</b>
                <small>{d.categories.find((c) => c.id === t.categoryId)?.name}</small>
                {t.description && <small>{t.description}</small>}
              </div>
            </div>
            <strong className={t.type}>
              {plus ? '+' : '−'}
              {money(t.amount)}
            </strong>
            <div className="flex">
              <IconButton icon={Pencil} label="Редактировать" onClick={() => set(t)} />
              <IconButton
                icon={Trash2}
                label="Удалить"
                onClick={() => {
                  if (
                    confirm(
                      'Удалить «' +
                        t.title +
                        '»?' +
                        (t.subscriptionId ? ' Срок следующего платежа не изменится.' : ''),
                    )
                  )
                    void action((book) => removeTx(book, t))
                }}
              />
            </div>
          </div>
        )
      })}
      {items.length > limit && <Button onClick={() => more(limit + 40)}>Показать ещё</Button>}
      {edit && <TxForm tx={edit} close={() => set(undefined)} />}
    </div>
  )
}
