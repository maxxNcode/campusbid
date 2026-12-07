import { useEffect, useRef, type ReactNode } from 'react'
import { Link } from 'react-router'
import {
  ArrowRightIcon,
  BadgeCheckIcon,
  CalculatorIcon,
  CpuIcon,
  EyeIcon,
  HandCoinsIcon,
  LockKeyholeIcon,
  MapPinIcon,
  PencilRulerIcon,
  SearchIcon,
  ShieldCheckIcon,
  BookOpenIcon,
  PackageIcon,
} from 'lucide-react'
import { LogoLockup, LogoMark } from '../components/Logo'
import './landing.css'

// Public front page for signed-out visitors. Every fact here matches how the
// app works today; the hero listings are the demo listings (stock photos,
// captioned as such). No stats, users, ratings or partner logos.

const HERO_LISTINGS = [
  { photo: 'casio-fx-570ms', title: 'Casio fx-570MS calculator', price: 380, condition: 'Fair', category: 'Calculators' },
  { photo: 'technical-drawing-15th', title: 'Technical Drawing with Engineering Graphics, 15th ed.', price: 900, condition: 'Fair', category: 'Reference books' },
  { photo: 'arduino-uno-kit', title: 'Arduino Uno starter kit', price: 1200, condition: 'Like new', category: 'Project kits' },
  { photo: 't-square-24in', title: 'T-square, 24 inch', price: 180, condition: 'Good', category: 'Drafting tools' },
]

const CATEGORIES = [
  { name: 'Calculators', icon: CalculatorIcon, photo: 'casio-fx-991es-plus', examples: 'Scientific calculators such as the Casio fx-570MS and fx-991ES Plus.' },
  { name: 'Reference books', icon: BookOpenIcon, photo: 'strength-of-materials', examples: 'Strength of Materials, Technical Drawing, Data Structures in Java.' },
  { name: 'Drafting tools', icon: PencilRulerIcon, photo: 'triangular-scale', examples: 'T-squares, triangular scales, triangles and dividers.' },
  { name: 'Project kits', icon: CpuIcon, photo: 'breadboard-multimeter', examples: 'Arduino kits, breadboards, multimeters.' },
  { name: 'Other supplies', icon: PackageIcon, photo: 'mechanical-pencil-set', examples: 'Mechanical pencils and anything else a course asks for.' },
]

