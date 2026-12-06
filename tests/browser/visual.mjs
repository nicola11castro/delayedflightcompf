// Visual sweep: light/dark, EN/FR, desktop/mobile screenshots of the public pages.
// Run: OUT=/path/to/shots node tests/browser/visual.mjs
import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.BASE || "http://localhost:5000";
const OUT = process.env.OUT || path.resolve("visual");
fs.mkdirSync(OUT, { recursive: true });
// CHROMIUM_PATH overrides the browser binary; otherwise the pre-installed Playwright
// Chromium is used when present, else playwright-core's own download.
const executablePath = process.env.CHROMIUM_PATH || ["/opt/pw-browsers/chromium", "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome"].find((p) => fs.existsSync(p));
const browser = await chromium.launch({ executablePath, args: ["--no-sandbox"] });

async function shot(page, name, full = true) {
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: full });
  console.log(".. shot", name);
}

async function run(name, { width = 1280, height = 900, lang = "en", dark = false } = {}, fn) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, colorScheme: dark ? "dark" : "light" });
  await ctx.addInitScript(([l, d]) => { localStorage.setItem("lang", l); localStorage.setItem("theme", d ? "dark" : "light"); }, [lang, dark]);
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  try { await fn(page); } catch (e) { console.log("ERR", name, e.message); await shot(page, `ERR-${name}`); }
  if (errors.length) console.log("CONSOLE", name, errors.slice(0, 3).join(" | "));
  await ctx.close();
}

await run("home-en", {}, async (p) => { await p.goto(BASE + "/"); await p.waitForSelector("h1"); await shot(p, "v01-home-en"); });
await run("home-fr", { lang: "fr" }, async (p) => { await p.goto(BASE + "/"); await p.waitForSelector("h1"); await shot(p, "v02-home-fr"); });
await run("home-dark", { dark: true }, async (p) => { await p.goto(BASE + "/"); await p.waitForSelector("h1"); await shot(p, "v03-home-dark", false); });
await run("home-mobile", { width: 390, height: 844 }, async (p) => { await p.goto(BASE + "/"); await p.waitForSelector("h1"); await shot(p, "v04-home-mobile"); await p.click('button[aria-label="Menu"]'); await shot(p, "v05-mobile-menu", false); });
await run("pricing", {}, async (p) => { await p.goto(BASE + "/pricing"); await p.waitForSelector("h1"); await shot(p, "v06-pricing"); });
await run("claim-steps", {}, async (p) => {
  await p.goto(BASE + "/#claims"); await p.waitForSelector("form");
  const form = p.locator("form").first();
  await form.getByPlaceholder(/AC 123/).fill("AC123");
  await form.locator('input[type="date"]').first().fill("2026-11-15");
  await form.getByPlaceholder(/YUL/).fill("Montreal (YUL)");
  await form.getByPlaceholder(/YVR/).fill("Toronto (YYZ)");
  await form.getByPlaceholder(/boarding pass/i).fill("Jean Tremblay");
  await form.getByPlaceholder(/email/i).fill("jean@test.local");
  await form.locator("button[role=combobox]").nth(1).click(); await p.getByRole("option", { name: "6–9 hours" }).click();
  await form.locator("button[role=combobox]").nth(2).click(); await p.getByRole("option", { name: /Crew Scheduling/ }).click();
  await p.locator("#claims").scrollIntoViewIfNeeded(); await shot(p, "v07-claim-step1", false);
  await form.getByRole("button", { name: "Next" }).click(); await p.waitForTimeout(400); await shot(p, "v08-claim-step2", true);
});
await run("login", {}, async (p) => { await p.goto(BASE + "/login"); await shot(p, "v09-login", false); });
await run("guide", {}, async (p) => { await p.goto(BASE + "/appr-guide"); await shot(p, "v10-guide", false); });
await run("terms-en", {}, async (p) => { await p.goto(BASE + "/terms"); await p.waitForSelector("h1"); await shot(p, "v11-terms-en"); });
await run("privacy-fr", { lang: "fr" }, async (p) => { await p.goto(BASE + "/privacy"); await p.waitForSelector("h1"); await shot(p, "v12-privacy-fr", false); });
await run("legal-mobile-dark", { width: 390, height: 844, lang: "fr", dark: true }, async (p) => { await p.goto(BASE + "/legal/poa"); await p.waitForSelector("h1"); await shot(p, "v13-mandate-mobile-dark", false); });
await run("tracker", {}, async (p) => {
  // create a claim through the API so the tracker has something to show
  const fd = new FormData();
  for (const [k, v] of Object.entries({ passengerName: "Jean Tremblay", email: `v${Date.now()}@test.local`, flightNumber: "AC123", flightDate: new Date(Date.now() - 20 * 86400000).toISOString().slice(0, 10), departureAirport: "YUL", arrivalAirport: "YYZ", issueType: "delayed", delayDuration: "6-9", delayReason: "crew_scheduling", language: "en", serviceLevel: "managed", triage: JSON.stringify({ ticketType: "paid", noticeTiming: "at_airport", outcome: "rebooked_same", reasonSource: "written", priorClaim: "none", settlement: "none", partySize: 1, hasBoardingPass: true, hasWrittenReason: true, hasArrivalProof: true }), poaConsent: "true", allClaimConsentsAccepted: "true" })) fd.append(k, v);
  const claim = await (await fetch(BASE + "/api/claims", { method: "POST", body: fd })).json();
  await p.goto(BASE + "/#track"); await p.waitForTimeout(600);
  await p.locator("#track-claim-id").fill(claim.claimId);
  await p.getByRole("button", { name: /Search|Rechercher/ }).click();
  await p.waitForSelector("text=Where your claim stands");
  await p.locator("#track").scrollIntoViewIfNeeded(); await shot(p, "v14-tracker-timeline", false);
});
await browser.close();
