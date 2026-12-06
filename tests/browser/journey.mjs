// Drives the passenger and team journeys in a headless Chromium and screenshots each step.
// Run: OUT=/path/to/shots node tests/browser/journey.mjs   (needs a fresh database: the admin account is created here)
import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const BASE = process.env.BASE || "http://localhost:5000";
const OUT = process.env.OUT || path.resolve("shots");
fs.mkdirSync(OUT, { recursive: true });
const findings = [];
const note = (s) => { findings.push(s); console.log("FINDING:", s); };
const log = (s) => console.log("..", s);

function tinyPng() {
  const w = 60, h = 40, rows = [];
  for (let y = 0; y < h; y++) { const row = Buffer.alloc(1 + w * 4); for (let x = 0; x < w; x++) row.writeUInt32BE(((x + y) % 7 === 0 ? 0x000080ff : 0xffffffff) >>> 0, 1 + x * 4); rows.push(row); }
  const chunk = (t, d) => { const len = Buffer.alloc(4); len.writeUInt32BE(d.length); const c = Buffer.concat([Buffer.from(t), d]); const crc = Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32 ? zlib.crc32(c) : 0); return Buffer.concat([len, c, crc]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(Buffer.concat(rows))), chunk("IEND", Buffer.alloc(0))]);
}
const PNG_PATH = path.join(OUT, "boarding-pass.png");
fs.writeFileSync(PNG_PATH, tinyPng());

// CHROMIUM_PATH overrides the browser binary; otherwise the pre-installed Playwright
// Chromium is used when present, else playwright-core's own download.
const executablePath = process.env.CHROMIUM_PATH || ["/opt/pw-browsers/chromium", "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome"].find((p) => fs.existsSync(p));
const browser = await chromium.launch({ executablePath, args: ["--no-sandbox"] });

async function newPage(lang = "en") {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: lang === "fr" ? "fr-CA" : "en-CA" });
  await ctx.addInitScript((l) => { try { localStorage.setItem("lang", l); } catch {} }, lang);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => note(`console error on ${page.url()}: ${e.message}`));
  page.on("response", (r) => { if (r.status() >= 500) note(`HTTP ${r.status()} ${r.url()}`); });
  return { ctx, page };
}
const shot = async (page, name, full = false) => { await page.waitForTimeout(400); await page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: full }); log(`shot ${name}`); };
const step = async (name, fn) => { try { await fn(); } catch (e) { note(`${name} failed: ${e.message.split("\n")[0]}`); await current?.screenshot({ path: path.join(OUT, `ERR-${name}.png`) }).catch(() => {}); } };
let current;

async function selectRadix(page, triggerText, optionText) {
  const trigger = page.locator("#calculator button[role=combobox]").filter({ hasText: triggerText }).first();
  await trigger.click();
  await page.getByRole("option", { name: optionText, exact: false }).first().click();
}

