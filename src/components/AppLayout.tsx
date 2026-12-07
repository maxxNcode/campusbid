import { useEffect, useState, type FormEvent } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router'
import {
  ChevronDownIcon,
  InboxIcon,
  LayoutGridIcon,
  LogOutIcon,
  MenuIcon,
  PackageIcon,
  PlusIcon,
  SearchIcon,
  SendIcon,
  ShieldCheckIcon,
  UserIcon,
  type LucideIcon,
} from 'lucide-react'
import { useAuth } from '../lib/auth-context'
import { fetchPendingAccounts, signOut } from '../lib/accounts'
import { fetchRequestsReceived } from '../lib/requests'
import { cn } from '@/lib/utils'
import { Wordmark } from './ui'
import { initials } from '../lib/initials'
import { Avatar, AvatarFallback } from './ui/avatar'
import { Button } from './ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu'
import { Input } from './ui/input'
import { Separator } from './ui/separator'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from './ui/sheet'

type NavItem = { to: string; label: string; icon: LucideIcon; end?: boolean; count?: number; countLabel?: string }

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

  const items: NavItem[] = [
    { to: '/', label: 'Browse', icon: LayoutGridIcon, end: true },
    { to: '/my-listings', label: 'My Listings', icon: PackageIcon },
    { to: '/my-requests', label: 'My Requests', icon: SendIcon },
    {
      to: '/requests-received',
      label: 'Requests Received',
      icon: InboxIcon,
      count: counts.received,
      countLabel: 'waiting for your answer',
    },
    ...(isAdmin
      ? [
          {
            to: '/admin/approvals',
            label: 'Admin approvals',
            icon: ShieldCheckIcon,
            count: counts.approvals,
            countLabel: 'accounts waiting',
          },
        ]
      : []),
  ]

  // Start each page at the top.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])

  async function handleSignOut() {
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
    <div className="flex min-h-svh flex-col">
      <header className="sticky top-0 z-40 border-b bg-card/90 backdrop-blur supports-[backdrop-filter]:bg-card/80">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:gap-5 sm:px-6">
          <Link
            to="/"
            aria-label="CampusBid by Ctrl+Alt Build, go to Browse"
            className="shrink-0 rounded-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <Wordmark by className="hidden sm:inline-flex" />
            <Wordmark className="sm:hidden" />
          </Link>
          <div className="hidden max-w-xl flex-1 md:block">
            <HeaderSearch />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Button asChild className="hidden h-10 rounded-full px-5 sm:inline-flex">
              <Link to="/sell">
                <PlusIcon /> Sell an item
              </Link>
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="hidden h-10 gap-2 rounded-full border bg-card pr-3 pl-1 md:inline-flex"
                  aria-label={`Account menu for ${name}`}
                >
                  <Avatar className="size-8">
                    <AvatarFallback className="bg-brand text-xs font-semibold text-white">{initials(name)}</AvatarFallback>
                  </Avatar>
                  <span className="hidden max-w-36 truncate text-sm xl:inline">{name}</span>
                  <ChevronDownIcon className="text-muted-foreground" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-72 rounded-xl p-1.5">
                <DropdownMenuLabel className="flex items-center gap-3 font-normal">
                  <Avatar className="size-10">
                    <AvatarFallback className="bg-brand text-sm font-semibold text-white">{initials(name)}</AvatarFallback>
                  </Avatar>
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{name}</span>
                    <span className="block text-xs text-muted-foreground">{who}</span>
                  </span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/account">
                    <UserIcon /> My account
                  </Link>
                </DropdownMenuItem>
                {items.slice(1).map((item) => (
                  <DropdownMenuItem key={item.to} asChild>
                    <Link to={item.to}>
                      <item.icon /> {item.label}
                      {item.count ? <CountBadge count={item.count} label={item.countLabel} className="ml-auto" /> : null}
                    </Link>
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={handleSignOut} disabled={signingOut}>
                  <LogOutIcon /> {signingOut ? 'Signing out…' : 'Sign out'}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button
              variant="outline"
              size="icon"
              className="size-10 rounded-full md:hidden"
              aria-label="Open menu"
              onClick={() => setMenuOpen(true)}
            >
              <MenuIcon />
            </Button>
          </div>
        </div>
        <div className="px-4 pb-3 md:hidden">
          <HeaderSearch />
        </div>
        <nav aria-label="Main" className="mx-auto hidden max-w-7xl gap-1 overflow-x-auto px-4 sm:px-6 md:flex">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-2 border-b-2 px-3 pt-1 pb-2.5 text-sm whitespace-nowrap transition-colors outline-none hover:text-foreground focus-visible:text-foreground focus-visible:outline-2 focus-visible:outline-ring',
                  isActive ? 'border-brand font-semibold text-foreground' : 'border-transparent text-muted-foreground',
                )
              }
            >
              <item.icon className="size-4" aria-hidden="true" />
              {item.label}
              {item.count ? <CountBadge count={item.count} label={item.countLabel} /> : null}
            </NavLink>
          ))}
        </nav>
        {signOutError && (
          <p className="mx-auto max-w-7xl px-4 pb-2 text-sm text-destructive sm:px-6" role="alert">
            {signOutError}
          </p>
        )}
      </header>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="right" className="w-80 max-w-[85vw]">
          <SheetHeader className="border-b">
            <div className="flex items-center gap-3">
              <Avatar className="size-11">
                <AvatarFallback className="bg-brand font-semibold text-white">{initials(name)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <SheetTitle className="truncate">{name}</SheetTitle>
                <SheetDescription>{who}</SheetDescription>
              </div>
            </div>
          </SheetHeader>
          <nav aria-label="Menu" className="grid gap-1 px-3" onClick={(event) => (event.target as HTMLElement).closest('a') && setMenuOpen(false)}>
            <Button asChild className="mb-2 h-11 justify-start rounded-xl">
              <Link to="/sell">
                <PlusIcon /> Sell an item
              </Link>
            </Button>
            {[...items, { to: '/account', label: 'My account', icon: UserIcon } as NavItem].map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-xl px-3 py-3 text-sm outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50',
                    isActive && 'bg-brand-soft font-semibold text-brand-ink',
                  )
                }
              >
                <item.icon className="size-4.5" aria-hidden="true" />
                {item.label}
                {item.count ? <CountBadge count={item.count} label={item.countLabel} className="ml-auto" /> : null}
              </NavLink>
            ))}
            <Separator className="my-2" />
            <Button variant="ghost" className="h-11 justify-start rounded-xl" onClick={handleSignOut} disabled={signingOut}>
              <LogOutIcon /> {signingOut ? 'Signing out…' : 'Sign out'}
            </Button>
          </nav>
        </SheetContent>
      </Sheet>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-5 pb-10 sm:px-6 sm:pt-8 md:pb-12">
        <div key={location.pathname} className="animate-in fade-in duration-300">
          <Outlet />
        </div>
      </main>
      <SiteFooter className="pb-20 md:pb-0" />
      <BottomNav received={counts.received} />
    </div>
  )
}

