# Claim-strength audit (6 December 2026)

The question: is the system strong enough to actually get passengers paid, and do we need a
lawyer? This audit looks at every piece that wins or loses a claim, scores it as it stood this
morning, lists what was fixed today, and ranks what remains. The last section answers the
lawyer question directly.

Short answer: the machinery is now strong for the two stages where almost all APPR money is
won, the airline claim and the airline's refusal, and complete for the third, Québec small
claims. No lawyer represents a client at any of those stages; a lawyer is needed once, before
launch, to review our texts and model.

## 1. How a claim is actually won

An APPR claim is not a court case. It is a paper trail with four doors:

| Stage | Who decides | What wins | Where we stand |
| --- | --- | --- | --- |
| 1. Written claim to the airline (within one year) | Airline claims desk, 30 days to answer | A complete, correctly cited claim with evidence attached, sent to the right place | Strong (demand letter, deadlines, evidence checklist, official claim pages) |
| 2. Reply to the refusal | Same desk, often a supervisor | Quoting the rule the form letter ignores and asking for the records the airline must produce | New today (seven rebuttal letters, FR/EN) |
| 3. Québec small claims (≤ $15,000) | Clerk, mediator, judge; no lawyers (art. 542 CCP) | A filed demand with exhibits P-1 to P-7, a clear statement, the carrier failing to prove its exception | Complete (file generator, now with mediation and fees) |
| 4. CTA complaint | Agency officer, 2+ years | Same file, administrative | Supported, not recommended as first path |

Most files end at stage 1 or 2. The Federal Court of Appeal's WestJet v. Lareau (2025 FCA
149) put the burden on the carrier to prove its exception, and most airline refusals are
template letters that cannot carry that burden once challenged in writing. The machine's job is
to make every passenger's claim look like it was written by someone who knows that.

## 2. Scorecard

Scores: A = would win against a competent airline desk; B = works, with a gap worth closing;
C = not good enough on its own. "Before" is this morning, "After" is this commit.

