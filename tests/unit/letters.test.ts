// The letters that win claims: what they must always say. Run: npm run test:unit
import test from "node:test";
import assert from "node:assert/strict";
import { demandLetter, rebuttalLetter, REBUTTAL_KINDS } from "../../server/services/kit";
import type { Claim } from "../../shared/schema";

const base = {
  id: 1, claimId: "DFC-TEST-1", passengerName: "Jean Tremblay", email: "jean@test.local", flightNumber: "AC123", flightDate: "2026-11-01",
  departureAirport: "YUL", arrivalAirport: "YYZ", issueType: "delayed", delayDuration: "6-9", delayReason: "crew_scheduling",
  compensationAmount: "700", partySize: 2, language: "en", airlineContactedAt: new Date("2026-11-05"),
} as unknown as Claim;

test("demand letter cites the rule, the precedent and the burden of proof, asks for money and evidence", () => {
  const en = demandLetter(base);
  for (const must of ["SOR/2019-150", "section 19", "2025 FCA 149", "burden of proving", "30 days", "not as a travel credit", "cause of the earlier flight", "$1400 CAD"]) {
    assert.ok(en.body.includes(must), `EN letter must say: ${must}`);
  }
  const fr = demandLetter({ ...base, language: "fr" } as Claim);
  for (const must of ["DORS/2019-150", "2025 CAF 149", "appartient au transporteur de prouver", "30 jours", "crédit-voyage", "1400 $ CA"]) {
    assert.ok(fr.body.includes(must), `FR letter must say: ${must}`);
  }
});

test("denied boarding uses section 20 and no 'section 19(4)' deadline", () => {
  const l = demandLetter({ ...base, issueType: "denied-boarding" } as Claim);
  assert.ok(l.body.includes("section 20") && !l.body.includes("19(4)"));
});

test("a rebuttal exists for every refusal kind, in both languages, with a 10-day deadline and the precedent where it applies", () => {
  for (const kind of REBUTTAL_KINDS) {
    const en = rebuttalLetter(base, kind);
    const fr = rebuttalLetter({ ...base, language: "fr" } as Claim, kind);
    assert.ok(en.body.includes("10 days") && en.body.includes("Small Claims"), `${kind} EN`);
    assert.ok(fr.body.includes("10 jours") && fr.body.includes("petites créances"), `${kind} FR`);
    if (["crew", "weather", "other"].includes(kind)) assert.ok(en.body.includes("2025 FCA 149") && fr.body.includes("2025 CAF 149"), `${kind} precedent`);
  }
  assert.ok(rebuttalLetter(base, "voucher").body.includes("19(3)"));
  assert.ok(rebuttalLetter(base, "silence").body.includes("2026-11-05"));
  assert.ok(rebuttalLetter(base, "safety").body.includes("aircraft registration"));
});

test("the airline's exact words and the flight record go into the demand letter", () => {
  const withWords = demandLetter({ ...base, airlineReasonText: "  Your flight is delayed due to   crew availability. " } as Claim);
  assert.ok(withWords.body.includes('in its own words, was: "Your flight is delayed due to crew availability."'));
  const withRecord = demandLetter({ ...base, flightData: { provider: "aviationstack", delayMinutes: 372, actualArrival: "2026-11-01T21:47:00Z" } } as Claim);
  assert.ok(withRecord.body.includes("According to flight records (aviationstack), the aircraft arrived at 21:47 UTC 6 h 12 behind schedule."));
  const fr = demandLetter({ ...base, language: "fr", flightData: { provider: "aviationstack", delayMinutes: 185 } } as Claim);
  assert.ok(fr.body.includes("3 h 05 de retard"));
});
