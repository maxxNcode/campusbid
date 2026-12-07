import { Link } from 'react-router'
import { SiteFooter } from '../components/AppLayout'
import { Wordmark } from '../components/ui'
import { Button } from '../components/ui/button'

export default function NotFoundPage() {
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="surface w-full max-w-md rounded-2xl p-8 text-center">
          <Link to="/" className="mx-auto mb-6 inline-flex rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
            <Wordmark by />
          </Link>
          <p className="font-display text-6xl font-extrabold tracking-tight text-brand">404</p>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight">Page not found</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            This address does not match any CampusBid page. The link may be old or mistyped.
          </p>
          <Button asChild size="lg" className="mt-6 rounded-full px-6">
            <Link to="/">Go to Browse</Link>
          </Button>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
