import { useState, type FormEvent } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router'
import { LogOutIcon, MenuIcon, PlusIcon, SearchIcon, ShieldCheckIcon, UserIcon } from 'lucide-react'
import { useAuth } from '../lib/auth-context'
import { signOut } from '../lib/accounts'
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
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from './ui/sheet'

const NAV_ITEMS = [
  { to: '/', label: 'Browse', end: true },
  { to: '/my-listings', label: 'My Listings' },
  { to: '/my-requests', label: 'My Requests' },
  { to: '/requests-received', label: 'Requests Received' },
]

export default function AppLayout() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [signOutError, setSignOutError] = useState('')
  const [signingOut, setSigningOut] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const name = profile?.full_name ?? ''
  const items = profile?.is_admin ? [...NAV_ITEMS, { to: '/admin/approvals', label: 'Admin approvals' }] : NAV_ITEMS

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

  const who = (
    <>
      {profile?.program}
      {profile?.year_level ? `, year ${profile.year_level}` : ''}
      {profile?.is_admin ? '. Admin' : ''}
    </>
  )

  return (
    <div className="flex min-h-svh flex-col">
      <header className="sticky top-0 z-40 border-b bg-background">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
          <Link
            to="/"
            aria-label="CampusBid by Ctrl+Alt Build, go to Browse"
            className="shrink-0 rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <Wordmark by />
          </Link>
          <div className="hidden flex-1 md:block">
            <HeaderSearch />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Button asChild className="hidden sm:inline-flex">
              <Link to="/sell">
                <PlusIcon /> Sell an item
              </Link>
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="hidden gap-2 px-2 md:inline-flex" aria-label={`Account menu for ${name}`}>
                  <Avatar className="size-8">
                    <AvatarFallback className="bg-secondary text-xs font-medium">{initials(name)}</AvatarFallback>
                  </Avatar>
                  <span className="hidden max-w-40 truncate text-sm xl:inline">{name}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuLabel className="font-normal">
                  <span className="block font-semibold">{name}</span>
                  <span className="block text-sm text-muted-foreground">{who}</span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/account">
                    <UserIcon /> My account
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/my-listings">My Listings</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/my-requests">My Requests</Link>
                </DropdownMenuItem>
                {profile?.is_admin && (
                  <DropdownMenuItem asChild>
                    <Link to="/admin/approvals">
                      <ShieldCheckIcon /> Admin approvals
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={handleSignOut} disabled={signingOut}>
                  <LogOutIcon /> {signingOut ? 'Signing out…' : 'Sign out'}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" className="md:hidden" aria-label="Open menu">
                  <MenuIcon /> Menu
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-80 max-w-[85vw]">
                <SheetHeader>
                  <SheetTitle>{name}</SheetTitle>
                  <SheetDescription>{who}</SheetDescription>
                </SheetHeader>
                <nav aria-label="Main" className="grid gap-1 px-4" onClick={() => setMenuOpen(false)}>
                  <Button asChild className="mb-2 justify-start">
                    <Link to="/sell">
                      <PlusIcon /> Sell an item
                    </Link>
                  </Button>
                  {items.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      className={({ isActive }) =>
                        cn(
                          'rounded-md px-3 py-2.5 text-sm outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50',
                          isActive && 'bg-muted font-semibold',
                        )
                      }
                    >
                      {item.label}
                    </NavLink>
                  ))}
                  <Separator className="my-2" />
                  <NavLink
                    to="/account"
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2 rounded-md px-3 py-2.5 text-sm outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50',
                        isActive && 'bg-muted font-semibold',
                      )
                    }
                  >
                    <UserIcon className="size-4" aria-hidden="true" /> My account
                  </NavLink>
                  <Button variant="ghost" className="justify-start" onClick={handleSignOut} disabled={signingOut}>
                    <LogOutIcon /> {signingOut ? 'Signing out…' : 'Sign out'}
                  </Button>
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
        <div className="px-4 pb-3 md:hidden">
          <HeaderSearch />
        </div>
        {/* Vinted-style text row under the header. */}
        <nav aria-label="Main" className="mx-auto hidden max-w-7xl gap-1 overflow-x-auto px-4 sm:px-6 md:flex">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'border-b-2 px-3 py-2.5 text-sm whitespace-nowrap text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:text-foreground focus-visible:outline-2 focus-visible:outline-ring',
                  isActive ? 'border-foreground font-medium text-foreground' : 'border-transparent',
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        {signOutError && (
          <p className="mx-auto max-w-7xl px-4 pb-2 text-sm text-destructive sm:px-6" role="alert">
            {signOutError}
          </p>
        )}
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <Outlet />
      </main>
      <SiteFooter />
    </div>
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
      <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <Input
        type="search"
        aria-label="Search listings"
        placeholder="Search calculators, books, kits…"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        className="h-10 bg-muted pl-9 shadow-none"
      />
    </form>
  )
}

export function SiteFooter() {
  return (
    <footer className="border-t bg-muted/50">
      <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-x-6 gap-y-2 px-4 py-5 text-sm text-muted-foreground sm:px-6">
        <p>
          <strong className="font-semibold text-foreground">CampusBid</strong> by Ctrl+Alt Build. A student project, not an
          official university service.
        </p>
        <p>Payment and handover happen in person, outside CampusBid. Inspect the item before you pay.</p>
      </div>
    </footer>
  )
}
