import { useState } from 'react'
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Cell,
} from 'recharts'
import { ChartNoAxesColumn, ChevronDown } from 'lucide-react'
import { useCash, useData } from '../../app/store'
import { type analytics } from '../../entities/analytics'
import { Tile } from '../../shared/ui'
type Stats = ReturnType<typeof analytics>
const labels = ['Доходы и расходы', 'Изменение баланса', 'Динамика расходов']
const axes = { tickLine: false, axisLine: false, tick: { fontSize: 11, fill: 'var(--muted)' } }
export function Charts({ stats: s }: { stats: Stats }) {
  const [mode, choose] = useState(0),
    d = useData(),
    money = useCash()
  const detail = mode === 1 ? 'balance' : 'expense',
    color = mode === 1 ? 'var(--blue)' : 'var(--red)'
  const plotted = s.has || (mode === 1 && s.points[0]?.balance !== 0)
  return (
    <div className="analytics">
      <section className="panel stack">
        <div className="between wrap">
          <h2>Денежный поток</h2>
          <label className="chart-mode">
            <select aria-label="Вид графика" value={mode} onChange={(e) => choose(+e.target.value)}>
              {labels.map((v, i) => (
                <option value={i} key={v}>
                  {v}
                </option>
              ))}
            </select>
            <ChevronDown size={14} />
          </label>
        </div>
        <div className="row legend">
          {mode === 0 && (
            <span>
              <i className="income" />
              Доходы
            </span>
          )}
          <span>
            <i style={{ color }} />
            {mode === 1 ? 'Баланс' : 'Расходы'}
          </span>
        </div>
        <div className="plot">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              barGap={1}
              barCategoryGap="12%"
              data={s.points}
              margin={{ top: 8, right: 14, left: 0, bottom: 0 }}
            >
              {d.settings.grid && (
                <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="4 4" />
              )}
              <XAxis {...axes} dataKey="label" minTickGap={22} tickMargin={11} />
              <YAxis
                {...axes}
                domain={plotted ? ['auto', 'auto'] : [0, 4]}
                width={plotted ? 56 : 10}
                tickFormatter={(v) =>
                  plotted ? new Intl.NumberFormat('ru', { notation: 'compact' }).format(v / 100) : ''
                }
              />
              {plotted && (
                <Tooltip
                  cursor={{ fill: 'var(--soft)' }}
                  content={({ active, payload }) => {
                    const p = payload?.[0]?.payload as Stats['points'][number] | undefined
                    return active && p ? (
                      <div className="tip">
                        <b>{p.full}</b>
                        {mode === 0 && <p className="income">Доходы · {money(p.income)}</p>}
                        <p style={{ color }}>
                          {mode === 1 ? 'Баланс' : 'Расходы'} · {money(p[detail])}
                        </p>
                        <small>Операций · {p.count}</small>
                      </div>
                    ) : null
                  }}
                />
              )}
              {mode === 0 ? (
                <>
                  <Bar
                    isAnimationActive={false}
                    dataKey="income"
                    fill="var(--green)"
                    maxBarSize={24}
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    isAnimationActive={false}
                    dataKey="expense"
                    fill="var(--red)"
                    maxBarSize={24}
                    radius={[4, 4, 0, 0]}
                  />
                </>
              ) : (
                <Area
                  isAnimationActive={false}
                  dataKey={detail}
                  type="monotone"
                  strokeWidth={2}
                  fillOpacity={0.13}
                  stroke={color}
                  fill={color}
                  dot={s.points.length < 10}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
          {!plotted && (
            <div className="chart-empty">
              <Tile icon={ChartNoAxesColumn} />
              <b>Нет операций за период</b>
              <span>Здесь появится график операций</span>
            </div>
          )}
        </div>
        {s.untimed && <small>Почасовой график учитывает только операции с указанным временем.</small>}
      </section>
      <section className="panel stack">
        <h2>Расходы по категориям</h2>
        <div className="donut">
          {s.slices.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  isAnimationActive={false}
                  data={s.slices}
                  dataKey="value"
                  nameKey="name"
                  innerRadius="76%"
                  outerRadius="96%"
                  startAngle={90}
                  endAngle={-270}
                  paddingAngle={s.slices.length > 1 ? 2 : 0}
                  stroke="none"
                >
                  {s.slices.map((c) => (
                    <Cell key={c.id} fill={c.color} />
                  ))}
                </Pie>
                <Tooltip
                  content={({ payload }) => {
                    const c = payload?.[0]?.payload
                    return c ? (
                      <div className="tip">
                        {c.name} · {money(c.value)}
                      </div>
                    ) : null
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="empty-ring" />
          )}
          <div className="ring-label">
            <small>Всего</small>
            <strong>{money(s.sum.expense)}</strong>
          </div>
        </div>
        {s.slices.length ? (
          <div className="category-list">
            {s.slices.map((c) => (
              <div key={c.id} className="between">
                <span>
                  <i style={{ color: c.color }} />
                  {c.name}
                </span>
                <b>{money(c.value)}</b>
                <small>{((c.value / s.sum.expense) * 100).toFixed(1)}%</small>
              </div>
            ))}
          </div>
        ) : (
          <p className="muted text-center text-sm">За этот период расходов нет</p>
        )}
      </section>
    </div>
  )
}
