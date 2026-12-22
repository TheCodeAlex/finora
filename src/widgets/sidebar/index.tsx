import { useState, type ReactNode } from 'react'
import {
  LayoutDashboard,
  TrendingUp,
  TrendingDown,
  CalendarSync,
  Target,
  History,
  Settings,
  ShieldCheck,
  Menu,
  X,
} from 'lucide-react'
import { NavLink, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { routes } from '../../app/router/routes'
import { IconButton } from '../../shared/ui'
const icons = [LayoutDashboard, TrendingUp, TrendingDown, CalendarSync, Target, History, Settings]
function Logo() {
  return (
    <div className="logo">
      <img src={import.meta.env.BASE_URL + 'mark.svg'} width="36" alt="" />
      Финора
    </div>
  )
}
export function Shell({ children, pending = 0 }: { children: ReactNode; pending?: number }) {
  const [open, set] = useState(false)
  const { pathname } = useLocation()
  return (
    <div
      className="shell"
      onKeyDown={(e) => {
        if (e.key === 'Escape') set(false)
      }}
    >
      <div className="mobile between">
        <Logo />
        <IconButton icon={Menu} label="Меню" onClick={() => set(true)} />
      </div>
      {open && <button className="scrim" aria-label="Закрыть меню" onClick={() => set(false)} />}
      <aside className={open ? 'opened' : ''}>
        <div className="between">
          <Logo />
          <div className="mobile">
            <IconButton icon={X} label="Закрыть" onClick={() => set(false)} />
          </div>
        </div>
        <nav>
          {Object.entries(routes).map(([to, label], i) => {
            const Icon = icons[i]
            return (
              <NavLink
                key={to}
                to={to}
                onClick={() => {
                  set(false)
                  window.scrollTo(0, 0)
                }}
              >
                <Icon size={20} />
                {label}
                {i === 3 && pending > 0 && <b className="badge">{pending}</b>}
              </NavLink>
            )
          })}
        </nav>
        <div className="local">
          <ShieldCheck size={21} />
          <span>
            Локальное хранение<small>На этом устройстве</small>
          </span>
        </div>
      </aside>
      <main>
        <motion.div
          key={pathname}
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="stack page"
        >
          {children}
        </motion.div>
      </main>
    </div>
  )
}
