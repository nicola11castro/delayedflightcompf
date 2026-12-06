/**
 * Self-serve claim kit: what a passenger needs to claim on their own, in their
 * language. Eligibility summary, evidence checklist, demand letter, 30-day
 * countdown and next steps (CTA or Québec small claims).
 */
import type { Claim } from "@shared/schema";
import { BRAND_NAME, SUPPORT_EMAIL, DOMAIN } from "@shared/brand";
import { delayReasons, getAirlineByFlightNumber, getReasonStatus } from "@shared/appr";
import { PdfDoc } from "./pdf-doc";

function money(value?: string | null, fr = false): string {
  if (!value) return fr ? "montant à confirmer" : "amount to be confirmed";
  const n = Number(value).toFixed(0);
  return fr ? `${n} $ CA` : `$${n} CAD`;
}

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function kitFileName(claimId: string): string {
  return `kit_${claimId.replace(/[^a-zA-Z0-9-]/g, "_")}.pdf`;
}

/** The demand letter text alone (also shown on screen so the passenger can copy it into an airline web form). */
export function demandLetter(claim: Claim): { subject: string; body: string } {
  const fr = claim.language === "fr";
  const airline = getAirlineByFlightNumber(claim.flightNumber)?.name ?? (fr ? "la compagnie aérienne" : "the airline");
  const reasonLabel = claim.delayReason === "unknown" ? "" : delayReasons.find((r) => r.value === claim.delayReason)?.label ?? claim.delayReason ?? "";
  const denied = claim.issueType === "denied-boarding";
  const today = isoDate(new Date());
  const party = claim.partySize && claim.partySize > 1 ? claim.partySize : 1;
  const perPassenger = money(claim.compensationAmount, fr);
  const amount = party > 1 && claim.compensationAmount
    ? (fr ? `${perPassenger} par passager, soit ${money(String(Number(claim.compensationAmount) * party), fr)} pour les ${party} passagers de la réservation` : `${perPassenger} per passenger, i.e. ${money(String(Number(claim.compensationAmount) * party), fr)} for the ${party} passengers on the booking`)
    : perPassenger;
  const section = denied ? "20" : "19";
  const quoted = claim.airlineReasonText?.trim() ? claim.airlineReasonText.trim().replace(/\s+/g, " ").slice(0, 600) : "";
  const fd = claim.flightData;
  const hhmm = (iso?: string) => (iso ? new Date(iso).toISOString().slice(11, 16) : "");
  const record = fd && fd.delayMinutes != null && fd.delayMinutes > 0
    ? fr
      ? `Selon les données de vol (${fd.provider}), l'appareil est arrivé${fd.actualArrival ? ` à ${hhmm(fd.actualArrival)} UTC` : ""} avec ${Math.floor(fd.delayMinutes / 60)} h ${String(fd.delayMinutes % 60).padStart(2, "0")} de retard sur l'horaire prévu.`
      : `According to flight records (${fd.provider}), the aircraft arrived${fd.actualArrival ? ` at ${hhmm(fd.actualArrival)} UTC` : ""} ${Math.floor(fd.delayMinutes / 60)} h ${String(fd.delayMinutes % 60).padStart(2, "0")} behind schedule.`
    : "";

  if (fr) {
    return {
      subject: `Demande d'indemnisation – RPPA – vol ${claim.flightNumber} du ${claim.flightDate}`,
      body: `${today}

À : ${airline}, Service des relations avec la clientèle

Objet : Demande d'indemnisation en vertu du Règlement sur la protection des passagers aériens (DORS/2019-150), article ${section}

Madame, Monsieur,

Je, ${claim.passengerName}, étais passager du vol ${claim.flightNumber} du ${claim.flightDate}, de ${claim.departureAirport} à ${claim.arrivalAirport}.
${denied ? `On m'a refusé l'embarquement et je suis arrivé à destination avec un retard de ${claim.delayDuration} heures.` : `Ce vol a été ${claim.issueType === "cancelled" ? "annulé" : "retardé"} et je suis arrivé à ma destination finale avec un retard de ${claim.delayDuration} heures.`}
${record ? record + " " : ""}${quoted ? `La raison communiquée par la compagnie, dans ses propres mots, était : « ${quoted} ».` : reasonLabel ? `La raison communiquée par la compagnie était : ${reasonLabel}.` : "Aucune raison ne m'a été communiquée, contrairement à l'article 13 du Règlement."}

Cette perturbation est attribuable au transporteur et n'était pas nécessaire par souci de sécurité. Il appartient au transporteur de prouver le contraire (Cour d'appel fédérale, WestJet c. Lareau, 2025 CAF 149, qui confirme qu'une pénurie d'équipage est attribuable au transporteur). Les décisions d'exploitation, les problèmes d'équipage et l'entretien courant ne sont pas des exceptions au Règlement. Si vous invoquez une raison hors de votre contrôle ou liée à la sécurité, veuillez me transmettre, dans votre réponse, la raison précise et les documents qui l'appuient, y compris la cause du vol précédent si le retard s'est propagé d'un autre vol, et les mesures que vous aviez prises pour en limiter les effets.

En vertu de l'article ${section} du Règlement, je demande le versement d'une indemnité de ${amount}, par virement ou chèque, et non sous forme de crédit-voyage. Un crédit ou un bon ne peut être imposé sans mon consentement écrit.

Conformément à l'article ${denied ? "20" : "19(4)"} du Règlement, vous disposez de 30 jours pour répondre à la présente, soit pour verser l'indemnité, soit pour m'expliquer par écrit pourquoi elle ne serait pas due. À défaut, je porterai la réclamation devant l'Office des transports du Canada et/ou la Division des petites créances de la Cour du Québec, et je demanderai les frais.

Pièces jointes : carte d'embarquement, preuve du retard, correspondance.

Veuillez agréer mes salutations distinguées,

${claim.passengerName}
${claim.email}
Référence : ${claim.claimId}`,
    };
  }
  return {
    subject: `Compensation claim – APPR – flight ${claim.flightNumber} on ${claim.flightDate}`,
    body: `${today}

To: ${airline}, Customer Relations

Re: Claim for compensation under the Air Passenger Protection Regulations (SOR/2019-150), section ${section}

Dear Sir or Madam,

I, ${claim.passengerName}, was a passenger on flight ${claim.flightNumber} on ${claim.flightDate}, from ${claim.departureAirport} to ${claim.arrivalAirport}.
${denied ? `I was denied boarding and arrived at my destination ${claim.delayDuration} hours late.` : `The flight was ${claim.issueType === "cancelled" ? "cancelled" : "delayed"} and I arrived at my final destination ${claim.delayDuration} hours late.`}
${record ? record + " " : ""}${quoted ? `The reason the airline gave, in its own words, was: "${quoted}".` : reasonLabel ? `The reason the airline gave was: ${reasonLabel}.` : "No reason was communicated to me, contrary to section 13 of the Regulations."}

This disruption was within the carrier's control and was not required for safety purposes. The burden of proving otherwise rests with the carrier (Federal Court of Appeal, WestJet v. Lareau, 2025 FCA 149, which confirms that a crew shortage is within the carrier's control). Operational decisions, crew problems and routine maintenance are not exceptions under the Regulations. If you rely on a reason outside your control or related to safety, please include in your response the specific reason and the records that support it, including the cause of the earlier flight where the delay was carried over from another flight, and the steps you took to limit its effects.

Under section ${section} of the Regulations I request payment of ${amount} in compensation, by bank transfer or cheque, not as a travel credit. A credit or voucher cannot be imposed without my written consent.

Under section ${denied ? "20" : "19(4)"} of the Regulations you have 30 days to respond to this request, either by paying the compensation or by explaining in writing why it is not owed. Failing that, I will bring this claim before the Canadian Transportation Agency and/or the Small Claims Division of the Court of Québec, and will seek costs.

Attachments: boarding pass, proof of delay, correspondence.

Sincerely,

${claim.passengerName}
${claim.email}
Reference: ${claim.claimId}`,
  };
}

