# Experience, legal and marketing review (6 December 2026)

This report closes the build round that followed the two audits of 4 December. It answers four questions: what the product looks and feels like now (with screenshots), what was built and why, whether the business holds up against the law, the market and the numbers, and how to launch it. Everything described here is on the branch, tested, and verifiable with the commands in `tests/README.md`.

Evidence collected on the final build of this branch:

| Check | Result |
| --- | --- |
| API workflow suite (`npm run test:api`) | 43 / 43 pass |
| Browser journey, passenger and team, EN and FR (`npm run test:journey`) | 0 findings, 34 screenshots |
| Accessibility sweep, axe-core WCAG 2.1 AA, 44 pages and states (`npm run test:a11y`) | 44 / 44 clean (`a11y-results.json`) |
| Typecheck and production build | clean |
| Home page JavaScript chunk | 992 KB (was about 1.1 MB); every other page is its own chunk of 0.3 to 48 KB |

## 1. The product as a passenger sees it

Screens are in this folder. The gallery follows the order a passenger meets them.

| Screen | What to notice |
| --- | --- |
| ![Home, English](01-home-en.png) | Home, English. Free flight check first, honest amounts ($400 to $1,000; $2,400 only for denied boarding), three steps, the promise band. |
| ![Home, French](02-home-fr.png) | Home, French. Same structure, written in French rather than translated word for word. |
| ![Home on a phone](03-home-mobile.png) | Phone width. One column, 16 px gutters, no horizontal scroll, the check form usable with one thumb. |
| ![Home in dark mode](04-home-dark.png) | Dark mode follows the device setting; contrast stays at AA. |
| ![Claim form, triage step](05-claim-triage.png) | Step 2 of the claim: the triage questions that decide the tier and the path. Each answer is a plain radio button with its consequence explained. |
| ![Claim result](06-claim-result.png) | The verdict: amount, strength, and the two ways forward (kit or mandate), with the fee stated once and clearly. |
| ![Mandate signature](07-sign-mandate.png) | The mandate page: what it allows, how to revoke it, signature on a canvas, typed name, one consent box. |
| ![Tracker with timeline](08-tracker-timeline.png) | **New.** The tracker: summary, net share after the fee, a seven-step timeline with "now", what happens next, what we need, and the first name of the person following the file. |
| ![Tracker in French on a phone, dark](09-tracker-fr-mobile-dark.png) | The same tracker in French, phone width, dark mode. |
| ![Account page with timeline](10-account-timeline.png) | **New.** The account page shows the same timeline per claim, folded by default, with the kit, the signed mandate and the PDF one tap away. |
| ![Kit after a signed mandate](11-kit-after-mandate.png) | **New rule.** Opening the kit after signing the mandate gives a courtesy copy; the green note says the mandate stays and nothing is owed unless paid. |
| ![Claim-received email](12-email-claim-received.png) | **New.** Emails are signed by the person on the file and never quote a fee on the kit path. Previewed with `EMAIL_PREVIEW_DIR`, no SMTP needed. |
| ![Terms, French](13-terms-fr.png) | **New.** Terms of service as a public page, French governs, version and date shown, print button. |
| ![Terms, English](14-terms-en.png) | English courtesy translation, flagged as such. |
| ![Mandate summary on a phone, dark](15-mandate-mobile-dark.png) | "The mandate, in short", phone width, dark. The same text the consent modal shows during the claim. |
| ![Pricing](16-pricing.png) | Pricing: free check, kit (amount to be announced), 15% success-only. No add-ons anywhere. |

And as the team sees it:

| Screen | What to notice |
| --- | --- |
| ![Admin claim page](17-admin-claim-handled-by.png) | **New.** "Handled by" in the header: the claim was assigned automatically to the least-loaded team member; the select reassigns it and logs a note. |
| ![Admin dashboard](18-admin-dashboard.png) | The dashboard, now with named icon buttons and labelled selects (the accessibility sweep caught them). |
| ![Login](19-login.png) | Auth pages now have a real page heading; screen readers announce where they are. |

### Overall experience, in one paragraph

