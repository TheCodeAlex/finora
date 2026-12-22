import { useEffect, useRef, type ReactNode, type ButtonHTMLAttributes } from 'react'
import { X, type LucideIcon } from 'lucide-react'
import { motion } from 'framer-motion'
export function Button({ className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={'btn ' + className} {...props} />
}
export function IconButton({
  label,
  icon: Icon,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; icon: LucideIcon }) {
  return (
    <button type="button" className="icon-btn" title={label} aria-label={label} {...props}>
      <Icon size={18} />
    </button>
  )
}
export function Tile({ icon: Icon, color = 'var(--mint)' }: { icon: LucideIcon; color?: string }) {
  return (
    <span className="tile" style={{ color }}>
      <Icon size={21} />
    </span>
  )
}
export function Dialog({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="stack">
        <div className="between">
          <h2>{title}</h2>
          <IconButton icon={X} label="Закрыть" onClick={close} />
        </div>
        {children}
      </motion.div>
    </dialog>
  )
}
export function Empty({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <div className="empty">
      <Icon size={30} strokeWidth={1.5} />
      {children}
    </div>
  )
}
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="field">
      {label}
      {children}
    </label>
  )
}
