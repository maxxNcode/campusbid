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
      <aside
        aria-label="About CampusBid"
        className="relative hidden overflow-hidden bg-brand text-white lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16"
      >
        <Link to="/" className="relative w-fit rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-white/60">
          <Wordmark light />
        </Link>
        <div className="relative my-auto max-w-md pt-10">
          <h2 className="font-display text-4xl leading-[1.1] font-extrabold tracking-tight xl:text-5xl">
            Campus gear, from student to student.
          </h2>
          <p className="mt-4 text-lg text-white/80">
            Buy, sell and bid on secondhand school items with other approved UC Main students.
          </p>
          <ul className="mt-8 grid gap-4">
            {FACTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/12">
                  <Icon className="size-[18px]" aria-hidden="true" />
                </span>
                <span className="pt-1.5 text-white/90">{text}</span>
              </li>
            ))}
          </ul>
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
          <div className="w-full max-w-md animate-in fade-in slide-in-from-bottom-2 duration-300">{children}</div>
        </main>
        <ul className="grid gap-2 border-t bg-cream/60 px-4 py-4 text-sm text-muted-foreground lg:hidden">
          {FACTS.map(({ icon: Icon, text }) => (
            <li key={text} className="flex gap-2">
              <Icon className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
              {text}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
