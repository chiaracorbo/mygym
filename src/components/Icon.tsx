// Icone disegnate a mano (tratto 2px, griglia 24). Nessuna icona copiata da altre librerie o dal riferimento.
const PATHS: Record<string, string> = {
  home: 'M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z',
  list: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01',
  book: 'M5 4.5h9a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3zM17 7.5h2V20h-2M8 9h6M8 13h5',
  history: 'M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4M12 8v4.5l3 2',
  settings:
    'M12 9.2a2.8 2.8 0 1 1 0 5.6 2.8 2.8 0 0 1 0-5.6zM12 3l1.6 2.4 2.8-.6.6 2.8L19.4 9 18.6 12l.8 3-2.4 1.4-.6 2.8-2.8-.6L12 21l-1.6-2.4-2.8.6-.6-2.8L4.6 15l.8-3-.8-3L7 7.6l.6-2.8 2.8.6z',
  check: 'M5 12.5 10 17.5 19.5 7',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v6M12 7.5h.01',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  trash: 'M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5',
  copy: 'M8.5 8.5h11v11h-11zM15.5 8.5v-4h-11v11h4',
  grip: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',
  back: 'M15 5 8 12l7 7',
  chevron: 'M9 5l7 7-7 7',
  down: 'M5 9l7 7 7-7',
  play: 'M8 5.5v13L18.5 12z',
  pause: 'M8 5v14M16 5v14',
  reset: 'M5 12a7 7 0 1 0 2-4.9M5 4v4h4',
  skip: 'M6 5.5v13L15 12zM18 5v14',
  close: 'M6 6l12 12M18 6 6 18',
  upload: 'M12 16V4M7 9l5-5 5 5M5 15v4h14v-4',
  download: 'M12 4v12M7 11l5 5 5-5M5 20h14',
  timer: 'M12 21a8 8 0 1 0 0-16 8 9 0 0 0 0 16zM12 9v4.5M9.5 2.5h5M18.5 6.5l1.5-1.5',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
  image: 'M4 5h16v14H4zM4 16l4.5-4.5 4 4 2.5-2.5L20 18M15.5 9.5h.01',
  bolt: 'M13 3 5 13.5h6L10.5 21 19 10h-6z',
  // cartellina con foglio: un programma di allenamento
  program: 'M8.5 4.5H6a1 1 0 0 0-1 1V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V5.5a1 1 0 0 0-1-1h-2.5M8.5 3h7v3h-7zM8.5 11h7M8.5 14.5h7M8.5 18h4',
  note: 'M6 3.5h9l3.5 3.5v13.5H6zM15 3.5V7h3.5M9 11h6M9 14.5h6M9 18h3.5',
  dumbbell: 'M3 12h18M6 7.5v9M18 7.5v9M3.5 9.5v5M20.5 9.5v5',
}

export type IconName = keyof typeof PATHS

export function Icon({ name, size = 24, className = '' }: { name: IconName; size?: number; className?: string }) {
  const filled = name === 'play' || name === 'skip'
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d={PATHS[name]} />
    </svg>
  )
}
