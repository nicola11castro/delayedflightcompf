// Accessibility sweep: runs axe-core (WCAG 2.0/2.1 A + AA) on every page of the
// product, including the pages behind a passenger login, a kit/mandate token and
// the team dashboard. Exits 1 when any violation is found.
//
// Run against a server started with rate limiting off and a throwaway database:
//   npm run test:a11y            (BASE defaults to http://localhost:5000)
import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const BASE = process.env.BASE || "http://localhost:5000";
const require = createRequire(import.meta.url);
const axeSource = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const executablePath = process.env.CHROMIUM_PATH || ["/opt/pw-browsers/chromium", "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome"].find((p) => fs.existsSync(p));
const browser = await chromium.launch({ executablePath, args: ["--no-sandbox"] });

const results = [];
async function audit(page, label, prepare) {
  try {
    await prepare();
    await page.waitForTimeout(500);
    await page.addScriptTag({ content: axeSource });
    const violations = await page.evaluate(async () => {
      const r = await axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa"] });
      return r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.slice(0, 3).map((n) => n.html.slice(0, 140)) }));
    });
    results.push({ label, violations });
    console.log(`${violations.length ? "FAIL" : "PASS"} ${label}${violations.length ? " :: " + violations.map((v) => `${v.id} (${v.nodes.length})`).join(", ") : ""}`);
    for (const v of violations) for (const n of v.nodes) console.log(`      ${v.id}: ${n}`);
  } catch (e) {
    results.push({ label, error: e.message.split("\n")[0] });
    console.log(`ERROR ${label} :: ${e.message.split("\n")[0]}`);
  }
}

const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
function claimForm(over = {}) {
  const fd = new FormData();
  const base = { passengerName: "Axe Passenger", email: `axe${Math.random().toString(36).slice(2, 8)}@test.local`, flightNumber: "AC123", flightDate: daysAgo(20), departureAirport: "YUL", arrivalAirport: "YYZ", issueType: "delayed", delayDuration: "6-9", delayReason: "crew_scheduling", language: "en", serviceLevel: "managed", triage: JSON.stringify({ ticketType: "paid", noticeTiming: "at_airport", outcome: "rebooked_same", reasonSource: "written", priorClaim: "none", settlement: "none", partySize: 1, hasBoardingPass: true, hasWrittenReason: true, hasArrivalProof: true }), poaConsent: "true", allClaimConsentsAccepted: "true" };
  for (const [k, v] of Object.entries({ ...base, ...over })) fd.append(k, v);
  return fd;
}

// A claim to look at through every lens (tracker, kit, mandate, account, team).
const passengerEmail = `axe-user-${Date.now()}@test.local`;
const claim = await (await fetch(BASE + "/api/claims", { method: "POST", body: claimForm({ email: passengerEmail }) })).json();
if (!claim?.claimId) { console.error("Could not create the seed claim:", JSON.stringify(claim).slice(0, 200)); process.exit(2); }
const tokenPath = (url) => new URL(url).pathname + new URL(url).search;

