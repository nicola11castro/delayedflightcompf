# Visual and copy redesign — 4 December 2026

Goal: a clean, human, trustworthy experience, in the spirit of calm consumer-finance and health brands, replacing the Windows 98 novelty theme.

## What changed

**Design system** (`client/src/index.css`, `tailwind.config.ts`)
- Warm off-white paper background, ink text, a deep calm blue for actions, a reassuring green for "good news", amber only as a highlight.
- Inter for text, Fraunces (a soft serif) for headlines. Base size 16px, generous line height.
- Rounded cards with a faint shadow, pill buttons, proper inputs with a visible focus ring, calm dark mode.
- Tailwind colour tokens were never wired correctly (missing `hsl()`), so utility classes like `text-primary` silently did nothing. Fixed; every page benefits.
- Old `win98-*` classes renamed to neutral names (`card-soft`, `surface`, `btn-soft`, `input-soft`, `table-clean`, `topbar`) so the admin pages inherit the new look without a rewrite.

**Home page**
- Hero leads with a human sentence instead of a fee: "Your flight was late. The law may owe you money. We help you get it, kindly."
- Eyebrow states Québec, French and English, APPR. Two calls to action: free flight check, start a claim. Three reassurances under them.
- New "Three steps, no jargon" section and three facts (up to $2,400, $0 upfront, Montréal team).
- Section order: start a claim, estimate, track, questions. The retro mascot popup is gone.

**Copy (EN and FR)**
- Navigation: "Start a claim", "Track my claim", "What am I owed?", "Pricing", "Questions".
- FAQ rewritten around real worries: cost, why a mandate, "the airline said weather", how long.
- Footer promise: a straight answer even when it is no; nothing to pay unless you are paid; documents stay private; a named person on your file.
- Page title and meta description now bilingual and Québec-first.

## Screens
`v01-home-en`, `v02-home-fr`, `v03-home-dark`, `v04-home-mobile`, `v06-pricing`, `09-claim-result`, `11-sign-page`, `15-my-claims`, `17-kit-countdown`, `46-admin-claim-after-actions`.
