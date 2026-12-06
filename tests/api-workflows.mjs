// End-to-end API checks for the passenger and team workflows (43 checks).
//
// Run against a server started with rate limiting off and a throwaway database:
//   NODE_ENV=development RATE_LIMIT_OFF=1 ADMIN_EMAILS=admin@test.local npm run dev > server.log 2>&1 &
//   SERVER_LOG=server.log npm run test:api
//
// SERVER_LOG must point at the server's stdout: when SMTP is not configured the
// server logs the password-reset link there and the suite reads it back.
import fs from "node:fs";
const BASE = process.env.BASE || "http://localhost:5000";
const LOG = process.env.SERVER_LOG || process.env.LOG || "server.log";
const results = [];
let failures = 0;
function check(name, cond, info = "") { results.push({ name, ok: !!cond, info }); if (!cond) failures++; console.log(`${cond ? "PASS" : "FAIL"} ${name}${info ? " :: " + info : ""}`); }

class Client {
  constructor() { this.cookie = ""; }
  async req(method, path, body, opts = {}) {
    const headers = { ...(opts.headers || {}) };
    if (this.cookie) headers.cookie = this.cookie;
    let payload;
    if (body instanceof FormData) payload = body;
    else if (body !== undefined) { headers["content-type"] = "application/json"; payload = JSON.stringify(body); }
    const res = await fetch(BASE + path, { method, headers, body: payload, redirect: "manual" });
    const setCookie = res.headers.get("set-cookie");
    if (setCookie) this.cookie = setCookie.split(";")[0];
    const ct = res.headers.get("content-type") || "";
    const data = ct.includes("json") ? await res.json() : ct.includes("pdf") ? Buffer.from(await res.arrayBuffer()) : await res.text();
    return { status: res.status, data, headers: res.headers };
  }
}

const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
const triage = (over = {}) => JSON.stringify({ ticketType: "paid", noticeTiming: "at_airport", outcome: "rebooked_same", reasonSource: "written", priorClaim: "none", settlement: "none", partySize: 1, hasBoardingPass: true, hasWrittenReason: true, hasArrivalProof: true, ...over });

function claimForm(fields) {
  const fd = new FormData();
  const base = { passengerName: "Test Passenger", email: `p${Math.random().toString(36).slice(2, 8)}@test.local`, flightNumber: "AC123", flightDate: daysAgo(20), departureAirport: "YUL", arrivalAirport: "YYZ", issueType: "delayed", delayDuration: "6-9", delayReason: "crew_scheduling", language: "en", serviceLevel: "managed", triage: triage(), poaConsent: "true", allClaimConsentsAccepted: "true" };
  for (const [k, v] of Object.entries({ ...base, ...fields })) fd.append(k, v);
  return fd;
}

const anon = new Client();

// 1. French managed claim, large carrier, 6-9h, crew scheduling
let r = await anon.req("POST", "/api/claims", claimForm({ language: "fr", passengerName: "Marie Tremblay", airlineReasonText: "  Votre vol est retardé en raison de la disponibilité de l'équipage.  " }));
check("FR claim created", r.status === 201 || r.status === 200, `status ${r.status}`);
const claimFr = r.data;
check("FR claim: $700 per passenger", claimFr?.triageResult?.perPassenger === 700, String(claimFr?.triageResult?.perPassenger));
check("FR claim: strong tier, managed path", claimFr?.triageResult?.tier === "strong" && claimFr?.triageResult?.recommendedPath === "managed", `${claimFr?.triageResult?.tier}/${claimFr?.triageResult?.recommendedPath}`);
check("FR claim: signed kit and POA links returned", /token=/.test(claimFr?.kitUrl || "") && /token=/.test(claimFr?.poaSignUrl || ""));
check("FR claim: passenger-facing reason has no internal codes", !/gate\.|odds\.|amount\./.test(claimFr?.estimate?.reason || ""), claimFr?.estimate?.reason);

