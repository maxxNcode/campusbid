import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { ArrowRightIcon, MagnifyingGlassIcon } from '@phosphor-icons/react'

import { LogoLockup, LogoMark } from '../components/Logo'
import './landing.css'

// Public front page for signed-out visitors. Kept minimal on purpose: one hero,
// three steps, bidding, trust, one closing call to action. Every fact matches
// how the app works today; the preview uses the demo listings (stock photos,
// captioned as such). No stats, users, ratings or partner logos.

const HERO_LISTINGS = [
  { photo: 'casio-fx-570ms', title: 'Casio fx-570MS calculator', price: 380, condition: 'Fair' },
  { photo: 'mechanical-pencil-set', title: 'Mechanical pencil set', price: 150, condition: 'Good' },
  { photo: 'arduino-uno-kit', title: 'Arduino Uno starter kit', price: 1200, condition: 'Like new' },
  { photo: 't-square-24in', title: 'T-square, 24 inch', price: 180, condition: 'Good' },
]

const STEPS = [
  ['List it', 'Add a photo, the condition, and a fixed price or a starting bid.'],
  ['Agree on a meetup', 'A buyer picks a place and time on campus. You accept the one that works.'],
  ['Hand it over', 'The buyer checks the item in hand and pays you in person.'],
]

const TRUST = [
  ['Approved students only', 'An admin reviews every new account before it can browse, list or send a request.'],
  ['Private listings', 'Listings and seller names are visible only to approved accounts, never to the public web.'],
  ['No money through the app', 'CampusBid takes no payment and no fee. You pay the seller directly at the meetup.'],
]

const peso = (n: number) => `₱${n.toLocaleString('en-PH')}`

// Inertia scrolling and fade-in on scroll, for this page only. Both are skipped
// when the visitor prefers reduced motion; content is never hidden without JS.
function useLandingMotion() {
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = root.current
    if (!el) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce || !('IntersectionObserver' in window)) return

    const lenis = new Lenis({ autoRaf: true, anchors: { offset: -72 } })

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('is-in')
            io.unobserve(e.target)
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px' },
    )
    el.classList.add('reveal-on')
    el.querySelectorAll<HTMLElement>('[data-reveal]').forEach((i) => io.observe(i))
    return () => {
      io.disconnect()
      lenis.destroy()
    }
  }, [])
  return root
}

