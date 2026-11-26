import { Route, Routes } from 'react-router-dom'
import { BottomNav } from './components/BottomNav'

function Placeholder({ title }: { title: string }) {
  return <h1 className="pt-6 text-2xl font-semibold">{title}</h1>
}

export default function App() {
  return (
    <div className="mx-auto min-h-dvh max-w-xl px-4 pb-40">
      <Routes>
        <Route path="/" element={<Placeholder title="Allenamento" />} />
        <Route path="*" element={<Placeholder title="Pagina non trovata" />} />
      </Routes>
      <BottomNav />
    </div>
  )
}
