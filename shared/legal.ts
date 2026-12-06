/**
 * Legal documents, one source of truth for the website pages, the consent
 * modals and the markdown copies the server writes to disk.
 *
 * French is the governing version (Charter of the French language); English
 * is a courtesy translation. Plain language on purpose: a passenger should be
 * able to read these without a lawyer. A Québec lawyer should still review
 * them before launch; see docs/experience-2026-12-06.
 */
import { BRAND_NAME, SUPPORT_EMAIL, BUSINESS_CITY, BUSINESS_NEQ } from "./brand";

export type LegalDocType = "terms" | "privacy" | "dataRetention" | "poa" | "emailMarketing";
export type LegalLang = "en" | "fr";

export const LEGAL_VERSION = "2.1";
export const LEGAL_UPDATED = "2026-12-06";
export const LEGAL_DOC_TYPES: LegalDocType[] = ["terms", "privacy", "dataRetention", "poa", "emailMarketing"];

export interface LegalSection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
}

export interface LegalDocument {
  type: LegalDocType;
  title: string;
  /** one sentence shown under the title */
  summary: string;
  sections: LegalSection[];
  version: string;
  updated: string;
}

const registration = (fr: boolean) =>
  BUSINESS_NEQ
    ? fr
      ? ` (NEQ ${BUSINESS_NEQ})`
      : ` (Québec enterprise number ${BUSINESS_NEQ})`
    : "";

/* -------------------------------------------------------------------------- */
/* Terms                                                                       */
/* -------------------------------------------------------------------------- */