function HeroPreview() {
  return (
    <figure data-reveal className="mx-auto mt-16 w-full max-w-4xl min-w-0 sm:mt-20" aria-label="Preview of the Browse screen">
      <div className="lp-window overflow-hidden rounded-2xl border border-[#E4DED2] bg-white">
        <div className="flex items-center gap-3 border-b border-[#E4DED2] bg-[#FBF9F5] px-4 py-3">
          <LogoMark size={22} />
          <div className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-lg border border-[#E4DED2] bg-white px-3 text-sm text-[#56625F]">
            <MagnifyingGlassIcon className="size-4 shrink-0" aria-hidden="true" />
            <span className="truncate">Search calculators, books, tools</span>
          </div>
        </div>
        <ul className="grid grid-cols-2 gap-3 p-3 sm:gap-4 sm:p-5 md:grid-cols-4">
          {HERO_LISTINGS.map((l) => (
            <li key={l.photo} className="min-w-0 overflow-hidden rounded-xl border border-[#E4DED2]">
              <img src={`/landing/${l.photo}.webp`} alt="" decoding="async" className="aspect-[4/3] w-full object-cover" />
              <div className="p-2.5 sm:p-3">
                <p className="line-clamp-1 text-[0.8rem] font-medium sm:text-sm">{l.title}</p>
                <p className="mt-1 flex items-baseline justify-between gap-2">
                  <span className="font-display text-sm font-bold tabular-nums sm:text-base">{peso(l.price)}</span>
                  <span className="text-[0.7rem] text-[#56625F] sm:text-xs">{l.condition}</span>
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <figcaption className="mt-4 text-center text-xs text-[#56625F]">
        The Browse screen with demo listings. Photos are stock, not sellers' items.
      </figcaption>
    </figure>
  )
}

function Heading({ title, sub }: { title: string; sub: string }) {
  return (
    <div data-reveal className="mx-auto max-w-2xl text-center">
      <h2 className="font-display text-3xl font-extrabold tracking-[-0.03em] text-balance sm:text-4xl">{title}</h2>
      <p className="mt-4 text-lg text-pretty text-[#3E4A48]">{sub}</p>
    </div>
  )
}

export default function LandingPage() {
  const root = useLandingMotion()

  return (
    <div ref={root} className="landing min-h-svh overflow-x-clip bg-[#FBF9F5] font-sans text-[#10201F]">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">
        Skip to content
      </a>

      <header className="sticky top-0 z-40 bg-[#FBF9F5]/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5 sm:px-8">
          <Link to="/" aria-label="CampusBid home" className="shrink-0">
            <LogoLockup size={28} />
          </Link>
          <nav aria-label="Sections" className="mx-auto hidden items-center gap-8 text-sm font-medium text-[#56625F] md:flex">
            <a href="#how" className="hover:text-[#10201F]">How it works</a>
            <a href="#bidding" className="hover:text-[#10201F]">Bidding</a>
            <a href="#trust" className="hover:text-[#10201F]">Trust</a>
          </nav>
          <div className="ml-auto flex items-center gap-2 md:ml-0">
            <Link to="/sign-in" className="lp-btn-ghost">Sign in</Link>
            <Link to="/register" className="lp-btn-primary">
              <span className="sm:hidden">Join</span>
              <span className="hidden sm:inline">Create account</span>
            </Link>
          </div>
        </div>
      </header>

      <main id="main">
        <section className="px-5 pt-16 pb-24 sm:px-8 sm:pt-24 sm:pb-32">
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="font-display text-[2.5rem] leading-[1.05] font-extrabold tracking-[-0.035em] text-balance sm:text-6xl lg:text-[4rem]">
              Campus gear, passed on to the <span className="text-[#0F625D]">next student</span>.
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-pretty text-[#3E4A48]">
              A closed marketplace for the books, calculators, uniforms and tools your classes ask for. Bid or buy, then
              meet on campus.
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
              <Link to="/register" className="lp-btn-primary lp-btn-lg">
                Create account <ArrowRightIcon className="size-4" aria-hidden="true" />
              </Link>
              <Link to="/sign-in" className="lp-btn-soft lp-btn-lg">Sign in</Link>
            </div>
          </div>
          <HeroPreview />
        </section>

        <section id="how" className="px-5 py-20 sm:px-8 sm:py-24">
          <Heading title="How it works" sub="Three steps, and the money only changes hands in person." />
          <ol className="mx-auto mt-14 grid max-w-6xl gap-5 md:grid-cols-3">
            {STEPS.map(([title, body], i) => (
              <li key={title} data-reveal style={{ transitionDelay: `${i * 90}ms` }} className="lp-card rounded-2xl bg-white p-7 sm:p-8">
                <span className="font-display grid size-11 place-items-center rounded-full bg-[#0F625D] text-lg font-bold text-white">{i + 1}</span>
                <h3 className="font-display mt-6 text-xl font-bold tracking-tight">{title}</h3>
                <p className="mt-2 leading-relaxed text-[#3E4A48]">{body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="bidding" className="px-5 py-20 sm:px-8 sm:py-24">
          <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-2 lg:gap-20">
            <div data-reveal>
              <h2 className="font-display text-3xl font-extrabold tracking-[-0.03em] text-balance sm:text-4xl">Let your classmates bid.</h2>
              <p className="mt-5 max-w-lg text-lg leading-relaxed text-pretty text-[#3E4A48]">
                Set a starting bid, a minimum raise and a closing time. When it ends, you accept the highest bid and the item
                is reserved for the winner. Prefer a fixed price? That works too.
              </p>
            </div>
            <div data-reveal className="lp-card rounded-2xl bg-white p-6 sm:p-8" aria-label="How a bid closes">
              <dl className="grid gap-5">
                {[
                  ['Starting bid', 'You choose it'],
                  ['Minimum raise', 'Every new bid must beat the last by this much'],
                  ['Closing time', 'A countdown shows on the listing'],
                  ['Winner', 'Highest bid when time is up'],
                ].map(([k, v]) => (
                  <div key={k} className="flex flex-col gap-1 border-b border-[#EFEAE0] pb-5 last:border-0 last:pb-0 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                    <dt className="font-display font-bold">{k}</dt>
                    <dd className="text-[#56625F] sm:text-right">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        <section id="trust" className="px-5 py-20 sm:px-8 sm:py-24">
          <Heading title="Small on purpose" sub="Built for trading with people you might sit next to." />
          <ul className="mx-auto mt-14 grid max-w-6xl gap-10 md:grid-cols-3 md:gap-8">
            {TRUST.map(([title, body], i) => (
              <li key={title} data-reveal style={{ transitionDelay: `${i * 90}ms` }} className="text-center md:text-left">
                <span className="mx-auto block h-1 w-10 rounded-full bg-[#F07A26] md:mx-0" aria-hidden="true" />
                <h3 className="font-display mt-5 text-xl font-bold tracking-tight">{title}</h3>
                <p className="mt-2 leading-relaxed text-[#3E4A48]">{body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="px-5 pt-8 pb-24 sm:px-8 sm:pb-32">
          <div data-reveal className="mx-auto flex max-w-6xl flex-col items-start gap-8 rounded-3xl bg-[#0F625D] px-7 py-12 text-white sm:px-12 sm:py-16 md:flex-row md:items-center md:justify-between">
            <div className="max-w-xl">
              <h2 className="font-display text-3xl font-extrabold tracking-[-0.03em] text-balance sm:text-4xl">
                Have a calculator you no longer use?
              </h2>
              <p className="mt-3 text-lg text-[#D5E6E2]">Register with your student details. Once approved, you can browse, list and bid.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/register" className="lp-btn-light lp-btn-lg">
                Create account <ArrowRightIcon className="size-4" aria-hidden="true" />
              </Link>
              <Link to="/sign-in" className="lp-btn-onteal lp-btn-lg">Sign in</Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E4DED2]">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 px-5 py-10 text-sm text-[#56625F] sm:px-8">
          <p className="flex items-center text-[#0F625D]">
            <LogoLockup size={24} />
            <span className="ml-1.5 rounded border border-current px-1 py-px text-[0.65rem] font-semibold tracking-wide">BETA</span>
          </p>
          <p className="text-center">A student-to-student marketplace for the whole campus.</p>
        </div>
      </footer>
    </div>
  )
}
