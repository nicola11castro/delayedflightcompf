/**
 * Bilingual passenger emails for each stage of a claim. Every send is logged
 * as a claim event so the admin timeline shows what the passenger received.
 */
import type { Claim } from "@shared/schema";
import { applyKitCredit } from "@shared/appr";
import { BRAND_NAME, SUPPORT_EMAIL } from "@shared/brand";
import { emailService } from "./email";
import { storage } from "../storage";
import { appUrl, signPoaUrl, kitUrl } from "../config";

export type ClaimStage =
  | "submitted"
  | "sent_to_airline"
  | "escalated"
  | "approved"
  | "rejected"
  | "paid"
  | "payment_link"
  | "poa_signed"
  | "kit_ready"
  | "kit_deadline_passed";

interface StageCopy {
  subject: string;
  intro: string;
  body: string[];
  action?: { label: string; url: string };
}

function money(value?: string | null): string {
  return value ? `$${Number(value).toFixed(0)} CAD` : "";
}

function copyFor(claim: Claim, stage: ClaimStage, extras: { paymentLink?: string } = {}): StageCopy {
  const fr = claim.language === "fr";
  const id = claim.claimId;
  const kit = claim.serviceLevel === "kit";
  const comp = money(claim.compensationAmount);
  // On the self-serve kit the passenger keeps everything: never quote a fee.
  const feeParts = applyKitCredit(Number(claim.commissionAmount ?? 0), claim.kitPaidCents ?? 0);
  const creditNote = feeParts.credit > 0 ? (claim.language === "fr" ? ` (votre trousse de ${money(feeParts.credit.toFixed(2))} est déduite)` : ` (your ${money(feeParts.credit.toFixed(2))} kit is counted against it)`) : "";
  const fee = kit ? "" : `${money(feeParts.due.toFixed(2))}${creditNote}`;
  const net = !kit && claim.compensationAmount && claim.commissionAmount ? money(String(Number(claim.compensationAmount) - feeParts.due)) : "";
  const track = `${appUrl()}/my-claims`;
  const needsReview = claim.eligibilityValidation?.needsReview;

  switch (stage) {
    case "submitted":
      return fr
        ? {
            subject: `Réclamation reçue – ${id}`,
            intro: `Nous avons bien reçu votre réclamation pour le vol ${claim.flightNumber} du ${claim.flightDate}.`,
            body: [
              `Votre numéro de réclamation est ${id}. Conservez-le : il figure dans chacun de nos courriels.`,
              comp ? `Indemnisation RPPA estimée : ${comp} par passager. Si vous nous confiez le dossier, nos honoraires de 15 % (${fee}) ne sont prélevés que si vous êtes payé; avec la trousse autonome, vous gardez 100 %.` : `Nous vérifierons l'admissibilité auprès de la compagnie avant de confirmer un montant.`,
              needsReview ? `La cause de la perturbation sera confirmée auprès de la compagnie.` : ``,
              claim.poaSigned ? `` : `Prochaine étape : signez la procuration pour que nous puissions agir en votre nom.`,
            ],
            action: claim.poaSigned ? { label: "Suivre ma réclamation", url: track } : { label: "Signer la procuration", url: signPoaUrl(id) },
          }
        : {
            subject: `Claim received – ${id}`,
            intro: `We have received your claim for flight ${claim.flightNumber} on ${claim.flightDate}.`,
            body: [
              `Your Claim ID is ${id}. Keep it: we quote it in every email.`,
              comp ? `Estimated APPR compensation: ${comp} per passenger. If you hand us the file, our 15% fee (${fee}) is only collected once you are paid; with the self-serve kit you keep 100%.` : `We will confirm eligibility with the airline before confirming an amount.`,
              needsReview ? `The cause of the disruption will be confirmed with the airline.` : ``,
              claim.poaSigned ? `` : `Next step: sign the Power of Attorney so we can act on your behalf.`,
            ],
            action: claim.poaSigned ? { label: "Track my claim", url: track } : { label: "Sign the Power of Attorney", url: signPoaUrl(id) },
          };
    case "sent_to_airline":
      return fr
        ? {
            subject: `Réclamation transmise à la compagnie – ${id}`,
            intro: `Nous avons transmis votre réclamation à la compagnie aérienne.`,
            body: [`En vertu du RPPA, elle dispose de 30 jours pour répondre. Nous vous écrirons dès que nous aurons une réponse. Si elle refuse ou ne répond pas, nous vous proposerons la suite : les petites créances du Québec (plus rapides) ou une plainte à l'Office des transports du Canada.`],
            action: { label: "Suivre ma réclamation", url: track },
          }
        : {
            subject: `Claim sent to the airline – ${id}`,
            intro: `We have sent your claim to the airline.`,
            body: [`Under the APPR the airline has 30 days to respond. We will write as soon as we hear back. If it refuses or stays silent, we will propose the next step: Québec small claims (the faster route) or a complaint to the Canadian Transportation Agency.`],
            action: { label: "Track my claim", url: track },
          };
    case "escalated":
      return fr
        ? {
            subject: `Dossier porté à l'Office des transports du Canada – ${id}`,
            intro: `La compagnie n'a pas réglé votre réclamation dans les délais, alors nous l'avons portée à l'Office des transports du Canada (OTC).`,
            body: [`Le traitement par l'OTC peut prendre plusieurs mois. Aucune action n'est requise de votre part; nous vous tiendrons au courant.`],
            action: { label: "Suivre ma réclamation", url: track },
          }
        : {
            subject: `Claim escalated to the Canadian Transportation Agency – ${id}`,
            intro: `The airline did not resolve your claim in time, so we have escalated it to the Canadian Transportation Agency (CTA).`,
            body: [`CTA processing can take several months. Nothing is needed from you; we will keep you posted.`],
            action: { label: "Track my claim", url: track },
          };
    case "approved":
      return fr
        ? {
            subject: `Bonne nouvelle : réclamation approuvée – ${id}`,
            intro: `La compagnie a accepté votre réclamation.`,
            body: [comp ? (net ? `Montant accordé : ${comp}. Nos honoraires de 15 % : ${fee}. Vous recevrez ${net}.` : `Montant accordé : ${comp}. Avec la trousse autonome, tout vous revient.`) : ``, `Nous vous écrirons dès que le paiement sera traité.`],
            action: { label: "Suivre ma réclamation", url: track },
          }
        : {
            subject: `Good news: claim approved – ${id}`,
            intro: `The airline has accepted your claim.`,
            body: [comp ? (net ? `Amount awarded: ${comp}. Our 15% fee: ${fee}. You will receive ${net}.` : `Amount awarded: ${comp}. With the self-serve kit, all of it is yours.`) : ``, `We will write again as soon as payment is processed.`],
            action: { label: "Track my claim", url: track },
          };
    case "rejected":
      return fr
        ? {
            subject: `Mise à jour de votre réclamation – ${id}`,
            intro: `Malheureusement, votre réclamation n'a pas été retenue.`,
            body: [`Après vérification auprès de la compagnie, la perturbation n'est pas indemnisable en vertu du RPPA. Vous ne nous devez rien.`, `Si vous avez de nouveaux éléments, écrivez-nous à ${SUPPORT_EMAIL}.`],
          }
        : {
            subject: `Update on your claim – ${id}`,
            intro: `Unfortunately your claim was not successful.`,
            body: [`After checking with the airline, the disruption is not compensable under the APPR. You owe us nothing.`, `If you have new information, write to ${SUPPORT_EMAIL}.`],
          };
    case "paid":
      return fr
        ? {
            subject: `Paiement complété – ${id}`,
            intro: `Votre dossier est clos : l'indemnisation a été versée.`,
            body: [net ? `Après nos honoraires de 15 % (${fee}), vous recevez ${net}.` : ``, `Merci d'avoir fait confiance à ${BRAND_NAME}.`],
          }
        : {
            subject: `Payment complete – ${id}`,
            intro: `Your claim is closed: the compensation has been paid.`,
            body: [net ? `After our 15% fee (${fee}), you receive ${net}.` : ``, `Thank you for trusting ${BRAND_NAME}.`],
          };
    case "payment_link":
      return fr
        ? {
            subject: `Facture de commission – ${id}`,
            intro: `La compagnie vous a versé l'indemnisation directement. Voici notre facture pour la commission convenue.`,
            body: [comp ? `Indemnisation reçue : ${comp}. Commission de 15 % : ${fee}.` : ``, extras.paymentLink ? `Payez en ligne en toute sécurité avec le bouton ci-dessous.` : `Veuillez effectuer un virement Interac à ${SUPPORT_EMAIL} en indiquant votre numéro de réclamation.`],
            action: extras.paymentLink ? { label: `Payer ${fee}`, url: extras.paymentLink } : undefined,
          }
        : {
            subject: `Commission invoice – ${id}`,
            intro: `The airline paid your compensation directly. Here is our invoice for the agreed commission.`,
            body: [comp ? `Compensation received: ${comp}. 15% commission: ${fee}.` : ``, extras.paymentLink ? `Pay securely online with the button below.` : `Please send an Interac e-Transfer to ${SUPPORT_EMAIL} quoting your Claim ID.`],
            action: extras.paymentLink ? { label: `Pay ${fee}`, url: extras.paymentLink } : undefined,
          };
    case "kit_ready":
      return fr
        ? {
            subject: `Votre trousse de réclamation – ${id}`,
            intro: `Votre trousse est prête : lettre de mise en demeure, liste des preuves, compte à rebours et prochaines étapes.`,
            body: [`Envoyez la lettre à la compagnie dès aujourd'hui et notez la date : elle a 30 jours pour répondre. Gardez votre dossier à jour en ligne; si elle refuse, nous pouvons préparer votre dossier pour les petites créances ou prendre le relais.`],
            action: { label: "Ouvrir ma trousse", url: kitUrl(id) },
          }
        : {
            subject: `Your claim kit – ${id}`,
            intro: `Your kit is ready: demand letter, evidence checklist, countdown and next steps.`,
            body: [`Send the letter to the airline today and note the date: it has 30 days to respond. Keep your online file up to date; if it refuses, we can prepare your small-claims file or take over.`],
            action: { label: "Open my kit", url: kitUrl(id) },
          };
    case "kit_deadline_passed":
      return fr
        ? {
            subject: `30 jours écoulés – que faire maintenant – ${id}`,
            intro: `Les 30 jours accordés à la compagnie pour répondre sont écoulés.`,
            body: [`Si elle a payé : bravo, dites-le-nous. Si elle a refusé ou n'a pas répondu, deux options : la plainte à l'Office des transports du Canada (gratuite, mais longue) ou la Division des petites créances (quelques mois). Nous pouvons préparer votre dossier ou prendre le relais.`],
            action: { label: "Voir mes options", url: kitUrl(id) },
          }
        : {
            subject: `30 days are up – what to do now – ${id}`,
            intro: `The 30 days the airline had to respond have passed.`,
            body: [`If it paid: great, let us know. If it refused or stayed silent, two options: a complaint to the Canadian Transportation Agency (free, but slow) or the Small Claims Division (a few months). We can prepare your file or take over.`],
            action: { label: "See my options", url: kitUrl(id) },
          };
    case "poa_signed":
      return fr
        ? {
            subject: `Procuration signée – ${id}`,
            intro: `Merci! Votre procuration est signée et jointe à ce courriel.`,
            body: [`Nous pouvons maintenant agir en votre nom auprès de la compagnie. Vous pouvez révoquer ce mandat en tout temps par courriel à ${SUPPORT_EMAIL}; les règles sont dans nos Conditions d'utilisation.`],
            action: { label: "Suivre ma réclamation", url: track },
          }
        : {
            subject: `Power of Attorney signed – ${id}`,
            intro: `Thank you! Your Power of Attorney is signed and attached to this email.`,
            body: [`We can now act on your behalf with the airline. You can revoke it at any time by email to ${SUPPORT_EMAIL}; the rules are in our Terms of Service.`],
            action: { label: "Track my claim", url: track },
          };
  }
}

