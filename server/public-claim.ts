/**
 * The passenger-safe view of a claim: what someone holding a claim number may
 * see without signing in. No email, no internal notes, no admin fields.
 */
import type { Claim, User } from "@shared/schema";
import { applyKitCredit, filingLimitFor } from "@shared/appr";
import { buildTimeline, type Timeline } from "@shared/timeline";

export interface PublicClaimView {
  claimId: string;
  passengerFirstName: string;
  flightNumber: string;
  flightDate: string;
  departureAirport: string;
  arrivalAirport: string;
  issueType: string;
  delayDuration: string | null;
  status: string;
  serviceLevel: string | null;
  poaSigned: boolean;
  compensationAmount: string | null;
  /** null on the self-serve kit path: the passenger keeps everything */
  commissionAmount: string | null;
  /** kit fee counted against the managed fee, null when none */
  kitCredit: string | null;
  createdAt: string | null;
  airlineContactedAt: string | null;
  airlineDeadlineAt: string | null;
  airlineRefusedAt: string | null;
  ctaFiledAt: string | null;
  smallClaimsFiledAt: string | null;
  escalationPath: string | null;
  paidAt: string | null;
  documents: number;
  /** one-year limit to claim from the airline */
  filingLimit: string;
  daysToFilingLimit: number;
  filingUrgent: boolean;
  /** first name of the team member following the file */
  handledBy: string | null;
  timeline: Timeline;
}

const isoOrNull = (value?: Date | string | null): string | null => {
  if (!value) return null;
  const d = typeof value === "string" ? new Date(value) : value;
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
};

export function firstName(full: string): string {
  const trimmed = full.trim();
  if (!trimmed) return "";
  const [first, ...rest] = trimmed.split(/\s+/);
  const initial = rest.length ? ` ${rest[rest.length - 1][0].toUpperCase()}.` : "";
  return `${first}${initial}`;
}

export function publicClaimView(claim: Claim, handler?: Pick<User, "firstName" | "email"> | null, now: Date = new Date()): PublicClaimView {
  const kit = claim.serviceLevel === "kit";
  const fee = applyKitCredit(Number(claim.commissionAmount ?? 0), claim.kitPaidCents ?? 0);
  const documents = (claim.documentsUrls ?? []).length + (claim.boardingPassUrl ? 1 : 0);
  const timeline = buildTimeline(
    {
      status: claim.status,
      serviceLevel: claim.serviceLevel,
      poaSigned: claim.poaSigned,
      poaSignedAt: claim.poaSignedAt,
      kitPaidAt: claim.kitPaidAt,
      createdAt: claim.createdAt,
      airlineContactedAt: claim.airlineContactedAt,
      airlineDeadlineAt: claim.airlineDeadlineAt,
      airlineRefusedAt: claim.airlineRefusedAt,
      ctaFiledAt: claim.ctaFiledAt,
      smallClaimsFiledAt: claim.smallClaimsFiledAt,
      escalationPath: claim.escalationPath,
      paidAt: claim.paidAt,
      statusHistory: claim.statusHistory,
      documents,
    },
    now,
  );
  return {
    claimId: claim.claimId,
    passengerFirstName: firstName(claim.passengerName),
    flightNumber: claim.flightNumber,
    flightDate: claim.flightDate,
    departureAirport: claim.departureAirport,
    arrivalAirport: claim.arrivalAirport,
    issueType: claim.issueType,
    delayDuration: claim.delayDuration ?? null,
    status: claim.status,
    serviceLevel: claim.serviceLevel ?? null,
    poaSigned: !!claim.poaSigned,
    compensationAmount: claim.compensationAmount ?? null,
    commissionAmount: kit || claim.commissionAmount == null ? null : fee.due.toFixed(2),
    kitCredit: kit || claim.commissionAmount == null || fee.credit <= 0 ? null : fee.credit.toFixed(2),
    createdAt: isoOrNull(claim.createdAt),
    airlineContactedAt: isoOrNull(claim.airlineContactedAt),
    airlineDeadlineAt: isoOrNull(claim.airlineDeadlineAt),
    airlineRefusedAt: isoOrNull(claim.airlineRefusedAt),
    ctaFiledAt: isoOrNull(claim.ctaFiledAt),
    smallClaimsFiledAt: isoOrNull(claim.smallClaimsFiledAt),
    escalationPath: claim.escalationPath ?? null,
    paidAt: isoOrNull(claim.paidAt),
    filingLimit: filingLimitFor(claim.flightDate, now).limit,
    daysToFilingLimit: filingLimitFor(claim.flightDate, now).daysLeft,
    filingUrgent: filingLimitFor(claim.flightDate, now).urgent,
    documents,
    handledBy: handler ? (handler.firstName?.trim() || null) : null,
    timeline,
  };
}
