# Workflow tests, audits and product optimization (4 December 2026)

Third pass on the app, after the full-experience audit and the redesign. This round asked three questions: does every workflow actually work end to end, is the app safe and accessible enough to put real passengers on, and what do passengers need that the product does not yet give them. The answers came from automated tests, security and accessibility scans, and two research briefs on the law and the market.

## What was done, in one table

| Area | Before | After |
|---|---|---|
| Claim deadline | A flight from two years ago produced a "strong case" and a mandate offer. | The one-year APPR deadline (s. 19(3)) is a hard gate: the case is ineligible, the amount is $0 and the passenger is told why. From 9 months on, a "deadline soon" warning is added. |
| Mandate on weak cases | A medium case with an excluded reason (weather, safety, ATC) was routed to the managed path. | It is routed to the self-serve kit. We only take a success-fee mandate on cases we expect to win; the passenger still gets the letter and the small-claims file. |
| Headline amounts | "Up to $2,400 per passenger" (the denied-boarding maximum) in the hero and the trust band. | "$400 to $1,000 per passenger, up to $2,400 if denied boarding", plus "you have one year to claim". Honest numbers were the first trust driver found in the research. |
| FAQ | 4 questions; "safety" explained in one line; the federal queue described as "slow". | 6 questions. The "safety" answer now says what the law and the Federal Court of Appeal (2025) actually say: crew shortages, aircraft swaps and knock-on delays are planning decisions and the airline carries the burden. New answers: "What if the airline never pays?" and "Is there a deadline?". The federal queue is quantified (about 100,000 complaints, more than two years). |
| Small claims copy | "A hearing within months". | Reflects the 2026 rules: mandatory free mediation first for claims under $5,000, which settles most cases; we prepare the file, the passenger attends. |
| Security headers | Only `X-Powered-By: Express`. | `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`; in production also `Strict-Transport-Security` and a Content-Security-Policy. Server header removed. |
| Rate limiting | None: unlimited login attempts and password-reset emails. | Login and password reset: 10 per 15 minutes per address. Register, forgot-password and verification emails: 5 per hour. Claims: 10 per hour. Flight lookups, boarding-pass reading, chatbot: 30 per 10 minutes. Returns `429` with `Retry-After`. |
| Accessibility | Home: 11 WCAG violations (unnamed select buttons, unlabeled date field, unnamed progress bar, two icon-only buttons). Guide: 2 contrast failures. | 0 violations on both pages (axe-core, WCAG 2.1 AA). |
| Registration errors | A duplicate email only produced a toast that fades. | The message is also shown under the email field and focus returns to it. |

## Research summaries

Both briefs are in this folder. The headlines that changed the product:

- [`research-appr-law.md`](research-appr-law.md): the 2019 regulation (amended 2022) still governs every claim. The 2023 "burden on the airline" amendments are not in force and the December 2024 draft regulation was never adopted. Amounts are unchanged. Bill C-31 (May 2026) would move complaints away from the agency to airline-paid adjudicators; it is not law. Federal Court of Appeal, *WestJet v. Lareau* (August 2025): a crew shortage is within the carrier's control and the airline must prove it took reasonable measures. Québec small claims: $15,000 limit, $121 filing fee under $5,000, mandatory free mediation since March 2026.
- [`research-passengers-competitors.md`](research-passengers-competitors.md): the dominant grievance is the "safety" denial; the federal queue is about 100,000 complaints; the top complaints about claim agencies are fee shock, surprise add-ons, late payout and silence. AirHelp does not process Canadian APPR claims at all. No competitor offers a self-serve kit or small-claims preparation in French. Québec law (art. 542 CPC) forbids a company from representing a person in small claims, so our offer must stay "we prepare, you attend", which it does.

Everything in the briefs came from search excerpts because the primary government sites were blocked from this environment. The amounts and dates match the regulation as it stood when the app was built; still, read the Justice Laws page for SOR/2019-150 once before publishing any legal statement.

## Tests

### API workflows: 43 checks, 43 passed

Script: [`workflows.test.mjs`](workflows.test.mjs), results: [`workflows-results.json`](workflows-results.json). Run against a local server with `RATE_LIMIT_OFF=1`.

Covered: French managed claim ($700, strong, managed, signed kit and POA links, no internal codes in the passenger message); denied boarding involuntary ($1,800) and volunteered (gate); weather with written reason (medium, kit); refund chosen on a 9h+ cancellation (flat $400); flight 400 days ago (gate) and 300 days ago (deadline warning, still $700); Porter 3-6h ($125); party of three ($2,100) with voucher accepted; validation; public status, unknown ID, email lookup requires sign-in; kit status with and without token; choose kit; progress "sent" and "refused"; kit PDF and small-claims PDF; register, forgot-password, reset with the logged link, single-use token, login with new password, old password refused; admin promotion, status changes under-review, approved, paid, public status reflects paid, admin detail with events, reminders run, admin list, stats; calculator.

### Browser journey: passenger and team, zero findings

The full Playwright journey from the audit (flight check, prefilled claim, four steps, result panel, kit, mandate signing, tracking, account, French pages, admin dashboard and claim actions) passes with no findings on the new build.

### Security probes

| Probe | Result |
|---|---|
| Response headers | nosniff, DENY, referrer, permissions and COOP present; `X-Powered-By` gone; CSP and HSTS in production (verified on the built bundle, pages render and fonts load with no console errors) |
| 12 wrong passwords | 10 × 401, then 429 |
| 7 forgot-password requests | 5 × 200, then 429 |
| 3 MB JSON body | 413 |
| Upload path traversal | 401 |
| Kit without token | 403 |
| Unknown claim ID | 404 |

### Accessibility (axe-core 4.10, WCAG 2.1 AA)

Home page: 0 violations (was 11). APPR guide: 0 (was 2). Pricing, login, register, forgot-password: 0.

## Screenshots

| | |
|---|---|
| ![Home EN](01-home-en.png) | ![Home FR](02-home-fr.png) |
| ![Triage step](03-claim-triage.png) | ![Claim result](04-claim-result.png) |
| ![Kit page](05-kit-page.png) | ![Admin claim](06-admin-claim.png) |
| ![Production under CSP](07-production-csp.png) | ![Triage FR](08-triage-fr.png) |

## Still open

- **Status emails are the product.** The research is unanimous that silence is the first complaint about claim agencies. The stage emails exist but no SMTP account is configured, so nothing is sent yet.
- **Law 25 and analytics.** There is no analytics or marketing pixel in the app, so no cookie banner is needed today. Add consent-first analytics before adding any tracker.
- **Rate limiting is per process.** Fine for one server; move it to a shared store if the app is scaled out.
- **Legal copy review.** The FAQ now cites the 2025 Federal Court of Appeal ruling and the 2026 mediation rule. Have a lawyer read the FAQ, the guide and the kit letter once before launch.
- **Bill C-31.** If it passes, the "federal agency" sentences in the FAQ, the kit and the guide need to change.
