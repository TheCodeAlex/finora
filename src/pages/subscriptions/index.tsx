import { useState } from 'react'
import { CalendarSync, Plus, Pencil, Trash2, Check } from 'lucide-react'
import { action, useBook, useData, useCash } from '../../app/store'
import {
  intervals,
  statuses,
  today,
  subCategory,
  type Sub,
  cents,
  dateText,
  id,
  now,
} from '../../entities/model'
import { pay, updateSub, calendar, costs, delay, schedule } from '../../entities/subscription'
import { Field, Dialog, Button, Empty, IconButton, Tile } from '../../shared/ui'
import { Form } from '../../shared/ui/Form'
function Edit({ sub: s, close }: { sub?: Sub; close: () => void }) {
  const d = useData()
  const [interval, set] = useState<string>(s?.billingInterval ?? intervals[1])
  return (
    <Dialog title={s ? 'Изменить подписку' : 'Новая подписка'} close={close}>
      <Form
        done={close}
        submit={(d, v) => {
          updateSub(
            d,
            {
              id: s?.id ?? id(),
              name: v.name,
              description: v.description,
              categoryId: v.categoryId,
              amount: cents(v.amount),
              days: Number(v.days || 1),
              status: v.status as Sub['status'],
              nextPaymentDate: v.date,
              anchor: s && s.nextPaymentDate === v.date ? s.anchor : Number(v.date.slice(-2)),
              billingInterval: v.interval as Sub['billingInterval'],
              createdAt: s?.createdAt ?? now(),
              updatedAt: now(),
            },
            today(),
          )
        }}
      >
        <Field label="Название">
          <input name="name" required maxLength={100} defaultValue={s?.name} />
        </Field>
        <div className="pair">
          <Field label="Стоимость">
            <input name="amount" required inputMode="decimal" defaultValue={s && s.amount / 100} />
          </Field>
          <Field label="Следующее списание">
            <input
              name="date"
              type="date"
              required
              max="9998-12-31"
              defaultValue={s?.nextPaymentDate ?? today()}
            />
          </Field>
        </div>
        <Field label="Периодичность">
          <select name="interval" value={interval} onChange={(e) => set(e.target.value)}>
            {intervals.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </Field>
        {interval === intervals[4] && (
          <Field label="Интервал в днях">
            <input name="days" type="number" min="1" max="3650" required defaultValue={s?.days ?? 14} />
          </Field>
        )}
        <div className="pair">
          <Field label="Категория">
            <select name="categoryId" defaultValue={s?.categoryId ?? subCategory}>
              {d.categories
                .filter((c) => c.type === 'expense')
                .map((c) => (
                  <option value={c.id} key={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
          </Field>
          <Field label="Статус">
            <select name="status" defaultValue={s?.status}>
              {statuses.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Комментарий">
          <textarea name="description" rows={2} maxLength={1500} defaultValue={s?.description} />
        </Field>
      </Form>
    </Dialog>
  )
}
export function Subscriptions() {
  const d = useData(),
    day = useBook((s) => s.day),
    money = useCash()
  const [edit, set] = useState<Sub | 'new'>(),
    [month, select] = useState(day.slice(0, 7))
  const { month: avg, year, list } = costs(d)
  const events = month ? calendar(d, month) : []
  return (
    <>
      <div className="between wrap">
        <h1>Подписки</h1>
        <Button className="primary" onClick={() => set('new')}>
          <Plus size={18} />
          Добавить подписку
        </Button>
      </div>
      <section className="panel between wrap">
        {[
          ['Активные', list.length],
          ['В среднем за месяц', money(avg)],
          ['В год', money(year)],
          ['Ближайшее списание', list.length ? dateText(list[0].nextPaymentDate) : '—'],
        ].map(([label, v]) => (
          <div key={label}>
            <small>{label}</small>
            <h2>{v}</h2>
          </div>
        ))}
      </section>
      <div className="analytics">
        <section className="panel stack">
          <h2>Мои подписки</h2>
          {!d.subscriptions.length && (
            <Empty icon={CalendarSync}>Добавьте первый регулярный платёж</Empty>
          )}
          {[...list, ...d.subscriptions.filter((s) => s.status !== 'Активна')].map((s) => {
            const pending = d.occurrences.find(
              (o) => o.subscriptionId === s.id && o.status === 'pending',
            )
            return (
              <div className="stack line" key={s.id}>
                <div className="between wrap">
                  <div className="row">
                    <Tile icon={CalendarSync} color="var(--purple)" />
                    <div>
                      <h3>{s.name}</h3>
                      <small>
                        {d.categories.find((c) => c.id === s.categoryId)?.name} ·{' '}
                        {s.billingInterval === intervals[4]
                          ? 'Раз в ' + s.days + ' дн.'
                          : s.billingInterval}
                      </small>
                    </div>
                  </div>
                  <div className="row">
                    <b>{money(s.amount)}</b>
                    <IconButton icon={Pencil} label="Редактировать" onClick={() => set(s)} />
                    <IconButton
                      icon={Trash2}
                      label="Удалить"
                      onClick={() => {
                        if (confirm('Удалить подписку? Прошлые расходы останутся в истории.'))
                          void action((book) => {
                            book.subscriptions = book.subscriptions.filter((x) => x.id !== s.id)
                            schedule(book, day)
                          })
                      }}
                    />
                  </div>
                </div>
                {s.description && <p className="muted">{s.description}</p>}
                <div className="between wrap">
                  <span className={pending ? 'expense' : 'muted'}>
                    {s.status === 'Активна'
                      ? dateText(s.nextPaymentDate) + ' · ' + delay(s.nextPaymentDate, day)
                      : s.status}
                  </span>
                  {pending && (
                    <Button className="primary" onClick={() => action((d) => pay(d, pending.id, day))}>
                      <Check size={17} />
                      Подтвердить списание
                    </Button>
                  )}
                </div>
              </div>
            )
          })}
          <small>
            Расход создаётся только после подтверждения. Просроченные периоды подтверждаются по очереди.
          </small>
        </section>
        <section className="panel stack">
          <h2>Календарь списаний</h2>
          <input
            aria-label="Месяц"
            type="month"
            value={month}
            min="1000-01"
            max="9998-12"
            onChange={(e) => select(e.target.value)}
          />
          {events.length === 0 && <small>Нет запланированных платежей</small>}
          {events.map(({ sub, date }) => (
            <div className="between line" key={sub.id + date}>
              <div>
                <small>{dateText(date, 'd MMMM')}</small>
                <b>{sub.name}</b>
              </div>
              <b>{money(sub.amount)}</b>
            </div>
          ))}
        </section>
      </div>
      {edit && <Edit sub={edit === 'new' ? undefined : edit} close={() => set(undefined)} />}
    </>
  )
}
