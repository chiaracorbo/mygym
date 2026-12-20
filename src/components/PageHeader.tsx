import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from './Icon'

export function PageHeader({ title, back, action }: { title: string; back?: boolean | string; action?: ReactNode }) {
  const navigate = useNavigate()
  return (
    <header className="flex min-h-[64px] items-center gap-3 pb-2 pt-4">
      {back && (
        <button
          type="button"
          className="icon-btn"
          aria-label="Indietro"
          onClick={() => (typeof back === 'string' ? navigate(back) : navigate(-1))}
        >
          <Icon name="back" />
        </button>
      )}
      <h1 className="min-w-0 flex-1 text-2xl font-semibold leading-tight">{title}</h1>
      {action}
    </header>
  )
}
