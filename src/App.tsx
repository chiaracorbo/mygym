import { Route, Routes } from 'react-router-dom'
import { BottomNav } from './components/BottomNav'
import { TimerDock } from './components/TimerDock'
import { TimerProvider } from './components/TimerProvider'
import ProgramsPage from './pages/ProgramsPage'
import ProgramEditPage from './pages/ProgramEditPage'
import DayEditPage from './pages/DayEditPage'
import ImportPage from './pages/ImportPage'
import HomePage from './pages/HomePage'
import SessionPage from './pages/SessionPage'
import LibraryPage from './pages/LibraryPage'
import TutorialPage from './pages/TutorialPage'
import ExerciseEditPage from './pages/ExerciseEditPage'
import HistoryPage from './pages/HistoryPage'
import HistoryDetailPage from './pages/HistoryDetailPage'

function Placeholder({ title }: { title: string }) {
  return <h1 className="pt-6 text-2xl font-semibold">{title}</h1>
}

export default function App() {
  return (
    <TimerProvider>
    <div className="mx-auto min-h-dvh max-w-xl px-4 pb-48">
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/sessione" element={<SessionPage />} />
        <Route path="/programmi" element={<ProgramsPage />} />
        <Route path="/programmi/:programId" element={<ProgramEditPage />} />
        <Route path="/programmi/:programId/giornate/:dayId" element={<DayEditPage />} />
        <Route path="/importa" element={<ImportPage />} />
        <Route path="/libreria" element={<LibraryPage />} />
        <Route path="/libreria/nuovo" element={<ExerciseEditPage />} />
        <Route path="/libreria/:exerciseId" element={<TutorialPage />} />
        <Route path="/libreria/:exerciseId/modifica" element={<ExerciseEditPage />} />
        <Route path="/cronologia" element={<HistoryPage />} />
        <Route path="/cronologia/:sessionId" element={<HistoryDetailPage />} />
        <Route path="*" element={<Placeholder title="Pagina non trovata" />} />
      </Routes>
      <TimerDock />
      <BottomNav />
    </div>
    </TimerProvider>
  )
}