// ---------------- Passenger journey (EN) ----------------
let claimId = null, signUrl = null, kitHref = null;
{
  const { ctx, page } = await newPage("en"); current = page;
  await step("home", async () => { await page.goto(BASE + "/"); await page.waitForSelector("text=Check your flight"); await shot(page, "01-home-en", true); });

  await step("flight-check", async () => {
    await page.fill('input[placeholder*="AC 123"]', "AC 123");
    await page.fill('input[type=date]', "2026-11-15");
    await page.locator("#flight-check").getByRole("button", { name: /Check my flight/ }).click();
    await page.waitForSelector("text=/Start my claim/");
    await shot(page, "02-flight-check-result");
    await page.getByRole("button", { name: /Start my claim/ }).click();
    await page.waitForTimeout(800);
    await shot(page, "03-claim-prefilled");
  });

  await step("calculator", async () => {
    await page.locator("#calculator").scrollIntoViewIfNeeded();
    await selectRadix(page, "Select your airline", "Air Canada");
    await selectRadix(page, "Select delay duration", "6–9 hours");
    await selectRadix(page, "Select delay reason", "Crew Scheduling");
    await page.getByRole("button", { name: /Calculate Compensation/ }).click();
    await page.waitForSelector("text=You Receive");
    await page.locator("#calculator").scrollIntoViewIfNeeded();
    await shot(page, "04-calculator-result");
  });

  await step("claim-step1", async () => {
    await page.locator("#claims").scrollIntoViewIfNeeded();
    const form = page.locator("#claims");
    const fn = form.locator('input[placeholder*="AC 123"]');
    if (!(await fn.inputValue())) await fn.fill("AC 123");
    const fd = form.locator('input[type=date]'); if (!(await fd.inputValue())) await fd.fill("2026-11-15");
    const dep = form.locator('input[placeholder*="Montreal"]'); if (!(await dep.inputValue())) await dep.fill("Montreal (YUL)");
    const arr = form.locator('input[placeholder*="Vancouver"]'); if (!(await arr.inputValue())) await arr.fill("Toronto (YYZ)");
    await form.locator('input[placeholder*="boarding pass"]').fill("Jean Tremblay");
    await form.locator('input[placeholder="your@email.com"]').fill("jean@test.local");
    const delayTrigger = form.locator("button[role=combobox]").filter({ hasText: /Select delay duration|hours/ }).first();
    if ((await delayTrigger.textContent())?.includes("Select")) { await delayTrigger.click(); await page.getByRole("option", { name: "6–9 hours" }).click(); }
    const reasonTrigger = form.locator("button[role=combobox]").filter({ hasText: /Select delay reason/ }).first();
    await reasonTrigger.click(); await page.getByRole("option", { name: /Crew Scheduling/ }).click();
    await shot(page, "05-claim-step1-filled", true);
    await form.getByRole("button", { name: "Next" }).click();
    await page.waitForSelector("text=A few questions that decide your case");
  });

  await step("claim-step2-triage", async () => {
    const form = page.locator("#claims");
    await form.locator('input[name=ticketType][value=paid]').check();
    await form.locator('input[name=noticeTiming][value=at_airport]').check();
    await form.locator('input[name=outcome][value=rebooked_same]').check();
    await form.locator('input[name=reasonSource][value=written]').check();
    await form.locator('input[name=priorClaim][value=none]').check();
    await form.locator('input[name=settlement][value=none]').check();
    await form.locator('input[type=number]').fill("2");
    const boxes = form.locator('button[role=checkbox]');
    for (let i = 0; i < Math.min(2, await boxes.count()); i++) { if ((await boxes.nth(i).getAttribute("data-state")) !== "checked") await boxes.nth(i).click(); }
    await form.scrollIntoViewIfNeeded();
    await shot(page, "06-claim-step2-triage", true);
    await form.getByRole("button", { name: "Next" }).click();
    await page.waitForSelector("text=Supporting Documents");
  });

  await step("claim-step3-docs", async () => {
    const form = page.locator("#claims");
    await form.locator("#file-upload").setInputFiles(PNG_PATH);
    await page.waitForTimeout(400);
    await shot(page, "07-claim-step3-docs", true);
    await form.getByRole("button", { name: "Next" }).click();
    await page.waitForSelector("text=Required Consents");
  });

  await step("claim-step4-consent", async () => {
    const form = page.locator("#claims");
    const boxes = form.locator('button[role=checkbox]');
    const n = await boxes.count();
    for (let i = 0; i < n; i++) { const b = boxes.nth(i); const label = (await b.locator("xpath=following::label[1]").textContent().catch(() => "")) || ""; if (/Email Marketing|courriels/i.test(label)) continue; if ((await b.getAttribute("data-state")) !== "checked") await b.click(); }
    await shot(page, "08-claim-step4-consent", true);
    await form.getByRole("button", { name: /Submit Claim/ }).click();
    await page.waitForSelector("text=Claim received", { timeout: 15000 });
    await page.locator("#claims").scrollIntoViewIfNeeded();
    await shot(page, "09-claim-result", true);
    claimId = (await page.locator(".select-all").first().textContent())?.trim() || null;
    const kitLink = page.locator('a[href*="/kit/"]').first();
    kitHref = (await kitLink.count()) ? await kitLink.getAttribute("href") : null;
    const signLink = page.locator('a[href*="/sign/"]').first();
    signUrl = (await signLink.count()) ? await signLink.getAttribute("href") : null;
    log(`claimId=${claimId} kitHref=${kitHref} signUrl=${signUrl}`);
  });

  await step("kit-anonymous", async () => {
    await page.goto(kitHref.startsWith("http") ? kitHref : BASE + kitHref);
    await page.waitForTimeout(1200);
    await shot(page, "10-kit-page", true);
    const invalid = await page.locator("text=/not valid|n'est pas valide/").count();
    if (invalid) note("Kit page opened from the result panel shows 'link not valid' for an anonymous passenger (link lacks the claim token)");
  });

  await step("sign-poa", async () => {
    await page.goto(signUrl.startsWith("http") ? signUrl : BASE + signUrl);
    await page.waitForSelector("canvas");
    await shot(page, "11-sign-page", true);
    const canvas = page.locator("canvas");
    const box = await canvas.boundingBox();
    await page.mouse.move(box.x + 30, box.y + 80); await page.mouse.down();
    for (let i = 0; i < 40; i++) await page.mouse.move(box.x + 30 + i * 6, box.y + 80 + Math.sin(i / 3) * 25);
    await page.mouse.up();
    await page.locator('input[autocomplete=name]').fill("Jean Tremblay");
    await page.locator('button[role=checkbox]').click();
    await page.getByRole("button", { name: /Sign the Power of Attorney/ }).click();
    await page.waitForSelector("text=/Signed!|Download the signed PDF/", { timeout: 15000 });
    await shot(page, "12-sign-done", true);
  });

  await step("track", async () => {
    await page.goto(BASE + "/#track");
    await page.waitForTimeout(800);
    await page.locator('input[placeholder*="Claim ID"]').fill(claimId);
    await page.getByRole("button", { name: "Search" }).click();
    await page.waitForSelector("text=Where your claim stands");
    await page.locator("#track").scrollIntoViewIfNeeded();
    await shot(page, "13-track-result");
  });

  await step("register-login", async () => {
    await page.goto(BASE + "/register");
    await page.fill('input[autocomplete=given-name]', "Jean");
    await page.fill('input[autocomplete=family-name]', "Tremblay");
    await page.fill('input[autocomplete=email]', "jean@test.local");
    const pw = page.locator('input[autocomplete=new-password]');
    await pw.nth(0).fill("password123"); await pw.nth(1).fill("password123");
    await page.locator('button[role=checkbox]').first().click();
    await shot(page, "14-register", true);
    await page.getByRole("button", { name: /Create Account/ }).click();
    await page.waitForURL("**/my-claims", { timeout: 15000 });
    await page.waitForTimeout(1200);
    await shot(page, "15-my-claims", true);
  });

  await step("kit-logged-in", async () => {
    await page.goto(kitHref.startsWith("http") ? kitHref : BASE + kitHref);
    await page.waitForSelector("text=/Download the kit|Unlock my kit|Get my kit/", { timeout: 10000 });
    await shot(page, "16-kit-logged-in", true);
    const choose = page.getByRole("button", { name: /Get my kit|Unlock my kit/ });
    if (await choose.count()) { await choose.first().click(); await page.waitForTimeout(1500); }
    await page.fill('input[type=date]', "2026-11-20").catch(() => {});
    const rec = page.getByRole("button", { name: /^Record$/ });
    if (await rec.count()) { await rec.click(); await page.waitForTimeout(1200); }
    await shot(page, "17-kit-countdown", true);
  });

  await step("static-pages", async () => {
    for (const [name, p] of [["18-pricing", "/pricing"], ["19-guide", "/appr-guide"], ["20-forgot", "/forgot-password"], ["21-login", "/login"]]) {
      await page.goto(BASE + p); await page.waitForTimeout(900); await shot(page, name, name !== "19-guide");
    }
  });
  await ctx.close();
}

