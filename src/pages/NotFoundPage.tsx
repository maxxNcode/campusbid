import { Link } from 'react-router'
import { SiteFooter } from '../components/AppLayout'
import { Wordmark } from '../components/ui'
import { Button } from '../components/ui/button'

export default function NotFoundPage() {
  return (
    <div className="flex min-h-svh flex-col bg-muted/40">
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-xl border bg-card p-8 text-center shadow-sm">
          <Link to="/" className="mx-auto mb-6 inline-flex rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
            <Wordmark by />
          </Link>
          <p className="text-sm font-medium text-muted-foreground">Error 404</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Page not found</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            This address does not match any CampusBid page. The link may be old or mistyped.
          </p>
          <Button asChild className="mt-6">
            <Link to="/">Go to Browse</Link>
          </Button>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
