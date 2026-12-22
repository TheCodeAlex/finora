import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowRight,
  ArrowLeftRight,
  CalendarDays,
  ChevronDown,
  Target,
  CalendarSync,
} from 'lucide-react'
import { useBook, useCash, useData } from '../../app/store'
import { dateText, periods, type Period } from '../../entities/model'
import { analytics } from '../../entities/analytics'
import { initial, filtered } from '../../entities/filter'
import { Balance } from '../../widgets/balance-card'
import { Charts } from '../../widgets/finance-chart'
import { Add } from '../../features/transaction'
import { Rows } from '../../widgets/transactions'
import { Empty, Tile } from '../../shared/ui'
import { costs } from '../../entities/subscription'
import { GoalProgress } from '../../widgets/goal'
export function Dashboard() {
  const d = useData(),
    day = useBook((s) => s.day),
    money = useCash()
  const [period, set] = useState<Period>(d.settings.defaultChartPeriod)
  const stats = useMemo(() => analytics(d, period, day), [d, day, period])
  const latest = useMemo(() => filtered(d.transactions, initial).slice(0, 5), [d])
  const { income, expense, net } = stats.sum
  const { month, list } = costs(d)
  const metrics = [
    { label: 'Доходы', value: income, icon: ArrowDownLeft, color: 'var(--green)' },
    { label: 'Расходы', value: expense, icon: ArrowUpRight, color: 'var(--red)' },
    { label: 'Чистый поток', value: net, icon: ArrowLeftRight, color: 'var(--blue)' },
    { label: 'Подписки в месяц', value: month, icon: CalendarSync, color: 'var(--purple)' },
  ]
  return (
    <>
      <header className="between wrap">
        <div>
          <h1>Обзор</h1>
          <p className="muted capitalize">{dateText(day, 'EEEE, d MMMM yyyy')}</p>
        </div>
        <div className="row actions">
          <label className="period">
            <CalendarDays size={17} />
            <select aria-label="Период" value={period} onChange={(e) => set(e.target.value as Period)}>
              {periods.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
            <ChevronDown size={15} />
          </label>
          <Add />
        </div>
      </header>
      <Balance />
      <div className="metrics">
        {metrics.map(({ label, value, icon, color }, i) => (
          <section className="panel metric" key={label}>
            <div className="between">
              <div className="row">
                <Tile icon={icon} color={color} />
                <span>{label}</span>
              </div>
              {i < 2 && <Add compact kind={i ? 'expense' : 'income'} />}
            </div>
            <strong style={{ color: i < 2 ? color : undefined }}>
              {i === 2 && value > 0 ? '+' : ''}
              {money(value)}
            </strong>
            {i === 3 && list.length > 0 && (
              <small>
                Ближайшее ·{' '}
                {list[0].nextPaymentDate < day
                  ? 'просрочено'
                  : dateText(list[0].nextPaymentDate, 'd MMM')}{' '}
                · {money(list[0].amount)}
              </small>
            )}
            {i === 3 && <Link className="cover" aria-label="Открыть подписки" to="/subscriptions" />}
          </section>
        ))}
      </div>
      <Charts stats={stats} />
      <div className="analytics">
        <section className="panel">
          <div className="between">
            <h2>Последние операции</h2>
            <Link className="link row" to="/history">
              Все <ArrowRight size={15} />
            </Link>
          </div>
          <Rows items={latest} />
        </section>
        <section className="panel stack">
          <div className="between">
            <h2>Финансовые цели</h2>
            <Link className="link row" to="/goals">
              Все <ArrowRight size={15} />
            </Link>
          </div>
          {d.goals.some((g) => g.status !== 'archived') ? (
            d.goals
              .filter((g) => g.status !== 'archived')
              .slice(0, 3)
              .map((g) => <GoalProgress key={g.id} g={g} />)
          ) : (
            <Empty icon={Target}>Целей пока нет</Empty>
          )}
        </section>
      </div>
    </>
  )
}
