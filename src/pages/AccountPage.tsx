import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { LogOutIcon, ShieldCheckIcon } from 'lucide-react'
import { useAuth } from '../lib/auth-context'
import { signOut } from '../lib/accounts'
import { formatManilaDateTime } from '../lib/format'
import { ErrorNotice, PageHeader } from '../components/ui'
import { initials } from '../lib/initials'
import { Avatar, AvatarFallback } from '../components/ui/avatar'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Card, CardContent } from '../components/ui/card'

// The signed-in member's own details. Name, program and year are checked by an
// admin at approval, so they are shown here but not editable in the app.
export default function AccountPage() {
  const { session, profile } = useAuth()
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

  return (
    <section className="mx-auto max-w-2xl">
      <PageHeader title="My account">Your details as an admin approved them.</PageHeader>
      <Card className="py-6">
        <CardContent className="px-6">
          <div className="flex flex-wrap items-center gap-4">
            <Avatar className="size-14">
              <AvatarFallback className="bg-secondary text-lg font-medium">{initials(name)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="text-lg font-semibold break-words">{name}</p>
              <div className="mt-1 flex flex-wrap gap-2">
                <Badge variant="outline">
                  <span className="size-1.5 rounded-full bg-emerald-600" aria-hidden="true" /> Approved member
                </Badge>
                {profile?.is_admin && (
                  <Badge variant="outline">
                    <ShieldCheckIcon /> Admin
                  </Badge>
                )}
              </div>
            </div>
          </div>
          <dl className="mt-6 divide-y text-sm">
            {rows.map(([label, value]) => (
              <div key={label} className="grid gap-1 py-3 sm:grid-cols-[160px_minmax(0,1fr)] sm:gap-4">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-medium break-words">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-sm text-muted-foreground">
            To correct your name, program or year level, speak to a CampusBid admin in person.
          </p>
        </CardContent>
      </Card>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Button asChild variant="outline">
          <Link to="/my-listings">My Listings</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/my-requests">My Requests</Link>
        </Button>
      </div>
      <div className="mt-6">
        {error && <ErrorNotice>{error}</ErrorNotice>}
        <Button variant="ghost" className="text-destructive hover:text-destructive" onClick={handleSignOut} disabled={signingOut}>
          <LogOutIcon /> {signingOut ? 'Signing out…' : 'Sign out'}
        </Button>
      </div>
    </section>
  )
}
