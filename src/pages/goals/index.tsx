import { useState } from 'react'
import { Archive, ArchiveRestore, History, Pencil, Plus, Target, Trash2 } from 'lucide-react'
import { action, useBook, useData, useCash } from '../../app/store'
import { id, now, today, type Goal, balance, cents, dateText } from '../../entities/model'
import { progress, archive, move, putGoal } from '../../entities/goal'
import { Button, Field, Dialog, IconButton, Empty } from '../../shared/ui'
import { Form } from '../../shared/ui/Form'
import { GoalProgress, icons } from '../../widgets/goal'
function Edit({ goal: g, close }: { goal?: Goal; close: () => void }) {
  const d = useData(),
    money = useCash()
  return (
    <Dialog title={g ? 'Изменить цель' : 'Новая цель'} close={close}>
      <Form
        done={close}
        submit={(d, v) => {
          const initialAmount = cents(v.initial || '0', true)
          if (initialAmount < 0) throw Error('Начальная сумма не может быть отрицательной.')
          putGoal(d, {
            id: g?.id ?? id(),
            title: v.title,
            initialAmount,
            targetAmount: cents(v.target),
            deadline: v.deadline || undefined,
            started: v.started,
            color: v.color,
            icon: v.icon,
            description: v.description,
            status: 'active',
            createdAt: g?.createdAt ?? now(),
            updatedAt: now(),
          })
        }}
      >
        <Field label="Название">
          <input name="title" required maxLength={100} defaultValue={g?.title} />
        </Field>
        <div className="pair">
          <Field label="Уже накоплено на старте">
            <input name="initial" inputMode="decimal" defaultValue={(g?.initialAmount ?? 0) / 100} />
          </Field>
          <Field label="Сумма цели">
            <input required inputMode="decimal" name="target" defaultValue={g && g.targetAmount / 100} />
          </Field>
        </div>
        <small>Свободно для резерва · {money(balance(d).free)}</small>
        <div className="pair">
          <Field label="Дата создания">
            <input
              type="date"
              name="started"
              required
              max={today()}
              defaultValue={g?.started ?? today()}
            />
          </Field>
          <Field label="Срок (необязательно)">
            <input type="date" name="deadline" defaultValue={g?.deadline} />
          </Field>
          <Field label="Иконка">
            <select name="icon" defaultValue={g?.icon}>
              {Object.keys(icons).map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </Field>
          <Field label="Цвет">
            <input
              name="color"
              type="color"
              style={{ height: 43 }}
              defaultValue={g?.color ?? '#39cba6'}
            />
          </Field>
        </div>
        <Field label="Описание">
          <textarea name="description" rows={2} maxLength={1500} defaultValue={g?.description} />
        </Field>
      </Form>
    </Dialog>
  )
}
function Card({ g }: { g: Goal }) {
  const d = useData(),
    day = useBook((s) => s.day),
    money = useCash()
  const [mode, set] = useState<'edit' | 'deposit' | 'withdrawal' | 'history'>(),
    close = () => set(undefined)
  const p = progress(d, g, day),
    archived = g.status === 'archived'
  return (
    <article className="panel stack">
      <GoalProgress g={g} />
      {g.description && <p className="muted">{g.description}</p>}
      <div className="between wrap">
        <b>
          {archived
            ? 'В архиве'
            : !p.left
              ? 'Цель достигнута'
              : p.days !== undefined && p.days < 0
                ? 'Срок прошёл'
                : 'В процессе'}
        </b>
        <span>Осталось · {money(p.left)}</span>
      </div>
      {g.deadline ? (
        <div>
          <p>
            {dateText(g.deadline)}{' '}
            {p.days !== undefined &&
              p.left > 0 &&
              (p.days < 0
                ? ' · Просрочено на ' + -p.days + ' дн.'
                : p.days === 0
                  ? ' · Сегодня'
                  : ' · Осталось ' + p.days + ' дн.')}
          </p>
          {!archived && p.monthly !== undefined && p.left > 0 && (
            <small>Пополняйте на {money(p.monthly)} в месяц</small>
          )}
        </div>
      ) : (
        <small>Без срока</small>
      )}
      {!archived && (
        <div className="row wrap">
          {p.left > 0 && (
            <Button className="primary" onClick={() => set('deposit')}>
              Пополнить
            </Button>
          )}
          <Button disabled={!p.saved} onClick={() => set('withdrawal')}>
            Снять
          </Button>
          {p.left > 0 && (
            <Button
              onClick={() => {
                if (confirm('Зарезервировать ещё ' + money(p.left) + ' и завершить цель?'))
                  void action((d) => move(d, g.id, 'deposit', p.left, day))
              }}
            >
              Завершить
            </Button>
          )}
        </div>
      )}
      <div className="between line">
        <button className="link row" onClick={() => set('history')}>
          <History size={16} />
          История
        </button>
        <div className="flex">
          {!archived && <IconButton icon={Pencil} label="Редактировать" onClick={() => set('edit')} />}
          <IconButton
            icon={archived ? ArchiveRestore : Archive}
            label={archived ? 'Восстановить' : 'В архив'}
            onClick={() => {
              if (archived || confirm('Архивировать цель и освободить резерв? История сохранится.'))
                void action((d) => archive(d, g.id, day))
            }}
          />
          <IconButton
            icon={Trash2}
            label="Удалить"
            onClick={() => {
              if (confirm('Удалить цель и историю накоплений? Резерв освободится.'))
                void action((d) => {
                  d.goals = d.goals.filter((x) => x.id !== g.id)
                  d.movements = d.movements.filter((m) => m.goalId !== g.id)
                })
            }}
          />
        </div>
      </div>
      {mode === 'edit' && <Edit goal={g} close={close} />}
      {(mode === 'deposit' || mode === 'withdrawal') && (
        <Dialog title={mode === 'deposit' ? 'Пополнить цель' : 'Снять средства'} close={close}>
          <Form done={close} submit={(d, v) => move(d, g.id, mode, cents(v.amount), day)}>
            <small>
              Доступно ·{' '}
              {money(mode === 'deposit' ? Math.max(0, Math.min(p.left, balance(d).free)) : p.saved)}
            </small>
            <Field label="Сумма">
              <input required name="amount" inputMode="decimal" />
            </Field>
          </Form>
        </Dialog>
      )}
      {mode === 'history' && (
        <Dialog title="История накоплений" close={close}>
          <div className="between">
            <span>Начало · {dateText(g.started)}</span>
            <b>{money(g.initialAmount)}</b>
          </div>
          {d.movements
            .filter((m) => m.goalId === g.id)
            .map((m) => (
              <div key={m.id} className="between line">
                <span>{dateText(m.date)}</span>
                <b className={m.type === 'deposit' ? 'income' : 'expense'}>
                  {m.type === 'deposit' ? '+' : '−'}
                  {money(m.amount)}
                </b>
              </div>
            ))}
        </Dialog>
      )}
    </article>
  )
}
export function Goals() {
  const d = useData(),
    money = useCash(),
    b = balance(d)
  const [open, set] = useState(false)
  return (
    <>
      <div className="between wrap">
        <h1>Финансовые цели</h1>
        <Button className="primary" onClick={() => set(true)}>
          <Plus size={18} />
          Создать цель
        </Button>
      </div>
      <section className="panel between wrap">
        {[
          ['Общий баланс', b.total],
          ['В целях', b.reserved],
          ['Свободно', b.free],
        ].map(([k, v]) => (
          <div key={k}>
            <small>{k}</small>
            <h2>{money(Number(v))}</h2>
          </div>
        ))}
      </section>
      {!d.goals.length && (
        <section className="panel">
          <Empty icon={Target}>Создайте цель, чтобы начать откладывать деньги</Empty>
        </section>
      )}
      {[false, true].map((a) => {
        const list = d.goals.filter((g) => (g.status === 'archived') === a)
        return list.length ? (
          <div key={String(a)} className="stack">
            {a && <h2>Архив</h2>}
            <div className="cards">
              {list.map((g) => (
                <Card key={g.id} g={g} />
              ))}
            </div>
          </div>
        ) : null
      })}
      {open && <Edit close={() => set(false)} />}
    </>
  )
}