function render(claim: Claim, copy: StageCopy, handler?: string | null) {
  const fr = claim.language === "fr";
  const greeting = fr ? `Bonjour ${claim.passengerName},` : `Dear ${claim.passengerName},`;
  const closing = handler
    ? fr ? `Cordialement,<br>${handler}, pour ${BRAND_NAME}<br><span style="font-size:12px;color:#666;">Je suis la personne qui suit votre dossier. Répondez à ce courriel pour me joindre.</span>` : `Best regards,<br>${handler}, for ${BRAND_NAME}<br><span style="font-size:12px;color:#666;">I am the person following your file. Reply to this email to reach me.</span>`
    : fr ? `Cordialement,<br>L'équipe ${BRAND_NAME}` : `Best regards,<br>The ${BRAND_NAME} Team`;
  const paragraphs = copy.body.filter(Boolean);
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <p>${greeting}</p>
      <p><strong>${copy.intro}</strong></p>
      ${paragraphs.map((line) => `<p>${line}</p>`).join("")}
      ${copy.action ? `<p><a href="${copy.action.url}" style="display:inline-block;padding:10px 16px;background:#1d5a74;color:#fff;text-decoration:none;border-radius:999px;">${copy.action.label}</a></p>` : ""}
      <p style="font-size:12px;color:#666;">${fr ? "Numéro de réclamation" : "Claim ID"}: ${claim.claimId}</p>
      <p>${closing}</p>
    </div>`;
  const text = [greeting, "", copy.intro, ...paragraphs, copy.action ? `${copy.action.label}: ${copy.action.url}` : "", `${fr ? "Numéro de réclamation" : "Claim ID"}: ${claim.claimId}`, "", closing.replace(/<br>/g, "\n")]
    .filter((line) => line !== undefined)
    .join("\n").replace(/<[^>]+>/g, "");
  return { subject: copy.subject, html, text };
}

/** Send the email for a stage and log it on the claim. Never throws. */
export async function sendStageEmail(
  claim: Claim,
  stage: ClaimStage,
  options: { actorEmail?: string | null; paymentLink?: string; attachments?: { filename: string; content: Buffer; contentType?: string }[] } = {},
): Promise<boolean> {
  const copy = copyFor(claim, stage, { paymentLink: options.paymentLink });
  let handler: string | null = null;
  if (claim.assignedTo) {
    try { handler = (await storage.getUser(claim.assignedTo))?.firstName?.trim() || null; } catch { /* no signature then */ }
  }
  const mail = render(claim, copy, handler);
  let sent = false;
  try {
    sent = await emailService.sendMail({ to: claim.email, ...mail, attachments: options.attachments });
  } catch (error) {
    console.error(`Stage email ${stage} failed for ${claim.claimId}:`, error);
  }
  try {
    await storage.addClaimEvent({
      claimId: claim.id,
      type: "email",
      message: sent ? `Email sent: "${copy.subject}"` : `Email NOT sent (SMTP not configured): "${copy.subject}"`,
      actorEmail: options.actorEmail ?? null,
      metadata: { stage, sent, to: claim.email },
    });
  } catch (error) {
    console.error("Could not log email event:", error);
  }
  return sent;
}
