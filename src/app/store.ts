import { create } from 'zustand'
import { localRepository, type Change } from '../shared/db/repository'
import { fresh, cash, today, type Data } from '../entities/model'
const repo = localRepository()
export const useBook = create<{ data: Data; ready: boolean; failure: string; day: string }>(() => ({
  data: fresh(),
  ready: false,
  failure: '',
  day: today(),
}))
export const useData = () => useBook((s) => s.data)
export function useCash() {
  const currency = useBook((s) => s.data.settings.currency)
  return (n: number) => cash(n, currency)
}
export function connect() {
  const stop = repo.watch(
    (data) => {
      document.documentElement.dataset.theme = data.settings.theme
      useBook.setState({ data, ready: true })
    },
    () =>
      useBook.setState({
        failure: 'Не удалось прочитать локальную базу. Проверьте доступ к данным сайта.',
      }),
  )
  const tick = () => useBook.setState({ day: today() })
  const timer = setInterval(tick, 30000)
  window.addEventListener('focus', tick)
  return () => {
    stop()
    clearInterval(timer)
    window.removeEventListener('focus', tick)
  }
}
export const save = (change: Change) => repo.update(change)
export const message = (e: unknown) => (e instanceof Error ? e.message : 'Не удалось сохранить данные.')
export async function action(fn: Change) {
  try {
    await save(fn)
  } catch (e) {
    window.alert(message(e))
  }
}
