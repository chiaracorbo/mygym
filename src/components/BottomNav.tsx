import { NavLink, useLocation } from 'react-router-dom'
import { Icon, type IconName } from './Icon'

const ITEMS: { to: string; icon: IconName; label: string; end?: boolean }[] = [
  { to: '/', icon: 'home', label: 'Allenamento', end: true },
  { to: '/programmi', icon: 'list', label: 'Programmi' },
  { to: '/libreria', icon: 'book', label: 'Libreria esercizi' },
  { to: '/cronologia', icon: 'history', label: 'Cronologia' },
  { to: '/impostazioni', icon: 'settings', label: 'Impostazioni' },
]

export function BottomNav() {
  const { pathname } = useLocation()
  // "Allenamento" resta acceso anche dentro gruppo e programma da allenare.
  const inAllenamento = pathname.startsWith('/allenamento/')
  return (
    <nav
      aria-label="Navigazione principale"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line/60 bg-bg/95 backdrop-blur"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <ul className="mx-auto flex max-w-xl items-center justify-around px-3 py-2.5">
        {ITEMS.map((it) => (
          <li key={it.to}>
            <NavLink
              to={it.to}
              end={it.end}
              aria-label={it.label}
              title={it.label}
              className={({ isActive }) =>
                `flex h-14 w-14 items-center justify-center rounded-full transition-colors ${
                  isActive || (it.to === '/' && inAllenamento) ? 'bg-lime text-lime-ink' : 'bg-surface text-muted active:bg-raised'
                }`
              }
            >
              <Icon name={it.icon} size={24} />
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
