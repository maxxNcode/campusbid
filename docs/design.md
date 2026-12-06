# CampusBid design notes

CampusBid is a place where students hand over money to people they have not met yet. The design aims to be trustworthy, calm and practical. It uses quiet colours and plain words, and each trading rule sits next to the action it affects. The layout follows the shape of a second-hand marketplace such as Vinted: a search bar in the header, a row of text links under it, a grid of photo-first cards, and an item page with the photo on the left and price, details and the request form on the right. It is a student project, so it uses none of the university's logo or colours and claims no endorsement.

## Library, and why

On 2026-12-07 the team moved the screens from Bootstrap 5.3 to [shadcn/ui](https://ui.shadcn.com/) (new-york style). shadcn/ui is built on [Radix UI](https://www.radix-ui.com/) primitives and styled with [Tailwind CSS](https://tailwindcss.com/) v4.

- **Accessible parts out of the box.** Radix gives the dialogs, dropdown menu, mobile menu sheet, tabs and checkbox correct focus trapping, keyboard support and ARIA roles. We no longer hand-roll them.
- **The code lives in the repo.** shadcn/ui copies each component into `src/components/ui/`, so the team can read and change it. It is not a black-box dependency, and we only keep the components we use.
- **One set of tokens.** Colours, radius and type are CSS variables in `src/index.css`. Tailwind utilities read them, so a token change reaches every screen.
- **Smaller CSS.** Tailwind ships only the classes the screens use. Bootstrap and the old hand-written theme (`legacy.css`) are gone.

| Package | Version | Used for |
| --- | --- | --- |
| tailwindcss + @tailwindcss/vite | 4.3.5 | Utility classes, built by the Vite plugin (no PostCSS config) |
| radix-ui | 1.8.2 | Primitives behind the shadcn/ui components |
| class-variance-authority, clsx, tailwind-merge | | Component variants and the `cn()` helper in `src/lib/utils.ts` |
| tw-animate-css | 1.4.0 | Open and close animations of the dialog, menu and sheet |
| lucide-react | 1.88.0 | Icons (always next to a word, or with an `aria-label`) |
| @fontsource-variable/geist | 5.3.1 | The Geist font, bundled with the app so nothing loads from a CDN |

shadcn/ui components in use: alert, alert-dialog, avatar, badge, breadcrumb, button, card, checkbox, dropdown-menu, input, label, separator, sheet, tabs, textarea. App-level pieces (page header, status badges, messages, empty states, the wordmark) are in `src/components/ui.tsx`.

## Tokens

Defined in `src/index.css` as CSS variables in OKLCH and exposed to Tailwind through `@theme inline`.

| Token | Value | Used for |
| --- | --- | --- |
| `--background`, `--card` | `oklch(1 0 0)` (white) | Page, cards, dialogs |
| `--foreground` | `oklch(0.145 0 0)` | Body text |
| `--muted` | `oklch(0.97 0 0)` | Search field, footer, hover fills |
| `--muted-foreground` | `oklch(0.48 0 0)` | Hints and meta lines (about 6:1 on white) |
| `--primary`, `--ring` | `oklch(0.48 0.085 200)` (teal) | Main buttons, links, the active tab, focus ring |
| `--primary-foreground` | `oklch(0.985 0 0)` | Text on teal buttons |
| `--destructive` | `oklch(0.55 0.22 27)` | Withdraw, decline, reject and cancel, field errors |
| `--border` / `--input` | `oklch(0.922 0 0)` / `oklch(0.85 0 0)` | Card lines / input borders |
| `--radius` | `0.5rem` | Inputs and buttons; cards use `--radius-xl` (0.75rem) |
| Demo banner | amber with dark text | Only in offline demo mode, so it can't be mistaken for the real app |

The teal is muted and slightly grey. It is not a school colour. Red is kept for actions that end something.

### Status badges

Every status is a word in an outlined badge: "Available", "Reserved", "Sold", "Pending" and so on. A small dot in front repeats the status in colour (emerald for Available and Completed, amber for Reserved and Pending, teal for Accepted, slate for Sold, stone for Withdrawn and Cancelled, red for Declined). The word is always there, so the badge reads the same in greyscale.

## Type

- Geist Variable, falling back to `ui-sans-serif, system-ui`. It is bundled with the app.
- Body text is 14–16px. Hints and meta lines are `text-sm` in `--muted-foreground`.
- Headings are semibold and in sentence case, with no all-caps labels. Page titles are `text-2xl`, card titles `text-lg`.
- Prices are always `₱1,200.00`, with two decimals and tabular figures. Dates and times are always Manila time, for example "Dec 8, 2026, 10:00 AM". Forms say "(Manila time)" wherever a time is entered.

## Layout

- Content sits in a `max-w-7xl` (1280px) column with 16px side padding on phones and 24px from 640px.
- Browse is a 2-column card grid on phones, 3 from 640px, 4 from 1024px and 5 from 1280px. From 1024px the item and request pages put the photo or main content on the left and a price and action column on the right. On phones it all stacks.
- Every screen is checked at 360 and 1440px with no sideways scroll.

## Components

- **Header.** Wordmark, a full-width search field, "Sell an item", and an account menu with the member's initials (a Radix dropdown). Under it a row of text links (Browse, My Listings, My Requests, Requests Received, and Admin approvals for admins) marks the current page with an underline and `aria-current`. Below 768px the links and account items move into a "Menu" button that opens a side sheet, and the search field drops to its own row.
- **Page header** (`PageHeader`). Title, one or two sentences on what the page is for, and an optional main action.
- **Listing card.** The seller's initials and name, a square photo, the price, condition and program, then the title. Each card is an `article` with a link to the item.
- **Forms.** Grouped in cards with a title and one line on what belongs there (Photo, The item, Price and condition). Every input has a visible label and hint text where it helps. Errors are tied to the field with `aria-describedby`. While a form saves, its button is disabled and reads "Saving…".
- **Tabs.** My Listings, My Requests and Requests Received filter by status with Radix tabs that show a count in each tab, for example "Pending (1)".
- **Confirm dialog.** A Radix alert dialog for every action that can't be undone: accept, decline, cancel, mark as handed over, withdraw, approve, reject and reset demo data. It says in plain words what will happen. Escape or "Go back" closes it without acting.
- **Messages.** Success is a bordered notice with a check icon and `role="status"`. Failures are a red notice with `role="alert"` that says what to do next. Loading shows a spinner with a sentence ("Loading your listings…"). Empty states say why the list is empty and offer the next step.
- **Request page.** A breadcrumb ("Requests Received › Request #90"), the status badges, a teal meetup card (place, Manila time, the pay-in-person rule), the details, the item photo, and the "What has happened" timeline. Done steps get a filled check. The next step is drawn hollow and read to screen readers as "not yet".
- **My account.** Read-only name, email, program, year and approval date. Admins approve those details, so a member who needs a change speaks to an admin.
- **Demo photos.** The seed listings use licensed stock photos of each item type (credits in `docs/photo-credits.md`). Every place one shows carries the caption "Demo listing. Stock photo, not the seller's item." Photos that sellers upload carry no caption.
- **Footer.** Says that this is a student project, not an official university service, and that payment happens in person.

## Accessibility

- Contrast meets WCAG AA for all text and controls.
- Focus is a visible 3px teal ring on every interactive element (`focus-visible:ring-[3px]`).
- Status is always written in words. Colour is never the only signal.
- Buttons that repeat across a list carry the item or person's name for screen readers, for example "Approve Miguel Tan".
- The search form is a `role="search"` landmark. Browser Back and Forward restore its values from the URL.

## What is deliberately left out

- Charts, made-up statistics, ratings, reviews, "people viewing" counters, testimonials and "coming soon" buttons. They would show data the app does not have.
- Gradients, glows and decorative animation. The only motion is the open and close of dialogs and menus. A calm page makes the safety rules easier to read.
