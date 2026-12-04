# Full-experience audit — 4 December 2026

Scope: every screen a passenger and a team member touches, in English and French, driven by a real browser (Playwright) against a clean database. Screenshots are in `screens/`.

## What was tested, end to end

| # | Passenger step | Screen | Result |
|---|---|---|---|
| 1 | Home, "Check my flight" | `01-home-en`, `02-flight-check-result` | OK. Without a flight-data key the box says lookup is not active yet and still explains the APPR bands. |
| 2 | Commission calculator | `04-calculator-result` | OK. $700 / $105 / $595 for a 6–9 h Air Canada delay. |
| 3 | Claim step 1 prefilled from the flight check | `03-claim-prefilled` | OK. |
| 4 | Claim step 2, eligibility questions | `06-claim-step2-triage`, `31-triage-fr` | OK in both languages. |
| 5 | Claim step 3, documents (boarding pass upload) | `07-claim-step3-docs` | OK. Label bug "Step 4 of 3" fixed. |
| 6 | Claim step 4, consents, submit | `08-claim-step4-consent` | **Was broken** (see findings). Fixed; submission returns 201. |
| 7 | Result panel: strength, amount, kit vs. managed | `09-claim-result` | OK. "Strong case, 2 passengers, $1,400". |
| 8 | Self-serve kit, no account | `10-kit-page` | **Was broken** (link had no token). Fixed. |
| 9 | Power of Attorney, draw + type + sign | `11-sign-page`, `12-sign-done` | OK. PDF generated. |
| 10 | Track status by claim ID | `13-track-result` | OK. |
| 11 | Register, My Claims | `14-register`, `15-my-claims` | OK. Unverified-email banner shown. |
| 12 | Kit: record letter date, 30-day countdown | `17-kit-countdown` | OK. Deadline and days left computed. |
| 13 | Pricing, APPR guide, login, forgot password | `18-pricing`, `19-guide`, `20-forgot`, `21-login` | OK. Kit and escalated amounts read "to be announced". |
| 14 | French home and pricing | `30-home-fr`, `32-pricing-fr` | OK. |

| # | Team step | Screen | Result |
|---|---|---|---|
| 15 | Admin dashboard: claims list with strength badge | `40-admin-claims` | OK. |
| 16 | By flight (shared investigation) | `41-admin-by-flight` | OK. |
| 17 | Users, Payments, Email marketing tabs | `42`, `43`, `44` | OK, empty states fine. |
| 18 | Claim page: letter to airline, deadline, note, timeline | `45`, `46-admin-claim-after-actions` | OK. Timeline shows every passenger and team action. |
| 19 | Admin setup | `47-admin-setup` | OK. |

## Findings and what changed

**Blocking (fixed)**
1. The claim form could not be submitted from the browser. A hidden field that only exists on the POA step was required by the client schema, so clicking Submit did nothing and showed no error. Before: silent dead end at the last step. After: submission works, and any validation error shows a toast and jumps back to the step that needs attention.
2. The self-serve kit link on the result panel and in emails opened to "link not valid" for passengers without an account. Before: the main free-to-start path was unreachable. After: the link carries a signed token like the POA link, so it opens for anyone holding it.

**Trust and clarity (fixed)**
3. "Step 4 of 3" on the documents step.
4. Kit step 3 ("Wait 30 days") repeated step 2's instructions instead of explaining the countdown.
5. Internal scoring codes ("Triage: strong (100/100)") appeared on passenger-facing pages. Now reads "Case strength: strong".
6. The status tracker deducted a 15% commission for self-serve kit claims. It now says "Self-serve kit: you keep 100%".
7. The consent checkbox promised a 15% fee to everyone. It now says the 15% applies only if we handle the claim and the passenger is paid.
8. Duplicate HTML section ids broke in-page anchors on the home page.
9. Consent receipt files containing names and emails were being written inside the repository and were tracked by git. They are now ignored (the database keeps the record of truth).

**Observations, not changed**
- A passenger can sign the POA and then also click "Get my kit", which flips the service level to kit while a mandate exists. Both facts are visible on the admin claim page. Decide the rule: either the kit choice withdraws the mandate, or the kit stays available as a courtesy to mandated passengers.
- The home page leads with "15% fee"; the pricing page leads with three paths. Consider leading the hero with the Quebec/French positioning and the free check, and letting pricing carry the numbers.
- Admin pages are English only. Fine for an internal team, note it if you hire French-only staff.

## What is still needed to operate

Everything below is configuration or business setup, not code.

| Area | Status | What to do |
|---|---|---|
| Business registration (REQ) | Not done | Register the company; the name appears on the POA, invoices and terms. |
| Domain + hosting | Not done | Render or Railway; set `APP_URL`, `DATABASE_URL`, `SESSION_SECRET`. Dockerfile and config are ready. |
| Transactional email (SMTP) | Not configured | A domain mailbox plus SPF, DKIM and DMARC records. Until then every email is logged, not sent. |
| Airline claim mailbox | Not set | `AIRLINE_CLAIMS_EMAIL` so the team can send letters from the admin page. |
| Prices | Undecided | `KIT_PRICE_CENTS`, `ESCALATED_COMMISSION_PCT`. Site shows "to be announced" until set. Suggested earlier: $29 kit, 15% managed, 25% escalated. |
| Stripe | Not configured | Keys and webhook secret, needed for kit payment and commission invoices. |
| Flight data | Not configured | AviationStack key for automatic flight verification. |
| Boarding-pass reading | Partial | On-device OCR works; OpenAI key improves accuracy. |
| Durable uploads | Local disk | Point `UPLOADS_DIR` at a persistent disk or move to object storage before go-live. |
| Legal review | Not done | POA, terms, privacy and the demand-letter template should be read by a Quebec lawyer. |
| Admin accounts | Configured | `ADMIN_EMAILS` holds the owner's address. |