A passenger lands on a page that tells them the truth about amounts in their own language, checks their flight for free, and gets a verdict with the rule behind it. If the case is weak they are sent to the kit, not to a mandate. If it is strong they sign a mandate that says plainly what it allows and how to leave. From that moment they can see, at any time and without logging in, where the claim is, what happens next, what we still need, and who is following it. Every email comes from that person and can be answered. Nothing asks for money before money arrives, and the legal texts behind every checkbox are one click away, in full, on a public page. The team side mirrors this: one owner per file, a timeline, one-click letters, and reminders. It is the "named person on your file" promise, implemented rather than just written.

## 2. What was built this round, before and after

Plain language, one line each on how it works.

| Area | Before | After | How |
| --- | --- | --- | --- |
| Legal texts | Written twice (server for generated documents, client for modals), footer "Privacy" and "Terms" linked to the register page, no public page | One source in `shared/legal.ts` (FR governs, EN courtesy), public pages `/privacy`, `/terms`, `/legal/dataRetention`, `/legal/poa`, `/legal/emailMarketing`; modals and generated consent documents read the same text, versioned 2.0 | Shared TypeScript module imported by both client and server |
| Public tracker | Returned the full database row (email, internal triage, notes) to anyone with a claim number | Returns a minimal view: first name, flight, status, amounts, timeline, handler first name | `server/public-claim.ts` builds the view; `shared/timeline.ts` computes steps and the next action from dates and status |
| "What happens next" | Status word only ("submitted") | Seven-step timeline with the current step, the airline's deadline date, what we need, and a sentence per situation (14 situations, EN and FR) | Rules in `shared/timeline.ts`, copy in the i18n files |
| Named person | Nobody owned a claim; emails were signed "The Team" | Each claim is assigned on creation to the admin with the fewest open files; passenger sees the first name on tracker, account page and email signature; team reassigns from the claim page | `assigned_to` column added by a boot-time migration; `/api/admin/team`, `PATCH /api/admin/claims/:id/assign` |
| Kit after a mandate | Requesting the kit after signing quietly switched the claim to self-serve and dropped the mandate | The mandate stays; the kit becomes a courtesy copy with an explicit note; the switch only happens when no mandate is signed | Server rule on the kit route plus `mandateKept` flag to the page |
| Email copy | Quoted the 15% fee to kit passengers; generic signature | Fee shown only on the managed path; kit emails say "all of it is yours"; signed by the handler with "reply to reach me"; text version fixed | `server/services/claim-emails.ts` |
| Email QA | Nothing to look at without an SMTP account | `EMAIL_PREVIEW_DIR` writes each email as .html and .txt | `server/services/email.ts` |
| Anonymous visit | Every public page logged a 401 error in the browser console | "Who am I" answers `null` with 200 | `/api/auth/user` |
| Search engines | One static title and description for the whole site | Per-page title, description, canonical, hreflang fr-CA/en-CA, Open Graph, JSON-LD (organisation, FAQ); `/robots.txt`, `/sitemap.xml`; `?lang=` honoured on arrival | `client/src/components/seo.tsx`, two server routes |
| Performance | One 1.1 MB bundle for every page | Home eager, every other page lazy; admin and legal code never reaches a passenger | React lazy routes with a Suspense fallback |
| Leftovers | Clippy assistant, Windows 98 loader, consent demo in production | Deleted; consent demo only in development | |
| Accessibility | Home and guide clean; the other 40 states never scanned | All 44 clean: headings on auth pages, labelled party-size input, focusable letter box, named icon buttons and selects in admin | |
| Tests | Scripts lived in a scratch folder | `tests/` in the repo with npm scripts; GitHub Actions runs typecheck, build, schema push and the API suite on every push | `.github/workflows/ci.yml` |

## 3. Software audit

**Architecture.** React 18 + Vite client, Express + TypeScript server, Drizzle on PostgreSQL, shared TypeScript for rules (APPR amounts, triage, timeline, legal). The shared folder is the product's asset: the rules that decide money, odds and next steps are plain, versioned functions with tests, not prose in a prompt. Keep it that way.

**Security.** Headers (CSP and HSTS in production), in-memory rate limits on auth, email, claims and lookups, token-protected kit and mandate links, admin roles, public API minimised this round. Remaining: move rate limits to a shared store before running more than one server process; set a `SESSION_SECRET` and real SMTP in production; uploads still on local disk (fine for one server, not for two).