// ---------------- Passenger journey (FR, key screens) ----------------
{
  const { ctx, page } = await newPage("fr"); current = page;
  await step("fr-home", async () => { await page.goto(BASE + "/"); await page.waitForSelector("text=Vérifiez votre vol"); await shot(page, "30-home-fr", true); });
  await step("fr-claim", async () => {
    await page.locator("#claims").scrollIntoViewIfNeeded();
    const form = page.locator("#claims");
    await form.locator('input[placeholder*="AC 123"]').fill("PD 400");
    await form.locator('input[type=date]').fill("2026-11-10");
    await form.locator('input[placeholder*="Montréal"]').fill("Montréal (YUL)");
    await form.locator('input[placeholder*="Vancouver"]').fill("Toronto (YTZ)");
    await form.locator('input[placeholder*="embarquement"]').fill("Marie Roy");
    await form.locator('input[placeholder="votre@courriel.com"]').fill("marie@test.local");
    await form.locator("button[role=combobox]").filter({ hasText: /Choisissez la durée/ }).first().click(); await page.getByRole("option", { name: "9 heures et plus" }).click();
    await form.locator("button[role=combobox]").filter({ hasText: /Choisissez la raison/ }).first().click(); await page.getByRole("option", { name: /Je ne sais pas/ }).click();
    await form.getByRole("button", { name: "Suivant" }).click();
    await page.waitForSelector("text=Quelques questions");
    await shot(page, "31-triage-fr", true);
  });
  await step("fr-pricing", async () => { await page.goto(BASE + "/pricing"); await page.waitForTimeout(900); await shot(page, "32-pricing-fr", true); });
  await ctx.close();
}

