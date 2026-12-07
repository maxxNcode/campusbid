import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { BadgeCheckIcon, HandshakeIcon, TagIcon } from 'lucide-react'
import { Wordmark } from './ui'

const FACTS = [
  { icon: BadgeCheckIcon, text: 'Every account is checked in person by a CampusBid admin before it can trade.' },
  { icon: TagIcon, text: 'Fixed prices in pesos, with the condition and known defects written out.' },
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
        <img
          src="/brand/logo-mark.svg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -bottom-24 w-[28rem] opacity-[0.08] brightness-0 invert"
        />
        <Link to="/" className="relative w-fit rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-white/60">
          <Wordmark by light />
        </Link>
        <div className="relative max-w-md">
          <span className="mb-5 block h-1 w-12 rounded-full bg-spark" aria-hidden="true" />
          <h2 className="font-display text-4xl leading-[1.1] font-extrabold tracking-tight xl:text-5xl">
            Campus gear, from student to student.
          </h2>
          <p className="mt-4 text-lg text-white/80">
            Buy and sell calculators, reference books, drafting tools and project kits with other approved engineering and IT
            students.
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
        <p className="relative text-sm text-white/60">
          A student project by Ctrl+Alt Build, not an official university service.
        </p>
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
        <p className="px-4 py-4 text-center text-xs text-muted-foreground lg:hidden">
          A student project by Ctrl+Alt Build, not an official university service.
        </p>
      </div>
    </div>
  )
}