**AI models: where they are, what they do, and whether the design is sound.** Four places use OpenAI, all optional. Without `OPENAI_API_KEY` the app behaves identically except for the extras below.

| Use | Model | What it does for the passenger | Verdict |
| --- | --- | --- | --- |
| Second-opinion pre-screen at claim creation | `gpt-4o` (env `OPENAI_MODEL`) | Reads the claim and returns eligible / not, confidence, reason; stored as advice next to the rules-based verdict, never shown as the verdict | Sound. Rules own eligibility and amounts; the model can only flag. Add a 30-case golden set from the triage tests to measure agreement before trusting it in triage queues. |
| Boarding-pass reading | `gpt-4o` vision (env `OPENAI_VISION_MODEL`) | Fills flight number, date, airports and name from a photo; the browser falls back to on-device OCR (tesseract.js) when the cloud model is not configured | Useful, but the order should flip: on-device first, cloud only when OCR confidence is low and the passenger agrees. A boarding pass is personal data leaving Québec (Law 25, art. 17 assessment). |
| FAQ fallback answer | `gpt-4o` | When the FAQ search finds nothing, answers the question in plain words | Acceptable only if constrained to our guide and FAQ text and framed as "practical help, not legal advice". Log the questions: they are free product research. |
| Fee explanation | none (template) | Explains gross, fee and net in a sentence | Fine. |

Design rules to keep: the model never decides eligibility or money; every automated message is signed by a person who can be reached by replying; model and provider are configuration, not code; costs are cents per claim. Name the processor and the purpose in the privacy policy before enabling the key in production.

**Data model.** One table carries the claim and its lifecycle, with an events log; flight cases are shared across passengers of the same flight (one investigation serves many claims, which is the right unit of work). The `assigned_to` column was added without a migration tool: fine for now, but adopt `drizzle-kit generate` migrations before a second environment exists.

**Quality.** 43 API checks, 44 clean accessibility states, journey scripts and a CI workflow. Missing: unit tests on `shared/triage.ts` and `shared/timeline.ts` as pure functions (fast, no server), and a load check on the claim route.

## 4. Copy audit

The copy now does four things consistently in both languages: it states amounts honestly (the $2,400 figure appears only where denied boarding is discussed), it names the rule behind each verdict, it never hides a fee (15% once, success-only, no add-ons; kit keeps 100%), and it gives a next step in every state. The FR is written as French, not translated (the "safety" explanation and the small-claims notes read naturally). Weak spots left: the admin interface is English only (acceptable for an internal tool, decide once a French-only team member joins); the claim letter to airlines is formal English and should get a French variant for Air Transat and Air Canada's French desk; the tracker labels still carry colons from an older style.

## 5. Business model and unit economics

Everything below is an assumption to validate with the first 50 files. The product logs what is needed to replace each assumption with a measurement.

| Driver | Assumption | Why |
| --- | --- | --- |
| Typical compensable claim | $700 per passenger (6 to 9 hour delay, large carrier) | Most common band in the tests; real mix unknown |
| Passengers per file | 1.6 | Families and couples travel together; the form captures party size |
| Gross per managed file | about $1,120 | 700 × 1.6 |
| Fee per managed file | about $168 at 15% | |
| Win rate at the airline stage, strong tier only | 55% | Airlines settle strong, well-documented claims; WestJet v. Lareau (FCA 2025) put the burden on them |
| Win rate after escalation (small claims mediation) | +20 points | Mediation is mandatory and free under $5,000 since March 2026 |
| Human time per managed file | about 50 minutes (intake review 10, letter 10, follow-up 20, payout 10) | Letters, reminders and timeline are generated |
| Loaded cost of that time | $30 per file at $35 per hour | |
| Variable tech cost per file | under $1 (email, AI, storage) | |
| Fixed monthly cost before salaries | $300 to $600 (hosting, domain, email, accounting, insurance reserve) | |

What follows from it: expected fee per managed file taken on is about $92 at the airline stage (168 × 55%) and about $126 with escalation, against a cost of about $31. One person earning $4,000 a month needs about 35 to 45 managed files a month taken on, or fewer with kit revenue. The kit, priced in the $29 to $49 range (decision pending), covers its own support time and converts the weak and medium cases the mandate path should refuse. Cash timing is the risk: airlines pay in 30 to 90 days, escalations in months; the business should not depend on the fee from any one month.

