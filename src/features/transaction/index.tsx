import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Plus } from 'lucide-react'
import { Button, Dialog, Field } from '../../shared/ui'
import { message, save, useData } from '../../app/store'
import { today, cents, type Kind, type Tx } from '../../entities/model'
import { addCategory, putTx } from '../../entities/transaction'
export function TxForm({
  initial = 'expense',
  tx,
  close,
}: {
  initial?: Kind
  tx?: Tx
  close: () => void
}) {
  const d = useData()
  const [type, setType] = useState<Kind>(tx?.type ?? initial)
  const [error, setError] = useState('')
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { isSubmitting },
  } = useForm({
    defaultValues: {
      title: tx?.title ?? '',
      amount: tx ? String(tx.amount / 100) : '',
      date: tx?.date ?? today(),
      time: tx?.occurredAt ?? '',
      category: tx?.categoryId ?? d.categories.find((c) => c.type === type)?.id ?? 'new',
      custom: '',
      description: tx?.description ?? '',
    },
  })
  return (
    <Dialog title={tx ? 'Редактировать операцию' : 'Новая операция'} close={close}>
      <form
        className="stack"
        onSubmit={handleSubmit(async (v) => {
          try {
            await save((book) => {
              const categoryId = v.category === 'new' ? addCategory(book, type, v.custom) : v.category
              putTx(
                book,
                {
                  type,
                  title: v.title,
                  amount: cents(v.amount),
                  date: v.date,
                  occurredAt: v.time || undefined,
                  description: v.description,
                  categoryId,
                },
                tx,
              )
            })
            close()
          } catch (e) {
            setError(message(e))
          }
        })}
      >
        {!tx?.subscriptionId && (
          <div className="seg">
            {(['income', 'expense'] as const).map((k) => (
              <button
                type="button"
                key={k}
                className={k}
                aria-pressed={type === k}
                onClick={() => {
                  setType(k)
                  setValue('category', d.categories.find((c) => c.type === k)?.id ?? 'new')
                }}
              >
                {k === 'income' ? 'Доход' : 'Расход'}
              </button>
            ))}
          </div>
        )}
        <Field label="Название">
          <input
            required
            maxLength={100}
            {...register('title')}
            placeholder={type === 'income' ? 'Например, зарплата' : 'Например, продукты'}
          />
        </Field>
        <div className="pair">
          <Field label={'Сумма, ' + d.settings.currency}>
            <input required inputMode="decimal" placeholder="0,00" {...register('amount')} />
          </Field>
          <Field label="Категория">
            <select {...register('category')}>
              {d.categories
                .filter((c) => c.type === type)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              <option value="new">+ Новая категория</option>
            </select>
          </Field>
        </div>
        {watch('category') === 'new' && (
          <Field label="Новая категория">
            <input required maxLength={100} {...register('custom')} />
          </Field>
        )}
        <div className="pair">
          <Field label="Дата">
            <input type="date" required max={today()} {...register('date')} />
          </Field>
          <Field label="Время (необязательно)">
            <input type="time" {...register('time')} />
          </Field>
        </div>
        <Field label="Комментарий">
          <textarea rows={2} maxLength={1500} {...register('description')} />
        </Field>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <Button type="submit" className="primary" disabled={isSubmitting}>
          {tx ? 'Сохранить' : 'Добавить ' + (type === 'income' ? 'доход' : 'расход')}
        </Button>
      </form>
    </Dialog>
  )
}
export function Add({ kind, compact = false }: { kind?: Kind; compact?: boolean }) {
  const [open, set] = useState(false)
  const name = kind === 'income' ? 'доход' : kind === 'expense' ? 'расход' : 'операцию'
  return (
    <>
      <Button
        className={compact ? 'quick ' + kind : 'primary'}
        onClick={() => set(true)}
        aria-label={'Добавить ' + name}
      >
        <Plus size={18} />
        {!compact && 'Добавить ' + name}
      </Button>
      {open && <TxForm initial={kind} close={() => set(false)} />}
    </>
  )
}
