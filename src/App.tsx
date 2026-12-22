import { Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { AboutPage } from './pages/AboutPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { RoutineEditorPage } from './pages/RoutineEditorPage'
import { RoutinesPage } from './pages/RoutinesPage'
import { SettingsPage } from './pages/SettingsPage'
import { TemplatesPage } from './pages/TemplatesPage'
import { WorkoutPage } from './pages/WorkoutPage'
import { DataPage } from './pages/DataPage'
import { HistoryPage } from './pages/HistoryPage'

export default function App() {
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<RoutinesPage />} />
        <Route path="/routines/new" element={<RoutineEditorPage />} />
        <Route path="/routines/:routineId/edit" element={<RoutineEditorPage />} />
        <Route path="/templates" element={<TemplatesPage />} />
        <Route path="/workout/:routineId" element={<WorkoutPage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/data" element={<DataPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AppShell>
  )
}
