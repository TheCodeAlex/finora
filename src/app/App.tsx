import { useEffect } from 'react'
import { Navigate, Routes, Route } from 'react-router-dom'
import { Shell } from '../widgets/sidebar'
import { connect, useBook } from './store'
import { Ledger } from '../pages/history'
import { Dashboard } from '../pages/dashboard'
import { Subscriptions } from '../pages/subscriptions'
import { due, schedule } from '../entities/subscription'
import { action } from './store'
import { Goals } from '../pages/goals'
import { Settings } from '../pages/settings'
export function App() {
  const { ready, failure, data, day } = useBook()
  useEffect(connect, [])
  useEffect(() => {
    if (ready && due(data, day).length) void action((d) => schedule(d, day))
  }, [ready, data, day])
  if (failure || !ready) return <div className="empty">{failure || 'Открываем данные…'}</div>
  return (
    <Shell pending={data.occurrences.filter((o) => o.status === 'pending').length}>
      <Routes>
        <Route path="/settings" element={<Settings />} />
        <Route path="/goals" element={<Goals />} />
        <Route path="/subscriptions" element={<Subscriptions />} />
        <Route path="/" element={<Dashboard />} />
        <Route path="/income" element={<Ledger key="income" kind="income" />} />
        <Route path="/expenses" element={<Ledger key="expenses" kind="expense" />} />
        <Route path="/history" element={<Ledger key="history" />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Shell>
  )
}
