import { useState, type ReactNode } from 'react'
import { message, save } from '../../app/store'
import { type Data } from '../../entities/model'
import { Button } from './index'
export function Form({
  children,
  submit,
  done,
  label = 'Сохранить',
}: {
  children: ReactNode
  submit: (d: Data, v: Record<string, string>) => void
  done: () => void
  label?: string
}) {
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false)
  return (
    <form
      className="stack"
      onSubmit={async (e) => {
        e.preventDefault()
        const values = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
        setBusy(true)
        try {
          await save((d) => submit(d, values))
          done()
          setError('')
        } catch (e) {
          setError(message(e))
        } finally {
          setBusy(false)
        }
      }}
    >
      {children}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <Button type="submit" className="primary" disabled={busy}>
        {label}
      </Button>
    </form>
  )
}
