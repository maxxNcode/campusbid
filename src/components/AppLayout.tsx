import { useEffect, useState, type FormEvent } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router'
import {
  CaretUpDownIcon,
  ChatCircleDotsIcon,
  ChartPieSliceIcon,
  ListIcon,
  MagnifyingGlassIcon,
  PackageIcon,
  PaperPlaneTiltIcon,
  PlusIcon,
  ShieldCheckIcon,
  SignOutIcon,
  SquaresFourIcon,
  StorefrontIcon,
  TrayIcon,
  UserIcon,
  type Icon,
} from '@phosphor-icons/react'

import { useAuth } from '../lib/auth-context'
import { fetchPendingAccounts, signOut } from '../lib/accounts'
import { fetchRequestsReceived } from '../lib/requests'
import { fetchUnreadCounts, watchUnread } from '../lib/chat'
import { cn } from '@/lib/utils'
import { Wordmark } from './ui'
import { initials } from '../lib/initials'

type NavItem = { to: string; label: string; icon: Icon; end?: boolean; count?: number; countLabel?: string; unread?: number }

// Unread chat messages, as buyer and as seller. Counted again on every page
// change, when a message arrives live and when a chat is read.
function useUnreadChat(userId: string | undefined) {
  const location = useLocation()
  const [unread, setUnread] = useState({ asBuyer: 0, asSeller: 0 })
  const [tick, setTick] = useState(0)
  useEffect(() => {
    if (!userId) return
    return watchUnread(() => setTick((value) => value + 1))
  }, [userId])
  useEffect(() => {
    if (!userId) return
    let cancelled = false
    fetchUnreadCounts()
      .then(({ asBuyer, asSeller }) => {
        if (!cancelled) setUnread({ asBuyer, asSeller })
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [userId, location.pathname, tick])
  return unread
}

// Real counts for the nav: requests waiting for this seller's answer, and
// accounts waiting for an admin. Refreshed whenever the page changes.
function useNavCounts(userId: string | undefined, isAdmin: boolean) {
  const location = useLocation()
  const [counts, setCounts] = useState({ received: 0, approvals: 0 })
  useEffect(() => {
    if (!userId) return
    let cancelled = false
    Promise.all([
      fetchRequestsReceived(userId)
        .then(({ requests }) => requests.filter((request) => request.status === 'pending').length)
        .catch(() => 0),
      isAdmin ? fetchPendingAccounts().then((accounts) => accounts.length).catch(() => 0) : Promise.resolve(0),
    ]).then(([received, approvals]) => {
      if (!cancelled) setCounts({ received, approvals })
    })
    return () => {
      cancelled = true
    }
  }, [userId, isAdmin, location.pathname])
  return counts
}

// Close a focus-based daisyUI dropdown after a choice.
function blurActive() {
  ;(document.activeElement as HTMLElement | null)?.blur()
}

export default function AppLayout() {
  const { profile, session } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [signOutError, setSignOutError] = useState('')
  const [signingOut, setSigningOut] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const name = profile?.full_name ?? ''
  const isAdmin = profile?.is_admin === true
  const counts = useNavCounts(session?.user.id, isAdmin)
  const unread = useUnreadChat(session?.user.id)
  const unreadTotal = unread.asBuyer + unread.asSeller

  const market: NavItem[] = [
    { to: '/dashboard', label: 'Overview', icon: ChartPieSliceIcon },
    { to: '/', label: 'Browse', icon: SquaresFourIcon, end: true },
  ]
  const selling: NavItem[] = [
    { to: '/my-listings', label: 'My listings', icon: PackageIcon },
    {
      to: '/requests-received',
      label: 'Requests received',
      icon: TrayIcon,
      count: counts.received,
      countLabel: 'waiting for your answer',
      unread: unread.asSeller,
    },
  ]
  const buying: NavItem[] = [{ to: '/my-requests', label: 'My requests', icon: PaperPlaneTiltIcon, unread: unread.asBuyer }]
  const admin: NavItem[] = isAdmin
    ? [{ to: '/admin/approvals', label: 'Approvals', icon: ShieldCheckIcon, count: counts.approvals, countLabel: 'accounts waiting' }]
    : []

  // Start each page at the top.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])

  async function handleSignOut() {
    blurActive()
    setSignOutError('')
    setSigningOut(true)
    try {
      await signOut()
      navigate('/sign-in', { replace: true })
    } catch {
      setSignOutError('Sign out failed. Check your connection and try again.')
      setSigningOut(false)
    }
  }

  const who = [profile?.program, profile?.year_level ? `Year ${profile.year_level}` : '', isAdmin ? 'Admin' : '']
    .filter(Boolean)
    .join(', ')

  return (
    <div className="drawer min-h-svh lg:drawer-open lg:bg-[linear-gradient(to_right,var(--color-base-100)_calc(17rem-1px),var(--color-base-300)_calc(17rem-1px),var(--color-base-300)_17rem,transparent_17rem)]">
      <input
        id="cb-drawer"
        type="checkbox"
        className="drawer-toggle"
        checked={menuOpen}
        onChange={(event) => setMenuOpen(event.target.checked)}
        aria-label="Menu"
      />

      <div className="drawer-content flex min-h-svh min-w-0 flex-col">
        <header className="sticky top-0 z-30 border-b border-base-300 bg-base-100/90 backdrop-blur">
          <div className="navbar mx-auto min-h-16 max-w-7xl gap-3 px-4 sm:px-6">
            <label
              htmlFor="cb-drawer"
              className="btn indicator btn-square btn-ghost lg:hidden"
              aria-label={unreadTotal > 0 ? `Open menu, ${unreadTotal} unread messages` : 'Open menu'}
            >
              {unreadTotal > 0 && <span className="indicator-item badge badge-xs border-0 bg-spark-ink px-1 font-bold text-white">{unreadTotal}</span>}
              <ListIcon className="size-5.5" />
            </label>
            <Link to="/dashboard" aria-label="CampusBid, go to your overview" className="shrink-0 rounded-lg lg:hidden">
              <Wordmark />
            </Link>
            <div className="hidden max-w-xl flex-1 md:block">
              <HeaderSearch />
            </div>
            <div className="ml-auto flex items-center gap-2">
              <Link to="/sell" className="btn hidden rounded-full btn-primary px-5 sm:inline-flex lg:hidden">
                <PlusIcon className="size-4.5" weight="bold" /> Sell an item
              </Link>
              <div className="dropdown dropdown-end hidden md:block">
                <div
                  tabIndex={0}
                  role="button"
                  className="btn gap-2 rounded-full border-base-300 bg-base-100 pr-3 pl-1 shadow-none hover:bg-base-200"
                  aria-label={`Account menu for ${name}`}
                >
                  <span className="grid size-8 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-content">{initials(name)}</span>
                  <span className="hidden max-w-36 truncate text-sm font-medium xl:inline">{name}</span>
                  <CaretUpDownIcon className="size-4 text-base-content/50" />
                </div>
                <ul tabIndex={0} className="dropdown-content menu z-50 mt-2 w-72 rounded-box border border-base-300 bg-base-100 p-2 shadow-lift">
                  <li className="menu-title flex-row items-center gap-3 normal-case">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-content">{initials(name)}</span>
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-base-content">{name}</span>
                      <span className="block text-xs font-normal">{who}</span>
                    </span>
                  </li>
                  <li>
                    <Link to="/account" onClick={blurActive}>
                      <UserIcon className="size-4.5" /> My account
                    </Link>
                  </li>
                  <li>
                    <button type="button" onClick={handleSignOut} disabled={signingOut}>
                      <SignOutIcon className="size-4.5" /> {signingOut ? 'Signing out…' : 'Sign out'}
                    </button>
                  </li>
                </ul>
              </div>
            </div>
          </div>
          <div className="px-4 pb-3 md:hidden">
            <HeaderSearch />
          </div>
          {signOutError && (
            <p className="mx-auto max-w-7xl px-4 pb-2 text-sm text-error sm:px-6" role="alert">
              {signOutError}
            </p>
          )}
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-5 pb-10 sm:px-6 sm:pt-8 md:pb-12">
          <div key={location.pathname} className="animate-in fade-in duration-300">
            <Outlet />
          </div>
        </main>
        <SiteFooter className="pb-20 md:pb-0" />
        <BottomNav received={counts.received} />
      </div>

      <div className="drawer-side z-40">
        <label htmlFor="cb-drawer" aria-label="Close menu" className="drawer-overlay" />
        <aside onClick={(event) => (event.target as HTMLElement).closest('a') && setMenuOpen(false)} className="flex min-h-svh w-68 flex-col border-r border-base-300 bg-base-100">
          <Link to="/dashboard" aria-label="CampusBid, go to your overview" className="flex h-16 shrink-0 items-center px-5">
            <Wordmark />
          </Link>
          <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 pb-4">
            <Link to="/sell" className="btn mb-3 w-full justify-start rounded-xl btn-primary">
              <PlusIcon className="size-4.5" weight="bold" /> Sell an item
            </Link>
            <SideMenu title="Marketplace" items={market} />
            <SideMenu title="Selling" items={selling} />
            <SideMenu title="Buying" items={buying} />
            {admin.length > 0 && <SideMenu title="Admin" items={admin} />}
          </nav>
          <div className="border-t border-base-300 p-3">
            <NavLink
              to="/account"
              className={({ isActive }) =>
                cn('flex items-center gap-3 rounded-xl p-2 hover:bg-base-200', isActive && 'bg-brand-soft text-brand-ink')
              }
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-content">{initials(name)}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{name}</span>
                <span className="block truncate text-xs text-base-content/60">{who || 'My account'}</span>
              </span>
            </NavLink>
            <button type="button" className="btn mt-1 w-full justify-start btn-ghost btn-sm font-medium text-base-content/70" onClick={handleSignOut} disabled={signingOut}>
              <SignOutIcon className="size-4" /> {signingOut ? 'Signing out…' : 'Sign out'}
            </button>
          </div>
        </aside>
      </div>
    </div>
  )
}

function SideMenu({ title, items }: { title: string; items: NavItem[] }) {
  return (
    <ul className="menu w-full gap-0.5 p-0 pt-2">
      <li className="menu-title px-3 pt-2 text-xs font-semibold text-base-content/50">{title}</li>
      {items.map((item) => (
        <li key={item.to}>
          <NavLink
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn('rounded-lg py-2.5 text-[15px] font-medium', isActive ? 'menu-active bg-brand-soft! font-semibold text-brand-ink!' : 'text-base-content/75')
            }
          >
            {({ isActive }) => (
              <>
                <item.icon className="size-5" weight={isActive ? 'fill' : 'regular'} aria-hidden="true" />
                {item.label}
                {item.unread || item.count ? (
                  <span className="ml-auto flex items-center gap-1">
                    {item.unread ? <UnreadBadge count={item.unread} /> : null}
                    {item.count ? <CountBadge count={item.count} label={item.countLabel} /> : null}
                  </span>
                ) : null}
              </>
            )}
          </NavLink>
        </li>
      ))}
    </ul>
  )
}

function CountBadge({ count, label, className }: { count: number; label?: string; className?: string }) {
  return (
    <span className={cn('badge badge-sm border-0 bg-spark-ink font-bold text-white tabular-nums', className)}>
      {count}
      {label && <span className="sr-only"> {label}</span>}
    </span>
  )
}

function UnreadBadge({ count }: { count: number }) {
  return (
    <span className="badge badge-sm gap-0.5 border-0 bg-primary px-1.5 font-bold text-primary-content tabular-nums">
      <ChatCircleDotsIcon className="size-3.5" weight="fill" aria-hidden="true" />
      {count}
      <span className="sr-only"> unread {count === 1 ? 'message' : 'messages'}</span>
    </span>
  )
}

// Phone tab bar (daisyUI dock): the places people go most, with Sell in the middle.
function BottomNav({ received }: { received: number }) {
  const tab = ({ isActive }: { isActive: boolean }) => cn('text-[11px] font-medium', isActive ? 'dock-active text-primary' : 'text-base-content/60')
  return (
    <nav aria-label="Quick links" className="dock dock-md z-30 border-t border-base-300 bg-base-100/95 backdrop-blur md:hidden">
      <NavLink to="/dashboard" className={tab}>
        <ChartPieSliceIcon className="size-5.5" aria-hidden="true" />
        <span className="dock-label">Overview</span>
      </NavLink>
      <NavLink to="/" end className={tab}>
        <StorefrontIcon className="size-5.5" aria-hidden="true" />
        <span className="dock-label">Browse</span>
      </NavLink>
      <NavLink to="/sell" className="text-[11px] font-medium text-base-content">
        <span className="-mt-6 grid size-12 place-items-center rounded-full bg-primary text-primary-content shadow-lift ring-4 ring-base-100">
          <PlusIcon className="size-6" weight="bold" aria-hidden="true" />
        </span>
        <span className="dock-label">Sell</span>
      </NavLink>
      <NavLink to="/my-listings" className={tab}>
        <PackageIcon className="size-5.5" aria-hidden="true" />
        <span className="dock-label">Listings</span>
      </NavLink>
      <NavLink to="/requests-received" className={tab}>
        <span className="indicator">
          {received > 0 && <span className="indicator-item badge badge-xs border-0 bg-spark-ink px-1 font-bold text-white">{received}</span>}
          <TrayIcon className="size-5.5" aria-hidden="true" />
        </span>
        <span className="dock-label">Received</span>
        {received > 0 && <span className="sr-only">, {received} waiting for your answer</span>}
      </NavLink>
    </nav>
  )
}

// Keyword search in the header. It sends the words to Browse, which keeps the
// other filters in the address.
function HeaderSearch() {
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  const onBrowse = location.pathname === '/'
  const [query, setQuery] = useState(onBrowse ? params.get('q') ?? '' : '')

  function submit(event: FormEvent) {
    event.preventDefault()
    const next = new URLSearchParams(onBrowse ? params : undefined)
    const q = query.trim()
    if (q) next.set('q', q)
    else next.delete('q')
    next.delete('page')
    const search = next.toString()
    navigate(search ? `/?${search}` : '/')
  }

  return (
    <form onSubmit={submit} role="search" className="w-full">
      <label className="input w-full rounded-full">
        <MagnifyingGlassIcon className="size-4.5 text-base-content/50" aria-hidden="true" />
        <input
          type="search"
          aria-label="Search listings"
          placeholder="Search calculators, books, kits…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="grow"
        />
      </label>
    </form>
  )
}

export function SiteFooter({ className }: { className?: string }) {
  return (
    <footer className={cn('border-t border-base-300 bg-base-100', className)}>
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-6 text-sm text-base-content/65 sm:px-6">
        <p className="flex items-center gap-2">
          <img src="/brand/logo-mark.svg" alt="" aria-hidden="true" className="size-5" />
          <span>
            <strong className="font-semibold text-base-content">CampusBid</strong>
            <span className="ml-1.5 rounded border border-current px-1 py-px align-middle text-[0.65rem] font-semibold tracking-wide opacity-70">BETA</span>
          </span>
        </p>
        <p>Payment and handover happen in person, outside CampusBid. Inspect the item before you pay.</p>
      </div>
    </footer>
  )
}