**CFO flags.** The terms currently say 15% "taxes included". With GST and QST that is 13.05% net; either keep it as a transparent, Québec-style all-inclusive price, or state "plus taxes". Decide before the first invoice. Register for GST/QST on day one if revenue will pass $30,000 in four quarters.

## 6. Viability and competition

The market exists and is badly served: a record 97,000-complaint federal backlog and a wait of more than two years make the Agency route useless for a $700 claim, Québec small claims take a year or more to a hearing but now start with free mediation, and the global agencies either do not process APPR at all or charge 29% to 35% with add-ons and late payouts. Full sources are in `../optimization-2026-12-04/research-passengers-competitors.md` and `research-appr-law.md`.

| Player | Fee | APPR | French | What passengers complain about |
| --- | --- | --- | --- | --- |
| AirHelp | 35% (50% if legal) | Does not process APPR claims | FR site | Fee shock, declines APPR after intake |
| Click2Refund (Toronto) | 29% plus 15% "legal" reported | Yes | Unverified | Payout delays, surprise add-ons |
| FlyClaim.ca | 15% capped at $150 | Yes | Unverified | Placeholder values on the site |
| Myflightrefund.ca | 35% including tax | Yes | Unverified | |
| Skycop, Compensair | 30% to 44% | Marketing pages | Partial | Inflated "$2,400" claims, payout complaints |
| **This product** | 15% success-only, or a kit at a flat price (keep 100%) | Built for it | French first | Named person, timeline, no add-ons |

Position: APPR-native, French-first, small-claims-ready, with a named person and a visible timeline. The 15% matches the cheapest competitor and is defensible because the cost per file is low and the promise is service, not price. The real moat is operational: the flight-case investigation shared across passengers, the honest triage that refuses weak mandates, and the reviews that follow.

## 7. Doing things that don't scale (first 90 days)

1. The founder answers every email personally, in the passenger's language, within one business day; the product's "reply to reach me" line makes this a promise.
2. Call the first 50 passengers after the verdict. Ask what they expected, what scared them, and whether the amount matched their hopes. Write the answers into the FAQ.
3. Hand-check every flight: airline status pages, FlightAware history, NAV Canada and weather on the day. Write one paragraph per flight in the flight case so every passenger on that flight benefits.
4. Send every airline letter by hand the first month, read every airline answer, and keep a file of refusal wordings with the rule that beats each one.
5. Prepare every small-claims mediation personally by video the week before. The passenger speaks; we prepare.
6. On storm days at YUL or YQB, be online: publish a short post the same day explaining what is compensable and what is not, and answer questions in public.
7. Ask for a review on the day the money lands, by the person who followed the file.

## 8. Automating smartly, humanly

A ladder, climbed one step at a time and only when the previous step is measured:

| Level | What runs by itself | Who stays in the loop | Status |
| --- | --- | --- | --- |
| 0 | Nothing | Everyone | Past |
| 1 | Templates, timeline, deadlines, reminders, auto-assignment | A person sends, signs and decides | **Live** |
| 2 | Flags: AI second opinion, boarding-pass reading, deadline nudges by cron | A person reviews the flagged files daily | Live when credentials are set |
| 3 | Letter drafted and queued for strong-tier files; one click to send; payout confirmation drafted | A person approves each send | Next quarter |
| 4 | Strong-tier files flow end to end; a 10% sample is reviewed weekly | A person owns exceptions and the sample | Only after 200 files and a stable win rate |

Rules at every level: the model never decides eligibility or money; every message carries a person's name and can be answered; a passenger can always ask for a human and get one; anything automated is logged on the claim timeline so the team can see what the machine did.

## 9. Legal compliance checklist

The texts in `shared/legal.ts` were written to fit these rules. They have not been reviewed by a lawyer; this table is the brief for that review, ordered by risk.

