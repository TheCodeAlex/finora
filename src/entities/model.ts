import { z } from 'zod'
import { format, parseISO } from 'date-fns'
import { ru } from 'date-fns/locale'
z.config({ jitless: true })
export const id = () => crypto.randomUUID()
export const now = () => new Date().toISOString()
export const today = () => format(new Date(), 'yyyy-MM-dd')
export const dateText = (date: string, pattern = 'd MMM yyyy') =>
  format(parseISO(date), pattern, { locale: ru })
export const periods = ['Сутки', '7 дней', '30 дней', '1 год', 'Всё время'] as const
export type Period = (typeof periods)[number]
export const intervals = [
  'Еженедельно',
  'Ежемесячно',
  'Ежеквартально',
  'Ежегодно',
  'Свой интервал',
] as const
export const statuses = ['Активна', 'Приостановлена', 'Отменена'] as const
export const colors = ['#9085ff', '#49c9ed', '#f0b462', '#ed809e', '#38cea6', '#739cf9', '#bc81f2']
const uuid = z.uuid(),
  int = z.number().int().safe(),
  money = int.nonnegative(),
  positive = money.positive(),
  title = z.string().trim().min(1).max(100),
  date = z.iso.date().refine((v) => v >= '1000-01-01'),
  type = z.enum(['income', 'expense']),
  color = z.string().regex(/^#[0-9a-f]{6}$/i)
const basic = {
  id: uuid,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  description: z.string().max(1500),
}
const transaction = z.object({
  ...basic,
  type,
  title,
  amount: positive,
  date,
  categoryId: uuid,
  occurredAt: z.iso.time({ precision: -1 }).optional(),
  subscriptionId: uuid.optional(),
  subscriptionOccurrenceId: uuid.optional(),
})
const category = z.object({ id: uuid, type, name: title, color, icon: title, isDefault: z.boolean() })
const subscription = z.object({
  ...basic,
  name: title,
  amount: positive,
  categoryId: uuid,
  billingInterval: z.enum(intervals),
  days: int.min(1).max(3650),
  anchor: int.min(1).max(31),
  nextPaymentDate: date,
  status: z.enum(statuses),
})
const occurrence = z.object({
  id: uuid,
  subscriptionId: uuid,
  scheduledDate: date,
  amount: positive,
  status: z.enum(['pending', 'paid']),
  transactionId: uuid.optional(),
})
const goal = z.object({
  ...basic,
  title,
  initialAmount: money,
  targetAmount: positive,
  deadline: date.optional(),
  started: date,
  color,
  icon: title,
  status: z.enum(['active', 'completed', 'archived']),
})
const movement = z.object({
  id: uuid,
  goalId: uuid,
  type: z.enum(['deposit', 'withdrawal']),
  amount: positive,
  date,
})
export const schema = z.object({
  version: z.literal(1),
  settings: z.object({
    id: uuid,
    theme: z.enum(['dark', 'light']),
    currency: z.enum(['RUB', 'USD', 'EUR']),
    initialBalance: int,
    defaultChartPeriod: z.enum(periods),
    locale: z.literal('ru-RU'),
    grid: z.boolean(),
  }),
  categories: z.array(category),
  transactions: z.array(transaction),
  subscriptions: z.array(subscription),
  occurrences: z.array(occurrence),
  goals: z.array(goal),
  movements: z.array(movement),
})
export type Data = z.infer<typeof schema>
export type Tx = z.infer<typeof transaction>
export type Kind = Tx['type']
export type Category = z.infer<typeof category>
export type Sub = z.infer<typeof subscription>
export type Goal = z.infer<typeof goal>
export const subCategory = 'a4fe482e-c44b-401c-a433-cf2fb0f26bd4'
const names = {
  income: ['Зарплата', 'Фриланс', 'Бизнес', 'Подарки', 'Инвестиции', 'Возврат средств', 'Прочее'],
  expense: [
    'Продукты',
    'Кафе и рестораны',
    'Транспорт',
    'Жильё',
    'Коммунальные услуги',
    'Здоровье',
    'Одежда',
    'Развлечения',
    'Образование',
    'Электроника',
    'Подписки',
    'Прочее',
  ],
}
export function fresh(): Data {
  const categories = (['income', 'expense'] as const).flatMap((type) =>
    names[type].map((name, i) => ({
      id: name === 'Подписки' ? subCategory : id(),
      name,
      type,
      color: colors[i % colors.length],
      icon: name,
      isDefault: true,
    })),
  )
  return {
    version: 1,
    settings: {
      id: id(),
      theme: 'dark',
      initialBalance: 0,
      currency: 'RUB',
      locale: 'ru-RU',
      defaultChartPeriod: '30 дней',
      grid: true,
    },
    categories,
    transactions: [],
    subscriptions: [],
    goals: [],
    movements: [],
    occurrences: [],
  }
}
export function cents(value: string, signed = false) {
  const v = value.trim().replaceAll(/\s/g, '').replace(',', '.')
  if (!/^-?\d+(\.\d{1,2})?$/.test(v)) throw Error('Введите сумму с точностью до сотых.')
  const [whole, fraction = ''] = v.replace('-', '').split('.')
  const amount = Number(whole + fraction.padEnd(2, '0')) * (v.startsWith('-') ? -1 : 1)
  if (!Number.isSafeInteger(amount) || Math.abs(amount) > 99999999999999)
    throw Error('Слишком большая сумма.')
  if (!signed && amount <= 0) throw Error('Сумма должна быть больше нуля.')
  return amount
}
const formatters = new Map<string, Intl.NumberFormat>()
export function cash(value: number, currency: string) {
  if (!formatters.has(currency))
    formatters.set(
      currency,
      new Intl.NumberFormat('ru-RU', {
        style: 'currency',
        currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      }),
    )
  return formatters.get(currency)!.format(value / 100)
}
export function totals(rows: Tx[]) {
  let income = 0,
    expense = 0
  for (const t of rows) {
    if (t.type === 'income') income += t.amount
    else expense += t.amount
  }
  return { income, expense, net: income - expense }
}
export function savings(d: Data, g: Goal) {
  return d.movements.reduce(
    (s, m) => (m.goalId !== g.id ? s : s + (m.type === 'deposit' ? m.amount : -m.amount)),
    g.initialAmount,
  )
}
export function balance(d: Data) {
  const total = d.settings.initialBalance + totals(d.transactions).net
  const reserved = d.goals.reduce((s, g) => s + savings(d, g), 0)
  return { total, reserved, free: total - reserved }
}
export function verify(value: unknown) {
  const parsed = schema.safeParse(value)
  if (!parsed.success) throw Error('Неверный формат данных. Проверьте поля и даты.')
  const d = parsed.data
  const unique = (values: string[]) => new Set(values).size === values.length
  const cats = new Map(d.categories.map((c) => [c.id, c.type]))
  const goals = new Set(d.goals.map((g) => g.id))
  const occurrences = new Map(d.occurrences.map((o) => [o.id, o]))
  const subs = new Map(d.subscriptions.map((s) => [s.id, s]))
  const rows = new Map(d.transactions.map((t) => [t.id, t]))
  if (
    !unique(
      [
        d.settings,
        ...d.transactions,
        ...d.goals,
        ...d.categories,
        ...d.subscriptions,
        ...d.occurrences,
        ...d.movements,
      ].map((r) => r.id),
    ) ||
    cats.get(subCategory) !== 'expense' ||
    !d.categories.some((c) => c.type === 'income') ||
    !d.categories.some((c) => c.id === subCategory && c.name === 'Подписки') ||
    d.transactions.some(
      (t) =>
        cats.get(t.categoryId) !== t.type ||
        (t.subscriptionOccurrenceId
          ? occurrences.get(t.subscriptionOccurrenceId)?.transactionId !== t.id ||
            occurrences.get(t.subscriptionOccurrenceId)?.subscriptionId !== t.subscriptionId
          : !!t.subscriptionId),
    ) ||
    d.subscriptions.some((s) => cats.get(s.categoryId) !== 'expense') ||
    d.movements.some((m) => !goals.has(m.goalId)) ||
    !unique(d.occurrences.map((o) => o.subscriptionId + o.scheduledDate)) ||
    d.occurrences.some((o) =>
      o.status === 'pending'
        ? subs.get(o.subscriptionId)?.status !== 'Активна' ||
          subs.get(o.subscriptionId)?.nextPaymentDate !== o.scheduledDate ||
          subs.get(o.subscriptionId)?.amount !== o.amount ||
          !!o.transactionId
        : (!!o.transactionId && rows.get(o.transactionId)?.subscriptionOccurrenceId !== o.id) ||
          (subs.get(o.subscriptionId)?.nextPaymentDate ?? '9999-12-31') <= o.scheduledDate,
    )
  )
    throw Error('Нарушена связь записей или найдены дубликаты.')
  if (
    d.movements.some((m) => m.amount >= 1e14) ||
    d.subscriptions.some((s) => s.amount >= 1e14) ||
    d.goals.some((g) => g.targetAmount >= 1e14)
  )
    throw Error('Превышен лимит суммы.')
  if (!unique(d.categories.map((c) => c.type + c.name.toLowerCase())))
    throw Error('Такая категория уже есть.')
  const ledger = new Map(d.goals.map((g) => [g.id, g.initialAmount]))
  for (const m of d.movements) {
    const n = ledger.get(m.goalId)! + (m.type === 'deposit' ? m.amount : -m.amount)
    if (n < 0 || n >= 1e14) throw Error('Проверьте начальную сумму и историю цели.')
    ledger.set(m.goalId, n)
  }
  for (const g of d.goals) {
    const n = ledger.get(g.id)!
    if (g.status === 'archived' && n !== 0) throw Error('В архивной цели остался резерв.')
    if (
      n < 0 ||
      n > g.targetAmount ||
      g.initialAmount > g.targetAmount ||
      (g.status === 'completed' && n !== g.targetAmount)
    )
      throw Error('Накопления должны быть в пределах цели.')
    if (g.deadline && g.deadline < g.started) throw Error('Срок раньше даты создания цели.')
  }
  const { total, free, reserved } = balance(d)
  const { income, expense } = totals(d.transactions)
  if (
    ![total, free, reserved, income, expense].every((v) => Number.isSafeInteger(v) && Math.abs(v) < 1e14)
  )
    throw Error('Превышен лимит суммы.')
  if (reserved > 0 && free < 0)
    throw Error('Недостаточно свободных средств. Сначала уменьшите резерв в целях.')
  return d
}