function termsFr(): LegalDocument {
  return {
    type: "terms",
    title: "Conditions d'utilisation",
    summary: "Ce que nous faisons pour vous, ce que ça coûte, et ce que chacun s'engage à faire.",
    version: LEGAL_VERSION,
    updated: LEGAL_UPDATED,
    sections: [
      {
        heading: "1. Qui nous sommes",
        paragraphs: [
          `${BRAND_NAME}${registration(true)} est une entreprise établie à ${BUSINESS_CITY}. Nous aidons les passagers à obtenir l'indemnisation prévue par le Règlement sur la protection des passagers aériens (RPPA, DORS/2019-150) lorsqu'un vol est retardé, annulé ou qu'un embarquement est refusé. Vous pouvez nous joindre à ${SUPPORT_EMAIL}.`,
          "Nous ne sommes pas un cabinet d'avocats et nous ne donnons pas d'avis juridiques. Les renseignements publiés sur le site sont d'ordre général.",
        ],
      },
      {
        heading: "2. Nos trois services",
        bullets: [
          "Vérification gratuite : vous entrez votre numéro de vol et répondez à quelques questions; nous vous disons si vous semblez admissible et pour quel montant. C'est gratuit et sans engagement.",
          "Trousse autonome : un produit numérique payant (résumé d'admissibilité, liste de preuves, lettre de mise en demeure bilingue, compte à rebours de 30 jours, guide des étapes suivantes et, en cas de refus, dossier de petites créances). Vous envoyez vous-même la lettre et vous gardez 100 % de l'indemnité.",
          "Réclamation gérée : vous nous donnez un mandat écrit. Nous écrivons à la compagnie en votre nom, vérifions les données de vol, relançons, et vous tenons informé. Nos honoraires sont un pourcentage de l'indemnité réellement obtenue, payables seulement si vous êtes indemnisé.",
        ],
        paragraphs: [
          "En cas de refus de la compagnie, nous pouvons, avec votre accord, préparer une plainte à l'Office des transports du Canada ou un dossier pour la Division des petites créances de la Cour du Québec. Devant les petites créances, vous vous présentez vous-même : la loi n'autorise pas une entreprise à vous y représenter (art. 542 du Code de procédure civile). Nous préparons le dossier et nous vous préparons à l'audience ou à la médiation.",
        ],
      },
      {
        heading: "3. Estimations",
        paragraphs: [
          "Notre estimation repose sur vos réponses, sur le barème du RPPA et sur les données de vol publiques. Ce n'est pas une garantie. La compagnie aérienne répond d'abord; en cas de désaccord, l'Office ou le tribunal tranche. Les montants sont fixés par la loi : de 400 $ à 1 000 $ par passager pour un retard ou une annulation selon la durée et la taille du transporteur, et de 900 $ à 2 400 $ en cas de refus d'embarquement.",
        ],
      },
      {
        heading: "4. Trousse autonome : prix, livraison et annulation",
        paragraphs: [
          "Le prix de la trousse est affiché en dollars canadiens avant le paiement, taxes applicables en sus lorsqu'elles s'appliquent. Le paiement se fait en ligne par carte, traité par notre fournisseur de paiement; nous ne conservons pas votre numéro de carte. La trousse est livrée immédiatement en ligne.",
          "Si la trousse ne correspond pas à votre situation, écrivez-nous dans les 14 jours suivant l'achat : nous vous remboursons intégralement, à condition que la lettre n'ait pas encore été envoyée à la compagnie. Le remboursement est effectué dans les 15 jours. Ces engagements s'ajoutent à vos droits en matière de contrat à distance prévus par la Loi sur la protection du consommateur (art. 54.1 et suivants), qui demeurent entiers.",
          "Vous ne payez jamais deux fois : si, après avoir acheté la trousse, vous nous confiez la réclamation (article 5), le prix payé pour la trousse est déduit intégralement de nos honoraires. Si nos honoraires sont inférieurs au prix de la trousse, vous ne nous devez rien de plus; la différence n'est pas remboursée.",
        ],
      },
      {
        heading: "5. Réclamation gérée : mandat et honoraires",
        paragraphs: [
          "Le mandat que vous signez nous autorise à communiquer avec la compagnie en votre nom, à demander et recevoir les documents relatifs au vol, et à recevoir l'indemnité pour vous la remettre après déduction de nos honoraires. Le pourcentage exact figure dans le mandat au moment où vous le signez; il est actuellement de 15 % de l'indemnité obtenue, taxes incluses. Si vous n'êtes pas indemnisé, vous ne nous devez rien.",
          "Si la compagnie nous verse l'indemnité, nous vous remettons votre part dans les 10 jours ouvrables suivant la réception des fonds, par virement. Si la compagnie vous verse l'indemnité directement, nous vous envoyons une facture pour nos honoraires, payable dans les 30 jours.",
          "Nos honoraires ne s'appliquent qu'aux sommes d'argent. Nous n'acceptons jamais un bon de voyage ou un crédit en votre nom sans votre accord écrit.",
          "Si nous devons aller plus loin (Office ou petites créances), nous vous le proposons par écrit avec le pourcentage applicable à cette étape, et rien ne se fait sans votre accord.",
        ],
      },
      {
        heading: "6. Vos engagements",
        bullets: [
          "Fournir des renseignements exacts et complets, et nous transmettre les documents demandés (carte d'embarquement, reçus, échanges avec la compagnie).",
          "Nous informer sans délai si la compagnie vous répond, vous paie ou vous propose un règlement.",
          "Ne pas confier la même réclamation à un autre service ni la présenter vous-même en parallèle pendant la durée du mandat.",
          "Ne pas accepter un règlement sans nous en parler lorsque nous gérons votre dossier.",
        ],
      },
      {
        heading: "7. Durée, révocation et retrait",
        paragraphs: [
          "Vous pouvez révoquer le mandat à tout moment par courriel. Si la révocation survient après que la compagnie a reçu notre réclamation et que celle-ci est ensuite payée, nos honoraires demeurent dus sur le montant obtenu. Si elle survient avant tout envoi, rien n'est dû.",
          "Nous pouvons nous retirer d'un dossier, sans frais pour vous, si les faits changent, si des renseignements se révèlent inexacts ou si nous jugeons que les chances de succès sont trop faibles. Nous vous l'écrivons et vous remettons votre dossier.",
          "Le mandat prend fin lorsque l'indemnité est versée et répartie, ou lorsque toutes les voies raisonnables ont été épuisées.",
        ],
      },
      {
        heading: "8. Sommes détenues pour vous",
        paragraphs: [
          "Les indemnités que nous recevons pour des passagers sont conservées dans un compte distinct de nos fonds d'exploitation jusqu'à leur remise. Nous ne les utilisons pour rien d'autre.",
        ],
      },
      {
        heading: "9. Responsabilité",
        paragraphs: [
          "Nous agissons avec diligence, mais nous ne garantissons aucun résultat : la décision appartient à la compagnie, à l'Office ou au tribunal. Dans la mesure permise par la loi, notre responsabilité à votre égard est limitée aux honoraires que nous avons reçus pour votre dossier. Rien dans les présentes ne limite les droits que vous accorde la Loi sur la protection du consommateur.",
        ],
      },
      {
        heading: "10. Renseignements personnels",
        paragraphs: ["La collecte et l'utilisation de vos renseignements sont décrites dans notre Politique de confidentialité, qui fait partie des présentes conditions."],
      },
      {
        heading: "11. Plaintes, droit applicable et langue",
        paragraphs: [
          `Une question ou une plainte? Écrivez à ${SUPPORT_EMAIL}; une personne vous répond dans les 10 jours ouvrables. Vous pouvez aussi vous adresser à l'Office de la protection du consommateur.`,
          "Les présentes conditions sont régies par les lois du Québec et les lois fédérales applicables. Tout litige relève des tribunaux du district de Montréal, sans préjudice de votre droit de saisir la Division des petites créances.",
          "Les présentes conditions sont rédigées en français. Une traduction anglaise est offerte à titre de courtoisie à la demande du consommateur; en cas de divergence, la version française prévaut.",
        ],
      },
      {
        heading: "12. Modifications",
        paragraphs: [`Nous pouvons modifier ces conditions. La version et la date figurent en haut de la page; les modifications ne s'appliquent pas rétroactivement à un mandat déjà signé. Version ${LEGAL_VERSION}, en vigueur le ${LEGAL_UPDATED}.`],
      },
    ],
  };
}