const STEPS = [
  {
    title: 'List it',
    body: 'Add a photo, a fixed price in pesos, the condition and any defects. Your listing goes live for approved students.',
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
    icon: BadgeCheckIcon,
    title: 'Approved students only',
    body: 'A CampusBid admin reviews every new account before it can browse, list or send a request.',
  },
  {
    icon: LockKeyholeIcon,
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

const TEAM = ['Mark Froilan Lendio', 'John Nicholas De La Calzada', 'Rene James Aleonar', 'Lance Busico']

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
            <SearchIcon className="size-4" aria-hidden="true" />
            <span className="truncate">Search calculators, books, tools</span>
          </div>
        </div>
        <div className="flex gap-2 overflow-hidden px-4 pt-4 text-xs font-medium whitespace-nowrap">
          <span className="rounded-full bg-[#0F625D] px-3 py-1.5 text-white">All</span>
          {['Calculators', 'Reference books', 'Drafting tools', 'Project kits'].map((c) => (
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
      <div
        className="lp-float absolute -bottom-6 -left-3 hidden w-64 rounded-xl border border-[#E4DED2] bg-white p-4 sm:block lg:-left-10"
        aria-hidden="true"
      >
        <p className="flex items-center gap-2 text-xs font-medium text-[#56625F]">
          <span className="size-2 rounded-full bg-amber-500" /> Request pending
        </p>
        <p className="mt-1.5 text-sm font-semibold text-[#10201F]">Casio fx-570MS calculator</p>
        <p className="mt-1 flex items-center gap-1.5 text-xs text-[#56625F]">
          <MapPinIcon className="size-3.5" /> Meetup place and time set by the buyer
        </p>
      </div>
      <figcaption className="mt-4 text-xs text-[#56625F] sm:mt-10 sm:pl-64 sm:text-right lg:pl-56">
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
            <a href="#team" className="hover:text-[#10201F]">Team</a>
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
              <p className="inline-flex items-center gap-2 rounded-full border border-[#E4DED2] bg-white px-3 py-1 text-sm text-[#56625F]">
                <ShieldCheckIcon className="size-4 text-[#0F625D]" aria-hidden="true" />
                For UC Main engineering and IT students
              </p>
              <h1 className="font-display mt-6 text-[2.6rem] leading-[1.02] font-extrabold tracking-[-0.035em] text-balance sm:text-6xl lg:text-[4.25rem]">
                Campus gear, passed on to the next student.
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-[#3E4A48]">
                CampusBid is a closed marketplace for the calculators, reference books and drafting tools your courses ask
                for. List what you no longer need, take a request from another approved student, and hand it over on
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
              Fixed prices, one request per buyer, and a listing that locks as soon as a seller accepts. Nobody gets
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
              <p className="mt-4 text-lg text-[#3E4A48]">Five categories, built around what engineering and IT courses actually require.</p>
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
              <div className="mt-8 rounded-xl border border-white/15 bg-white/5 p-4 text-sm text-[#D5E6E2]">
                CampusBid is a student project by Ctrl+Alt Build. It is not an official University of Cebu service.
              </div>
            </div>
            <ul className="grid gap-px overflow-hidden rounded-2xl bg-white/15 sm:grid-cols-2">
              {SAFETY.map((s, i) => (
                <li key={s.title} data-reveal style={{ transitionDelay: `${i * 70}ms` }} className="bg-[#0A4743] p-6 sm:p-7">
                  <span className="grid size-10 place-items-center rounded-lg bg-[#F07A26] text-[#10201F]">
                    <s.icon className="size-5" aria-hidden="true" />
                  </span>
                  <h3 className="font-display mt-5 text-lg font-bold">{s.title}</h3>
                  <p className="mt-2 leading-relaxed text-[#D5E6E2]">{s.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Team */}
        <Section id="team" className="py-20 sm:py-28">
          <div className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:gap-20">
            <div data-reveal>
              <h2 className="font-display text-3xl font-extrabold tracking-[-0.03em] sm:text-[2.75rem] sm:leading-[1.08]">
                Made by students, for students.
              </h2>
              <p className="mt-5 text-lg leading-relaxed text-[#3E4A48]">
                Ctrl+Alt Build is a BSIT 4C team at UC Main. We built CampusBid for our Lean Startup Methodology course
                (IT-FRELEAN). It runs on React and Supabase, with access rules enforced in the database itself, not just in the screens.
              </p>
            </div>
            <ul data-reveal className="grid content-start gap-3 sm:grid-cols-2">
              {TEAM.map((name) => (
                <li key={name} className="flex items-center gap-3 rounded-xl border border-[#E4DED2] bg-white p-4">
                  <span className="font-display grid size-10 shrink-0 place-items-center rounded-full bg-[#E3EFEC] text-sm font-bold text-[#0A4743]">
                    {name
                      .split(' ')
                      .filter((w) => /^[A-Z]/.test(w))
                      .map((w) => w[0])
                      .filter((_, idx, arr) => idx === 0 || idx === arr.length - 1)
                      .join('')}
                  </span>
                  <span className="font-medium">{name}</span>
                </li>
              ))}
              <li className="text-sm text-[#56625F] sm:col-span-2">Faculty mentor: Christian Barral</li>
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
          <LogoLockup size={24} />
          <p>CampusBid by Ctrl+Alt Build. A student project, not an official university service.</p>
        </div>
      </footer>
    </div>
  )
}