| Component | Before | After | What changed |
| --- | --- | --- | --- |
| Intake triage (eligibility, tier, amount, one-year limit, refund-vs-compensation gates) | A | A | Unchanged. 44 API checks covered it before today. |
| Evidence capture (boarding pass, written reason, arrival proof, uploads) | B | B | Unchanged. Gap: no prompt to screenshot the airline app's delay notice and the airline's own form before submitting. |
| Flight verification (AviationStack behind an interface) | C | C | Unchanged. Works only with a key; without it the file carries no independent delay record. See §4. |
| Demand letter | B | A | Now cites Lareau and the carrier's burden, names operational and crew causes as non-exceptions, asks for the airline's records (and the earlier flight's cause for knock-on delays), rejects imposed vouchers. |
| Airline routing | C | B | Official claim-page link shown in the kit for Air Canada and WestJet; per-carrier claims email map for the team's send button. Other carriers still fall back to one address. |
| 30-day deadline and reminders | A | A | Unchanged. Daily digest, kit passengers nudged, one-year warnings. |
| Refusal handling | C | A | New rebuttal letters for the seven usual refusals, available to the passenger in the kit and to the team on the claim page. |
| Small-claims file (exhibits, statement, hearing script) | B | A | Now states self-representation, the mandatory free mediation under $5,000, the 2026 filing fees and that the carrier bears the proof. |
| Team workflow (claim page, flight cases, escalation, payments) | B | B | Unchanged. Gap: no "airline answered" status distinct from "refused", so a partial offer is recorded as a note. |
| CTA complaint path | B | B | Unchanged. Link and guidance; no form pre-fill (the portal has no API). |

Overall: the product now does at stage 1 and 2 what a good claims agent does by hand, in both
languages, without a human in the loop for the self-serve kit.

## 3. What was built today

### 3.1 Demand letter with the precedent and the evidence request

Before, the letter said the disruption was within the airline's control and asked for money.
Any desk could answer "safety" and move on. After, the letter:

- states that the carrier bears the burden of proving its exception, citing WestJet v. Lareau,
  2025 FCA 149, which held that a crew shortage is within the carrier's control;
- names the causes airlines like to dress up as exceptions (operational decisions, crew
  problems, routine maintenance) as not exempt;
- asks the airline, if it relies on an exception, to send the specific reason, the records that
  support it, the earlier flight's cause for knock-on delays, and the steps it took to limit the
  effects, so a later refusal without them is already weak;
- refuses an imposed credit or voucher (s. 19(3): money unless the passenger agrees in
  writing).

Both languages. Section 20 for denied boarding, 19 and 19(4) otherwise, as before.

### 3.2 Seven rebuttal letters

The new `rebuttalLetter(claim, kind)` writes a reply for the seven usual refusals:

| Kind | What the airline said | What the reply does |
| --- | --- | --- |
| safety | "Safety or maintenance issue" | Scheduled and routine maintenance are not "required for safety" (ss. 1(1), 11(1)); asks for the technical log entry, aircraft registration, nature and date of the fault |
| weather | "Weather / outside our control" | Asks for the time and place of the event and proof other flights were hit; names aircraft reassignment and crew availability as operational decisions (Lareau) |
| knock_on | "An earlier flight caused it" | s. 10(2): only exempt if the original cause was exempt and reasonable measures were taken; asks for both |
| crew | "Not enough crew" | Lareau: crew shortage is within the carrier's control; compensation owed |
| voucher | Credit instead of money | s. 19(3); refuses the credit; asks for the amount by transfer or cheque |
| silence | No answer in 30 days | Notes the breach of s. 19(4), gives 10 days |
| other | Form letter, no real reason | Burden of proof (Lareau); asks for the reason and records |

Each reply keeps the amount for the whole party, gives 10 days, and names small claims as the
next step with interest and costs, reserving the CTA. Passengers see it in step 4 of the kit
with a one-question picker; the team has a "Copy rebuttal letter" button on the claim page that
writes it in the passenger's language. Endpoint: `GET /api/claims/:claimId/rebuttal?kind=…`,
guarded like the kit (passenger token, owner or team).

![Kit step 4 with the rebuttal picker, English](02-kit-rebuttal-en.png)

![The same in French](03-kit-rebuttal-fr.png)

![On a phone, French](04-kit-rebuttal-mobile-fr.png)

### 3.3 Sending the claim to the right place

- The kit's step 2 now links to the airline's official claim page where we have verified it
  (Air Canada customer relations, WestJet's compensation-claims page). Other carriers keep the
  generic instruction. Links are data on the airline table (`claimsUrl`), so adding one is a
  one-line change once verified.
- The team's "Send claim letter to airline" button reads `AIRLINE_CLAIMS_EMAILS`, a JSON map
  keyed by carrier code, before falling back to the single `AIRLINE_CLAIMS_EMAIL`. Addresses
  are deliberately not hard-coded: airlines change them, and a letter to a dead mailbox is a
  lost month.

![Kit step 2 with the official claim-page link](01-kit-claim-page-link-en.png)

### 3.4 Small-claims file

The cover note now says what a first-time claimant needs to hear: parties represent themselves
(art. 542 CCP), a free mediation session is mandatory under $5,000 since March 2026 and most
carrier files settle there, the 2026 filing fees ($121 / $223 / $241) are recovered from the
losing party, and the carrier will have to prove its defence.

### 3.5 Tests

- `tests/unit/letters.test.ts` (3 tests): the demand letter must cite the regulation, the
  precedent, the burden, the 30 days, the money-not-credit rule and the party total, in both
  languages; denied boarding uses s. 20; every rebuttal kind exists in both languages with the
  10-day deadline and the precedent where it applies.
- API suite: 48 checks (was 44): rebuttal with token in the claim's language, unknown kind falls
  back to "other", no token refused, kit status carries the claim page.
- a11y suite: 46 page states (was 44), adding the refused kit page in EN and FR. All clean.
- A pre-existing phone overflow was found and fixed: the French "download my small-claims file"
  button did not wrap at 390px.

## 3b. Second round the same day: evidence, verification, urgency

Built after the owner agreed to the follow-ups in §4. Items 1 (the flight-data key) and 3 (more
verified claim pages) stay open because they are configuration and verification, not code.

- **The airline's exact words, captured at intake.** A new optional field on step 1 asks
  "What did the airline say, word for word?", with the instruction to screenshot the app
  notification, text or email before it disappears and add it in the documents step. The text
  is stored on the claim (`airline_reason_text`, added by the boot migration), quoted verbatim
  in the demand letter ("The reason the airline gave, in its own words, was: …") and in the
  small-claims statement, and shown to the team on the claim page. An airline's own sentence,
  dated before it knew a claim was coming, is the best evidence of cause we will ever hold.
- **The measured delay talks back.** When the free check found the flight, the measured delay
  now travels into the form. Under three hours, the passenger is told plainly that compensation
  starts at three hours at the final destination and asked whether they had a connection. When
  the measured band differs from the one chosen, they are warned that airlines check this and
  told the one case where their choice is right (a missed connection). When it matches, it says
  so. Fewer doomed files are submitted; the eligible connecting-flight cases are kept.
- **Measured delay in the demand letter.** When flight data is on the claim, the letter opens
  with the record: "According to flight records (provider), the aircraft arrived at 21:47 UTC
  6 h 12 behind schedule." The airline knows from the first page that the delay is not in
  dispute.
- **The one-year limit as a visible deadline.** A shared `filingLimitFor(flightDate)` helper
  gives the limit date, days left and an "urgent" flag under 30 days. It shows on the form as
  soon as the date is typed ("Hurry: the one-year limit ends in 15 days"), on the public tracker
  and in the status API, in the kit next to the last day to claim, and on the team dashboard as
  a red "Limit in 15d" badge (or "Limit passed") on open files. Urgent files sort themselves to
  the front without anyone counting.

![Form with the urgency note, the under-three-hours warning and the airline's-words field](05-form-evidence-urgency-en.png)

![The band mismatch warning, French, on a phone](06-form-mismatch-fr-mobile.png)

Tests added: letter quotes and flight record (unit), filing-limit arithmetic (unit), the
quoted words in the kit letter and the urgency fields on the status API (API suite, now 51
checks). Journey and a11y suites rerun clean.

## 4. What remains, ranked by how much it moves the win rate

1. **Flight data key (AviationStack or equivalent).** With a key, every file gets an
   independent record of the actual arrival delay and a mismatch flag when the passenger's
   estimate is off. Without it the airline's own data is the only record. One environment
   variable; the code is done.
2. **Evidence prompts at intake.** Ask for a screenshot of the airline's delay notification and
   of the airline's reason, the moment they are freshest. Two checkboxes exist; the prompt to
   capture them does not.
3. **Verified claim pages and addresses for the rest of the carrier table.** Porter, Flair, Air
   Transat first (highest Québec volume). Verify on the carrier's site, then add `claimsUrl` and
   the email map entry.
4. **"Airline answered" status.** A partial offer or a request for documents is neither paid nor
   refused. A third outcome with its own follow-up timer would stop these files from drifting.
5. **Rebuttal reasons from the airline's actual text.** Today the passenger or the team picks the
   kind. Pasting the airline's reply and letting the existing OpenAI integration classify it
   into one of the seven kinds is a small addition and removes one judgment call.
6. **Small-claims form pre-fill.** The Québec form (SJ-870) is a PDF; filling it from the claim
   would save the passenger the most error-prone 20 minutes of the process.

Nothing on this list blocks launch. Items 1 and 3 are configuration and verification work, not
engineering.

## 5. Do we need a lawyer?

**To represent clients: no, at every stage this product covers.**

- Stage 1 and 2 (airline claim and reply): no lawyer is involved on either side. We act under
  the mandate the passenger signs; the kit passenger acts alone.
- Stage 3 (Québec small claims): lawyers are excluded by law. Under art. 542 of the Code of Civil
  Procedure the parties represent themselves; a lawyer may appear only with the court's
  authorization in exceptional cases, and a company cannot represent a natural person. This is
  why the product prepares the file and the hearing script and the passenger attends. It is
  also why we never promise to "go to court for you" in Québec.
- Stage 4 (CTA complaint): administrative and passenger-filed; representation is allowed but
  not required, and it adds nothing to a documented file.

**To review the business before launch: yes, once.** Three questions only a Québec lawyer
should sign off on:

1. **Practice of law.** The kit and the small-claims file give legal information and documents
   for a fee. Section 128 of the Act respecting the Barreau reserves certain acts (preparing
   procedures for others, giving legal advice for consideration) to lawyers. The product is
   built on the information side of that line (templates, the passenger's own filing, "not legal
   advice" on every page), but the line should be confirmed on our actual texts.
2. **The managed mandate and client funds.** Claiming on someone's behalf for a percentage is
   lawful as a mandate; where the airline pays us rather than the passenger, holding and
   remitting that money raises trust-account and possibly collection-agency permit questions.
   The recommended flow (airline pays the passenger, we invoice our fee) avoids most of this and
   should be confirmed.
3. **Consumer-contract texts.** The $29 distance contract, the 15% success fee, the full-credit
   rule and the cancellation terms under the Consumer Protection Act.

Budget: a few hours of a lawyer's time, once, plus a short re-read when the texts change. Not a
retainer, not a lawyer on staff, not a lawyer per claim.

**When a lawyer would be needed per file:** a claim above $15,000 (several passengers with
large connected losses, unusual), a claim outside Québec where the small-claims rules differ, or
a file the airline fights into the Court of Québec's regular division. These are rare and the
product should route them to a referral rather than handle them.

## 6. Verification record

| Check | Result |
| --- | --- |
| `npm run check` | clean |
| `npm run test:unit` | 10 tests pass (fee, filing limit, letters) |
| `npm run test:api` | 51/51 |
| `npm run test:a11y` | 46/46 page states clean |
| Kit rebuttal in browser, EN and FR, desktop and 390px phone | renders, swaps on selection, no sideways overflow |
| `npm run build` | see commit CI |
