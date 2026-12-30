import { lazy, Suspense, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Route, Routes, useLocation } from 'react-router-dom'
import { AppLaunches } from '@/components/AppLaunches'
import { AppErrorBoundary, PageErrorBoundary } from '@/components/AppErrorBoundary'
import { AppShell } from '@/components/AppShell'
import { PlansProvider } from '@/components/PlansProvider'
import { SaveError } from '@/components/history/SaveError'
import { RouteFocus } from '@/components/RouteFocus'
import { RoutinesProvider } from '@/components/RoutinesProvider'
import { ScrollToTop } from '@/components/ScrollToTop'
import { useHoldClocks } from '@/hooks/useNow'
import { usePlans } from '@/hooks/usePlans'
import { useRoutines } from '@/hooks/useRoutines'
import { SyncRunner } from '@/components/sync/SyncRunner'
import { UsageCounter } from '@/components/UsageCounter'
import { WorkoutAnnouncer } from '@/components/workout/WorkoutAnnouncer'
import { WorkoutTicker } from '@/components/workout/WorkoutTicker'
import { LandingPage } from '@/pages/LandingPage'
import { RoutinesPage } from '@/pages/RoutinesPage'

// The landing and routines home ship in the entry chunk; every other screen loads on demand.
const AboutPage = lazy(() =>
  import('@/pages/AboutPage').then((module) => ({ default: module.AboutPage })),
)
const DataPage = lazy(() =>
  import('@/pages/DataPage').then((module) => ({ default: module.DataPage })),
)
const ExerciseProgressPage = lazy(() =>
  import('@/pages/ExerciseProgressPage').then((module) => ({
    default: module.ExerciseProgressPage,
  })),
)
const FeedbackPage = lazy(() =>
  import('@/pages/FeedbackPage').then((module) => ({ default: module.FeedbackPage })),
)
const HistoryPage = lazy(() =>
  import('@/pages/HistoryPage').then((module) => ({ default: module.HistoryPage })),
)
const LibraryPage = lazy(() =>
  import('@/pages/LibraryPage').then((module) => ({ default: module.LibraryPage })),
)
const LibraryPlanPage = lazy(() =>
  import('@/pages/LibraryPlanPage').then((module) => ({ default: module.LibraryPlanPage })),
)
const LibraryRoutinePage = lazy(() =>
  import('@/pages/LibraryRoutinePage').then((module) => ({ default: module.LibraryRoutinePage })),
)
const LogPage = lazy(() =>
  import('@/pages/LogPage').then((module) => ({ default: module.LogPage })),
)
const NotFoundPage = lazy(() =>
  import('@/pages/NotFoundPage').then((module) => ({ default: module.NotFoundPage })),
)
const PlanDetailPage = lazy(() =>
  import('@/pages/PlanDetailPage').then((module) => ({ default: module.PlanDetailPage })),
)
const PlanEditorPage = lazy(() =>
  import('@/pages/PlanEditorPage').then((module) => ({ default: module.PlanEditorPage })),
)
const PlanGeneratorPage = lazy(() =>
  import('@/pages/PlanGeneratorPage').then((module) => ({ default: module.PlanGeneratorPage })),
)
const PlanRefreshPage = lazy(() =>
  import('@/pages/PlanRefreshPage').then((module) => ({ default: module.PlanRefreshPage })),
)
const PlanImportPage = lazy(() =>
  import('@/pages/PlanImportPage').then((module) => ({ default: module.PlanImportPage })),
)
const PlansPage = lazy(() =>
  import('@/pages/PlansPage').then((module) => ({ default: module.PlansPage })),
)
const PrivacyPage = lazy(() =>
  import('@/pages/PrivacyPage').then((module) => ({ default: module.PrivacyPage })),
)
const ProgressPage = lazy(() =>
  import('@/pages/ProgressPage').then((module) => ({ default: module.ProgressPage })),
)
const RoutineDetailPage = lazy(() =>
  import('@/pages/RoutineDetailPage').then((module) => ({ default: module.RoutineDetailPage })),
)
const RoutineEditorPage = lazy(() =>
  import('@/pages/RoutineEditorPage').then((module) => ({ default: module.RoutineEditorPage })),
)
const RoutineImportPage = lazy(() =>
  import('@/pages/RoutineImportPage').then((module) => ({ default: module.RoutineImportPage })),
)
const RoutineGeneratorPage = lazy(() =>
  import('@/pages/RoutineGeneratorPage').then((module) => ({
    default: module.RoutineGeneratorPage,
  })),
)
const ProfilePage = lazy(() =>
  import('@/pages/ProfilePage').then((module) => ({ default: module.ProfilePage })),
)
const SettingsPage = lazy(() =>
  import('@/pages/SettingsPage').then((module) => ({ default: module.SettingsPage })),
)
const SharedRoutinePage = lazy(() =>
  import('@/pages/SharedRoutinePage').then((module) => ({ default: module.SharedRoutinePage })),
)
const TermsPage = lazy(() =>
  import('@/pages/TermsPage').then((module) => ({ default: module.TermsPage })),
)
const WorkoutPage = lazy(() =>
  import('@/pages/WorkoutPage').then((module) => ({ default: module.WorkoutPage })),
)

