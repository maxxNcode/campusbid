import { InfoIcon } from '@phosphor-icons/react'

import { Wordmark } from './ui'
import { Alert, AlertDescription } from './ui/alert'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'

const code = 'rounded bg-muted px-1.5 py-0.5 font-mono text-[0.9em]'

export default function SetupNotice() {
  return (
    <main className="min-h-svh bg-muted px-4 py-10 sm:py-16">
      <div className="mx-auto max-w-2xl">
        <Wordmark className="mb-6" />
        <Card>
          <CardHeader>
            <CardTitle>
              <h1 className="text-xl font-semibold">CampusBid is not connected to a database yet</h1>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p>
              This copy has no <code className={code}>.env</code> file, so it cannot sign anyone in. The app itself starts
              fine; it just has nothing to talk to.
            </p>
            <ol className="list-decimal space-y-1 pl-5">
              <li>
                Copy <code className={code}>.env.example</code> to <code className={code}>.env</code>.
              </li>
              <li>
                Fill in <code className={code}>VITE_SUPABASE_URL</code> and <code className={code}>VITE_SUPABASE_ANON_KEY</code>{' '}
                from the team's Supabase project (Project Settings, API).
              </li>
              <li>
                Stop and start <code className={code}>npm run dev</code>.
              </li>
            </ol>
            <Alert>
              <InfoIcon />
              <AlertDescription>
                <p>
                  No database or internet here? Run <code className={code}>npm run demo</code> for the offline demo mode. It
                  is clearly labelled, keeps its data only in this browser, and is not the real app.
                </p>
              </AlertDescription>
            </Alert>
            <p className="text-sm text-muted-foreground">
              The access-rule checks do not need a database: run <code className={code}>npm run test:offline</code>.
            </p>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