function CountBadge({ count, label, className }: { count: number; label?: string; className?: string }) {
  return (
    <span
      className={cn(
        'inline-grid h-5 min-w-5 place-items-center rounded-full bg-spark-ink px-1.5 text-[11px] leading-none font-bold text-white tabular-nums',
        className,
      )}
    >
      {count}
      {label && <span className="sr-only"> {label}</span>}
    </span>
  )
}

// Phone tab bar: the four places people go most, with Sell in the middle.
function BottomNav({ received }: { received: number }) {
  const tab = ({ isActive }: { isActive: boolean }) =>
    cn(
      'relative flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
      isActive ? 'text-brand' : 'text-muted-foreground',
    )
  return (
    <nav
      aria-label="Quick links"
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden"
    >
      <div className="mx-auto flex max-w-md items-end">
        <NavLink to="/" end className={tab}>
          <LayoutGridIcon className="size-5" aria-hidden="true" /> Browse
        </NavLink>
        <NavLink to="/my-listings" className={tab}>
          <PackageIcon className="size-5" aria-hidden="true" /> Listings
        </NavLink>
        <NavLink to="/sell" className={({ isActive }) => cn(tab({ isActive }), 'text-foreground')}>
          <span className="-mt-5 grid size-12 place-items-center rounded-full bg-brand text-white shadow-lift ring-4 ring-card">
            <PlusIcon className="size-6" aria-hidden="true" />
          </span>
          Sell
        </NavLink>
        <NavLink to="/my-requests" className={tab}>
          <SendIcon className="size-5" aria-hidden="true" /> Sent
        </NavLink>
        <NavLink to="/requests-received" className={tab}>
          <span className="relative">
            <InboxIcon className="size-5" aria-hidden="true" />
            {received > 0 && (
              <span className="absolute -top-1.5 -right-2.5 grid h-4 min-w-4 place-items-center rounded-full bg-spark-ink px-1 text-[10px] font-bold text-white">
                {received}
              </span>
            )}
          </span>
          Received
          {received > 0 && <span className="sr-only">, {received} waiting for your answer</span>}
        </NavLink>
      </div>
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
    <form onSubmit={submit} role="search" className="relative w-full">
      <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <Input
        type="search"
        aria-label="Search listings"
        placeholder="Search calculators, books, kits…"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        className="h-10 rounded-full border-transparent bg-muted pl-10 shadow-none transition-colors focus-visible:border-ring focus-visible:bg-card"
      />
    </form>
  )
}

export function SiteFooter({ className }: { className?: string }) {
  return (
    <footer className={cn('border-t bg-card', className)}>
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-6 text-sm text-muted-foreground sm:px-6">
        <p className="flex items-center gap-2">
          <img src="/brand/logo-mark.svg" alt="" aria-hidden="true" className="size-5" />
          <span>
            <strong className="font-semibold text-foreground">CampusBid</strong> by Ctrl+Alt Build. A student project, not an
            official university service.
          </span>
        </p>
        <p>Payment and handover happen in person, outside CampusBid. Inspect the item before you pay.</p>
      </div>
    </footer>
  )
}
