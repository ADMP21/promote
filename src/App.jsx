import { Suspense, lazy } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute'
import Layout from './components/Layout'
import ErrorBoundary from './components/ErrorBoundary'

const Login = lazy(() => import('./pages/Login'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Images = lazy(() => import('./pages/Images'))
const Settings = lazy(() => import('./pages/Settings'))
const Display = lazy(() => import('./pages/Display'))

function PageFallback({ dark = false }) {
  return (
    <div
      className={
        dark
          ? 'fixed inset-0 flex items-center justify-center bg-[#150304] text-white/80'
          : 'flex min-h-[50vh] items-center justify-center text-sm text-slate-500'
      }
    >
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-current border-t-transparent" />
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <ErrorBoundary>
            <Suspense fallback={<PageFallback />}>
              <Login />
            </Suspense>
          </ErrorBoundary>
        }
      />
      <Route
        path="/display"
        element={
          <ErrorBoundary variant="display" autoReloadMs={15_000}>
            <Suspense fallback={<PageFallback dark />}>
              <Display />
            </Suspense>
          </ErrorBoundary>
        }
      />
      <Route
        path="/"
        element={
          <ErrorBoundary>
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          </ErrorBoundary>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route
          path="dashboard"
          element={
            <Suspense fallback={<PageFallback />}>
              <Dashboard />
            </Suspense>
          }
        />
        <Route
          path="images"
          element={
            <Suspense fallback={<PageFallback />}>
              <Images />
            </Suspense>
          }
        />
        <Route
          path="settings"
          element={
            <Suspense fallback={<PageFallback />}>
              <Settings />
            </Suspense>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}