export const REBUTTAL_KINDS = ["safety", "weather", "knock_on", "crew", "voucher", "silence", "other"] as const;
export type RebuttalKind = (typeof REBUTTAL_KINDS)[number];
export function isRebuttalKind(v: string): v is RebuttalKind {
  return (REBUTTAL_KINDS as readonly string[]).includes(v);
}

/**
 * Reply to the airline's refusal. One letter per common refusal: "safety",
 * "weather / outside our control", knock-on delay from an earlier flight, crew
 * shortage, a voucher instead of money, or no answer at all. Written for the
 * passenger to send; the team uses the same text under a mandate.
 */
export function rebuttalLetter(claim: Claim, kind: RebuttalKind): { subject: string; body: string } {
  const fr = claim.language === "fr";
  const airline = getAirlineByFlightNumber(claim.flightNumber)?.name ?? (fr ? "la compagnie aérienne" : "the airline");
  const today = isoDate(new Date());
  const denied = claim.issueType === "denied-boarding";
  const section = denied ? "20" : "19";
  const party = claim.partySize && claim.partySize > 1 ? claim.partySize : 1;
  const total = claim.compensationAmount ? money(String(Number(claim.compensationAmount) * party), fr) : money(null, fr);
  const sentOn = claim.airlineContactedAt ? isoDate(new Date(claim.airlineContactedAt)) : null;

  const argFr: Record<RebuttalKind, string> = {
    safety: `Vous invoquez une raison de sécurité. Le Règlement n'exempte le transporteur que si la perturbation était « nécessaire par souci de sécurité », ce qui exclut l'entretien courant ou planifié (art. 1(1) et 11(1)). Un problème mécanique découvert avant le vol relève de l'entretien du transporteur, qui en a le contrôle. L'Office des transports du Canada a rappelé que le transporteur doit démontrer, documents à l'appui, en quoi la sécurité l'exigeait. Je vous demande donc de me transmettre le rapport technique, le numéro d'immatriculation de l'appareil, la nature exacte de la défaillance et la date à laquelle elle a été constatée. À défaut, l'exception n'est pas établie et l'indemnité est due.`,
    weather: `Vous invoquez les conditions météorologiques ou une cause hors de votre contrôle. Le Règlement exige que la perturbation de mon vol soit elle-même attribuable à cette cause. Je vous demande de préciser l'heure et le lieu de l'événement invoqué, ainsi que la preuve que d'autres vols au même aéroport ont été touchés au même moment. Si d'autres transporteurs ont opéré normalement, ou si la cause réelle est une décision d'exploitation (réaffectation d'appareil, disponibilité de l'équipage), la perturbation est attribuable au transporteur (WestJet c. Lareau, 2025 CAF 149).`,
    knock_on: `Vous attribuez la perturbation à un vol précédent. Un retard en cascade n'est exempté que si la cause initiale était elle-même hors de votre contrôle ou nécessaire par souci de sécurité, et que vous avez pris toutes les mesures raisonnables pour en limiter les effets (art. 10(2)). Je vous demande la cause documentée du vol précédent et les mesures prises (appareil ou équipage de réserve, réacheminement). Une réaffectation d'appareil ou un choix d'horaire est une décision d'exploitation du transporteur.`,
    crew: `Vous invoquez un manque d'équipage. La Cour d'appel fédérale a confirmé qu'une pénurie d'équipage est attribuable au transporteur (WestJet c. Lareau, 2025 CAF 149) : la planification des équipages, les limites de temps de service et les réserves relèvent de votre contrôle. L'indemnité est donc due.`,
    voucher: `Vous m'offrez un crédit-voyage ou un bon. L'article 19(3) du Règlement prévoit que l'indemnité est versée en argent, sauf si le passager accepte par écrit une autre forme après en avoir été informé de la valeur. Je n'accepte pas de crédit. Je vous demande le versement de ${total} par virement ou chèque.`,
    silence: `Ma demande vous a été transmise${sentOn ? ` le ${sentOn}` : ""} et le délai de 30 jours prévu à l'article ${denied ? "20" : "19(4)"} du Règlement est écoulé sans réponse. Ce silence est en lui-même un manquement au Règlement. Je vous accorde 10 jours pour verser l'indemnité, après quoi je déposerai ma réclamation sans autre avis.`,
    other: `Votre réponse ne m'explique pas, documents à l'appui, en quoi la perturbation était hors de votre contrôle ou nécessaire par souci de sécurité. Le fardeau de cette preuve repose sur le transporteur (WestJet c. Lareau, 2025 CAF 149). Je vous demande la raison précise et les pièces qui l'appuient.`,
  };
  const argEn: Record<RebuttalKind, string> = {
    safety: `You rely on a safety reason. The Regulations only exempt the carrier where the disruption was "required for safety purposes", which excludes scheduled or routine maintenance (ss. 1(1) and 11(1)). A mechanical problem found before departure is part of the carrier's own maintenance, which is within its control. The Canadian Transportation Agency has held that the carrier must show, with records, how safety required the disruption. I therefore ask you to provide the technical log entry, the aircraft registration, the exact nature of the fault and the date it was found. Without that, the exception is not established and the compensation is owed.`,
    weather: `You rely on weather or on a cause outside your control. The Regulations require that the disruption of my flight itself be attributable to that cause. Please state the time and place of the event you rely on, and provide evidence that other flights at the same airport were affected at the same time. If other carriers operated normally, or if the real cause was an operational decision (aircraft reassignment, crew availability), the disruption is within the carrier's control (WestJet v. Lareau, 2025 FCA 149).`,
    knock_on: `You attribute the disruption to an earlier flight. A knock-on delay is only exempt where the original cause was itself outside your control or required for safety, and you took all reasonable measures to limit its effects (s. 10(2)). Please provide the documented cause of the earlier flight and the measures taken (spare aircraft or crew, rerouting). Reassigning an aircraft or choosing a schedule is the carrier's own operational decision.`,
    crew: `You rely on a crew shortage. The Federal Court of Appeal has confirmed that a crew shortage is within the carrier's control (WestJet v. Lareau, 2025 FCA 149): crew scheduling, duty-time limits and reserves are yours to manage. The compensation is therefore owed.`,
    voucher: `You offer a travel credit or voucher. Section 19(3) of the Regulations provides that compensation is paid in money unless the passenger, informed of its value, agrees in writing to another form. I do not accept a credit. I ask for payment of ${total} by bank transfer or cheque.`,
    silence: `My claim was sent to you${sentOn ? ` on ${sentOn}` : ""} and the 30-day period under section ${denied ? "20" : "19(4)"} of the Regulations has passed without a response. That silence is itself a breach of the Regulations. I am giving you 10 days to pay the compensation, after which I will file my claim without further notice.`,
    other: `Your response does not show, with records, how the disruption was outside your control or required for safety. The burden of that proof rests with the carrier (WestJet v. Lareau, 2025 FCA 149). Please provide the specific reason and the documents that support it.`,
  };

  if (fr) {
    return {
      subject: `Réponse à votre refus – RPPA – vol ${claim.flightNumber} du ${claim.flightDate} – réf. ${claim.claimId}`,
      body: `${today}

À : ${airline}, Service des relations avec la clientèle

Objet : Réponse à votre refus – Règlement sur la protection des passagers aériens (DORS/2019-150), article ${section}

Madame, Monsieur,

J'ai pris connaissance de votre réponse à ma demande d'indemnisation pour le vol ${claim.flightNumber} du ${claim.flightDate} (${claim.departureAirport} → ${claim.arrivalAirport}). Je la conteste.

${argFr[kind]}

Je maintiens ma demande d'indemnité de ${total} en vertu de l'article ${section} du Règlement. Sans paiement ou sans les documents demandés dans les 10 jours, je déposerai ma réclamation à la Division des petites créances de la Cour du Québec, où le transporteur devra faire cette preuve, et je demanderai les intérêts et les frais. Je me réserve aussi le droit de déposer une plainte à l'Office des transports du Canada.

Veuillez agréer mes salutations distinguées,

${claim.passengerName}
${claim.email}
Référence : ${claim.claimId}`,
    };
  }
  return {
    subject: `Reply to your refusal – APPR – flight ${claim.flightNumber} on ${claim.flightDate} – ref. ${claim.claimId}`,
    body: `${today}

To: ${airline}, Customer Relations

Re: Reply to your refusal – Air Passenger Protection Regulations (SOR/2019-150), section ${section}

Dear Sir or Madam,

I have received your response to my compensation claim for flight ${claim.flightNumber} on ${claim.flightDate} (${claim.departureAirport} → ${claim.arrivalAirport}). I dispute it.

${argEn[kind]}

I maintain my claim for ${total} under section ${section} of the Regulations. Without payment, or the documents requested, within 10 days, I will file my claim with the Small Claims Division of the Court of Québec, where the carrier will have to make that proof, and I will seek interest and costs. I also reserve the right to file a complaint with the Canadian Transportation Agency.

Sincerely,

${claim.passengerName}
${claim.email}
Reference: ${claim.claimId}`,
  };
}

