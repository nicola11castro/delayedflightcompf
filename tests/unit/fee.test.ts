// Pure-function checks on the shared pricing rules. Run: npm run test:unit
import test from "node:test";
import assert from "node:assert/strict";
import { applyKitCredit, COMMISSION_RATE, KIT_PRICE_CENTS_DEFAULT } from "../../shared/appr";

test("defaults: 15% fee, $29 kit", () => {
  assert.equal(COMMISSION_RATE, 0.15);
  assert.equal(KIT_PRICE_CENTS_DEFAULT, 2900);
});

test("a $29 kit comes off a $105 fee in full", () => {
  assert.deepEqual(applyKitCredit(105, 2900), { gross: 105, credit: 29, due: 76 });
});

test("the fee due never goes below zero", () => {
  assert.deepEqual(applyKitCredit(18.75, 2900), { gross: 18.75, credit: 18.75, due: 0 });
});

test("no kit paid: the full fee is due", () => {
  assert.deepEqual(applyKitCredit(105, 0), { gross: 105, credit: 0, due: 105 });
  assert.deepEqual(applyKitCredit(105), { gross: 105, credit: 0, due: 105 });
});

test("garbage in, zero out", () => {
  assert.deepEqual(applyKitCredit(Number.NaN, -500), { gross: 0, credit: 0, due: 0 });
});

test("one-year filing limit: urgent under 30 days, expired after", async () => {
  const { filingLimitFor } = await import("../../shared/appr");
  const now = new Date("2026-12-06T12:00:00Z");
  assert.deepEqual(filingLimitFor("2025-12-20", now), { limit: "2026-12-20", daysLeft: 14, urgent: true, expired: false });
  assert.equal(filingLimitFor("2026-06-01", now).urgent, false);
  assert.equal(filingLimitFor("2025-11-01", now).expired, true);
});
