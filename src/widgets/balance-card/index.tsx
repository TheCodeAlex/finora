import { useState } from 'react'
import { Eye, EyeOff, Wallet, LockKeyhole, Coins } from 'lucide-react'
import { useData, useCash } from '../../app/store'
import { balance } from '../../entities/model'
import { IconButton } from '../../shared/ui'
export function Balance() {
  const { total, reserved, free } = balance(useData()),
    cash = useCash()
  const [hide, set] = useState(false)
  const show = (n: number) => (hide ? '••••••' : cash(n))
  return (
    <div className="hero">
      <div className="row">
        <Wallet size={19} />
        Общий баланс
        <IconButton
          label={hide ? 'Показать баланс' : 'Скрыть баланс'}
          icon={hide ? EyeOff : Eye}
          onClick={() => set(!hide)}
        />
      </div>
      <strong>{show(total)}</strong>
      <div className="row hero-stats">
        <div>
          <span>
            <Coins size={15} />
            Свободно
          </span>
          <b>{show(free)}</b>
        </div>
        <div>
          <span>
            <LockKeyhole size={15} />В целях
          </span>
          <b>{show(reserved)}</b>
        </div>
      </div>
    </div>
  )
}
