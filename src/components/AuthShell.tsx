import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { HandshakeIcon, SealCheckIcon, TagIcon } from '@phosphor-icons/react'

import { Wordmark } from './ui'

const FACTS = [
  { icon: SealCheckIcon, text: 'Every account is checked in person by a CampusBid admin before it can trade.' },
  { icon: TagIcon, text: 'Live bidding or fixed prices in pesos, with the condition and known defects written out.' },
  { icon: HandshakeIcon, text: 'You agree on a campus meetup; payment and handover happen in person.' },
]

// Layout for the signed-out pages and the pending page: a brand panel on the
// left (top bar on phones) and the form on the right.
export default function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-svh bg-background lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside aria-label="About CampusBid" className="relative hidden bg-brand text-white lg:block">
        {/* One block, centred in the viewport and pinned while a long form
            (register) scrolls, so the panel never shows a gap between the
            logo and the headline. */}
        <div className="sticky top-0 flex min-h-svh flex-col justify-center px-12 py-12 xl:px-16">
          <div className="mx-auto w-full max-w-md 2xl:max-w-lg">
            <Link to="/" className="block w-fit rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-white/60">
              <Wordmark light />
            </Link>
            <h2 className="mt-10 font-display text-4xl leading-[1.1] font-extrabold tracking-tight xl:text-5xl 2xl:text-6xl">
              Campus gear, from student to student.
            </h2>
            <p className="mt-4 text-lg text-white/80 2xl:text-xl">
              Buy, sell and bid on secondhand school items with other approved UC Main students.
            </p>
            <ul className="mt-8 grid gap-5">
              {FACTS.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-3.5">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-white/12">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="leading-6 text-white/90">{text}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </aside>

      <div className="flex min-h-svh flex-col">
        <header className="flex items-center justify-between border-b bg-brand px-4 py-3 lg:hidden">
          <Link to="/" className="rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-white/60">
            <Wordmark light />
          </Link>
          <span className="text-xs text-white/75">Student marketplace</span>
        </header>
        <main className="flex flex-1 items-start justify-center px-4 py-8 sm:px-6 lg:items-center lg:py-12">
          <div className="w-full max-w-md 2xl:max-w-lg animate-in fade-in slide-in-from-bottom-2 duration-300">{children}</div>
        </main>
        <ul className="grid gap-3 border-t bg-cream/60 px-4 py-4 text-sm text-muted-foreground lg:hidden">
          {FACTS.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <span className="leading-5">{text}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