function termsEn(): LegalDocument {
  return {
    type: "terms",
    title: "Terms of Service",
    summary: "What we do for you, what it costs, and what each of us commits to.",
    version: LEGAL_VERSION,
    updated: LEGAL_UPDATED,
    sections: [
      {
        heading: "1. Who we are",
        paragraphs: [
          `${BRAND_NAME}${registration(false)} is a business based in ${BUSINESS_CITY}. We help passengers obtain the compensation set by Canada's Air Passenger Protection Regulations (APPR, SOR/2019-150) when a flight is delayed or cancelled or boarding is denied. You can reach us at ${SUPPORT_EMAIL}.`,
          "We are not a law firm and we do not give legal advice. Information published on the site is general in nature.",
        ],
      },
      {
        heading: "2. Our three services",
        bullets: [
          "Free check: you enter your flight number and answer a few questions; we tell you whether you appear eligible and for how much. Free, no commitment.",
          "Self-serve kit: a paid digital product (eligibility summary, evidence checklist, bilingual demand letter, 30-day countdown, next-step guide and, if the airline refuses, a small-claims file). You send the letter yourself and keep 100% of the compensation.",
          "Managed claim: you give us a written mandate. We write to the airline in your name, verify the flight data, follow up and keep you informed. Our fee is a percentage of the compensation actually obtained, payable only if you are compensated.",
        ],
        paragraphs: [
          "If the airline refuses, we can, with your agreement, prepare a complaint to the Canadian Transportation Agency or a file for the Small Claims Division of the Court of Québec. In small claims you appear yourself: the law does not allow a company to represent you there (art. 542 of the Code of Civil Procedure). We prepare the file and prepare you for the hearing or the mediation session.",
        ],
      },
      {
        heading: "3. Estimates",
        paragraphs: [
          "Our estimate rests on your answers, the APPR table and public flight data. It is not a guarantee. The airline answers first; in case of disagreement the Agency or the court decides. The amounts are set by law: $400 to $1,000 per passenger for a delay or cancellation depending on the length of the delay and the size of the carrier, and $900 to $2,400 for denied boarding.",
        ],
      },
      {
        heading: "4. Self-serve kit: price, delivery and cancellation",
        paragraphs: [
          "The kit's price is shown in Canadian dollars before payment, plus applicable taxes where they apply. Payment is made online by card through our payment provider; we do not keep your card number. The kit is delivered immediately online.",
          "If the kit does not fit your situation, write to us within 14 days of purchase: we refund it in full, provided the letter has not yet been sent to the airline. Refunds are issued within 15 days. These commitments are in addition to your rights for distance contracts under the Québec Consumer Protection Act (s. 54.1 and following), which remain intact.",
          "You never pay twice: if you buy the kit and later hand us the claim (section 5), the price you paid for the kit is deducted in full from our fee. If our fee is lower than the kit price, you owe nothing more; the difference is not refunded.",
        ],
      },
      {
        heading: "5. Managed claim: mandate and fee",
        paragraphs: [
          "The mandate you sign authorises us to communicate with the airline in your name, to request and receive documents about the flight, and to receive the compensation and remit it to you after deducting our fee. The exact percentage appears in the mandate when you sign it; it is currently 15% of the compensation obtained, taxes included. If you are not compensated, you owe us nothing.",
          "If the airline pays us, we remit your share within 10 business days of receiving the funds, by transfer. If the airline pays you directly, we send you an invoice for our fee, payable within 30 days.",
          "Our fee applies to money only. We never accept a travel voucher or credit in your name without your written agreement.",
          "If we need to go further (Agency or small claims), we propose it to you in writing with the percentage that applies at that stage, and nothing happens without your agreement.",
        ],
      },
      {
        heading: "6. Your commitments",
        bullets: [
          "Provide accurate and complete information, and send us the documents we ask for (boarding pass, receipts, exchanges with the airline).",
          "Tell us without delay if the airline answers you, pays you or offers a settlement.",
          "Do not give the same claim to another service or pursue it yourself in parallel while the mandate lasts.",
          "Do not accept a settlement without talking to us when we handle your file.",
        ],
      },
      {
        heading: "7. Duration, revocation and withdrawal",
        paragraphs: [
          "You can revoke the mandate at any time by email. If you revoke after the airline has received our claim and the claim is then paid, our fee remains due on the amount obtained. If you revoke before anything is sent, nothing is due.",
          "We may withdraw from a file, at no cost to you, if the facts change, if information turns out to be inaccurate or if we judge the chances of success too low. We write to you and hand your file back.",
          "The mandate ends when the compensation is paid and split, or when every reasonable route has been exhausted.",
        ],
      },
      {
        heading: "8. Money held for you",
        paragraphs: ["Compensation we receive for passengers is kept in an account separate from our operating funds until it is remitted. We use it for nothing else."],
      },
      {
        heading: "9. Liability",
        paragraphs: [
          "We act diligently but guarantee no result: the decision belongs to the airline, the Agency or the court. To the extent the law allows, our liability to you is limited to the fee we received for your file. Nothing in these terms limits the rights the Consumer Protection Act gives you.",
        ],
      },
      {
        heading: "10. Personal information",
        paragraphs: ["How we collect and use your information is described in our Privacy Policy, which forms part of these terms."],
      },
      {
        heading: "11. Complaints, governing law and language",
        paragraphs: [
          `A question or a complaint? Write to ${SUPPORT_EMAIL}; a person answers within 10 business days. You may also contact the Office de la protection du consommateur.`,
          "These terms are governed by the laws of Québec and applicable federal law. Disputes belong to the courts of the district of Montréal, without prejudice to your right to use the Small Claims Division.",
          "These terms are written in French. This English translation is offered as a courtesy at the consumer's request; if the two differ, the French version prevails.",
        ],
      },
      {
        heading: "12. Changes",
        paragraphs: [`We may change these terms. The version and date appear at the top of the page; changes do not apply retroactively to a mandate already signed. Version ${LEGAL_VERSION}, in force since ${LEGAL_UPDATED}.`],
      },
    ],
  };
}

