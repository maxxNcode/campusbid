import { lazy, Suspense, type ReactNode } from 'react'
import { Route, Routes } from 'react-router'
import AppLayout from './components/AppLayout'
import { RequireAdmin, RequireApproved, RequireSignedIn, RequireSignedOut } from './components/RouteGuards'
import { Loading } from './components/ui'

// Each page is its own chunk, so the first load only fetches the page it opens.
const AccountPage = lazy(() => import('./pages/AccountPage'))
const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const AdminApprovalsPage = lazy(() => import('./pages/AdminApprovalsPage'))
const ListingDetailsPage = lazy(() => import('./pages/ListingDetailsPage'))
const ListingFormPage = lazy(() => import('./pages/ListingFormPage'))
const MarketplacePage = lazy(() => import('./pages/MarketplacePage'))
const MyListingsPage = lazy(() => import('./pages/MyListingsPage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))
const PendingApprovalPage = lazy(() => import('./pages/PendingApprovalPage'))
const RegisterPage = lazy(() => import('./pages/RegisterPage'))
const RequestDetailPage = lazy(() => import('./pages/RequestDetailPage'))
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'))
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage'))
const RequestListPage = lazy(() => import('./pages/RequestListPage'))
const SignInPage = lazy(() => import('./pages/SignInPage'))

// The fallback sits inside the layout, so the header stays put while a page loads.
function Page({ children }: { children: ReactNode }) {
  return <Suspense fallback={<Loading />}>{children}</Suspense>
}

export default function App() {
  return (
    <Routes>
      <Route element={<RequireSignedOut />}>
        <Route path="/sign-in" element={<Page><SignInPage /></Page>} />
        <Route path="/register" element={<Page><RegisterPage /></Page>} />
        <Route path="/forgot-password" element={<Page><ForgotPasswordPage /></Page>} />
      </Route>

      {/* The recovery link signs the user in, so this page works either way. */}
      <Route path="/reset-password" element={<Page><ResetPasswordPage /></Page>} />

      <Route element={<RequireSignedIn />}>
        <Route path="/pending" element={<Page><PendingApprovalPage /></Page>} />
        <Route element={<RequireApproved />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<Page><DashboardPage /></Page>} />
            <Route path="/" element={<Page><MarketplacePage /></Page>} />
            <Route path="/sell" element={<Page><ListingFormPage /></Page>} />
            <Route path="/listings/:id" element={<Page><ListingDetailsPage /></Page>} />
            <Route path="/listings/:id/edit" element={<Page><ListingFormPage /></Page>} />
            <Route path="/my-listings" element={<Page><MyListingsPage /></Page>} />
            <Route path="/my-requests" element={<Page><RequestListPage role="buyer" /></Page>} />
            <Route path="/requests-received" element={<Page><RequestListPage role="seller" /></Page>} />
            <Route path="/requests/:id" element={<Page><RequestDetailPage /></Page>} />
            <Route path="/account" element={<Page><AccountPage /></Page>} />
            <Route element={<RequireAdmin />}>
              <Route path="/admin/approvals" element={<Page><AdminApprovalsPage /></Page>} />
            </Route>
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Page><NotFoundPage /></Page>} />
    </Routes>
  )
}
