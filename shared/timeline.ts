/**
 * The passenger-facing timeline of a claim: which steps are done, which is
 * current, what happens next and what we still need from the passenger.
 * Shared by the public status API, the tracker and the account page, so every
 * surface tells the same story.
 */

export type StepKey = "received" | "path" | "sent" | "deadline" | "answer" | "escalation" | "paid";
export type StepState = "done" | "current" | "upcoming";

export interface TimelineStep {
  key: StepKey;
  state: StepState;
  /** ISO date when known */
  at?: string | null;
  /** optional variant for the translation, e.g. answer:refused */
  variant?: string;
}

export type NextStepCode =
  | "sign_mandate"
  | "choose_path"
  | "we_send_letter"
  | "you_send_letter"
  | "waiting_airline"
  | "deadline_passed_managed"
  | "deadline_passed_kit"
  | "refused_managed"
  | "refused_kit"
  | "escalated_cta"
  | "escalated_small_claims"
  | "approved"
  | "paid"
  | "rejected";

export type NeedCode = "boarding_pass" | "mandate" | "airline_answer";

export interface TimelineInput {
  status: string;
  serviceLevel?: string | null;
  poaSigned?: boolean | null;
  poaSignedAt?: string | Date | null;
  kitPaidAt?: string | Date | null;
  createdAt?: string | Date | null;
  airlineContactedAt?: string | Date | null;
  airlineDeadlineAt?: string | Date | null;
  airlineRefusedAt?: string | Date | null;
  ctaFiledAt?: string | Date | null;
  smallClaimsFiledAt?: string | Date | null;
  escalationPath?: string | null;
  paidAt?: string | Date | null;
  statusHistory?: Array<{ status: string; timestamp: string }> | null;
  documents?: number | null;
}

export interface Timeline {
  steps: TimelineStep[];
  next: NextStepCode;
  needs: NeedCode[];
  /** ISO date of the airline's 30-day deadline when the letter has gone out */
  deadline?: string | null;
}

const iso = (value?: string | Date | null): string | null => {
  if (!value) return null;
  const d = typeof value === "string" ? new Date(value) : value;
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
};

function historyDate(input: TimelineInput, status: string): string | null {
  const entry = [...(input.statusHistory ?? [])].reverse().find((h) => h.status === status);
  return entry ? iso(entry.timestamp) : null;
}

export function buildTimeline(input: TimelineInput, now: Date = new Date()): Timeline {
  const kit = input.serviceLevel === "kit";
  const mandated = !!input.poaSigned;
  const pathChosen = kit || mandated;
  const sentAt = iso(input.airlineContactedAt);
  const deadline = iso(input.airlineDeadlineAt);
  const deadlinePassed = !!deadline && new Date(deadline).getTime() < now.getTime();
  const refusedAt = iso(input.airlineRefusedAt);
  const escalatedAt = iso(input.ctaFiledAt) ?? iso(input.smallClaimsFiledAt);
  const approvedAt = historyDate(input, "approved");
  const rejectedAt = historyDate(input, "rejected");
  const paidAt = iso(input.paidAt) ?? historyDate(input, "paid");
  const isPaid = input.status === "paid" || !!paidAt;
  const isApproved = input.status === "approved" || isPaid;
  const isRejected = input.status === "rejected";
  const escalated = !!escalatedAt || (!!input.escalationPath && !!refusedAt);

  const steps: TimelineStep[] = [];
  steps.push({ key: "received", state: "done", at: iso(input.createdAt) });

  steps.push({
    key: "path",
    state: pathChosen ? "done" : "current",
    at: mandated ? iso(input.poaSignedAt) : kit ? iso(input.kitPaidAt) : null,
    variant: mandated ? "mandate" : kit ? "kit" : undefined,
  });

  const sentState: StepState = sentAt ? "done" : pathChosen ? "current" : "upcoming";
  steps.push({ key: "sent", state: sentState, at: sentAt, variant: kit ? "kit" : "managed" });

  const answered = isApproved || isRejected || !!refusedAt;
  steps.push({
    key: "deadline",
    state: answered || deadlinePassed ? "done" : sentAt ? "current" : "upcoming",
    at: deadline,
  });

  const answerVariant = isApproved ? "approved" : refusedAt || isRejected ? "refused" : undefined;
  steps.push({
    key: "answer",
    state: answered ? "done" : deadlinePassed ? "current" : "upcoming",
    at: isApproved ? approvedAt : refusedAt ?? rejectedAt,
    variant: answerVariant,
  });

  if (escalated || (refusedAt && !isApproved)) {
    steps.push({
      key: "escalation",
      state: escalatedAt ? (isApproved ? "done" : "current") : "current",
      at: escalatedAt,
      variant: input.escalationPath ?? undefined,
    });
  }

  steps.push({ key: "paid", state: isPaid ? "done" : isApproved ? "current" : "upcoming", at: paidAt });

  // What happens next
  let next: NextStepCode;
  if (isPaid) next = "paid";
  else if (isApproved) next = "approved";
  else if (isRejected && !escalated) next = "rejected";
  else if (escalatedAt || escalated) next = input.escalationPath === "small_claims" || (!!input.smallClaimsFiledAt && !input.ctaFiledAt) ? "escalated_small_claims" : "escalated_cta";
  else if (refusedAt) next = kit ? "refused_kit" : "refused_managed";
  else if (sentAt && deadlinePassed) next = kit ? "deadline_passed_kit" : "deadline_passed_managed";
  else if (sentAt) next = "waiting_airline";
  else if (kit) next = "you_send_letter";
  else if (mandated) next = "we_send_letter";
  else if (input.serviceLevel === "managed" || !input.serviceLevel) next = "sign_mandate";
  else next = "choose_path";

  const needs: NeedCode[] = [];
  if ((input.documents ?? 0) === 0 && !isPaid && !isRejected) needs.push("boarding_pass");
  if (!kit && !mandated && !isPaid && !isRejected) needs.push("mandate");
  if (!kit && sentAt && deadlinePassed && !answered) needs.push("airline_answer");

  return { steps, next, needs, deadline };
}