// ---------------- Team journey ----------------
{
  const { ctx, page } = await newPage("en"); current = page;
  await step("admin-register", async () => {
    await page.goto(BASE + "/register");
    await page.fill('input[autocomplete=given-name]', "Ada"); await page.fill('input[autocomplete=family-name]', "Admin");
    await page.fill('input[autocomplete=email]', "admin@test.local");
    const pw = page.locator('input[autocomplete=new-password]'); await pw.nth(0).fill("password123"); await pw.nth(1).fill("password123");
    await page.locator('button[role=checkbox]').first().click();
    await page.getByRole("button", { name: /Create Account/ }).click();
    await page.waitForURL("**/my-claims", { timeout: 15000 });
  });
  await step("admin-dashboard", async () => {
    await page.goto(BASE + "/admin"); await page.waitForSelector("text=Claims Management", { timeout: 15000 });
    await shot(page, "40-admin-claims", true);
    await page.getByRole("tab", { name: /By flight/ }).click(); await page.waitForTimeout(800); await shot(page, "41-admin-by-flight", true);
    await page.getByRole("tab", { name: /Users/ }).click(); await page.waitForTimeout(800); await shot(page, "42-admin-users", true);
    await page.getByRole("tab", { name: /Payments/ }).click(); await page.waitForTimeout(800); await shot(page, "43-admin-payments", true);
    await page.getByRole("tab", { name: /Email Marketing/ }).click(); await page.waitForTimeout(500); await shot(page, "44-admin-marketing", true);
  });
  await step("admin-claim-page", async () => {
    await page.goto(BASE + "/admin");
    await page.waitForSelector('a[href^="/admin/claims/"]');
    await page.locator('a[href^="/admin/claims/"]').first().click();
    await page.waitForSelector("text=Timeline");
    await shot(page, "45-admin-claim", true);
    await page.getByRole("button", { name: /claim letter to airline/ }).click(); await page.waitForTimeout(1500);
    await page.locator("textarea[placeholder^=\"Internal note\"]").fill("Called AC, agent confirmed crew timed out on inbound.");
    await page.getByRole("button", { name: /Save note/ }).click(); await page.waitForTimeout(1200);
    await shot(page, "46-admin-claim-after-actions", true);
  });
  await step("admin-setup", async () => { await page.goto(BASE + "/admin/setup"); await page.waitForTimeout(800); await shot(page, "47-admin-setup"); });
  await ctx.close();
}

await browser.close();
fs.writeFileSync(path.join(OUT, "findings.txt"), findings.join("\n"));
console.log("\n=== FINDINGS ===\n" + (findings.join("\n") || "none"));