| Topic | Rule | Where the product stands | To do |
| --- | --- | --- | --- |
| Practice of law (Act respecting the Barreau, s. 128) | Preparing proceedings for others for a fee, and legal opinions, are reserved to lawyers | The kit gives templates and guidance the passenger fills and files; copy says "practical help, not legal advice"; no representation promised | **First question for the lawyer:** confirm the kit and the mediation coaching stay on the right side; adjust wording of the small-claims file if needed |
| Small claims representation (art. 542 CPC) | A company cannot represent a person; a natural person may help for free | Copy promises preparation, not representation | Keep it that way in all channels |
| Collection of debts for others (Loi sur le recouvrement de certaines créances) | Collecting sums owed to others for a fee can require an OPC permit | Terms contemplate money passing through a separate account | **Recommended structure:** the airline pays the passenger directly; we invoice our fee afterwards (the invoice flow exists). Confirm with the lawyer, then simplify the terms |
| Mandate (Civil Code, arts. 2130 ff.; IT framework act) | Mandate valid, revocable; electronic signature acceptable with a reliable link to the signer | Canvas signature, typed name, consent log, dated PDF | Store IP and user agent with the signature event; keep the signed PDF seven years |
| Distance contracts (Consumer Protection Act, arts. 54.1 ff.) | Disclosure before the contract, written copy, cancellation rights | Pricing page, terms, 14-day kit refund, confirmation emails | Send the contract summary in the kit-purchase email once Stripe is live |
| Price display (CPA art. 224 c) | Advertised price must be all-inclusive except taxes | 15% success-only, no add-ons | Decide tax-inclusive vs plus-taxes (section 5) |
| Law 25 (Québec privacy) | Privacy officer published, policy, consent, incident register, assessment for transfers outside Québec, retention schedule, rights | Policy and retention page live; officer named as management at the support address; consent records stored | Name the person; create the incident register; do the art. 17 assessment for the hosting provider and for OpenAI before enabling the key |
| PIPEDA | Applies to passengers outside Québec | Same policy covers it | None beyond Law 25 |
| Charter of the French language (Bill 96) | French version of site, contracts and documents; French prevails unless expressly agreed | French first, FR governs, EN flagged as courtesy | Keep new pages French first |
| CASL | Express consent for marketing email, identification, unsubscribe, records | Separate marketing checkbox, unsubscribe link, three-year record promise | Keep transactional and marketing emails separate |
| GST/QST | Register past the small-supplier threshold; fees taxable | Not registered (business not yet registered) | Register the business (NEQ), then taxes |
| Insurance | Errors and omissions | None | Quote once registered |

## 10. Marketing: foundations and launch plan

**Built this round.** Per-page titles and descriptions in both languages, canonical and hreflang tags so Google indexes the French and English pages as a pair, Open Graph tags for links shared in Facebook groups and Messenger, FAQ structured data (eligible for rich results), a sitemap and a robots file that keeps private pages out of the index. The home description now states the real amounts, which is the search snippet people will read.

**Launch plan, French first, 90 days.**

| Week | Action | Channel | Measure |
| --- | --- | --- | --- |
| 1 | Google Business Profile for Montréal, with the French description and the free check as the call to action | Google Maps and local search | Profile views, clicks |
| 1 to 2 | Five airline pages in French (Air Canada, Air Transat, WestJet, Porter, Flair): what each owes, how each answers, how to send the letter | Site, search | Rankings for "indemnisation vol retardé Air Canada" and similar |
| 2 | Storm-day playbook: a template post and a page explaining weather vs crew vs maintenance, published within hours of a mass-cancellation day at YUL | Facebook, Reddit r/montreal and r/Quebec, X | Free checks on storm days |
| 2 to 6 | Helpful, non-promotional participation in the Air Passenger Rights Canada group and Québec travel groups (group rules forbid promotion; answer questions, link the free guide only when asked) | Facebook | Referral visits, not posts |
| 3 to 8 | Press: Protégez-Vous, La Presse consumer desk, Radio-Canada's La facture, with the "97,000 backlog, two years, here is the Québec small-claims route" angle and real anonymised files | Earned media | Mentions, backlinks |
| 4 to 12 | Partnerships with a referral code: two or three travel agencies, a union's member benefits desk, a CÉGEP or university student association before the winter break travel peak | Direct | Claims per code |
| Ongoing | Retention and referral: the status emails are the product; each carries one line, "a friend's flight was delayed? send them the free check" | Email | Referred checks |
| Ongoing | Reviews: ask on payout day, by the handler, with a direct link | Google | Count and rating |