function RouteFallback() {
  const { t } = useTranslation()
  useHoldClocks()

  return (
    <div
      role="status"
      className="flex min-h-[40vh] items-center justify-center text-sm text-ink-muted"
    >
      {t('common.loading')}
    </div>
  )
}

/** One alert at the top of every page while routines or plans could not be stored. */
function StorageAlert() {
  const routines = useRoutines()
  const plans = usePlans()

  return routines.saveFailed || plans.saveFailed ? (
    <div className="mb-6">
      <SaveError />
    </div>
  ) : null
}

function AppRoutes({ navigated }: { navigated: boolean }) {
  const { t } = useTranslation()
  const { pathname } = useLocation()

  return (
    <PageErrorBoundary>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/routines" element={<RoutinesPage />} />
          <Route path="/routines/new" element={<RoutineEditorPage />} />
          <Route path="/routines/generate" element={<RoutineGeneratorPage />} />
          <Route path="/routines/import" element={<RoutineImportPage />} />
          <Route path="/routines/:routineId" element={<RoutineDetailPage />} />
          <Route path="/routines/:routineId/edit" element={<RoutineEditorPage />} />
          <Route path="/workout/:routineId" element={<WorkoutPage />} />
          <Route path="/plans" element={<PlansPage />} />
          <Route path="/plans/new/manual" element={<PlanEditorPage />} />
          <Route path="/plans/generate" element={<PlanGeneratorPage />} />
          <Route path="/plans/import" element={<PlanImportPage />} />
          <Route path="/plans/library/:libraryPlanId" element={<LibraryPlanPage />} />
          <Route path="/plans/:planId" element={<PlanDetailPage />} />
          <Route path="/plans/:planId/edit" element={<PlanEditorPage />} />
          <Route path="/plans/:planId/refresh" element={<PlanRefreshPage />} />
          <Route path="/library" element={<LibraryPage />} />
          <Route path="/library/:routineId" element={<LibraryRoutinePage />} />
          <Route path="/shared" element={<SharedRoutinePage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/progress" element={<ProgressPage />} />
          <Route path="/progress/:exerciseSlug" element={<ExerciseProgressPage />} />
          <Route path="/log" element={<LogPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/data" element={<DataPage />} />
          <Route path="/feedback" element={<FeedbackPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        <RouteFocus
          moveFocus={navigated}
          title={pathname === '/' ? t('landing.eyebrow') : undefined}
        />
      </Suspense>
    </PageErrorBoundary>
  )
}

export default function App() {
  const location = useLocation()
  const isLanding = location.pathname === '/'
  const [initialLocation] = useState(location)
  // Any later location, even a return to the first page, is a new object.
  const navigated = location !== initialLocation

  return (
    <AppErrorBoundary>
      <ScrollToTop />
      <AppLaunches />
      {/* Above both branches, so no navigation stops the clock or the announcements. */}
      <WorkoutTicker />
      <SyncRunner />
      <UsageCounter />
      <WorkoutAnnouncer />
      {/* Above both branches too: a routine started on the landing page is kept on the way. */}
      <RoutinesProvider>
        <PlansProvider>
          {isLanding ? (
            <AppRoutes navigated={navigated} />
          ) : (
            <AppShell>
              <StorageAlert />
              <AppRoutes navigated={navigated} />
            </AppShell>
          )}
        </PlansProvider>
      </RoutinesProvider>
    </AppErrorBoundary>
  )
}