/* -------------------------------------------------------------------------- */
/* Privacy                                                                     */
/* -------------------------------------------------------------------------- */

function privacyFr(): LegalDocument {
  return {
    type: "privacy",
    title: "Politique de confidentialité",
    summary: "Quels renseignements nous recueillons, pourquoi, avec qui nous les partageons, et vos droits.",
    version: LEGAL_VERSION,
    updated: LEGAL_UPDATED,
    sections: [
      {
        heading: "1. Responsable",
        paragraphs: [
          `${BRAND_NAME} est responsable des renseignements personnels qu'elle recueille. La personne responsable de la protection des renseignements personnels au sens de la Loi sur la protection des renseignements personnels dans le secteur privé (Loi 25) est la direction de l'entreprise. Vous pouvez la joindre à ${SUPPORT_EMAIL}.`,
        ],
      },
      {
        heading: "2. Ce que nous recueillons",
        bullets: [
          "Identité et coordonnées : nom, courriel, langue de préférence et, si vous les fournissez, numéro de téléphone et adresse.",
          "Votre vol et la perturbation : numéro de vol, date, aéroports, ce qui s'est passé, la raison donnée par la compagnie, les bons de repas reçus, le nombre de passagers sur la réservation.",
          "Documents : carte d'embarquement, reçus, courriels de la compagnie. Si vous utilisez la lecture automatique de carte d'embarquement, l'image est traitée pour en extraire le numéro de vol et la date.",
          "Mandat : votre signature électronique, la date et l'heure, l'adresse IP et le navigateur utilisés, conservés comme preuve du consentement.",
          "Compte : courriel et mot de passe (conservé sous forme hachée, jamais en clair).",
          "Paiement : traité par notre fournisseur de paiement; nous recevons une confirmation et les quatre derniers chiffres de la carte, jamais le numéro complet.",
          "Données techniques : adresse IP, type de navigateur et journaux de sécurité.",
        ],
        paragraphs: [
          "Témoins (cookies) : le site utilise un seul témoin, nécessaire à votre session. Votre langue et votre thème sont mémorisés dans votre navigateur. Nous n'utilisons aucun témoin publicitaire ni aucun outil de suivi tiers. Si cela change, nous vous demanderons votre consentement avant tout dépôt.",
        ],
      },
      {
        heading: "3. Pourquoi",
        bullets: [
          "Évaluer votre admissibilité et estimer le montant.",
          "Préparer, envoyer et suivre votre réclamation auprès de la compagnie, et au besoin auprès de l'Office des transports du Canada ou du tribunal.",
          "Vous tenir informé de l'avancement de votre dossier par courriel.",
          "Facturer nos honoraires et vous remettre votre part.",
          "Respecter nos obligations légales (comptabilité, fiscalité, preuve du consentement).",
          "Vous envoyer des conseils et des nouvelles seulement si vous y avez consenti séparément.",
        ],
        paragraphs: ["Nous recueillons seulement ce qui est nécessaire à ces fins, avec votre consentement et pour exécuter le service que vous nous demandez."],
      },
      {
        heading: "4. Avec qui nous partageons",
        bullets: [
          "La compagnie aérienne concernée, pour présenter et soutenir votre réclamation.",
          "L'Office des transports du Canada ou la Cour du Québec, seulement si vous nous demandez d'aller plus loin.",
          "Nos fournisseurs, liés par contrat et pour notre compte uniquement : hébergement et base de données, envoi de courriels, traitement des paiements, données de vol, et, si vous l'utilisez, le service de lecture de documents.",
          "Les autorités, lorsque la loi l'exige.",
        ],
        paragraphs: ["Nous ne vendons jamais vos renseignements et nous ne les communiquons à personne à des fins publicitaires."],
      },
      {
        heading: "5. Hors du Québec",
        paragraphs: [
          "Certains fournisseurs peuvent héberger ou traiter des renseignements à l'extérieur du Québec, notamment ailleurs au Canada ou aux États-Unis. Avant de confier des renseignements hors du Québec, nous évaluons les incidences sur la vie privée (art. 17 de la Loi 25) et nous exigeons par contrat une protection équivalente.",
        ],
      },
      {
        heading: "6. Combien de temps",
        paragraphs: ["Les durées de conservation sont décrites dans notre Politique de conservation des données. En résumé : un dossier de réclamation est conservé 7 ans après sa clôture pour nos obligations comptables et légales; une vérification gratuite non poursuivie est supprimée après 24 mois; un compte est supprimé sur demande, sous réserve de ces obligations."],
      },
      {
        heading: "7. Sécurité",
        paragraphs: [
          "Les données circulent chiffrées (HTTPS), les mots de passe sont hachés, l'accès aux dossiers est limité aux membres de l'équipe qui en ont besoin et journalisé. Nous tenons un registre des incidents de confidentialité. Si un incident présente un risque de préjudice sérieux, nous avisons la Commission d'accès à l'information et les personnes concernées.",
        ],
      },
      {
        heading: "8. Vos droits",
        bullets: [
          "Accéder aux renseignements que nous détenons sur vous et en obtenir une copie.",
          "Les faire rectifier s'ils sont inexacts ou incomplets.",
          "Retirer votre consentement; cela peut nous empêcher de poursuivre votre réclamation.",
          "Demander la suppression ou la désindexation, dans les limites de nos obligations légales.",
          "Obtenir vos renseignements dans un format structuré et couramment utilisé (portabilité).",
          "Déposer une plainte auprès de la Commission d'accès à l'information du Québec.",
        ],
        paragraphs: [`Pour exercer un droit, écrivez à ${SUPPORT_EMAIL}. Nous répondons dans les 30 jours.`],
      },
      {
        heading: "9. Décisions automatisées",
        paragraphs: [
          "Notre estimation d'admissibilité et le classement de votre dossier (fort, moyen, faible) sont calculés automatiquement à partir de vos réponses, du barème du RPPA et des données de vol. Aucune décision qui vous concerne, comme accepter un mandat ou porter le dossier plus loin, n'est prise sans qu'une personne de l'équipe l'ait revue. Vous pouvez demander les renseignements utilisés et faire corriger une erreur.",
        ],
      },
      {
        heading: "10. Mineurs",
        paragraphs: ["Le service s'adresse aux adultes. Un parent ou tuteur réclame pour un enfant inscrit sur la même réservation."],
      },
      {
        heading: "11. Modifications et contact",
        paragraphs: [`Nous pouvons mettre à jour cette politique; la version et la date figurent en haut de la page. Version ${LEGAL_VERSION}, en vigueur le ${LEGAL_UPDATED}. Questions : ${SUPPORT_EMAIL}.`],
      },
    ],
  };
}