// ---- Public pages, EN then FR ----
for (const lang of ["en", "fr"]) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript((l) => { try { localStorage.setItem("lang", l); } catch {} }, lang);
  const page = await ctx.newPage();
  const pages = ["/", "/appr-guide", "/pricing", "/login", "/register", "/forgot-password", "/reset-password?token=x", "/privacy", "/terms", "/legal/dataRetention", "/legal/poa", "/legal/emailMarketing", "/unsubscribed", "/this-page-does-not-exist"];
  for (const p of pages) await audit(page, `${lang} ${p}`, async () => { await page.goto(BASE + p); await page.waitForSelector("h1, h2", { timeout: 15000 }); });
  await audit(page, `${lang} tracker with result`, async () => {
    await page.goto(BASE + "/#track"); await page.waitForSelector("#track-claim-id");
    await page.locator("#track-claim-id").fill(claim.claimId);
    await page.locator("#track-claim-id").press("Enter");
    await page.waitForSelector("text=/Where your claim stands|Où en est votre réclamation/", { timeout: 15000 });
  });
  await audit(page, `${lang} claim form step 2 (triage)`, async () => {
    await page.goto(BASE + "/#claims"); await page.waitForSelector("form");
    const form = page.locator("form").first();
    await form.getByPlaceholder(/AC 123/).fill("AC123");
    await form.locator('input[type="date"]').first().fill(daysAgo(20));
    await form.getByPlaceholder(/YUL/).fill("Montreal (YUL)");
    await form.getByPlaceholder(/YVR/).fill("Toronto (YYZ)");
    await form.getByPlaceholder(/boarding pass|carte d'embarquement/i).fill("Jean Tremblay");
    await form.getByPlaceholder(/email|courriel/i).fill("jean@test.local");
    await form.locator("button[role=combobox]").nth(1).click(); await page.getByRole("option").nth(2).click();
    await form.locator("button[role=combobox]").nth(2).click(); await page.getByRole("option").first().click();
    await form.getByRole("button", { name: /Next|Suivant/ }).click(); await page.waitForTimeout(500);
  });
  await audit(page, `${lang} kit page (token)`, async () => { await page.goto(BASE + tokenPath(claim.kitUrl)); await page.waitForSelector("h1, h2", { timeout: 15000 }); });
  await audit(page, `${lang} kit page, airline refused (rebuttal block)`, async () => {
    const u = new URL(claim.kitUrl); const api = u.pathname.replace("/kit/", "/api/claims/") + "/kit"; const token = u.searchParams.get("token");
    await fetch(BASE + api, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) });
    await fetch(BASE + api + "/progress", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, step: "refused" }) });
    await page.goto(BASE + tokenPath(claim.kitUrl)); await page.waitForSelector("select", { timeout: 15000 }); await page.waitForTimeout(800);
  });
  await audit(page, `${lang} mandate signature page (token)`, async () => { await page.goto(BASE + tokenPath(claim.poaSignUrl)); await page.waitForSelector("h1, h2", { timeout: 15000 }); });
  await ctx.close();
}

// ---- Passenger account ----
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const reg = await page.request.post(BASE + "/api/register", { data: { email: passengerEmail, password: "AxePass!2026", firstName: "Axe", lastName: "Passenger", allConsentsAccepted: true } });
  if (!reg.ok()) console.log("passenger register:", reg.status(), (await reg.text()).slice(0, 120));
  await audit(page, "en /my-claims (signed in)", async () => { await page.goto(BASE + "/my-claims"); await page.waitForSelector("h1, h2", { timeout: 15000 }); await page.locator("summary").first().click().catch(() => {}); });
  await ctx.close();
}

// ---- Team ----
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  let reg = await page.request.post(BASE + "/api/register", { data: { email: "admin@test.local", password: "AdminPass!2026", firstName: "Ada", lastName: "Admin", allConsentsAccepted: true } });
  if (!reg.ok()) reg = await page.request.post(BASE + "/api/login", { data: { email: "admin@test.local", password: "AdminPass!2026" } });
  const setup = await page.request.post(BASE + "/api/admin/setup");
  if (!setup.ok()) console.log("admin setup:", setup.status(), (await setup.text()).slice(0, 160));
  await audit(page, "team /admin", async () => { await page.goto(BASE + "/admin"); await page.waitForSelector("text=Claims Management", { timeout: 15000 }); });
  for (const tab of [/By flight/, /Users/, /Payments/, /Email Marketing/]) {
    await audit(page, `team /admin tab ${tab.source}`, async () => { await page.getByRole("tab", { name: tab }).click(); await page.waitForTimeout(600); });
  }
  await audit(page, "team /admin/claims/:id", async () => { await page.goto(BASE + `/admin/claims/${claim.id}`); await page.waitForSelector("text=Timeline", { timeout: 15000 }); });
  await audit(page, "team /admin/setup", async () => { await page.goto(BASE + "/admin/setup"); await page.waitForSelector("h1, h2", { timeout: 15000 }); });
  await ctx.close();
}

await browser.close();
const failed = results.filter((r) => r.error || r.violations?.length);
console.log(`\n${results.length - failed.length}/${results.length} pages clean`);
if (process.env.OUT_JSON) { fs.mkdirSync(path.dirname(process.env.OUT_JSON), { recursive: true }); fs.writeFileSync(process.env.OUT_JSON, JSON.stringify(results, null, 1)); }
process.exit(failed.length ? 1 : 0);