// 2. Denied boarding, involuntary, 6-9h
r = await anon.req("POST", "/api/claims", claimForm({ issueType: "denied-boarding", delayReason: "overbooking", triage: triage({ deniedVoluntary: "involuntary", presentedOnTime: true }) }));
check("Denied boarding: $1,800", r.data?.triageResult?.perPassenger === 1800, String(r.data?.triageResult?.perPassenger));
// 2b. volunteered → gate
r = await anon.req("POST", "/api/claims", claimForm({ issueType: "denied-boarding", delayReason: "overbooking", triage: triage({ deniedVoluntary: "volunteered", presentedOnTime: true }) }));
check("Volunteered denied boarding: ineligible gate", r.data?.triageResult?.gates?.includes("gate.volunteered") && r.data?.triageResult?.perPassenger === 0, JSON.stringify(r.data?.triageResult?.gates));

// 3. Weather reason → weak odds
r = await anon.req("POST", "/api/claims", claimForm({ delayReason: "weather" }));
check("Weather (written): medium tier, kit path, no mandate", r.data?.triageResult?.tier === "medium" && r.data?.triageResult?.recommendedPath === "kit", `${r.data?.triageResult?.tier}/${r.data?.triageResult?.recommendedPath}`);

// 4. Refund chosen, 9h+ → flat 3-6h amount
r = await anon.req("POST", "/api/claims", claimForm({ delayDuration: "9+", issueType: "cancelled", triage: triage({ outcome: "refund" }) }));
check("Refund rule: $400 flat on large carrier", r.data?.triageResult?.refundRule === true && r.data?.triageResult?.perPassenger === 400, String(r.data?.triageResult?.perPassenger));

// 5. Flight more than one year ago → gate
r = await anon.req("POST", "/api/claims", claimForm({ flightDate: daysAgo(400) }));
check("Over one year: gate.over_1_year, $0", r.data?.triageResult?.gates?.includes("gate.over_1_year") && r.data?.triageResult?.perPassenger === 0, JSON.stringify(r.data?.triageResult?.gates));
// 6. 10 months ago → deadline warning
r = await anon.req("POST", "/api/claims", claimForm({ flightDate: daysAgo(300) }));
check("Ten months ago: deadline warning, still eligible", r.data?.triageResult?.reasons?.includes("odds.deadline_soon") && r.data?.triageResult?.perPassenger === 700, JSON.stringify(r.data?.triageResult?.reasons));

// 7. Small carrier 3-6h
r = await anon.req("POST", "/api/claims", claimForm({ flightNumber: "PD456", delayDuration: "3-6" }));
check("Small carrier (Porter) 3-6h: $125", r.data?.triageResult?.perPassenger === 125 && r.data?.estimate?.carrierSize === "small", `${r.data?.estimate?.carrierSize} ${r.data?.triageResult?.perPassenger}`);

// 8. Party of 3 + voucher accepted
r = await anon.req("POST", "/api/claims", claimForm({ triage: triage({ partySize: 3, settlement: "voucher" }), mealVouchers: "0" }));
check("Party of 3: total = 3 x 700", r.data?.triageResult?.partyTotal === 2100, String(r.data?.triageResult?.partyTotal));
check("Voucher accepted: lowers odds", r.data?.triageResult?.reasons?.includes("odds.voucher_accepted"));

// 9. Validation: bad delay band / missing fields
r = await anon.req("POST", "/api/claims", claimForm({ delayDuration: "99" }));
check("Validation rejects unknown delay band", r.status === 400, `status ${r.status}`);

// 10. Public status + lookup protection
r = await anon.req("GET", `/api/claims/status/${claimFr.claimId}`);
check("Public status by claim ID works", r.status === 200 && r.data?.claimId === claimFr.claimId);
r = await anon.req("GET", `/api/claims/status/YUL-NOPE-000000`);
check("Unknown claim ID → 404", r.status === 404);
r = await anon.req("GET", `/api/claims/${encodeURIComponent(claimFr.email)}`);
check("Lookup by email needs sign-in", r.status === 401, `status ${r.status}`);

