import { useEffect, useRef, type ReactNode } from 'react'
import { Link } from 'react-router'
import { ArrowRightIcon, BookOpenIcon, CalculatorIcon, CpuIcon, EyeIcon, HandCoinsIcon, LockKeyIcon, MagnifyingGlassIcon, PackageIcon, RulerIcon, SealCheckIcon } from '@phosphor-icons/react'

import { LogoLockup, LogoMark } from '../components/Logo'
import './landing.css'

// Public front page for signed-out visitors. Every fact here matches how the
// app works today; the hero listings are the demo listings (stock photos,
// captioned as such). No stats, users, ratings or partner logos.

const HERO_LISTINGS = [
  { photo: 'casio-fx-570ms', title: 'Casio fx-570MS calculator', price: 380, condition: 'Fair', category: 'Calculators and gadgets' },
  { photo: 'mechanical-pencil-set', title: 'Mechanical pencil set (0.3, 0.5, 0.7 mm)', price: 150, condition: 'Good', category: 'Other supplies' },
  { photo: 'arduino-uno-kit', title: 'Arduino Uno starter kit', price: 1200, condition: 'Like new', category: 'Project kits' },
  { photo: 't-square-24in', title: 'T-square, 24 inch', price: 180, condition: 'Good', category: 'Lab and drafting tools' },
]

const CATEGORIES = [
  { name: 'Books and modules', icon: BookOpenIcon, photo: 'dsa-java-6th', examples: 'Textbooks, modules, reviewers and reference books.' },
  { name: 'Calculators and gadgets', icon: CalculatorIcon, photo: 'casio-fx-991es-plus', examples: 'Scientific calculators and other small gadgets.' },
  { name: 'Lab and drafting tools', icon: RulerIcon, photo: 't-square-24in', examples: 'T-squares, scales, lab gowns, goggles and kits for lab work.' },
  { name: 'Project kits', icon: CpuIcon, photo: 'breadboard-multimeter', examples: 'Electronics kits, breadboards and meters.' },
  { name: 'Uniforms, art and other supplies', icon: PackageIcon, photo: 'mechanical-pencil-set', examples: 'Uniforms, PE wear, art supplies, nursing kits and anything else a class asks for.' },
]

const STEPS = [
  {
    title: 'List it',
    body: 'Add a photo, a fixed price or a starting bid, the condition and any defects. Your listing goes live for approved students.',
    status: 'Active',
    dot: 'bg-emerald-600',
  },
  {
    title: 'Get a request',
    body: 'A buyer sends one request with a meetup place and time on campus. You accept the one that works for you.',
    status: 'Reserved',
    dot: 'bg-amber-500',
  },
  {
    title: 'Meet on campus',
    body: 'Meet where you agreed. The buyer checks the item in hand before any money changes hands.',
    status: 'Reserved',
    dot: 'bg-amber-500',
  },
  {
    title: 'Hand it over',
    body: 'Payment happens in person. The seller marks the request completed and the listing shows as sold.',
    status: 'Sold',
    dot: 'bg-slate-500',
  },
]

const SAFETY = [
  {
    icon: SealCheckIcon,
    title: 'Approved students only',
    body: 'A CampusBid admin reviews every new account before it can browse, list or send a request.',
  },
  {
    icon: LockKeyIcon,
    title: 'Listings stay inside',
    body: 'Listings, seller names and requests are visible only to approved accounts, never to the public web.',
  },
  {
    icon: EyeIcon,
    title: 'Inspect before you pay',
    body: 'Every listing states its condition and known defects. You see the item in person before you pay.',
  },
  {
    icon: HandCoinsIcon,
    title: 'No money through the app',
    body: 'CampusBid never takes a payment or a fee. You pay the seller directly at the meetup.',
  },
]

const BIDDING = [
  ['Set a starting bid', 'Pick a starting bid, a minimum raise and when bidding ends. Fixed price is still there if you prefer it.'],
  ['Watch it climb', 'Approved students bid against each other. Every bid shows in the history with a countdown to the close.'],
  ['Accept the winner', 'When time is up, the seller accepts the highest bid and sets the meetup. The item is reserved for the winner.'],
]

