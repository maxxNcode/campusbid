import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { CaretRightIcon, InfoIcon, PencilSimpleIcon, PackageIcon, PaperPlaneTiltIcon, PlusIcon, SealCheckIcon, ShieldCheckIcon, SignOutIcon, TrayIcon, UserIcon } from '@phosphor-icons/react'

import { useAuth } from '../lib/auth-context'
import { signOut } from '../lib/accounts'
import { formatManilaDateTime } from '../lib/format'
import { ErrorNotice, SuccessNotice } from '../components/ui'
import EditProgramYear from '../components/EditProgramYear'
import { initials } from '../lib/initials'
import { Avatar, AvatarFallback } from '../components/ui/avatar'
import { Button } from '../components/ui/button'

// The signed-in member's own details. Program and year level can be changed
// here; the name stays as an admin approved it.
export default function AccountPage() {
  const { session, profile, refreshProfile } = useAuth()
  const [editing, setEditing] = useState(false)
  const [saved, setSaved] = useState(false)
  const navigate = useNavigate()
  const [signingOut, setSigningOut] = useState(false)
  const [error, setError] = useState('')
  const name = profile?.full_name ?? ''

  async function handleSignOut() {
    setError('')
    setSigningOut(true)
    try {
      await signOut()
      navigate('/sign-in', { replace: true })
    } catch {
      setError('Sign out failed. Check your connection and try again.')
      setSigningOut(false)
    }
  }

  const rows: [string, string][] = [
    ['Full name', name],
    ['Email', session?.user.email ?? ''],
    ['Program', profile?.program ?? ''],
    ['Year level', profile?.year_level ? `Year ${profile.year_level}` : ''],
    ['Member since', profile?.created_at ? formatManilaDateTime(profile.created_at) : ''],
    ['Approved', profile?.reviewed_at ? formatManilaDateTime(profile.reviewed_at) : 'Yes'],
  ]

  const shortcuts = [
    { to: '/my-listings', label: 'My Listings', note: 'Edit, withdraw or check what sold', icon: PackageIcon },
    { to: '/my-requests', label: 'My Requests', note: 'Items you asked to buy', icon: PaperPlaneTiltIcon },
    { to: '/requests-received', label: 'Requests Received', note: 'Buyers asking for your items', icon: TrayIcon },
    { to: '/sell', label: 'Sell an item', note: 'List something in a few minutes', icon: PlusIcon },
    ...(profile?.is_admin
      ? [{ to: '/admin/approvals', label: 'Account approvals', note: 'Review new registrations', icon: ShieldCheckIcon }]
      : []),
  ]

  return (
    <section className="mx-auto max-w-4xl">
      <div className="relative overflow-hidden rounded-2xl bg-brand px-5 py-6 text-white sm:px-8 sm:py-8">
        <img
          src="/brand/logo-mark.svg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -bottom-10 w-48 opacity-10 brightness-0 invert sm:w-64"
        />
        <div className="relative flex flex-wrap items-center gap-4 sm:gap-5">
          <Avatar className="size-16 ring-4 ring-white/15 sm:size-20">
            <AvatarFallback className="bg-white text-xl font-bold text-brand sm:text-2xl">{initials(name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-extrabold break-words sm:text-3xl">{name || 'My account'}</h1>
            <p className="mt-1 text-white/80">
              {profile?.program}
              {profile?.year_level ? `, year ${profile.year_level}` : ''}
            </p>
            <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1">
                <SealCheckIcon className="size-3.5" aria-hidden="true" /> Approved member
              </span>
              {profile?.is_admin && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1">
                  <ShieldCheckIcon className="size-3.5" aria-hidden="true" /> Admin
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_300px]">
        <div className="surface rounded-2xl p-5 sm:p-6">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold">
            <UserIcon className="size-[18px] text-brand" aria-hidden="true" />
            Your details
          </h2>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">Your name is as an admin approved it.</p>
            {!editing && profile && (
              <Button type="button" variant="outline" size="sm" className="rounded-full" onClick={() => { setSaved(false); setEditing(true) }}>
                <PencilSimpleIcon /> Edit program and year
              </Button>
            )}
          </div>
          {saved && <div className="mt-3"><SuccessNotice>Your program and year level are saved.</SuccessNotice></div>}
          {editing && profile && (
            <EditProgramYear
              profile={profile}
              onCancel={() => setEditing(false)}
              onSaved={async () => {
                await refreshProfile()
                setEditing(false)
                setSaved(true)
              }}
            />
          )}
          <dl className="mt-4 divide-y text-sm">
            {rows.map(([label, value]) => (
              <div key={label} className="grid gap-1 py-3 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-4">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-medium break-words">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 flex gap-2 rounded-lg bg-cream p-3 text-sm">
            <InfoIcon className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
            To correct your name, speak to a CampusBid admin in person.
          </p>
        </div>

        <div className="space-y-3">
          <nav aria-label="Account shortcuts" className="surface overflow-hidden rounded-2xl">
            <ul className="divide-y">
              {shortcuts.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="group flex items-center gap-3 px-4 py-3 outline-none transition-colors hover:bg-background focus-visible:bg-brand-soft"
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                      <item.icon className="size-[18px]" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">{item.label}</span>
                      <span className="block text-xs text-muted-foreground">{item.note}</span>
                    </span>
                    <CaretRightIcon className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          {error && <ErrorNotice>{error}</ErrorNotice>}
          <Button
            variant="outline"
            className="h-11 w-full rounded-full border-destructive/30 text-destructive hover:bg-destructive/5 hover:text-destructive"
            onClick={handleSignOut}
            disabled={signingOut}
          >
            <SignOutIcon /> {signingOut ? 'Signing out…' : 'Sign out'}
          </Button>
        </div>
      </div>
    </section>
  )
}