function privacyEn(): LegalDocument {
  return {
    type: "privacy",
    title: "Privacy Policy",
    summary: "What we collect, why, who we share it with, and your rights.",
    version: LEGAL_VERSION,
    updated: LEGAL_UPDATED,
    sections: [
      {
        heading: "1. Who is responsible",
        paragraphs: [
          `${BRAND_NAME} is responsible for the personal information it collects. The person in charge of the protection of personal information under Québec's Act respecting the protection of personal information in the private sector (Law 25) is the company's management, reachable at ${SUPPORT_EMAIL}.`,
        ],
      },
      {
        heading: "2. What we collect",
        bullets: [
          "Identity and contact details: name, email, preferred language and, if you provide them, phone number and address.",
          "Your flight and the disruption: flight number, date, airports, what happened, the reason the airline gave, meal vouchers received, the number of passengers on the booking.",
          "Documents: boarding pass, receipts, emails from the airline. If you use the automatic boarding-pass reader, the image is processed to extract the flight number and date.",
          "Mandate: your electronic signature, the date and time, the IP address and browser used, kept as proof of consent.",
          "Account: email and password (stored hashed, never in clear text).",
          "Payment: handled by our payment provider; we receive a confirmation and the last four digits of the card, never the full number.",
          "Technical data: IP address, browser type and security logs.",
        ],
        paragraphs: [
          "Cookies: the site uses a single cookie, needed for your session. Your language and theme are remembered in your browser. We use no advertising cookies and no third-party tracking tools. If that changes, we will ask for your consent before setting any.",
        ],
      },
      {
        heading: "3. Why",
        bullets: [
          "Assess your eligibility and estimate the amount.",
          "Prepare, send and follow your claim with the airline and, if needed, with the Canadian Transportation Agency or the court.",
          "Keep you informed of your file's progress by email.",
          "Invoice our fee and remit your share.",
          "Meet our legal obligations (accounting, tax, proof of consent).",
          "Send you tips and news only if you consented to that separately.",
        ],
        paragraphs: ["We collect only what these purposes need, with your consent and to perform the service you ask for."],
      },
      {
        heading: "4. Who we share with",
        bullets: [
          "The airline concerned, to present and support your claim.",
          "The Canadian Transportation Agency or the Court of Québec, only if you ask us to go further.",
          "Our providers, bound by contract and acting only for us: hosting and database, email delivery, payment processing, flight data and, if you use it, the document-reading service.",
          "Authorities, where the law requires it.",
        ],
        paragraphs: ["We never sell your information and never pass it to anyone for advertising."],
      },
      {
        heading: "5. Outside Québec",
        paragraphs: [
          "Some providers may host or process information outside Québec, including elsewhere in Canada or in the United States. Before entrusting information outside Québec we assess the privacy impact (s. 17 of Law 25) and require equivalent protection by contract.",
        ],
      },
      {
        heading: "6. How long",
        paragraphs: ["Retention periods are described in our Data Retention Policy. In short: a claim file is kept 7 years after it closes for accounting and legal obligations; a free check that is not pursued is deleted after 24 months; an account is deleted on request, subject to those obligations."],
      },
      {
        heading: "7. Security",
        paragraphs: [
          "Data travels encrypted (HTTPS), passwords are hashed, access to files is limited to team members who need it and is logged. We keep a register of confidentiality incidents. If an incident presents a risk of serious injury, we notify the Commission d'accès à l'information and the people concerned.",
        ],
      },
      {
        heading: "8. Your rights",
        bullets: [
          "Access the information we hold about you and obtain a copy.",
          "Have it corrected if it is inaccurate or incomplete.",
          "Withdraw your consent; this may prevent us from pursuing your claim.",
          "Ask for deletion or de-indexing, within the limits of our legal obligations.",
          "Receive your information in a structured, commonly used format (portability).",
          "File a complaint with the Commission d'accès à l'information du Québec.",
        ],
        paragraphs: [`To exercise a right, write to ${SUPPORT_EMAIL}. We answer within 30 days.`],
      },
      {
        heading: "9. Automated decisions",
        paragraphs: [
          "Our eligibility estimate and the strength rating of your file (strong, medium, weak) are computed automatically from your answers, the APPR table and flight data. No decision that affects you, such as accepting a mandate or escalating the file, is made without a member of the team reviewing it. You may ask for the information used and have an error corrected.",
        ],
      },
      {
        heading: "10. Minors",
        paragraphs: ["The service is for adults. A parent or guardian claims for a child on the same booking."],
      },
      {
        heading: "11. Changes and contact",
        paragraphs: [`We may update this policy; the version and date appear at the top of the page. Version ${LEGAL_VERSION}, in force since ${LEGAL_UPDATED}. Questions: ${SUPPORT_EMAIL}.`],
      },
    ],
  };
}

