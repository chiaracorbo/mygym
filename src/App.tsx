import { useEffect } from 'react'
import { Link, Route, Routes, useLocation } from 'react-router-dom'
import { BottomNav } from './components/BottomNav'
import { TimerDock } from './components/TimerDock'
import { TimerProvider, useTimer } from './components/TimerProvider'
import DayEditPage from './pages/DayEditPage'
import ExerciseEditPage from './pages/ExerciseEditPage'
import HistoryDetailPage from './pages/HistoryDetailPage'
import HistoryPage from './pages/HistoryPage'
import HomePage from './pages/HomePage'
import TrainGroupPage from './pages/TrainGroupPage'
import TrainProgramPage from './pages/TrainProgramPage'
import LibraryPage from './pages/LibraryPage'
import ProgramEditPage from './pages/ProgramEditPage'
import ProgramsPage from './pages/ProgramsPage'
import SessionPage from './pages/SessionPage'
import SettingsPage from './pages/SettingsPage'
import TutorialPage from './pages/TutorialPage'

function NotFound() {
  return (
    <div className="pt-10 text-center">
      <h1 className="text-2xl font-semibold">Pagina non trovata</h1>
      <Link to="/" className="btn-lime mt-6 px-8">Torna all'allenamento</Link>
    </div>
  )
}

function Shell() {
  const { pathname } = useLocation()
  const { timer } = useTimer()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return (
    // Spazio in fondo per navigazione e, se attivo, mini-timer.
    <main className={`mx-auto min-h-dvh max-w-xl px-4 ${timer ? 'pb-80' : 'pb-32'}`}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/allenamento/gruppo/:groupKey" element={<TrainGroupPage />} />
        <Route path="/allenamento/programma/:programId" element={<TrainProgramPage />} />
        <Route path="/sessione" element={<SessionPage />} />
        <Route path="/programmi" element={<ProgramsPage />} />
        <Route path="/programmi/:programId" element={<ProgramEditPage />} />
        <Route path="/programmi/:programId/giornate/:dayId" element={<DayEditPage />} />
        <Route path="/libreria" element={<LibraryPage />} />
        <Route path="/libreria/nuovo" element={<ExerciseEditPage />} />
        <Route path="/libreria/:exerciseId" element={<TutorialPage />} />
        <Route path="/libreria/:exerciseId/modifica" element={<ExerciseEditPage />} />
        <Route path="/cronologia" element={<HistoryPage />} />
        <Route path="/cronologia/:sessionId" element={<HistoryDetailPage />} />
        <Route path="/impostazioni" element={<SettingsPage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </main>
  )
}

export default function App() {
  return (
    <TimerProvider>
      <Shell />
      <TimerDock />
      <BottomNav />
    </TimerProvider>
  )
}
