import { lazy, Suspense } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '../lib/auth-context'
import { Loading } from './ui'

function LoadingNotice() {
  return (
    <div className="container py-4">
      <Loading />
    </div>
  )
}

// The public front page, only fetched by signed-out visitors.
const LandingPage = lazy(() => import('../pages/LandingPage'))

// Pages that need a signed-in user. A signed-out visitor to / gets the public
// landing page instead; every other page sends them to sign in.
export function RequireSignedIn() {
  const { session, loading } = useAuth()
  const { pathname } = useLocation()
  if (loading) return <LoadingNotice />
  if (!session && pathname === '/') {
    return (
      <Suspense fallback={<LoadingNotice />}>
        <LandingPage />
      </Suspense>
    )
  }
  if (!session) return <Navigate to="/sign-in" replace />
  return <Outlet />
}

// Sign-in and registration pages: signed-in users go to the app instead.
export function RequireSignedOut() {
  const { session, loading } = useAuth()
  if (loading) return <LoadingNotice />
  if (session) return <Navigate to="/dashboard" replace />
  return <Outlet />
}

// Browsing and trading pages: the account must be approved by an admin.
export function RequireApproved() {
  const { profile } = useAuth()
  if (profile?.approval_status !== 'approved') return <Navigate to="/pending" replace />
  return <Outlet />
}

// Admin-only pages.
export function RequireAdmin() {
  const { profile } = useAuth()
  if (!profile?.is_admin) return <Navigate to="/" replace />
  return <Outlet />
}
