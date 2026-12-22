import { useRef, useState } from 'react'
import { FileJson, FileSpreadsheet, Upload, Trash2, Plus, Pencil } from 'lucide-react'
import { action, save, useData, message } from '../../app/store'
import { Button, Field, IconButton, Dialog } from '../../shared/ui'
import { Form } from '../../shared/ui/Form'
import {
  type Data,
  type Category,
  type Kind,
  subCategory,
  periods,
  fresh,
  cents,
  today,
} from '../../entities/model'
import { addCategory } from '../../entities/transaction'
import { backup, restore, csv } from '../../entities/backup'
function download(data: string, ext: string) {
  const url = URL.createObjectURL(
    new Blob([data], { type: ext === 'csv' ? 'text/csv;charset=utf-8' : 'application/json' }),
  )
  const a = document.createElement('a')
  a.href = url
  a.download = 'finora-' + today() + '.' + ext
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
function Categories() {
  const d = useData()
  const [kind, set] = useState<Kind>('expense'),
    [edit, show] = useState<Category | 'new'>()
  const list = d.categories.filter((c) => c.type === kind)
  const c = edit === 'new' ? undefined : edit
  return (
    <section className="panel stack">
      <div className="between">
        <h2>Категории</h2>
        <Button onClick={() => show('new')}>
          <Plus size={16} />
          Добавить
        </Button>
      </div>
      <div className="seg">
        <button onClick={() => set('expense')} aria-pressed={kind === 'expense'}>
          Расходы
        </button>
        <button onClick={() => set('income')} aria-pressed={kind === 'income'}>
          Доходы
        </button>
      </div>
      <div>
        {list.map((c) => (
          <div className="between py-1" key={c.id}>
            <span>
              <i style={{ color: c.color }} />
              {c.name}
            </span>
            <div className="flex">
              <IconButton label="Изменить категорию" icon={Pencil} onClick={() => show(c)} />
              {c.id !== subCategory && (
                <IconButton
                  label="Удалить категорию"
                  icon={Trash2}
                  onClick={() => {
                    if (list.length < 2) return alert('Оставьте хотя бы одну категорию.')
                    if (
                      d.transactions.some((t) => t.categoryId === c.id) ||
                      d.subscriptions.some((s) => s.categoryId === c.id)
                    )
                      return alert(
                        'Эта категория используется. Сначала измените связанные операции и подписки.',
                      )
                    if (confirm('Удалить категорию «' + c.name + '»?'))
                      void action((d) => {
                        d.categories = d.categories.filter((x) => x.id !== c.id)
                      })
                  }}
                />
              )}
            </div>
          </div>
        ))}
      </div>
      {edit && (
        <Dialog title={c ? 'Изменить категорию' : 'Новая категория'} close={() => show(undefined)}>
          <Form
            done={() => show(undefined)}
            submit={(d, v) => {
              if (!c) {
                addCategory(d, kind, v.name, v.color)
              } else {
                const row = d.categories.find((x) => x.id === c.id)
                if (row) {
                  row.name = v.name
                  row.color = v.color
                }
              }
            }}
          >
            <Field label="Название">
              <input
                required
                name="name"
                maxLength={100}
                readOnly={c?.id === subCategory}
                defaultValue={c?.name}
              />
            </Field>
            <Field label="Цвет">
              <input
                type="color"
                name="color"
                style={{ height: 48 }}
                defaultValue={c?.color ?? '#6e94fb'}
              />
            </Field>
          </Form>
        </Dialog>
      )}
    </section>
  )
}
function Copies() {
  const d = useData(),
    file = useRef<HTMLInputElement>(null)
  const [status, set] = useState('')
  return (
    <section className="panel stack">
      <h2>Данные и резервные копии</h2>
      <p className="muted">
        Записи хранятся в этом браузере. Сохраните JSON перед очисткой данных сайта или переходом на
        другое устройство.
      </p>
      <div className="row wrap">
        <Button onClick={() => download(backup(d), 'json')}>
          <FileJson size={18} />
          Скачать JSON
        </Button>
        <Button onClick={() => download(csv(d), 'csv')}>
          <FileSpreadsheet size={18} />
          Операции CSV
        </Button>
      </div>
      <input
        type="file"
        hidden
        ref={file}
        accept=".json,application/json"
        onChange={async (e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (!f) return
          try {
            const book = restore(await f.text())
            if (
              !confirm(
                'Заменить текущие данные копией? Операций в копии — ' + book.transactions.length + '.',
              )
            )
              return
            await save((d) => Object.assign(d, book))
            set('Данные восстановлены.')
          } catch (e) {
            set(message(e))
          }
        }}
      />
      <Button onClick={() => file.current?.click()}>
        <Upload size={17} />
        Восстановить из JSON
      </Button>
      <Button
        className="danger"
        onClick={async () => {
          if (
            !confirm('Удалить все операции, цели, подписки и настройки? Отменить это действие нельзя.')
          )
            return
          try {
            await save((d) => Object.assign(d, fresh()))
            set('Данные удалены.')
          } catch (e) {
            set(message(e))
          }
        }}
      >
        <Trash2 size={17} />
        Удалить все данные
      </Button>
      {status && <p role="status">{status}</p>}
    </section>
  )
}
export function Settings() {
  const { settings: s } = useData(),
    [saved, set] = useState(false)
  return (
    <>
      <h1>Настройки</h1>
      <div className="cards">
        <div className="stack">
          <section className="panel stack">
            <h2>Основные настройки</h2>
            <div key={JSON.stringify(s)} onChange={() => set(false)}>
              <Form
                done={() => set(true)}
                submit={(d, v) => {
                  d.settings = {
                    ...d.settings,
                    currency: v.currency as Data['settings']['currency'],
                    theme: v.theme as Data['settings']['theme'],
                    initialBalance: cents(v.balance, true),
                    defaultChartPeriod: v.period as Data['settings']['defaultChartPeriod'],
                    grid: v.grid === 'yes',
                  }
                }}
              >
                <div className="pair">
                  <Field label="Начальный баланс">
                    <input
                      name="balance"
                      inputMode="decimal"
                      required
                      defaultValue={s.initialBalance / 100}
                    />
                  </Field>
                  <Field label="Валюта">
                    <select name="currency" defaultValue={s.currency}>
                      {['RUB', 'USD', 'EUR'].map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </Field>
                </div>
                <small>При смене валюты числовые суммы сохраняются без конвертации.</small>
                <Field label="Оформление">
                  <select name="theme" defaultValue={s.theme}>
                    <option value="dark">Тёмная тема</option>
                    <option value="light">Светлая тема</option>
                  </select>
                </Field>
                <div className="pair">
                  <Field label="Период графика">
                    <select name="period" defaultValue={s.defaultChartPeriod}>
                      {periods.map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Сетка графика">
                    <select name="grid" defaultValue={s.grid ? 'yes' : 'no'}>
                      <option value="yes">Показать</option>
                      <option value="no">Скрыть</option>
                    </select>
                  </Field>
                </div>
              </Form>
            </div>
            {saved && (
              <p role="status" className="income">
                Настройки сохранены
              </p>
            )}
          </section>
          <Copies />
        </div>
        <Categories />
      </div>
    </>
  )
}
