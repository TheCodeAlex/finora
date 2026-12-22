import { useState, useMemo } from 'react'
import { Search, RotateCcw } from 'lucide-react'
import { useData, useCash, message } from '../../app/store'
import { totals, type Kind } from '../../entities/model'
import { filtered, initial } from '../../entities/filter'
import { Add } from '../../features/transaction'
import { Rows } from '../../widgets/transactions'
import { Field, Button, Empty } from '../../shared/ui'
export function Ledger({ kind }: { kind?: Kind }) {
  const d = useData(),
    money = useCash()
  const [f, set] = useState({ ...initial, type: kind ?? '' })
  const bind = (key: keyof typeof initial) => ({
    value: f[key],
    onChange: (e: { target: { value: string } }) =>
      set({ ...f, [key]: e.target.value, ...(key === 'type' ? { category: '' } : {}) }),
  })
  const { rows, error } = useMemo(() => {
    try {
      return { rows: filtered(d.transactions, f), error: '' }
    } catch (e) {
      return { rows: [], error: message(e) }
    }
  }, [f, d])
  const sum = totals(rows)
  return (
    <>
      <div className="between wrap">
        <h1>{kind === 'income' ? 'Доходы' : kind ? 'Расходы' : 'История операций'}</h1>
        <Add kind={kind} />
      </div>
      <section className="panel stack">
        <div className="filters">
          <Field label="Поиск">
            <input type="search" placeholder="По названию" {...bind('q')} />
          </Field>
          {!kind && (
            <Field label="Тип">
              <select {...bind('type')}>
                <option value="">Все операции</option>
                <option value="income">Доходы</option>
                <option value="expense">Расходы</option>
              </select>
            </Field>
          )}
          <Field label="Категория">
            <select {...bind('category')}>
              <option value="">Все категории</option>
              {d.categories
                .filter((c) => !f.type || c.type === f.type)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {!f.type && (c.type === 'expense' ? ' (−)' : ' (+)')}
                  </option>
                ))}
            </select>
          </Field>
          <Field label="Сортировка">
            <select {...bind('order')}>
              <option value="new">Сначала новые</option>
              <option value="old">Сначала старые</option>
              <option value="high">Сначала крупные</option>
              <option value="low">Сначала мелкие</option>
            </select>
          </Field>
          <Field label="С даты">
            <input type="date" {...bind('from')} />
          </Field>
          <Field label="По дату">
            <input type="date" {...bind('to')} />
          </Field>
          <Field label="Сумма от">
            <input inputMode="decimal" placeholder="0" {...bind('min')} />
          </Field>
          <Field label="Сумма до">
            <input inputMode="decimal" placeholder="Без лимита" {...bind('max')} />
          </Field>
        </div>
        <div className="between wrap">
          <div className="row wrap">
            {kind !== 'expense' && <b className="income">Доходы · {money(sum.income)}</b>}
            {kind !== 'income' && <b className="expense">Расходы · {money(sum.expense)}</b>}
          </div>
          <Button onClick={() => set({ ...initial, type: kind ?? '' })}>
            <RotateCcw size={15} />
            Сбросить
          </Button>
        </div>
      </section>
      <section className="panel">
        <div className="between">
          <h2>Операции</h2>
          <small>Найдено · {rows.length}</small>
        </div>
        {error ? (
          <p role="alert" className="error">
            {error}
          </p>
        ) : !rows.length && d.transactions.length ? (
          <Empty icon={Search}>По этим условиям ничего не найдено</Empty>
        ) : (
          <Rows items={rows} />
        )}
      </section>
    </>
  )
}