// 11. Kit flow with signed token
const kitPath = new URL(claimFr.kitUrl).pathname.replace("/kit/", "/api/claims/") + "/kit" + new URL(claimFr.kitUrl).search;
r = await anon.req("GET", kitPath);
check("Kit status with token", r.status === 200, `status ${r.status}`);
check("Kit letter quotes the airline's exact words", /dans ses propres mots, était : « Votre vol est retardé en raison de la disponibilité de l'équipage\. »/.test(r.data?.letter?.body ?? ""), (r.data?.letter?.body ?? "").slice(0, 60));
r = await anon.req("GET", `/api/claims/status/${encodeURIComponent(claimFr.claimId)}`);
check("Public status carries the one-year limit (not urgent for a 20-day-old flight)", r.status === 200 && typeof r.data?.filingLimit === "string" && r.data?.filingUrgent === false && r.data?.daysToFilingLimit > 300, `status ${r.status} limit=${r.data?.filingLimit} days=${r.data?.daysToFilingLimit}`);
r = await anon.req("POST", "/api/claims", claimForm({ flightDate: daysAgo(350) }));
const urgentId = r.data?.claimId;
r = await anon.req("GET", `/api/claims/status/${encodeURIComponent(urgentId ?? "x")}`);
check("A flight 350 days old is flagged urgent (under 30 days to the limit)", r.status === 200 && r.data?.filingUrgent === true && r.data?.daysToFilingLimit <= 16, `status ${r.status} urgent=${r.data?.filingUrgent} days=${r.data?.daysToFilingLimit}`);
r = await anon.req("GET", kitPath.split("?")[0]);
check("Kit status without token refused", r.status === 403 || r.status === 404, `status ${r.status}`);
r = await anon.req("POST", kitPath, {});
check("Choose kit: on us while card payment is not live", r.status === 200 && r.data?.unlocked === true && r.data?.complimentary === true && r.data?.priceCents === 2900, `status ${r.status} unlocked=${r.data?.unlocked} complimentary=${r.data?.complimentary} price=${r.data?.priceCents}`);
r = await anon.req("GET", "/api/config");
check("Config: kit $29 by default, payment not live", r.data?.pricing?.kitPriceCents === 2900 && r.data?.pricing?.commissionPct === 15 && r.data?.pricing?.kitPaymentLive === false, JSON.stringify(r.data?.pricing));
r = await anon.req("POST", kitPath + "&x=1".replace("&x=1", "") .replace("/kit", "/kit/progress"), { step: "sent", date: daysAgo(1) });
check("Kit progress: letter sent", r.status === 200, `status ${r.status}`);
r = await anon.req("GET", kitPath.replace("/kit", "/kit.pdf"));
check("Kit PDF downloads", r.status === 200 && Buffer.isBuffer(r.data) && r.data.slice(0, 4).toString() === "%PDF", `status ${r.status} ${Buffer.isBuffer(r.data) ? r.data.length + " bytes" : ""}`);
r = await anon.req("POST", kitPath.replace("/kit", "/kit/progress"), { step: "refused", date: daysAgo(0) });
check("Kit progress: airline refused", r.status === 200, `status ${r.status}`);
r = await anon.req("GET", kitPath.replace("/kit", "/rebuttal") + "&kind=safety");
check("Rebuttal letter (safety) with token, in the claim's language", r.status === 200 && r.data?.kind === "safety" && /2019-150/.test(r.data?.body ?? "") && /Réponse à votre refus/.test(r.data?.subject ?? ""), `status ${r.status} ${JSON.stringify(r.data).slice(0, 80)}`);
r = await anon.req("GET", kitPath.replace("/kit", "/rebuttal") + "&kind=nonsense");
check("Rebuttal letter: unknown kind falls back to 'other'", r.status === 200 && r.data?.kind === "other", `status ${r.status} kind=${r.data?.kind}`);
r = await anon.req("GET", kitPath.split("?")[0].replace("/kit", "/rebuttal"));
check("Rebuttal letter without token refused", r.status === 403, `status ${r.status}`);
r = await anon.req("GET", kitPath + "&_=1");
check("Kit status carries the airline's official claim page", r.status === 200 && typeof r.data?.airlineClaimsUrl === "string" && r.data.airlineClaimsUrl.startsWith("https://"), `url=${r.data?.airlineClaimsUrl}`);
r = await anon.req("GET", kitPath.replace("/kit", "/small-claims.pdf"));
check("Small-claims PDF downloads", r.status === 200 && Buffer.isBuffer(r.data) && r.data.slice(0, 4).toString() === "%PDF", `status ${r.status} ${Buffer.isBuffer(r.data) ? r.data.length + " bytes" : ""}`);

// 12. Account: register, forgot, reset (link read from server log), login with new password
const user = new Client();
const email = `reset${Date.now()}@test.local`;
r = await user.req("POST", "/api/register", { email, password: "FirstPass!2026", firstName: "Reset", lastName: "Tester", preferredLanguage: "fr", allConsentsAccepted: true });
check("Register", r.status === 200 || r.status === 201, `status ${r.status} ${JSON.stringify(r.data).slice(0, 80)}`);
await user.req("POST", "/api/logout");
r = await anon.req("POST", "/api/forgot-password", { email });
check("Forgot password returns neutral 200", r.status === 200);
await new Promise((res) => setTimeout(res, 500));
const log = fs.readFileSync(LOG, "utf8");
const m = [...log.matchAll(new RegExp(`password reset link for ${email.replace(/[.+]/g, "\\$&")}: \\S*token=([A-Za-z0-9_-]+)`, "g"))].pop();
check("Reset link logged when SMTP is off", !!m);
if (m) {
  const fresh = new Client();
  r = await fresh.req("POST", "/api/reset-password", { token: m[1], password: "SecondPass!2026" });
  check("Reset password with token", r.status === 200, `status ${r.status} ${JSON.stringify(r.data).slice(0, 80)}`);
  r = await fresh.req("POST", "/api/reset-password", { token: m[1], password: "ThirdPass!2026" });
  check("Reset token is single-use", r.status === 400);
  const login = new Client();
  r = await login.req("POST", "/api/login", { email, password: "SecondPass!2026" });
  check("Login with new password", r.status === 200, `status ${r.status}`);
  r = await login.req("POST", "/api/login", { email, password: "FirstPass!2026" });
  check("Old password rejected", r.status === 401, `status ${r.status}`);
}

// 13. Admin: register configured admin, promote, change statuses, run reminders
const admin = new Client();
r = await admin.req("POST", "/api/register", { email: "admin@test.local", password: "AdminPass!2026", firstName: "Ad", lastName: "Min", allConsentsAccepted: true });
if (r.status === 409 || r.status === 400) r = await admin.req("POST", "/api/login", { email: "admin@test.local", password: "AdminPass!2026" });
r = await admin.req("POST", "/api/setup-admin");
check("Setup senior admin", r.status === 200 && r.data?.user?.role === "senior_admin", `status ${r.status}`);
r = await anon.req("PATCH", `/api/admin/claims/${claimFr.id}/status`, { status: "approved" });
check("Status change needs admin", r.status === 401 || r.status === 403, `status ${r.status}`);
for (const status of ["under-review", "approved", "paid"]) {
  r = await admin.req("PATCH", `/api/admin/claims/${claimFr.id}/status`, { status, notes: `moved to ${status}` });
  check(`Admin status → ${status}`, r.status === 200 && (r.data?.status === status || r.data?.claim?.status === status), `status ${r.status} ${JSON.stringify(r.data).slice(0, 80)}`);
}
r = await anon.req("GET", `/api/claims/status/${claimFr.claimId}`);
check("Public status reflects paid", r.data?.status === "paid", r.data?.status);
r = await admin.req("GET", `/api/admin/claims/${claimFr.id}`);
check("Admin detail includes events", r.status === 200 && Array.isArray(r.data?.events ?? r.data?.claimEvents ?? r.data?.timeline), Object.keys(r.data || {}).join(","));
r = await admin.req("POST", "/api/admin/reminders/run");
check("Reminders run", r.status === 200, `status ${r.status} ${JSON.stringify(r.data).slice(0, 120)}`);
r = await admin.req("GET", "/api/admin/claims");
check("Admin claim list", r.status === 200 && Array.isArray(r.data) && r.data.length >= 8, `count ${Array.isArray(r.data) ? r.data.length : "?"}`);
r = await admin.req("GET", "/api/stats");
check("Stats endpoint", r.status === 200 && typeof r.data?.totalClaims === "number");

// 14. Calculator
r = await anon.req("POST", "/api/calculate-compensation", { issueType: "delayed", carrierSize: "large", delayDuration: "3-6", delayReason: "it_failure" });
check("Calculator 3-6h large → $400", r.status === 200 && (r.data?.compensationAmount === 400 || r.data?.amount === 400 || r.data?.perPassenger === 400 || JSON.stringify(r.data).includes("400")), JSON.stringify(r.data).slice(0, 120));

console.log(`\n${results.length - failures}/${results.length} passed`);
if (process.env.OUT_JSON) fs.writeFileSync(process.env.OUT_JSON, JSON.stringify(results, null, 1));
process.exit(failures ? 1 : 0);