/* -------------------------------------------------------------------------- */
/* Data retention                                                              */
/* -------------------------------------------------------------------------- */

function retentionFr(): LegalDocument {
  return {
    type: "dataRetention",
    title: "Politique de conservation des données",
    summary: "Combien de temps nous gardons chaque type de renseignement, et pourquoi.",
    version: LEGAL_VERSION,
    updated: LEGAL_UPDATED,
    sections: [
      {
        heading: "1. Durées",
        bullets: [
          "Dossier de réclamation (gérée ou trousse) : 7 ans après la clôture, pour nos obligations comptables et fiscales et pour la prescription civile.",
          "Mandat signé et preuves de consentement : conservés avec le dossier, même durée.",
          "Vérification gratuite non poursuivie : 24 mois après la dernière activité, puis suppression.",
          "Compte utilisateur : tant que le compte existe; supprimé sur demande, sous réserve des dossiers encore soumis à conservation.",
          "Documents téléversés (cartes d'embarquement, reçus) : même durée que le dossier auquel ils appartiennent.",
          "Journaux techniques et de sécurité : 12 mois.",
          "Consentement aux courriels d'information : jusqu'au retrait, puis trace du retrait conservée 3 ans (Loi canadienne anti-pourriel).",
        ],
      },
      {
        heading: "2. Suppression",
        paragraphs: ["À l'échéance, les renseignements sont supprimés ou anonymisés de façon irréversible. Sur demande, nous supprimons plus tôt tout ce que la loi ne nous oblige pas à garder, et nous vous confirmons par écrit."],
      },
    ],
  };
}