Budget: close to zero in money, heavy in founder time, which is the point in the first 90 days. Paid search for the French airline terms can start once the win rate is measured, because the cost per claim then has a known value.

## 11. Metrics that matter

| Funnel | Operations | Trust |
| --- | --- | --- |
| Visits to free checks, checks to claims, claims to signed mandates, claims to kits | Letter sent within two business days (%), airline answers within 30 days (%), win rate at airline stage, escalation rate, days to payout | Email reply time, review count and rating, complaints to the support address, refund requests on the kit |

The claim events table already records most of the operational dates; a weekly query is enough until a dashboard is worth building.

## 12. Roadmap

| Horizon | Items |
| --- | --- |
| Now (before the first real passenger) | Register the business, set prices, decide the fee tax wording and the money flow, lawyer review of `shared/legal.ts`, SMTP, Stripe, domain, hosting with a managed Postgres, real `SESSION_SECRET`, privacy officer named |
| 30 days | French airline letter variant, unit tests on triage and timeline, signature metadata (IP, user agent), kit purchase email with contract summary, Google Business Profile, five airline pages |
| 60 days | Level 3 automation for strong-tier letters with approval, flight data provider, document storage off local disk, reviews flow on payout |
| 90 days | Measure the win rate; decide on paid search; escalation product (small-claims file plus mediation prep) priced from measured time |

## 12b. Pricing decision taken after this report: the $29 kit and "you never pay twice"

Decided by the owner on 6 December and built the same day.

| Rule | Before | After |
| --- | --- | --- |
| Kit price | Unset, site said "to be announced", kit free | $29 CAD by default (`KIT_PRICE_CENTS` overrides it, `0` makes it free) |
| Kit bought, then mandate signed | Kit price plus the full 15% | The $29 counts in full against the 15%; on a $700 claim the fee due is $76, not $105 |
| Kit price higher than the fee | n/a | Nothing more is owed; the difference is not refunded |
| Card payment not configured yet | Kit locked with a "write to us" message | Kit delivered free with a note that says so; nothing is credited later because nothing was paid |

Where it shows: the pricing page, the choice step after the verdict, the kit page, the tracker ("after our fee of $76; your $29 kit is counted against it"), the approved and paid emails, the admin claim page ("Fee due $76, after $29 kit credit"), the Stripe invoice amount, and section 4 of the terms (legal version 2.1). The rule itself is one shared function with unit tests (`npm run test:unit`); the amount the passenger actually paid is stored on the claim when Stripe confirms the payment.

![Pricing page with the credit line](20-pricing-kit-credit.png)
![Tracker showing the kit credit](21-tracker-kit-credit.png)
![Kit delivered free while card payment is not configured](22-kit-on-us.png)

## 13. Decisions for the owner

1. The escalation step's percentage (the kit is now $29; see section 12b).
2. Fee wording: 15% taxes included (current) or plus taxes; the kit is currently "plus taxes".
3. Money flow: airline pays the passenger directly and we invoice (recommended), or funds through our account (permit and trust questions).
4. Business registration (NEQ), then GST/QST, insurance, and the named privacy officer.
5. Lawyer review of the legal texts with the checklist in section 9, starting with the practice-of-law question on the kit.
6. Credentials to configure: SMTP, Stripe, flight data, and whether to enable OpenAI (after the Law 25 assessment).
7. Merge to the main branch when ready; nothing here is merged without your word.

## 14. Task list status

| # | Task | Status |
| --- | --- | --- |
| B1 | Public bilingual legal pages, footer and consent links | Done |
| B2 | Passenger-safe status API and timeline tracker | Done |
| B3 | Kit-after-mandate rule, leftovers removed, dev-only consent demo | Done |
| B4 | Route-level code splitting and bundle check | Done |
| B5 | Tests in repo and CI workflow | Done in repo; CI result checked after the push |
| B6 | Email copy audit and accessibility sweep | Done |
| B7 | Named person on the file | Done |
| B8 | This report, README, commit and push | Done with this commit |
| B9 | Legal compliance audit | Done (section 9) |
| B10 | SEO foundations and launch marketing plan | Done (section 10) |
| B11 | Kit at $29 with full credit against the 15% fee | Done (section 12b) |