export async function renderKitPdf(claim: Claim): Promise<Buffer> {
  const fr = claim.language === "fr";
  const doc = await PdfDoc.create();
  const airline = getAirlineByFlightNumber(claim.flightNumber);
  const reasonStatus = getReasonStatus(claim.delayReason);
  const letter = demandLetter(claim);
  const sentOn = claim.airlineContactedAt ? new Date(claim.airlineContactedAt) : null;
  const deadline = sentOn ? new Date(sentOn.getTime() + 30 * 86400000) : null;
  const filingLimit = new Date(`${claim.flightDate}T00:00:00Z`);
  filingLimit.setUTCFullYear(filingLimit.getUTCFullYear() + 1);

  // 1. Cover + eligibility
  doc.heading(fr ? "Trousse de réclamation" : "Self-serve claim kit");
  doc.text(`${BRAND_NAME} · ${DOMAIN} · ${SUPPORT_EMAIL}`, { size: 9, color: [0.3, 0.3, 0.3] });
  doc.keyValue([
    [fr ? "Référence" : "Reference", claim.claimId],
    [fr ? "Passager" : "Passenger", claim.passengerName],
    [fr ? "Vol" : "Flight", `${claim.flightNumber} · ${claim.flightDate} · ${claim.departureAirport} → ${claim.arrivalAirport}`],
    [fr ? "Compagnie" : "Airline", airline ? `${airline.name} (${airline.category === "large" ? (fr ? "grand transporteur" : "large carrier") : fr ? "petit transporteur" : "small carrier"})` : fr ? "à confirmer" : "to confirm"],
    [fr ? "Perturbation" : "Disruption", `${claim.issueType} · ${claim.delayDuration}h`],
    [fr ? "Indemnité RPPA estimée" : "Estimated APPR compensation", money(claim.compensationAmount, fr)],
  ]);
  doc.heading(fr ? "1. Votre admissibilité en bref" : "1. Your eligibility at a glance", 2);
  if (fr) {
    const carrier = airline ? `${airline.name} est un ${airline.category === "large" ? "grand" : "petit"} transporteur` : "Le transporteur n'a pas été reconnu (estimation basée sur un grand transporteur)";
    const band = claim.delayDuration ?? "?";
    doc.text(
      claim.issueType === "denied-boarding"
        ? `Refus d'embarquement avec un retard de ${band} h à l'arrivée : le RPPA prévoit ${money(claim.compensationAmount, true)} quel que soit le transporteur.`
        : claim.compensationAmount
          ? `${carrier}; un retard de ${band} h à l'arrivée, attribuable à la compagnie, donne droit à ${money(claim.compensationAmount, true)} en vertu du RPPA.`
          : `${carrier}. Selon la raison donnée, l'indemnisation n'est pas acquise : voir ci-dessous.`,
    );
  } else {
    doc.text(claim.eligibilityValidation?.reason ?? "");
  }
  if (reasonStatus === "inadmissible") {
    doc.text(
      fr
        ? "La raison donnée par la compagnie n'est normalement pas indemnisable. Les compagnies se trompent souvent de catégorie (ex. pénurie d'équipage présentée comme « sécurité »). Demandez-leur par écrit la preuve de la cause : l'article 13 du Règlement les oblige à vous donner la raison."
        : "The reason the airline gave is normally not compensable. Airlines often misclassify (e.g. crew shortage presented as \"safety\"). Ask them in writing for proof of the cause: section 13 of the Regulations obliges them to tell you the reason.",
    );
  } else if (reasonStatus === "unknown") {
    doc.text(fr ? "Vous ne connaissez pas la cause : la lettre ci-dessous la demande officiellement. La compagnie doit vous la donner." : "You do not know the cause: the letter below formally asks for it. The airline must tell you.");
  }

  // 2. Evidence checklist
  doc.heading(fr ? "2. Liste des preuves à rassembler" : "2. Evidence checklist", 2);
  doc.bullets(
    fr
      ? [
          "Carte d'embarquement (photo ou PDF) et confirmation de réservation",
          "Heure d'arrivée prévue et heure d'arrivée réelle (capture de l'application de la compagnie, FlightAware, ou courriel de retard)",
          "Tout message de la compagnie donnant la raison (courriel, SMS, annonce)",
          "Reçus : repas, hôtel, transport, si la compagnie ne les a pas fournis",
          "Noms d'autres passagers prêts à témoigner, si possible",
          "Un journal daté de ce qui s'est passé, écrit de votre main, pendant que c'est frais",
        ]
      : [
          "Boarding pass (photo or PDF) and booking confirmation",
          "Scheduled vs actual arrival time (screenshot of the airline app, FlightAware, or the delay email)",
          "Any message from the airline giving the reason (email, text, announcement)",
          "Receipts: meals, hotel, transport, if the airline did not provide them",
          "Names of other passengers willing to confirm the facts, if possible",
          "A dated note of what happened, in your own words, written while it is fresh",
        ],
    { checkbox: true },
  );

  // 3. Letter
  doc.newPage();
  doc.heading(fr ? "3. Lettre de mise en demeure (à envoyer à la compagnie)" : "3. Demand letter (send to the airline)", 2);
  doc.text(fr ? `Objet : ${letter.subject}` : `Subject: ${letter.subject}`, { bold: true });
  doc.text(letter.body, { size: 10 });
  doc.text(
    fr
      ? "Comment l'envoyer : par le formulaire de réclamation du site de la compagnie (gardez une capture d'écran de la confirmation) ET par courriel au service clientèle. Notez la date d'envoi : le délai de 30 jours commence ce jour-là."
      : "How to send it: through the airline's online claim form (keep a screenshot of the confirmation) AND by email to customer relations. Note the date you send it: the 30-day clock starts that day.",
    { size: 9.5, color: [0.25, 0.25, 0.25] },
  );

  // 4. Countdown
  doc.heading(fr ? "4. Le compte à rebours de 30 jours" : "4. The 30-day countdown", 2);
  doc.keyValue([
    [fr ? "Date limite pour réclamer" : "Deadline to claim", `${isoDate(filingLimit)} (${fr ? "1 an après le vol" : "1 year after the flight"})`],
    [fr ? "Lettre envoyée le" : "Letter sent on", sentOn ? isoDate(sentOn) : fr ? "à inscrire" : "fill in"],
    [fr ? "Réponse due le" : "Response due on", deadline ? isoDate(deadline) : fr ? "envoi + 30 jours" : "sent date + 30 days"],
  ]);
  doc.bullets(
    fr
      ? [
          "Jour 0 : envoyez la lettre et vos preuves. Sauvegardez tout dans votre dossier en ligne.",
          "Jour 14 : sans réponse, renvoyez la lettre en indiquant « deuxième envoi ».",
          "Jour 30 : la compagnie doit avoir payé ou expliqué par écrit. Sinon, passez à l'étape 5.",
          "Si elle refuse en invoquant la « sécurité » ou « hors de notre contrôle », demandez la preuve écrite de la cause avant d'accepter.",
        ]
      : [
          "Day 0: send the letter and your evidence. Save everything in your online file.",
          "Day 14: no answer? Send the letter again marked \"second request\".",
          "Day 30: the airline must have paid or explained in writing. If not, go to step 5.",
          "If it refuses citing \"safety\" or \"outside our control\", ask for written proof of the cause before accepting.",
        ],
    { numbered: true },
  );

  // 5. Next steps
  doc.heading(fr ? "5. Si la compagnie refuse ou ne répond pas" : "5. If the airline refuses or does not answer", 2);
  doc.text(fr ? "Option A – Office des transports du Canada (OTC)" : "Option A – Canadian Transportation Agency (CTA)", { bold: true });
  doc.text(
    fr
      ? "Gratuit, en ligne (rppa-appr.ca). L'OTC tranche les litiges mais l'attente dépasse souvent un an. Convient si vous ne souhaitez pas vous présenter devant un tribunal."
      : "Free, online (rppa-appr.ca). The CTA decides disputes but the wait often exceeds a year. Suitable if you do not want to appear anywhere.",
  );
  doc.text(fr ? "Option B – Division des petites créances, Cour du Québec" : "Option B – Small Claims Division, Court of Québec", { bold: true });
  doc.text(
    fr
      ? "Réclamations jusqu'à 15 000 $. Aucun avocat n'est admis; la médiation est gratuite; audience en quelques mois. Vous devez vous présenter vous-même. Nous pouvons préparer votre dossier complet (index des pièces, projet de demande, script d'audience)."
      : "Claims up to $15,000. No lawyers allowed; mediation is free; a hearing comes within months. You must attend yourself. We can prepare your complete file (exhibit index, draft statement of claim, hearing script).",
  );
  doc.text(
    fr
      ? `Vous pouvez aussi nous confier le dossier à tout moment : ${DOMAIN}/my-claims. Ce document est une aide à la démarche et ne constitue pas un avis juridique.`
      : `You can also hand the file to us at any time: ${DOMAIN}/my-claims. This document is practical guidance and not legal advice.`,
    { size: 9, color: [0.3, 0.3, 0.3] },
  );
  return doc.save();
}