function retentionEn(): LegalDocument {
  return {
    type: "dataRetention",
    title: "Data Retention Policy",
    summary: "How long we keep each kind of information, and why.",
    version: LEGAL_VERSION,
    updated: LEGAL_UPDATED,
    sections: [
      {
        heading: "1. Periods",
        bullets: [
          "Claim file (managed or kit): 7 years after closure, for accounting and tax obligations and the civil limitation period.",
          "Signed mandate and consent records: kept with the file, same period.",
          "Free check not pursued: 24 months after the last activity, then deleted.",
          "User account: as long as the account exists; deleted on request, subject to files still under retention.",
          "Uploaded documents (boarding passes, receipts): same period as the file they belong to.",
          "Technical and security logs: 12 months.",
          "Consent to information emails: until withdrawn, then a record of the withdrawal kept 3 years (Canada's anti-spam law).",
        ],
      },
      {
        heading: "2. Deletion",
        paragraphs: ["At the end of the period, information is deleted or irreversibly anonymised. On request we delete earlier anything the law does not require us to keep, and confirm in writing."],
      },
    ],
  };
}

/* -------------------------------------------------------------------------- */
/* Mandate summary (the signed PDF carries the full text)                      */
/* -------------------------------------------------------------------------- */

function poaFr(): LegalDocument {
  return {
    type: "poa",
    title: "Mandat (procuration) : l'essentiel",
    summary: "Ce que vous nous autorisez à faire lorsque nous gérons votre réclamation.",
    version: LEGAL_VERSION,
    updated: LEGAL_UPDATED,
    sections: [
      {
        heading: "1. Ce que le mandat permet",
        bullets: [
          "Écrire à la compagnie aérienne en votre nom et recevoir ses réponses.",
          "Demander les documents et données relatifs au vol.",
          "Recevoir l'indemnité pour vous la remettre, après déduction des honoraires convenus.",
          "Avec votre accord écrit, déposer et suivre une plainte à l'Office des transports du Canada.",
        ],
      },
      {
        heading: "2. Ce que le mandat ne permet pas",
        bullets: [
          "Accepter un bon de voyage ou un règlement sans votre accord écrit.",
          "Vous représenter devant la Division des petites créances : vous vous y présentez vous-même, avec le dossier que nous préparons.",
          "Utiliser vos renseignements pour autre chose que votre réclamation.",
        ],
      },
      {
        heading: "3. Honoraires et fin du mandat",
        paragraphs: [
          "Le pourcentage exact figure dans le document que vous signez (actuellement 15 % de l'indemnité obtenue, taxes incluses). Rien n'est dû si vous n'êtes pas indemnisé. Vous pouvez révoquer le mandat par courriel à tout moment; les règles de révocation sont décrites dans les Conditions d'utilisation, section 7.",
          "Le texte complet, daté et signé, vous est envoyé en PDF immédiatement après la signature et reste accessible dans votre espace.",
        ],
      },
    ],
  };
}

