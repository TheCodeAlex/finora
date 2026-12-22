import { Target, Laptop, Car, House, Plane, Heart, Gift } from 'lucide-react'
import { useCash, useData, useBook } from '../../app/store'
import { type Goal } from '../../entities/model'
import { progress } from '../../entities/goal'
import { Tile } from '../../shared/ui'
export const icons: Record<string, typeof Target> = {
  Цель: Target,
  Компьютер: Laptop,
  Машина: Car,
  Дом: House,
  Путешествие: Plane,
  Здоровье: Heart,
  Подарок: Gift,
}
export function GoalProgress({ g }: { g: Goal }) {
  const d = useData(),
    day = useBook((s) => s.day),
    money = useCash()
  const p = progress(d, g, day)
  return (
    <div className="stack">
      <div className="between">
        <div className="row">
          <Tile icon={Object.hasOwn(icons, g.icon) ? icons[g.icon] : Target} color={g.color} />
          <div>
            <h3>{g.title}</h3>
            <small>
              {money(p.saved)} из {money(g.targetAmount)}
            </small>
          </div>
        </div>
        <b>{p.percent}%</b>
      </div>
      <div
        className="h-2 rounded-full overflow-hidden"
        style={{ background: 'var(--line)' }}
        role="progressbar"
        aria-label={g.title}
        aria-valuenow={p.percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-full"
          style={{ width: (p.saved * 100) / g.targetAmount + '%', background: g.color }}
        />
      </div>
    </div>
  )
}