const peso = (n: number) => `₱${n.toLocaleString('en-PH')}`

// Fades sections in once as they scroll into view. Skipped for reduced motion
// (the CSS shows everything at once in that case).
function useReveal() {
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = root.current
    if (!el || !('IntersectionObserver' in window)) return
    const items = el.querySelectorAll<HTMLElement>('[data-reveal]')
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
    items.forEach((i) => io.observe(i))
    return () => io.disconnect()
  }, [])
  return root
}

function Photo({ name, alt, className }: { name: string; alt: string; className?: string }) {
  return <img src={`/landing/${name}.webp`} alt={alt} decoding="async" className={className} />
}

function Section({ id, children, className = '' }: { id?: string; children: ReactNode; className?: string }) {
  return (
    <section id={id} className={`scroll-mt-20 ${className}`}>
      <div className="mx-auto max-w-6xl px-5 sm:px-8">{children}</div>
    </section>
  )
}

function HeroBrowse() {
  return (
    <figure className="relative min-w-0" aria-label="Preview of the Browse screen">
      <div className="lp-window overflow-hidden rounded-2xl border border-[#E4DED2] bg-white">
        <div className="flex items-center gap-2 border-b border-[#E4DED2] bg-[#FBF9F5] px-4 py-3">
          <LogoMark size={22} />
          <div className="ml-2 flex h-9 flex-1 items-center gap-2 rounded-lg border border-[#E4DED2] bg-white px-3 text-sm text-[#56625F]">
            <MagnifyingGlassIcon className="size-4" aria-hidden="true" />
            <span className="truncate">Search calculators, books, tools</span>
          </div>
        </div>
        <div className="flex gap-2 overflow-hidden px-4 pt-4 text-xs font-medium whitespace-nowrap">
          <span className="rounded-full bg-[#0F625D] px-3 py-1.5 text-white">All</span>
          {['Books and modules', 'Calculators and gadgets', 'Uniforms and PE wear', 'Project kits'].map((c) => (
            <span key={c} className="rounded-full border border-[#E4DED2] px-3 py-1.5 text-[#10201F]">
              {c}
            </span>
          ))}
        </div>
        <ul className="grid grid-cols-2 gap-3 p-4">
          {HERO_LISTINGS.map((l) => (
            <li key={l.photo} className="overflow-hidden rounded-xl border border-[#E4DED2]">
              <Photo name={l.photo} alt="" className="aspect-[4/3] w-full object-cover" />
              <div className="p-2.5 sm:p-3">
                <p className="line-clamp-1 text-[0.8rem] font-medium text-[#10201F] sm:text-sm">{l.title}</p>
                <p className="mt-1 flex items-baseline justify-between gap-2">
                  <span className="font-display text-sm font-bold text-[#10201F] tabular-nums sm:text-base">{peso(l.price)}</span>
                  <span className="text-[0.7rem] text-[#56625F] sm:text-xs">{l.condition}</span>
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <figcaption className="mt-4 text-xs text-[#56625F] sm:text-right">
        The Browse screen with the demo listings. Photos are stock, not sellers' items.
      </figcaption>
    </figure>
  )
}

export default function LandingPage() {
  const root = useReveal()

  return (
    <div ref={root} className="landing min-h-svh bg-[#FBF9F5] font-sans text-[#10201F]">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">
        Skip to content
      </a>

      <header className="sticky top-0 z-40 border-b border-[#E4DED2]/80 bg-[#FBF9F5]/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5 sm:px-8">
          <Link to="/" aria-label="CampusBid home" className="shrink-0">
            <LogoLockup size={30} />
          </Link>
          <nav aria-label="Sections" className="hidden items-center gap-6 text-sm font-medium text-[#56625F] md:flex">
            <a href="#how" className="hover:text-[#10201F]">How it works</a>
            <a href="#categories" className="hover:text-[#10201F]">What sells</a>
            <a href="#safety" className="hover:text-[#10201F]">Safety</a>
            <a href="#bidding" className="hover:text-[#10201F]">Bidding</a>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Link to="/sign-in" className="lp-btn-ghost">Sign in</Link>
            <Link to="/register" className="lp-btn-primary">
              <span className="sm:hidden">Join</span>
              <span className="hidden sm:inline">Create account</span>
            </Link>
          </div>
        </div>
      </header>

      <main id="main">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="lp-grid pointer-events-none absolute inset-0" aria-hidden="true" />
          <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-5 pt-12 pb-20 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:pt-20 lg:pb-28">
            <div className="min-w-0">
              <h1 className="font-display text-[2.6rem] leading-[1.02] font-extrabold tracking-[-0.035em] text-balance sm:text-6xl lg:text-[4.25rem]">
                Campus gear, passed on to the next student.
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-[#3E4A48]">
                CampusBid is a closed marketplace for the books, calculators, uniforms and tools your classes ask for,
                open to students across UC Main. List what you no longer need, let approved students bid on it or buy it outright, and hand it over on
                campus.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link to="/register" className="lp-btn-primary lp-btn-lg">
                  Create your account <ArrowRightIcon className="size-4" aria-hidden="true" />
                </Link>
                <Link to="/sign-in" className="lp-btn-outline lp-btn-lg">
                  Sign in
                </Link>
              </div>
              <p className="mt-5 text-sm text-[#56625F]">Free to use. Every account is approved by an admin before it can trade.</p>
            </div>
            <HeroBrowse />
          </div>
        </section>

        {/* How it works */}
        <Section id="how" className="border-t border-[#E4DED2] bg-white py-20 sm:py-28">
          <div data-reveal className="max-w-2xl">
            <h2 className="font-display text-3xl font-extrabold tracking-[-0.03em] sm:text-[2.75rem] sm:leading-[1.08]">
              From your drawer to a classmate, in four steps.
            </h2>
            <p className="mt-4 text-lg text-[#3E4A48]">
              Bid or buy at a fixed price, and a listing that locks as soon as a seller accepts. Nobody gets
              double-booked.
            </p>
          </div>
          <ol className="relative mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            <span className="lp-rail absolute top-[1.375rem] right-8 left-8 hidden h-px lg:block" aria-hidden="true" />
            {STEPS.map((s, i) => (
              <li key={s.title} data-reveal style={{ transitionDelay: `${i * 80}ms` }} className="relative">
                <span className="font-display relative z-10 grid size-11 place-items-center rounded-full bg-[#0F625D] text-lg font-bold text-white ring-8 ring-white">
                  {i + 1}
                </span>
                <h3 className="font-display mt-5 text-xl font-bold tracking-tight">{s.title}</h3>
                <p className="mt-2 leading-relaxed text-[#3E4A48]">{s.body}</p>
                <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#E4DED2] bg-[#FBF9F5] px-3 py-1 text-sm font-medium">
                  <span className={`size-2 rounded-full ${s.dot}`} aria-hidden="true" />
                  Listing: {s.status}
                </p>
              </li>
            ))}
          </ol>
        </Section>

        {/* Categories */}
        <Section id="categories" className="py-20 sm:py-28">
          <div data-reveal className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <h2 className="font-display text-3xl font-extrabold tracking-[-0.03em] sm:text-[2.75rem] sm:leading-[1.08]">
                What students sell here
              </h2>
              <p className="mt-4 text-lg text-[#3E4A48]">Eight categories, covering what students across the campus buy and sell.</p>
            </div>
          </div>
          <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
            {CATEGORIES.map((c, i) => (
              <li
                key={c.name}
                data-reveal
                style={{ transitionDelay: `${i * 60}ms` }}
                className={`lp-tile group relative overflow-hidden rounded-2xl border border-[#E4DED2] bg-white ${
                  i < 2 ? 'lg:col-span-3' : 'lg:col-span-2'
                }`}
              >
                <div className={`overflow-hidden ${i < 2 ? 'aspect-[16/9]' : 'aspect-[4/3]'}`}>
                  <Photo name={c.photo} alt="" className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
                </div>
                <div className="p-5">
                  <h3 className="font-display flex items-center gap-2 text-lg font-bold">
                    <c.icon className="size-5 text-[#0F625D]" aria-hidden="true" />
                    {c.name}
                  </h3>
                  <p className="mt-1.5 text-[#3E4A48]">{c.examples}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-[#56625F]">Category photos are stock images of the item type.</p>
        </Section>

        {/* Safety */}
        <section id="safety" className="scroll-mt-20 bg-[#0A4743] text-[#FBF9F5]">
          <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
            <div data-reveal>
              <h2 className="font-display text-3xl font-extrabold tracking-[-0.03em] sm:text-[2.75rem] sm:leading-[1.08]">
                Built for trading with people you might sit next to.
              </h2>
              <p className="mt-5 text-lg text-[#D5E6E2]">
                CampusBid keeps the marketplace small on purpose: verified students, real meetups, and no payments in the
                middle.
              </p>
            </div>
            <ul className="grid gap-px overflow-hidden rounded-2xl bg-white/15 sm:grid-cols-2">
              {SAFETY.map((s, i) => (
                <li key={s.title} data-reveal style={{ transitionDelay: `${i * 70}ms` }} className="bg-[#0A4743] p-6 sm:p-7">
                  <span className="grid size-10 place-items-center rounded-lg bg-white/10 text-[#FBF9F5]">
                    <s.icon className="size-5" aria-hidden="true" />
                  </span>
                  <h3 className="font-display mt-5 text-lg font-bold">{s.title}</h3>
                  <p className="mt-2 leading-relaxed text-[#D5E6E2]">{s.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Bidding */}
        <Section id="bidding" className="py-20 sm:py-28">
          <div className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:gap-20">
            <div data-reveal>
              <h2 className="font-display text-3xl font-extrabold tracking-[-0.03em] sm:text-[2.75rem] sm:leading-[1.08]">
                Let your classmates bid.
              </h2>
              <p className="mt-5 text-lg leading-relaxed text-[#3E4A48]">
                A calculator everyone needs before the midterm goes to whoever wants it most. Each bid is checked by the
                database, so two students bidding at the same second never both win.
              </p>
            </div>
            <ul data-reveal className="grid content-start gap-3">
              {BIDDING.map(([title, body]) => (
                <li key={title} className="rounded-xl border border-[#E4DED2] bg-white p-4">
                  <p className="font-display font-bold">{title}</p>
                  <p className="mt-1 text-[#56625F]">{body}</p>
                </li>
              ))}
            </ul>
          </div>
        </Section>

        {/* Final CTA */}
        <section className="px-5 pb-20 sm:px-8 sm:pb-28">
          <div data-reveal className="lp-cta relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-[#0F625D] px-6 py-14 text-center text-white sm:px-12 sm:py-20">
            <LogoMark size={56} className="mx-auto rounded-2xl bg-[#F4EFE6] p-1.5" />
            <h2 className="font-display mx-auto mt-6 max-w-2xl text-3xl font-extrabold tracking-[-0.03em] text-balance sm:text-5xl">
              Have a calculator you no longer use?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-lg text-[#D5E6E2]">
              Register with your student details. Once an admin approves you, you can browse, list and request.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link to="/register" className="lp-btn-light lp-btn-lg">
                Create your account <ArrowRightIcon className="size-4" aria-hidden="true" />
              </Link>
              <Link to="/sign-in" className="lp-btn-onteal lp-btn-lg">
                I already have one
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E4DED2]">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 text-sm text-[#56625F] sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p className="flex items-center text-[#0F625D]">
            <LogoLockup size={24} />
            <span className="ml-1.5 rounded border border-current px-1 py-px align-middle text-[0.65rem] font-semibold tracking-wide opacity-70">BETA</span>
          </p>
        </div>
      </footer>
    </div>
  )
}