function poaEn(): LegalDocument {
  return {
    type: "poa",
    title: "Mandate (power of attorney): the essentials",
    summary: "What you authorise us to do when we handle your claim.",
    version: LEGAL_VERSION,
    updated: LEGAL_UPDATED,
    sections: [
      {
        heading: "1. What the mandate allows",
        bullets: [
          "Write to the airline in your name and receive its answers.",
          "Request documents and data about the flight.",
          "Receive the compensation and remit it to you after deducting the agreed fee.",
          "With your written agreement, file and follow a complaint with the Canadian Transportation Agency.",
        ],
      },
      {
        heading: "2. What the mandate does not allow",
        bullets: [
          "Accept a travel voucher or a settlement without your written agreement.",
          "Represent you in the Small Claims Division: you appear yourself, with the file we prepare.",
          "Use your information for anything other than your claim.",
        ],
      },
      {
        heading: "3. Fee and end of the mandate",
        paragraphs: [
          "The exact percentage appears in the document you sign (currently 15% of the compensation obtained, taxes included). Nothing is due if you are not compensated. You can revoke the mandate by email at any time; the revocation rules are in the Terms of Service, section 7.",
          "The full text, dated and signed, is emailed to you as a PDF right after signing and stays available in your account.",
        ],
      },
    ],
  };
}

/* -------------------------------------------------------------------------- */
/* Email marketing                                                             */
/* -------------------------------------------------------------------------- */

function marketingFr(): LegalDocument {
  return {
    type: "emailMarketing",
    title: "Courriels d'information",
    summary: "Ce que vous recevez si vous cochez la case facultative, et comment arrêter.",
    version: LEGAL_VERSION,
    updated: LEGAL_UPDATED,
    sections: [
      {
        heading: "1. Ce que vous recevez",
        paragraphs: ["Au plus deux courriels par mois : vos droits lors d'une perturbation, les changements au Règlement, et des rappels utiles avant les périodes de voyage. Jamais de publicité pour d'autres entreprises."],
      },
      {
        heading: "2. Votre choix",
        paragraphs: ["Ce consentement est facultatif et distinct des courriels liés à votre dossier, que vous recevez dans tous les cas. Vous pouvez vous désabonner en un clic au bas de chaque courriel ou en nous écrivant. Nous conservons la trace de votre consentement et de son retrait conformément à la Loi canadienne anti-pourriel."],
      },
    ],
  };
}

function marketingEn(): LegalDocument {
  return {
    type: "emailMarketing",
    title: "Information emails",
    summary: "What you receive if you tick the optional box, and how to stop.",
    version: LEGAL_VERSION,
    updated: LEGAL_UPDATED,
    sections: [
      {
        heading: "1. What you receive",
        paragraphs: ["At most two emails a month: your rights during a disruption, changes to the Regulations, and useful reminders before travel periods. Never advertising for other companies."],
      },
      {
        heading: "2. Your choice",
        paragraphs: ["This consent is optional and separate from the emails about your file, which you receive in every case. You can unsubscribe in one click at the bottom of every email or by writing to us. We keep a record of your consent and of its withdrawal, as Canada's anti-spam law requires."],
      },
    ],
  };
}

/* -------------------------------------------------------------------------- */

export function legalDocument(type: LegalDocType, lang: LegalLang): LegalDocument {
  const fr = lang === "fr";
  switch (type) {
    case "terms": return fr ? termsFr() : termsEn();
    case "privacy": return fr ? privacyFr() : privacyEn();
    case "dataRetention": return fr ? retentionFr() : retentionEn();
    case "poa": return fr ? poaFr() : poaEn();
    case "emailMarketing": return fr ? marketingFr() : marketingEn();
  }
}

/** Markdown rendering, used for the on-disk copies and for exports. */
export function legalMarkdown(type: LegalDocType, lang: LegalLang): string {
  const doc = legalDocument(type, lang);
  const out: string[] = [`# ${doc.title}`, "", doc.summary, "", `Version ${doc.version} · ${doc.updated}`, ""];
  for (const section of doc.sections) {
    out.push(`## ${section.heading}`, "");
    for (const p of section.paragraphs ?? []) out.push(p, "");
    for (const b of section.bullets ?? []) out.push(`- ${b}`);
    if (section.bullets?.length) out.push("");
  }
  return out.join("\n");
}

/** Plain text (for modals and email attachments). */
export function legalText(type: LegalDocType, lang: LegalLang): string {
  const doc = legalDocument(type, lang);
  return doc.sections
    .map((s) => [s.heading, ...(s.paragraphs ?? []), ...(s.bullets ?? []).map((b) => `• ${b}`)].join("\n"))
    .join("\n\n");
}
