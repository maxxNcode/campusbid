import type { ReactNode } from 'react'
import { CheckIcon } from 'lucide-react'
import { SiteFooter } from './AppLayout'
import { Wordmark } from './ui'
import { Card, CardContent } from './ui/card'

// Layout for the signed-out pages and the pending page: a short, factual
// introduction beside the form card, on a muted background.
export default function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col bg-muted">
      <header className="border-b bg-background">
        <div className="mx-auto flex h-16 max-w-6xl items-center px-4 sm:px-6">
          <Wordmark by />
        </div>
      </header>
      <main className="mx-auto grid w-full max-w-6xl flex-1 items-start gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:gap-16 lg:py-16">
        <section aria-label="About CampusBid" className="order-2 lg:order-1 lg:pt-6">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Campus gear, from student to student.</h2>
          <p className="mt-3 max-w-prose text-muted-foreground">
            Buy and sell calculators, reference books, drafting tools and project kits with other approved engineering and
            IT students.
          </p>
          <ul className="mt-6 grid max-w-prose gap-3">
            {[
              'Every account is checked in person by a CampusBid admin before it can trade.',
              'Fixed prices in pesos, with the condition and known defects written out.',
              'You agree on a campus meetup; payment and handover happen in person.',
            ].map((line) => (
              <li key={line} className="flex gap-3">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
                  <CheckIcon className="size-3.5" aria-hidden="true" />
                </span>
                {line}
              </li>
            ))}
          </ul>
        </section>
        <Card className="order-1 lg:order-2">
          <CardContent>{children}</CardContent>
        </Card>
      </main>
      <SiteFooter />
    </div>
  )
}
