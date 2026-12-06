import type { Express, RequestHandler } from "express";
import { createServer, type Server } from "http";
import fs from "fs";
import path from "path";
import { createHash, randomBytes, randomUUID } from "crypto";
import multer from "multer";
import { z } from "zod";
import { storage } from "./storage";
import { insertClaimSchema, CLAIM_STATUSES, USER_ROLES, type Claim } from "@shared/schema";
import { estimateCompensation, getReasonStatus, isDelayBand, bandsForIssue, ISSUE_TYPES, type CompensationEstimate } from "@shared/appr";
import { verifyEmailSignature, verifyClaimToken, signPoaUrl, kitUrl, pricingConfig, appUrl } from "./config";
import { renderKitPdf, kitFileName, demandLetter, rebuttalLetter, isRebuttalKind } from "./services/kit";
import { renderSmallClaimsPdf, smallClaimsFileName } from "./services/small-claims";
import { runReminders } from "./services/reminders";
import { flightKeyFor } from "@shared/schema";
import { parseTriage, scoreTriage, TRIAGE_DEFAULTS } from "@shared/triage";
import { claimLimiter, lookupLimiter } from "./security";
import { publicClaimView } from "./public-claim";
import { LEGAL_VERSION } from "@shared/legal";
import { getAirlineByFlightNumber, applyKitCredit } from "@shared/appr";

/**
 * Where a claim letter is emailed. AIRLINE_CLAIMS_EMAILS is a JSON map keyed by
 * IATA code ({"AC":"...","WS":"..."}); AIRLINE_CLAIMS_EMAIL is the fallback for
 * carriers not in the map (both optional).
 */
function airlineClaimsEmail(flightNumber: string): string | undefined {
  const code = getAirlineByFlightNumber(flightNumber)?.code;
  try {
    const map = JSON.parse(process.env.AIRLINE_CLAIMS_EMAILS || "{}") as Record<string, string>;
    if (code && typeof map[code] === "string" && map[code].includes("@")) return map[code];
  } catch {
    console.warn("AIRLINE_CLAIMS_EMAILS is not valid JSON; using AIRLINE_CLAIMS_EMAIL");
  }
  return process.env.AIRLINE_CLAIMS_EMAIL || undefined;
}
import { sendStageEmail } from "./services/claim-emails";
import { renderPoaPdf, storePoaPdf, poaFileName, POA_VERSION } from "./services/poa";
import { createCommissionCheckout, createKitCheckout, isStripeConfigured, verifyStripeSignature } from "./services/stripe";
import { lookupFlight, isFlightLookupConfigured, offlineFlightHint, normalizeFlightNumber } from "./services/flight-data";
import { extractBoardingPass, isBoardingPassAiConfigured } from "./services/boarding-pass";
import { isAiConfigured } from "./services/openai";
import { validateClaimEligibility, handleChatbotQuery, generateCommissionExplanation } from "./services/openai";
import { airtableService } from "./services/airtable";
import { docusignService } from "./services/docusign";
import { emailService } from "./services/email";
import { googleSheetsService } from "./services/google-sheets";
import { consentManager } from "./services/consent-manager";
import {
  setupAuth,
  isAuthenticated,
  isJuniorAdmin,
  isSeniorAdmin,
  isConfiguredAdmin,
  adminEmails,
  toPublicUser,
} from "./auth";

// ---------------------------------------------------------------------------
// File uploads (boarding passes, receipts). Stored on local disk; see README
// for the note about ephemeral disks on some hosts.
// ---------------------------------------------------------------------------
const UPLOADS_DIR = path.resolve(process.env.UPLOADS_DIR || "uploads");
const MAX_FILES = 5;
const ALLOWED_UPLOADS: Record<string, string> = {
  "application/pdf": ".pdf",
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
};

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      fs.mkdir(UPLOADS_DIR, { recursive: true }, (err) => cb(err, UPLOADS_DIR));
    },
    filename: (_req, file, cb) => cb(null, `${randomUUID()}${ALLOWED_UPLOADS[file.mimetype] ?? ""}`),
  }),
  limits: { fileSize: 10 * 1024 * 1024, files: MAX_FILES },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_UPLOADS[file.mimetype]) cb(null, true);
    else cb(new Error("Invalid file type. Only PDF, PNG, and JPG files are allowed."));
  },
});

const uploadDocuments: RequestHandler = (req, res, next) => {
  upload.array("documents", MAX_FILES)(req, res, (err: unknown) => {
    if (err) {
      return res.status(400).json({ message: err instanceof Error ? err.message : "File upload failed" });
    }
    next();
  });
};

async function removeFiles(files: Express.Multer.File[]) {
  await Promise.all(files.map((file) => fs.promises.unlink(file.path).catch(() => undefined)));
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

// Multipart forms send every value as text; turn "true"/"false" back into booleans.
const formBoolean = z.preprocess(
  (value) => value === true || value === "true" || value === "on" || value === "1",
  z.boolean(),
);

const claimSubmissionSchema = insertClaimSchema
  .omit({ documentsUrls: true, boardingPassUrl: true, poaDocumentUrl: true, status: true, flightData: true })
  .extend({
    passengerName: z.string().trim().min(1, "Passenger name is required"),
    email: z.string().trim().toLowerCase().email("A valid email address is required"),
    flightNumber: z.string().trim().min(2, "Flight number is required"),
    flightDate: z.string().trim().min(1, "Flight date is required"),
    departureAirport: z.string().trim().min(1, "Departure airport is required"),
    arrivalAirport: z.string().trim().min(1, "Arrival airport is required"),
    issueType: z.enum(["delayed", "cancelled", "denied-boarding", "missed-connection"]),
    delayDuration: z.string().refine(isDelayBand, { message: "Delay duration must be one of the listed ranges" }),
    delayReason: z.string().min(1, "Delay reason is required"),
    language: z.enum(["en", "fr"]).optional(),
    serviceLevel: z.enum(["managed", "kit"]).optional(),
    triage: z.string().max(5000).optional(), // JSON of TriageAnswers (multipart sends text)
    mealVouchers: z.string().trim().max(100).optional(),
    airlineReasonText: z.string().trim().max(2000).optional().transform((v) => (v ? v : undefined)),
    poaConsent: formBoolean.refine((value) => value === true, {
      message: "Power of Attorney consent is required to proceed with claim",
    }),
    poaRequested: formBoolean.optional(),
    emailMarketingConsentClaim: formBoolean.optional(),
    allClaimConsentsAccepted: formBoolean.optional(),
  })
  .refine((data) => bandsForIssue(data.issueType).some((band) => band.value === data.delayDuration), {
    message: "Delays under 3 hours are only compensable for denied boarding",
    path: ["delayDuration"],
  });

const calculatorSchema = z.object({
  issueType: z.enum(ISSUE_TYPES as [string, ...string[]]).optional(),
  carrierSize: z.enum(["large", "small"]).optional(),
  airline: z.string().trim().max(100).optional(),
  delayDuration: z.string(),
  delayReason: z.string().min(1, "Delay reason is required"),
  mealVouchers: z.string().max(100).optional(),
});

const statusUpdateSchema = z.object({
  status: z.enum(CLAIM_STATUSES),
  notes: z.string().trim().max(2000).optional(),
});

const consentRecordInputSchema = z.object({
  consentType: z.enum(["terms", "privacy", "dataRetention", "poa", "emailMarketing"]),
  userEmail: z.string().trim().toLowerCase().email(),
  userName: z.string().trim().min(1).max(200),
  claimId: z.string().trim().max(50).optional(),
  documentVersion: z.string().trim().max(20).default(LEGAL_VERSION),
  agreed: z.boolean().default(true),
});

/** YUL-{8 chars from email+time}-{6 random} — the one ID used in the DB, consents, emails and tracking. */
function generateClaimId(email: string): string {
  const hash = createHash("sha256")
    .update(`${email}:${Date.now()}`)
    .digest("base64")
    .replace(/[^a-zA-Z0-9]/g, "")
    .substring(0, 8);
  return `YUL-${hash}-${randomBytes(3).toString("hex")}`;
}

const STATUS_MESSAGES: Record<(typeof CLAIM_STATUSES)[number], string> = {
  submitted: "Your claim has been submitted and is in our queue.",
  "under-review": "Our team is reviewing your claim and corresponding with the airline.",
  approved: "Your claim has been approved. We are now arranging payment.",
  rejected: "Unfortunately the airline has declined this claim and it is not eligible under the APPR.",
  paid: "Your compensation has been paid. Thank you for using FlightClaim Pro.",
};

/** Non-blocking follow-ups after a claim is saved: flight data, AI second opinion, Airtable mirror, confirmation email. */
async function runClaimFollowUps(claim: Claim, estimate: CompensationEstimate) {
  if (isFlightLookupConfigured()) {
    try {
      const flight = await lookupFlight(claim.flightNumber, claim.flightDate);
      if (flight) {
        const matchesReported = flight.delayBand === null ? null : flight.delayBand === claim.delayDuration;
        await storage.updateClaim(claim.id, {
          flightData: {
            provider: flight.provider,
            airlineName: flight.airlineName,
            airlineIata: flight.airlineIata,
            departureIata: flight.departureIata,
            departureAirport: flight.departureAirport,
            arrivalIata: flight.arrivalIata,
            arrivalAirport: flight.arrivalAirport,
            scheduledArrival: flight.scheduledArrival,
            actualArrival: flight.actualArrival,
            delayMinutes: flight.delayMinutes,
            status: flight.status,
            delayBand: flight.delayBand,
            matchesReported,
            fetchedAt: flight.fetchedAt,
          },
        });
        const delayText = flight.delayMinutes === null ? "delay unknown" : `${Math.round(flight.delayMinutes / 60 * 10) / 10}h late at arrival`;
        await storage.addClaimEvent({
          claimId: claim.id,
          type: "system",
          message: `Flight data (${flight.provider}): ${flight.airlineName ?? "?"} ${flight.flightIata} ${flight.departureIata ?? "?"}→${flight.arrivalIata ?? "?"}, status ${flight.status ?? "?"}, ${delayText}. ${matchesReported === false ? `Reported ${claim.delayDuration}h does NOT match provider band ${flight.delayBand ?? "<3h"}.` : matchesReported ? "Matches the reported delay." : ""}`,
          metadata: { matchesReported, providerBand: flight.delayBand, reported: claim.delayDuration },
        });
      } else {
        await storage.addClaimEvent({ claimId: claim.id, type: "system", message: `Flight data: no record found for ${claim.flightNumber} on ${claim.flightDate}; verify manually.` });
      }
    } catch (error) {
      console.error("Flight data enrichment failed:", error);
    }
  }

  try {
    const ai = await validateClaimEligibility({
      flightNumber: claim.flightNumber,
      flightDate: claim.flightDate,
      departureAirport: claim.departureAirport,
      arrivalAirport: claim.arrivalAirport,
      issueType: claim.issueType,
      delayDuration: claim.delayDuration || undefined,
      delayReason: claim.delayReason || undefined,
    });
    if (ai) {
      await storage.updateClaimEligibility(claim.id, {
        isEligible: estimate.eligible,
        confidence: ai.confidence,
        reason: `${estimate.reason} AI pre-screen (${Math.round(ai.confidence * 100)}% confident): ${ai.reason}`,
        source: "ai",
      });
    }
  } catch (error) {
    console.error("Eligibility pre-screen failed:", error);
  }

  if (airtableService.isConfigured()) {
    try {
      await airtableService.createClaimRecord(claim);
    } catch (error) {
      console.error("Airtable sync failed:", error);
    }
  }

  await sendStageEmail(claim, "submitted");
}

const AIRLINE_RESPONSE_DAYS = 30;

function daysBetween(from: Date, to: Date): number {
  return Math.ceil((to.getTime() - from.getTime()) / (24 * 60 * 60 * 1000));
}

/** Admin view of a claim with its event log and computed deadline state. */
async function claimDetail(claim: Claim) {
  const events = await storage.getClaimEvents(claim.id);
  const flightCase = await storage.getFlightCase(claim.flightNumber, claim.flightDate);
  const now = new Date();
  const deadline = claim.airlineDeadlineAt ? new Date(claim.airlineDeadlineAt) : null;
  const open = !["approved", "rejected", "paid"].includes(claim.status);
  const daysLeft = deadline ? daysBetween(now, deadline) : null;
  return {
    ...claim,
    events,
    lifecycle: {
      airlineResponseDays: AIRLINE_RESPONSE_DAYS,
      daysLeft,
      overdue: open && deadline !== null && daysLeft !== null && daysLeft < 0 && !claim.ctaFiledAt,
      canEscalate: open && deadline !== null && !claim.ctaFiledAt,
    },
    poaSignUrl: claim.poaSigned ? null : signPoaUrl(claim.claimId),
    flightCase: flightCase ?? null,
    flightKey: flightKeyFor(claim.flightNumber, claim.flightDate),
  };
}

export async function registerRoutes(app: Express): Promise<Server> {
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", time: new Date().toISOString() });
  });

  // Feature flags the client adapts to (never secrets).
  app.get("/api/config", (_req, res) => {
    res.json({
      flightLookup: isFlightLookupConfigured(),
      boardingPassAi: isBoardingPassAiConfigured(),
      assistant: isAiConfigured(),
      payments: isStripeConfigured(),
      pricing: { ...pricingConfig(), kitPaymentLive: isStripeConfigured() },
    });
  });

  // Flight lookup for the "check my flight" step. Falls back to what we know from the airline code.
  app.get("/api/flights/lookup", lookupLimiter, async (req, res) => {
    const parsed = z
      .object({ flightNumber: z.string().trim().min(3).max(10), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) })
      .safeParse(req.query);
    if (!parsed.success) {
      return res.status(400).json({ message: "A flight number (e.g. AC123) and a date are required" });
    }
    const flightIata = normalizeFlightNumber(parsed.data.flightNumber);
    if (!flightIata) {
      return res.status(400).json({ message: "Flight number should look like AC123" });
    }
    const hint = offlineFlightHint(flightIata);
    if (!isFlightLookupConfigured()) {
      return res.json({ configured: false, found: false, flightIata, ...hint });
    }
    const flight = await lookupFlight(flightIata, parsed.data.date);
    if (!flight) {
      return res.json({ configured: true, found: false, flightIata, ...hint });
    }
    res.json({ configured: true, found: true, ...hint, ...flight });
  });

  // Boarding-pass reading (AI vision). 503 tells the client to use on-device OCR instead.
  const boardingPassUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024, files: 1 } });
  app.post("/api/boarding-pass/extract", lookupLimiter, (req, res) => {
    boardingPassUpload.single("image")(req, res, async (err: unknown) => {
      if (err) return res.status(400).json({ message: "Could not read the uploaded image" });
      if (!isBoardingPassAiConfigured()) return res.status(503).json({ message: "Boarding-pass AI reading is not configured", code: "NOT_CONFIGURED" });
      const file = req.file;
      if (!file || !["image/png", "image/jpeg", "image/jpg", "image/webp"].includes(file.mimetype)) {
        return res.status(400).json({ message: "Upload a PNG, JPG or WEBP photo of the boarding pass" });
      }
      try {
        const fields = await extractBoardingPass(file.buffer, file.mimetype);
        res.json(fields ?? { confidence: 0, source: "ai" });
      } catch (error) {
        console.error("Boarding pass extraction failed:", error);
        res.status(502).json({ message: "Could not read the boarding pass; please fill the fields manually" });
      }
    });
  });

  // Sessions, /api/register, /api/login, /api/logout, /api/auth/user
  await setupAuth(app);

  // Write the consent documents (markdown) on start when the disk allows it
  await consentManager.generateConsentDocuments();

  // -------------------------------------------------------------------------
  // Admin bootstrap: a signed-in user whose email is listed in ADMIN_EMAILS
  // can grant themselves senior admin (normally done automatically on login).
  // -------------------------------------------------------------------------
  app.post("/api/setup-admin", isAuthenticated, async (req, res) => {
    try {
      const user = req.user!;
      if (!isConfiguredAdmin(user.email)) {
        return res.status(403).json({
          message: `${user.email} is not listed in ADMIN_EMAILS (${adminEmails().join(", ")}).`,
        });
      }
      const updated = await storage.updateUserRole(user.id, "senior_admin");
      res.json({ message: "Senior admin access granted", user: toPublicUser(updated) });
    } catch (error) {
      console.error("Admin setup error:", error);
      res.status(500).json({ message: "Admin setup failed" });
    }
  });

  // -------------------------------------------------------------------------
  // Claims
  // -------------------------------------------------------------------------
  app.post("/api/claims", claimLimiter, uploadDocuments, async (req, res) => {
    const files = (req.files as Express.Multer.File[] | undefined) ?? [];
    try {
      const parsed = claimSubmissionSchema.safeParse(req.body);
      if (!parsed.success) {
        await removeFiles(files);
        return res.status(400).json({
          message: parsed.error.errors[0]?.message ?? "Invalid claim data",
          errors: parsed.error.flatten().fieldErrors,
        });
      }
      const data = parsed.data;

      // Inadmissible or unknown reasons are accepted and flagged for the team to verify with the airline.
      const reasonStatus = getReasonStatus(data.delayReason);

      const claimId = generateClaimId(data.email);
      const estimate = estimateCompensation({
        issueType: data.issueType,
        flightNumber: data.flightNumber,
        delayDuration: data.delayDuration,
        delayReason: data.delayReason,
        mealVouchers: data.mealVouchers,
      });

      // Intake triage: hard gates, amount modifiers (refund rule, party size) and odds.
      let triageAnswers = TRIAGE_DEFAULTS;
      if (data.triage) {
        try { triageAnswers = parseTriage(JSON.parse(data.triage)) ?? TRIAGE_DEFAULTS; } catch { /* keep defaults */ }
      }
      const airlineMatch = getAirlineByFlightNumber(data.flightNumber);
      const triage = scoreTriage(triageAnswers, {
        issueType: data.issueType,
        carrierSize: estimate.carrierSize,
        carrierKnown: !!airlineMatch,
        delayDuration: estimate.delayDuration,
        delayReason: data.delayReason,
        flightDate: data.flightDate,
      });
      // The triage amount is authoritative (it knows about refunds and gates); keep the voucher deduction.
      const perPassenger = Math.max(0, triage.perPassenger - (triage.perPassenger > 0 ? estimate.mealVoucherDeduction : 0));
      const commissionPerPassenger = Math.round(perPassenger * 0.15);

      const { language, serviceLevel, triage: _triageRaw, ...claimFields } = data;
      const claim = await storage.createClaim(
        {
          ...claimFields,
          userId: req.user?.id ?? null,
          language: language ?? "en",
          serviceLevel: serviceLevel ?? "managed",
          assignedTo: (await storage.pickAssignee())?.id ?? null,
          partySize: triage.partySize,
          triage: { answers: triageAnswers as unknown as Record<string, unknown>, result: triage },
          triageTier: triage.tier,
          poaRequested: data.poaRequested ?? false,
          emailMarketingConsentClaim: data.emailMarketingConsentClaim ?? false,
          allClaimConsentsAccepted: data.poaConsent,
          documentsUrls: files.map((file) => `/api/admin/uploads/${file.filename}`),
          compensationAmount: perPassenger > 0 ? perPassenger.toFixed(2) : null,
          commissionAmount: perPassenger > 0 ? commissionPerPassenger.toFixed(2) : null,
          eligibilityValidation: {
            isEligible: triage.tier !== "ineligible" && perPassenger > 0,
            confidence: triage.score / 100,
            reason: `${estimate.reason} Case strength: ${triage.tier}${triage.partySize > 1 ? `; ${triage.partySize} passengers` : ""}${triage.refundRule ? "; refund chosen, so the flat amount applies" : ""}.`,
            source: "rules",
            needsReview: estimate.needsReview || triage.tier === "medium",
          },
        },
        claimId,
      );

      await storage.addClaimEvent({
        claimId: claim.id,
        type: "system",
        message: `Claim submitted (${data.issueType}, ${data.delayDuration}h, reason: ${data.delayReason}, ${triage.partySize} passenger(s)). Triage ${triage.tier} ${triage.score}/100: ${[...triage.gates, ...triage.reasons].join(", ")}. ${estimate.reason}`,
        actorEmail: req.user?.email ?? null,
        metadata: { estimate, triage, needsReview: estimate.needsReview },
      });

      const consentBase = {
        userEmail: data.email,
        userName: data.passengerName,
        claimId,
        timestamp: new Date().toISOString(),
        ipAddress: req.ip,
        userAgent: req.get("User-Agent"),
        documentVersion: LEGAL_VERSION,
        agreed: true,
      };
      await consentManager.recordConsent({ ...consentBase, consentType: "poa" });
      if (data.emailMarketingConsentClaim) {
        await consentManager.recordConsent({ ...consentBase, consentType: "emailMarketing" });
      }

      res.status(201).json({ ...claim, estimate, triageResult: triage, poaSignUrl: signPoaUrl(claim.claimId), kitUrl: kitUrl(claim.claimId) });

      void runClaimFollowUps(claim, estimate);
    } catch (error) {
      await removeFiles(files);
      console.error("Claim creation error:", error);
      res.status(500).json({ message: "Failed to create claim. Please try again." });
    }
  });

  // Public tracking by Claim ID (the ID itself is the secret).
  // Public tracker: a passenger-safe view (no email, no notes) plus the timeline.
  app.get("/api/claims/status/:claimId", async (req, res) => {
    try {
      const claim = await storage.getClaimByClaimId(req.params.claimId.trim());
      if (!claim) {
        return res.status(404).json({ message: "Claim not found" });
      }
      res.json(publicClaimView(claim, claim.assignedTo ? await storage.getUser(claim.assignedTo) : null));
    } catch (error) {
      console.error("Get claim status error:", error);
      res.status(500).json({ message: "Failed to retrieve claim status" });
    }
  });

  // Lookup by Claim ID (public) or by email (own account or admin only).
  app.get("/api/claims/:identifier", async (req, res) => {
    try {
      const identifier = req.params.identifier.trim();
      if (identifier.includes("@")) {
        if (!req.isAuthenticated() || !req.user) {
          return res.status(401).json({ message: "Please sign in to look up claims by email" });
        }
        const email = identifier.toLowerCase();
        const isAdmin = ["junior_admin", "senior_admin"].includes(req.user.role ?? "user");
        if (!isAdmin && req.user.email?.toLowerCase() !== email) {
          return res.status(403).json({ message: "You can only view claims for your own email address" });
        }
        return res.json(await storage.getClaimsByEmail(email));
      }
      const claim = await storage.getClaimByClaimId(identifier);
      res.json(claim ? [publicClaimView(claim, claim.assignedTo ? await storage.getUser(claim.assignedTo) : null)] : []);
    } catch (error) {
      console.error("Claim lookup error:", error);
      res.status(500).json({ message: "Failed to retrieve claims" });
    }
  });

  app.get("/api/my-claims", isAuthenticated, async (req, res) => {
    try {
      const mine = await storage.getClaimsForUser(req.user!.id, req.user!.email);
      const handlers = new Map<string, Awaited<ReturnType<typeof storage.getUser>>>();
      const withView = [];
      for (const claim of mine) {
        if (claim.assignedTo && !handlers.has(claim.assignedTo)) handlers.set(claim.assignedTo, await storage.getUser(claim.assignedTo));
        withView.push({
          ...claim,
          poaSignUrl: claim.poaSigned ? null : signPoaUrl(claim.claimId),
          kitUrl: kitUrl(claim.claimId),
          view: publicClaimView(claim, claim.assignedTo ? handlers.get(claim.assignedTo) : null),
        });
      }
      res.json(withView);
    } catch (error) {
      console.error("My claims error:", error);
      res.status(500).json({ message: "Failed to retrieve your claims" });
    }
  });

  // -------------------------------------------------------------------------
  // Commission calculator (APPR rules table, no account needed)
  // -------------------------------------------------------------------------
  app.post("/api/calculate-compensation", (req, res) => {
    const parsed = calculatorSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.errors[0]?.message ?? "Invalid calculator input" });
    }
    const input = parsed.data;
    const estimate = estimateCompensation({
      issueType: input.issueType,
      carrierSize: input.carrierSize,
      airlineName: input.airline,
      delayDuration: input.delayDuration,
      delayReason: input.delayReason,
      mealVouchers: input.mealVouchers,
    });

    res.json({
      ...estimate,
      explanation: generateCommissionExplanation(estimate.compensationAmount, estimate.commissionAmount, estimate.finalAmount),
    });
  });

  // -------------------------------------------------------------------------
  // DocuSign Power of Attorney (optional integration)
  // -------------------------------------------------------------------------
  app.post("/api/docusign/create-poa", isAuthenticated, async (req, res) => {
    try {
      const { claimId } = z.object({ claimId: z.string().min(1) }).parse(req.body);
      const claim = await storage.getClaimByClaimId(claimId);
      if (!claim) {
        return res.status(404).json({ message: "Claim not found" });
      }
      const isAdmin = ["junior_admin", "senior_admin"].includes(req.user?.role ?? "user");
      if (!isAdmin && req.user?.email?.toLowerCase() !== claim.email.toLowerCase()) {
        return res.status(403).json({ message: "You can only request a POA for your own claim" });
      }

      const signingResponse = await docusignService.createPOAEnvelope({
        claimId: claim.claimId,
        passengerName: claim.passengerName,
        passengerEmail: claim.email,
        compensationAmount: claim.compensationAmount ? Number(claim.compensationAmount) : 0,
        commissionAmount: claim.commissionAmount ? Number(claim.commissionAmount) : 0,
      });

      await storage.updateClaimPOA(claim.id, false);
      res.json(signingResponse);
    } catch (error) {
      console.error("DocuSign POA creation error:", error);
      res.status(500).json({ message: "Failed to create Power of Attorney document" });
    }
  });

  app.post("/api/docusign/callback", async (req, res) => {
    try {
      const { envelopeId, event } = req.body ?? {};
      if (event === "envelope-completed" && envelopeId) {
        const status = await docusignService.getEnvelopeStatus(envelopeId);
        return res.json({ success: true, completed: status.completed });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("DocuSign callback error:", error);
      res.status(500).json({ message: "Callback processing failed" });
    }
  });

  // -------------------------------------------------------------------------
  // Admin dashboard
  // -------------------------------------------------------------------------
  const updateClaimStatusHandler: RequestHandler = async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) {
        return res.status(400).json({ message: "Invalid claim id" });
      }
      const parsed = statusUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: `Status must be one of: ${CLAIM_STATUSES.join(", ")}` });
      }
      const existing = await storage.getClaimById(id);
      if (!existing) {
        return res.status(404).json({ message: "Claim not found" });
      }

      const { status, notes } = parsed.data;
      const historyNote = notes || `Status changed from ${existing.status} to ${status} by ${req.user?.email ?? "admin"}`;
      let claim = await storage.updateClaimStatus(id, status, historyNote);
      if (status === "paid" && claim.paymentStatus !== "paid") {
        claim = await storage.updateClaim(id, { paymentStatus: "paid", paidAt: new Date() });
      }
      await storage.addClaimEvent({
        claimId: id,
        type: "status",
        message: `Status ${existing.status} → ${status}${notes ? `: ${notes}` : ""}`,
        actorEmail: req.user?.email ?? null,
        metadata: { from: existing.status, to: status },
      });

      if (status !== existing.status) {
        if (status === "approved" || status === "rejected" || status === "paid") {
          void sendStageEmail(claim, status, { actorEmail: req.user?.email });
        } else {
          emailService
            .sendStatusUpdate(claim.email, {
              claimId: claim.claimId,
              passengerName: claim.passengerName,
              newStatus: status,
              statusMessage: notes || STATUS_MESSAGES[status],
            })
            .catch((error) => console.error("Status update email failed:", error));
        }
      }

      res.json(claim);
    } catch (error) {
      console.error("Status update error:", error);
      res.status(500).json({ message: "Failed to update claim status" });
    }
  };
  app.patch("/api/admin/claims/:id/status", isJuniorAdmin, updateClaimStatusHandler);
  app.patch("/api/claims/:id/status", isJuniorAdmin, updateClaimStatusHandler);

  app.get("/api/admin/claims", isJuniorAdmin, async (_req, res) => {
    try {
      res.json(await storage.getAllClaims());
    } catch (error) {
      console.error("Error fetching admin claims:", error);
      res.status(500).json({ message: "Failed to fetch claims" });
    }
  });

  // Payments view derived from approved/paid claims (no separate payments table yet).
  app.get("/api/admin/payments", isJuniorAdmin, async (_req, res) => {
    try {
      const claims = await storage.getAllClaims();
      const payments = claims
        .filter((claim) => claim.status === "approved" || claim.status === "paid")
        .map((claim) => ({
          id: claim.id,
          claimId: claim.claimId,
          passengerName: claim.passengerName,
          email: claim.email,
          compensationAmount: Number(claim.compensationAmount ?? 0),
          commissionAmount: applyKitCredit(Number(claim.commissionAmount ?? 0), claim.kitPaidCents ?? 0).due,
          kitCredit: applyKitCredit(Number(claim.commissionAmount ?? 0), claim.kitPaidCents ?? 0).credit,
          status: claim.status,
          paymentMethod: claim.poaSigned ? "POA (direct deduction)" : "Invoice after payout",
        }));
      res.json(payments);
    } catch (error) {
      console.error("Error fetching payments:", error);
      res.status(500).json({ message: "Failed to fetch payments" });
    }
  });

  app.get("/api/admin/uploads/:filename", isJuniorAdmin, (req, res) => {
    const filename = path.basename(req.params.filename);
    res.sendFile(path.join(UPLOADS_DIR, filename), (error) => {
      if (error && !res.headersSent) res.status(404).json({ message: "File not found" });
    });
  });

  // Record that the claim went to the airline (starts the 30-day clock) and email the letter when SMTP is set up.
  app.post("/api/admin/claims/:id/email-airline", isJuniorAdmin, async (req, res) => {
    try {
      const id = Number(req.params.id);
      const claim = Number.isInteger(id) ? await storage.getClaimById(id) : undefined;
      if (!claim) {
        return res.status(404).json({ message: "Claim not found" });
      }
      const to = airlineClaimsEmail(claim.flightNumber);
      let emailed = false;
      if (to && emailService.isConfigured()) {
        emailed = await emailService.sendAirlineClaimLetter(to, claim);
      }

      const nextStatus = claim.status === "submitted" ? "under-review" : claim.status;
      const contactedAt = new Date();
      const note = emailed
        ? `Claim letter emailed to ${to} by ${req.user?.email ?? "admin"}`
        : `Claim sent to the airline (recorded by ${req.user?.email ?? "admin"}; letter not emailed automatically)`;
      await storage.updateClaimStatus(claim.id, nextStatus, note);
      const updated = await storage.updateClaim(claim.id, {
        airlineContactedAt: claim.airlineContactedAt ?? contactedAt,
        airlineDeadlineAt: claim.airlineDeadlineAt ?? new Date(contactedAt.getTime() + AIRLINE_RESPONSE_DAYS * 24 * 60 * 60 * 1000),
      });
      await storage.addClaimEvent({
        claimId: claim.id,
        type: "letter",
        message: `${emailed ? `Claim letter emailed to the airline (${to}).` : "Claim recorded as sent to the airline (send the letter manually: " + (to ? "SMTP not configured" : "AIRLINE_CLAIMS_EMAIL not set") + ")."} Airline has ${AIRLINE_RESPONSE_DAYS} days to respond.`,
        actorEmail: req.user?.email ?? null,
        metadata: { to: to ?? null, emailed },
      });
      void sendStageEmail(updated, "sent_to_airline", { actorEmail: req.user?.email });
      res.json({
        message: emailed
          ? `Claim letter sent to ${to}; airline deadline set`
          : `Airline deadline recorded. ${to ? "Email is not configured, send the letter manually." : "Set AIRLINE_CLAIMS_EMAILS (per carrier) or AIRLINE_CLAIMS_EMAIL to email letters automatically."}`,
        emailed,
        claim: updated,
      });
    } catch (error) {
      console.error("Email airline error:", error);
      res.status(500).json({ message: "Failed to record the airline contact" });
    }
  });

  // Commission invoice: a Stripe Checkout link when configured, e-Transfer instructions otherwise.
  const sendInvoiceHandler: RequestHandler = async (req, res) => {
    try {
      const id = Number(req.params.id);
      let claim = Number.isInteger(id) ? await storage.getClaimById(id) : undefined;
      if (!claim) {
        return res.status(404).json({ message: "Claim not found" });
      }
      if (!claim.compensationAmount || !claim.commissionAmount) {
        return res.status(400).json({ message: "This claim has no compensation amount yet" });
      }
      if (claim.paymentStatus === "paid") {
        return res.status(400).json({ message: "This commission is already paid" });
      }
      if (applyKitCredit(Number(claim.commissionAmount), claim.kitPaidCents ?? 0).due <= 0) {
        return res.status(400).json({ message: "The kit fee already paid covers our fee: nothing to invoice" });
      }

      let paymentLink = claim.paymentLinkUrl ?? undefined;
      if (isStripeConfigured() && !paymentLink) {
        const session = await createCommissionCheckout(claim);
        paymentLink = session.url;
        claim = await storage.updateClaim(claim.id, { paymentLinkUrl: session.url, stripeSessionId: session.id, paymentStatus: "link_sent" });
      } else if (!paymentLink) {
        claim = await storage.updateClaim(claim.id, { paymentStatus: "link_sent" });
      }

      await storage.addClaimEvent({
        claimId: claim.id,
        type: "payment",
        message: paymentLink ? `Commission invoice sent with Stripe payment link` : `Commission invoice sent with e-Transfer instructions (Stripe not configured)`,
        actorEmail: req.user?.email ?? null,
        metadata: { paymentLink: paymentLink ?? null, commission: claim.commissionAmount },
      });
      const sent = await sendStageEmail(claim, "payment_link", { actorEmail: req.user?.email, paymentLink });
      res.json({
        message: sent ? `Invoice emailed to ${claim.email}` : `Invoice recorded; email not sent (SMTP not configured)`,
        paymentLink: paymentLink ?? null,
        claim,
      });
    } catch (error) {
      console.error("Invoice error:", error);
      res.status(500).json({ message: error instanceof Error ? error.message : "Failed to send the invoice" });
    }
  };
  app.post("/api/admin/claims/:id/invoice", isJuniorAdmin, sendInvoiceHandler);
  app.post("/api/admin/claims/:id/payment-link", isJuniorAdmin, sendInvoiceHandler);

  // Claim detail with event log
  app.get("/api/admin/claims/:id", isJuniorAdmin, async (req, res) => {
    try {
      const id = Number(req.params.id);
      const claim = Number.isInteger(id) ? await storage.getClaimById(id) : undefined;
      if (!claim) {
        return res.status(404).json({ message: "Claim not found" });
      }
      res.json(await claimDetail(claim));
    } catch (error) {
      console.error("Claim detail error:", error);
      res.status(500).json({ message: "Failed to load claim" });
    }
  });

  app.post("/api/admin/claims/:id/notes", isJuniorAdmin, async (req, res) => {
    try {
      const id = Number(req.params.id);
      const parsed = z.object({ message: z.string().trim().min(1).max(5000) }).safeParse(req.body);
      if (!Number.isInteger(id) || !parsed.success) {
        return res.status(400).json({ message: "A note is required" });
      }
      const claim = await storage.getClaimById(id);
      if (!claim) {
        return res.status(404).json({ message: "Claim not found" });
      }
      const event = await storage.addClaimEvent({ claimId: id, type: "note", message: parsed.data.message, actorEmail: req.user?.email ?? null });
      res.status(201).json(event);
    } catch (error) {
      console.error("Add note error:", error);
      res.status(500).json({ message: "Failed to add note" });
    }
  });

  // Airline missed its 30 days: record the CTA complaint and tell the passenger.
  app.post("/api/admin/claims/:id/escalate", isJuniorAdmin, async (req, res) => {
    try {
      const id = Number(req.params.id);
      const claim = Number.isInteger(id) ? await storage.getClaimById(id) : undefined;
      if (!claim) {
        return res.status(404).json({ message: "Claim not found" });
      }
      const parsed = z.object({ path: z.enum(["cta", "small_claims"]).default("cta"), reference: z.string().trim().max(100).optional() }).safeParse(req.body ?? {});
      const path_ = parsed.success ? parsed.data.path : "cta";
      const reference = parsed.success ? parsed.data.reference : undefined;
      if (path_ === "small_claims" && claim.smallClaimsFiledAt) {
        return res.status(400).json({ message: "Already filed at small claims" });
      }
      if (path_ === "cta" && claim.ctaFiledAt) {
        return res.status(400).json({ message: "Already escalated to the CTA" });
      }
      const label = path_ === "cta" ? "Canadian Transportation Agency" : "Court of Québec, Small Claims Division";
      await storage.updateClaimStatus(id, "under-review", `Claim filed with the ${label}${reference ? ` (ref ${reference})` : ""}`);
      const updated = await storage.updateClaim(id, path_ === "cta" ? { ctaFiledAt: new Date(), escalationPath: "cta" } : { smallClaimsFiledAt: new Date(), escalationPath: "small_claims" });
      await storage.addClaimEvent({
        claimId: id,
        type: "escalation",
        message: `Escalated to the ${label}${reference ? ` (reference ${reference})` : ""}`,
        actorEmail: req.user?.email ?? null,
        metadata: { path: path_, reference: reference ?? null },
      });
      void sendStageEmail(updated, "escalated", { actorEmail: req.user?.email });
      res.json({ message: "Escalation recorded and passenger notified", claim: updated });
    } catch (error) {
      console.error("Escalate error:", error);
      res.status(500).json({ message: "Failed to record escalation" });
    }
  });

  // The airline said no: record it (unlocks the small-claims file for the passenger).
  app.post("/api/admin/claims/:id/refused", isJuniorAdmin, async (req, res) => {
    try {
      const id = Number(req.params.id);
      const claim = Number.isInteger(id) ? await storage.getClaimById(id) : undefined;
      if (!claim) return res.status(404).json({ message: "Claim not found" });
      const parsed = z.object({ reason: z.string().trim().max(2000).optional() }).safeParse(req.body ?? {});
      const reason = parsed.success ? parsed.data.reason : undefined;
      const updated = await storage.updateClaim(id, { airlineRefusedAt: new Date() });
      await storage.addClaimEvent({ claimId: id, type: "letter", message: `Airline refused the claim${reason ? `: ${reason}` : ""}`, actorEmail: req.user?.email ?? null });
      res.json({ message: "Refusal recorded", claim: updated });
    } catch (error) {
      console.error("Refusal error:", error);
      res.status(500).json({ message: "Failed to record refusal" });
    }
  });

  // Claims grouped by flight, with the shared investigation for each.
  app.get("/api/admin/flights", isJuniorAdmin, async (_req, res) => {
    try {
      const [claims, cases] = await Promise.all([storage.getAllClaims(), storage.getAllFlightCases()]);
      const caseByKey = new Map(cases.map((c) => [c.flightKey, c]));
      const groups = new Map<string, { flightKey: string; flightNumber: string; flightDate: string; claims: Claim[] }>();
      for (const claim of claims) {
        const key = flightKeyFor(claim.flightNumber, claim.flightDate);
        if (!groups.has(key)) groups.set(key, { flightKey: key, flightNumber: claim.flightNumber, flightDate: claim.flightDate, claims: [] });
        groups.get(key)!.claims.push(claim);
      }
      const result = [...groups.values()]
        .map((group) => ({
          flightKey: group.flightKey,
          flightNumber: group.flightNumber,
          flightDate: group.flightDate,
          count: group.claims.length,
          statuses: group.claims.reduce<Record<string, number>>((acc, c) => ({ ...acc, [c.status]: (acc[c.status] ?? 0) + 1 }), {}),
          needsReview: group.claims.filter((c) => c.eligibilityValidation?.needsReview).length,
          totalCompensation: group.claims.reduce((sum, c) => sum + Number(c.compensationAmount ?? 0), 0),
          flightData: group.claims.find((c) => c.flightData)?.flightData ?? null,
          flightCase: caseByKey.get(group.flightKey) ?? null,
          claims: group.claims.map((c) => ({ id: c.id, claimId: c.claimId, passengerName: c.passengerName, status: c.status, delayReason: c.delayReason, delayDuration: c.delayDuration })),
        }))
        .sort((a, b) => b.count - a.count || b.flightDate.localeCompare(a.flightDate));
      res.json(result);
    } catch (error) {
      console.error("Flights error:", error);
      res.status(500).json({ message: "Failed to group claims by flight" });
    }
  });

  app.put("/api/admin/flights/:flightKey", isJuniorAdmin, async (req, res) => {
    try {
      const parsed = z
        .object({
          flightNumber: z.string().trim().min(3),
          flightDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
          cause: z.string().trim().max(2000).optional(),
          causeStatus: z.enum(["unknown", "admissible", "inadmissible", "contested"]).optional(),
          notes: z.string().trim().max(5000).optional(),
        })
        .safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ message: "flightNumber, flightDate and the fields to update are required" });
      const { flightNumber, flightDate, ...data } = parsed.data;
      if (flightKeyFor(flightNumber, flightDate) !== req.params.flightKey) return res.status(400).json({ message: "Flight key mismatch" });
      const row = await storage.upsertFlightCase(flightNumber, flightDate, { ...data, updatedBy: req.user?.email ?? null });
      for (const claim of await storage.getClaimsByFlight(flightNumber, flightDate)) {
        await storage.addClaimEvent({ claimId: claim.id, type: "system", message: `Flight investigation updated (${row.causeStatus}): ${row.cause ?? "no cause recorded yet"}`, actorEmail: req.user?.email ?? null });
      }
      res.json(row);
    } catch (error) {
      console.error("Flight case error:", error);
      res.status(500).json({ message: "Failed to save the flight investigation" });
    }
  });

  app.post("/api/admin/reminders/run", isSeniorAdmin, async (_req, res) => {
    try {
      res.json(await runReminders());
    } catch (error) {
      console.error("Reminders error:", error);
      res.status(500).json({ message: "Failed to run reminders" });
    }
  });

  // Team members and how many open files each follows (junior admins can see it to assign).
  app.get("/api/admin/team", isJuniorAdmin, async (_req, res) => {
    try {
      const workload = await storage.getTeamWorkload();
      res.json(workload.map(({ user, open }) => ({ id: user.id, firstName: user.firstName, lastName: user.lastName, role: user.role, open })));
    } catch (error) {
      console.error("Team error:", error);
      res.status(500).json({ message: "Failed to load the team" });
    }
  });

  // Who follows this file. The passenger sees the first name on the tracker and in emails.
  app.patch("/api/admin/claims/:id/assign", isJuniorAdmin, async (req, res) => {
    try {
      const id = Number(req.params.id);
      const claim = Number.isInteger(id) ? await storage.getClaimById(id) : undefined;
      if (!claim) return res.status(404).json({ message: "Claim not found" });
      const parsed = z.object({ userId: z.string().trim().min(1).nullable() }).safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ message: "userId is required (or null to unassign)" });
      let assignee = null;
      if (parsed.data.userId) {
        assignee = await storage.getUser(parsed.data.userId);
        if (!assignee || !["junior_admin", "senior_admin"].includes(assignee.role ?? "user")) return res.status(400).json({ message: "Pick a team member" });
      }
      const updated = await storage.updateClaim(id, { assignedTo: assignee?.id ?? null });
      await storage.addClaimEvent({ claimId: id, type: "note", message: assignee ? `File assigned to ${assignee.firstName ?? assignee.email}` : "File unassigned", actorEmail: req.user?.email ?? null });
      res.json({ assignedTo: updated.assignedTo });
    } catch (error) {
      console.error("Assign error:", error);
      res.status(500).json({ message: "Failed to assign the file" });
    }
  });

  // Search engines: a short robots file and a sitemap of the public pages in both languages.
  app.get("/robots.txt", (_req, res) => {
    res.type("text/plain").send(["User-agent: *", "Allow: /", "Disallow: /admin", "Disallow: /api/", "Disallow: /kit/", "Disallow: /sign/", "Disallow: /my-claims", "", `Sitemap: ${appUrl()}/sitemap.xml`].join("\n"));
  });
  app.get("/sitemap.xml", (_req, res) => {
    const base = appUrl();
    const pages = ["/", "/pricing", "/appr-guide", "/privacy", "/terms", "/legal/dataRetention", "/legal/poa"];
    const urls = pages.map((p) => `  <url><loc>${base}${p}</loc><xhtml:link rel="alternate" hreflang="fr-CA" href="${base}${p}?lang=fr"/><xhtml:link rel="alternate" hreflang="en-CA" href="${base}${p}?lang=en"/><changefreq>monthly</changefreq></url>`);
    res.type("application/xml").send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join("\n")}\n</urlset>`);
  });

  app.get("/api/admin/users", isSeniorAdmin, async (_req, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users.map(toPublicUser));
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.put("/api/admin/users/:id/role", isSeniorAdmin, async (req, res) => {
    try {
      const parsed = z.object({ role: z.enum(USER_ROLES) }).safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: `Role must be one of: ${USER_ROLES.join(", ")}` });
      }
      if (req.params.id === req.user?.id && parsed.data.role !== "senior_admin") {
        return res.status(400).json({ message: "You cannot remove your own senior admin role" });
      }
      const user = await storage.updateUserRole(req.params.id, parsed.data.role);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(toPublicUser(user));
    } catch (error) {
      console.error("Error updating user role:", error);
      res.status(500).json({ message: "Failed to update user role" });
    }
  });

  app.post("/api/admin/marketing/send", isSeniorAdmin, async (req, res) => {
    try {
      const parsed = z
        .object({ subject: z.string().trim().min(1).max(200), message: z.string().trim().min(1).max(10000) })
        .safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Subject and message are required" });
      }
      if (!emailService.isConfigured()) {
        return res.status(503).json({ message: "Email is not configured. Set SMTP_HOST, SMTP_USER and SMTP_PASS." });
      }

      const recipients = await storage.getUsersWithMarketingConsent();
      let sent = 0;
      const failed: string[] = [];
      for (const recipient of recipients) {
        if (!recipient.email) continue;
        try {
          await emailService.sendMarketingEmail(recipient.email, { ...parsed.data, firstName: recipient.firstName });
          sent += 1;
        } catch (error) {
          console.error(`Marketing email to ${recipient.email} failed:`, error);
          failed.push(recipient.email);
        }
      }
      res.json({ message: `Campaign sent to ${sent} of ${recipients.length} opted-in users`, sent, failed: failed.length });
    } catch (error) {
      console.error("Marketing send error:", error);
      res.status(500).json({ message: "Failed to send campaign" });
    }
  });

  app.post("/api/admin/export-sheets", isSeniorAdmin, async (_req, res) => {
    try {
      if (!googleSheetsService.isConfigured()) {
        return res.status(503).json({
          message: "Google Sheets export is not configured. Set GOOGLE_SHEETS_ID, GOOGLE_SERVICE_ACCOUNT_EMAIL and GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY.",
        });
      }
      const claims = await storage.getAllClaims();
      const claimsData = claims.map((claim) => ({
        claimId: claim.claimId,
        passengerName: claim.passengerName,
        email: claim.email,
        flightNumber: claim.flightNumber,
        flightDate: claim.flightDate,
        departureAirport: claim.departureAirport,
        arrivalAirport: claim.arrivalAirport,
        issueType: claim.issueType,
        delayDuration: claim.delayDuration || "",
        delayReason: claim.delayReason || "",
        mealVouchers: claim.mealVouchers || "None",
        status: claim.status,
        compensationAmount: claim.compensationAmount ? Number(claim.compensationAmount) : undefined,
        commissionAmount: claim.commissionAmount ? Number(claim.commissionAmount) : undefined,
        poaRequested: claim.poaRequested ?? false,
        poaSigned: claim.poaSigned ?? false,
        poaConsent: claim.poaConsent,
        emailMarketingConsent: claim.emailMarketingConsentClaim ?? false,
        createdAt: claim.createdAt?.toISOString() || "",
        updatedAt: claim.updatedAt?.toISOString() || "",
      }));

      const sheetUrl = await googleSheetsService.exportClaimsToSheet(claimsData);
      res.json({ url: sheetUrl, message: "Claims exported to Google Sheets successfully" });
    } catch (error) {
      console.error("Error exporting to Google Sheets:", error);
      res.status(500).json({ message: "Failed to export to Google Sheets" });
    }
  });

  // -------------------------------------------------------------------------
  // Power of Attorney signing (passenger, via signed link or own account)
  // -------------------------------------------------------------------------
  const loadClaimForPassenger = async (req: Parameters<RequestHandler>[0]) => {
    const claimId = req.params.claimId.trim();
    const token = typeof req.query.token === "string" ? req.query.token : typeof req.body?.token === "string" ? req.body.token : "";
    const claim = await storage.getClaimByClaimId(claimId);
    if (!claim) return { claim: undefined, allowed: false };
    const owns = !!req.user && (req.user.id === claim.userId || req.user.email?.toLowerCase() === claim.email.toLowerCase());
    const isAdmin = ["junior_admin", "senior_admin"].includes(req.user?.role ?? "user");
    const allowed = owns || isAdmin || (!!token && verifyClaimToken(claimId, token));
    return { claim, allowed };
  };

  app.get("/api/claims/:claimId/poa", async (req, res) => {
    try {
      const { claim, allowed } = await loadClaimForPassenger(req);
      if (!claim) return res.status(404).json({ message: "Claim not found" });
      if (!allowed) return res.status(403).json({ message: "This link is not valid for this claim" });
      res.json({
        claimId: claim.claimId,
        passengerName: claim.passengerName,
        email: claim.email,
        flightNumber: claim.flightNumber,
        flightDate: claim.flightDate,
        departureAirport: claim.departureAirport,
        arrivalAirport: claim.arrivalAirport,
        compensationAmount: claim.compensationAmount,
        commissionAmount: claim.commissionAmount,
        language: claim.language,
        poaSigned: claim.poaSigned,
        poaSignedAt: claim.poaSignedAt,
        version: POA_VERSION,
      });
    } catch (error) {
      console.error("POA info error:", error);
      res.status(500).json({ message: "Failed to load claim" });
    }
  });

  app.post("/api/claims/:claimId/sign", async (req, res) => {
    try {
      const { claim, allowed } = await loadClaimForPassenger(req);
      if (!claim) return res.status(404).json({ message: "Claim not found" });
      if (!allowed) return res.status(403).json({ message: "This link is not valid for this claim" });
      if (claim.poaSigned) return res.status(400).json({ message: "This Power of Attorney is already signed", code: "ALREADY_SIGNED" });
      const parsed = z
        .object({
          signature: z.string().startsWith("data:image/png;base64,").max(3 * 1024 * 1024),
          typedName: z.string().trim().min(2).max(120),
          agreed: z.literal(true),
        })
        .safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "A drawn signature, your typed name and your agreement are required" });
      }

      const signedAt = new Date();
      const pdf = await renderPoaPdf(claim, {
        dataUrl: parsed.data.signature,
        typedName: parsed.data.typedName,
        signedAt,
        ipAddress: req.ip,
        userAgent: req.get("User-Agent"),
      });
      const filename = await storePoaPdf(UPLOADS_DIR, claim.claimId, pdf);
      const updated = await storage.updateClaim(claim.id, {
        poaSigned: true,
        poaSignedAt: signedAt,
        poaRequested: true,
        poaDocumentUrl: `/api/admin/uploads/${filename}`,
      });
      await consentManager.recordConsent({
        consentType: "poa",
        userEmail: claim.email,
        userName: parsed.data.typedName,
        claimId: claim.claimId,
        timestamp: signedAt.toISOString(),
        ipAddress: req.ip,
        userAgent: req.get("User-Agent"),
        documentVersion: POA_VERSION,
        agreed: true,
      });
      await storage.addClaimEvent({
        claimId: claim.id,
        type: "poa",
        message: `Power of Attorney signed electronically by ${parsed.data.typedName}`,
        actorEmail: claim.email,
        metadata: { filename, ip: req.ip },
      });
      void sendStageEmail(updated, "poa_signed", { attachments: [{ filename, content: pdf, contentType: "application/pdf" }] });
      res.json({ message: "Power of Attorney signed", poaSigned: true, downloadUrl: `/api/claims/${encodeURIComponent(claim.claimId)}/poa.pdf` });
    } catch (error) {
      console.error("POA sign error:", error);
      res.status(500).json({ message: error instanceof Error ? error.message : "Failed to sign" });
    }
  });

  app.get("/api/claims/:claimId/poa.pdf", async (req, res) => {
    try {
      const { claim, allowed } = await loadClaimForPassenger(req);
      if (!claim) return res.status(404).json({ message: "Claim not found" });
      if (!allowed) return res.status(403).json({ message: "This link is not valid for this claim" });
      if (!claim.poaSigned) return res.status(404).json({ message: "Not signed yet" });
      res.setHeader("Content-Disposition", `inline; filename="${poaFileName(claim.claimId)}"`);
      res.sendFile(path.join(UPLOADS_DIR, poaFileName(claim.claimId)), (error) => {
        if (error && !res.headersSent) res.status(404).json({ message: "File not found" });
      });
    } catch (error) {
      console.error("POA download error:", error);
      res.status(500).json({ message: "Failed to load document" });
    }
  });

  // -------------------------------------------------------------------------
  // Self-serve kit and small-claims file (passenger, via own account or signed link)
  // -------------------------------------------------------------------------
  /** The kit is locked only when it has a price, is unpaid, and card payment is actually available. */
  const kitLocked = (claim: Claim) => pricingConfig().kitRequiresPayment && !claim.kitPaidAt && isStripeConfigured();
  const kitStatus = (claim: Claim) => {
    const pricing = pricingConfig();
    // Card payment not live yet: the kit is on us (nothing is credited later because nothing was paid).
    const complimentary = pricing.kitRequiresPayment && !claim.kitPaidAt && !isStripeConfigured();
    const unlocked = !kitLocked(claim);
    const filingLimit = new Date(`${claim.flightDate}T00:00:00Z`);
    filingLimit.setUTCFullYear(filingLimit.getUTCFullYear() + 1);
    return {
      claimId: claim.claimId,
      passengerName: claim.passengerName,
      flightNumber: claim.flightNumber,
      flightDate: claim.flightDate,
      departureAirport: claim.departureAirport,
      arrivalAirport: claim.arrivalAirport,
      issueType: claim.issueType,
      delayDuration: claim.delayDuration,
      delayReason: claim.delayReason,
      compensationAmount: claim.compensationAmount,
      language: claim.language,
      serviceLevel: claim.serviceLevel,
      eligibility: claim.eligibilityValidation ?? null,
      unlocked,
      requiresPayment: pricing.kitRequiresPayment && !claim.kitPaidAt && isStripeConfigured(),
      priceCents: pricing.kitPriceCents,
      complimentary,
      kitPaidCents: claim.kitPaidCents ?? 0,
      paymentsConfigured: isStripeConfigured(),
      letter: unlocked ? demandLetter(claim) : null,
      airlineName: getAirlineByFlightNumber(claim.flightNumber)?.name ?? null,
      airlineClaimsUrl: getAirlineByFlightNumber(claim.flightNumber)?.claimsUrl ?? null,
      airlineContactedAt: claim.airlineContactedAt,
      airlineDeadlineAt: claim.airlineDeadlineAt,
      airlineRefusedAt: claim.airlineRefusedAt,
      ctaFiledAt: claim.ctaFiledAt,
      smallClaimsFiledAt: claim.smallClaimsFiledAt,
      filingLimit: filingLimit.toISOString().slice(0, 10),
      documents: (claim.documentsUrls ?? []).length,
      poaSigned: claim.poaSigned,
      poaSignUrl: claim.poaSigned ? null : signPoaUrl(claim.claimId),
      mandateKept: !!claim.poaSigned && claim.serviceLevel !== "kit",
    };
  };

  app.get("/api/claims/:claimId/kit", async (req, res) => {
    try {
      const { claim, allowed } = await loadClaimForPassenger(req);
      if (!claim) return res.status(404).json({ message: "Claim not found" });
      if (!allowed) return res.status(403).json({ message: "This link is not valid for this claim" });
      res.json(kitStatus(claim));
    } catch (error) {
      console.error("Kit status error:", error);
      res.status(500).json({ message: "Failed to load the kit" });
    }
  });

  // Choose the kit. Free until KIT_PRICE_CENTS is set; then a Stripe checkout unlocks it.
  app.post("/api/claims/:claimId/kit", async (req, res) => {
    try {
      const { claim, allowed } = await loadClaimForPassenger(req);
      if (!claim) return res.status(404).json({ message: "Claim not found" });
      if (!allowed) return res.status(403).json({ message: "This link is not valid for this claim" });
      const pricing = pricingConfig();
      // A passenger who already signed the mandate keeps it: the kit is a courtesy copy, not a change of path.
      const switchToKit = claim.serviceLevel !== "kit" && !claim.poaSigned;
      let updated = switchToKit ? await storage.updateClaim(claim.id, { serviceLevel: "kit" }) : claim;
      if (!switchToKit && claim.poaSigned && claim.serviceLevel !== "kit") {
        await storage.addClaimEvent({ claimId: claim.id, type: "system", message: "Passenger opened the kit while mandated; mandate kept, kit provided as a courtesy" });
      }
      if (pricing.kitRequiresPayment && !updated.kitPaidAt) {
        if (!kitLocked(updated)) {
          if (switchToKit) {
            await storage.addClaimEvent({ claimId: claim.id, type: "system", message: "Passenger chose the self-serve kit (provided free: online payment not configured)" });
            void sendStageEmail(updated, "kit_ready");
          }
          return res.json(kitStatus(updated));
        }
        const session = await createKitCheckout(updated, pricing.kitPriceCents);
        updated = await storage.updateClaim(updated.id, { kitStripeSessionId: session.id });
        await storage.addClaimEvent({ claimId: claim.id, type: "payment", message: "Kit payment link created", metadata: { sessionId: session.id } });
        return res.json({ ...kitStatus(updated), paymentUrl: session.url });
      }
      if (switchToKit) {
        await storage.addClaimEvent({ claimId: claim.id, type: "system", message: "Passenger chose the self-serve kit" });
        void sendStageEmail(updated, "kit_ready");
      }
      res.json(kitStatus(updated));
    } catch (error) {
      console.error("Kit error:", error);
      res.status(500).json({ message: error instanceof Error ? error.message : "Failed to prepare the kit" });
    }
  });

  // Passenger records what happened with the airline (kit path).
  app.post("/api/claims/:claimId/kit/progress", async (req, res) => {
    try {
      const { claim, allowed } = await loadClaimForPassenger(req);
      if (!claim) return res.status(404).json({ message: "Claim not found" });
      if (!allowed) return res.status(403).json({ message: "This link is not valid for this claim" });
      const parsed = z.object({ step: z.enum(["sent", "refused", "paid"]), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional() }).safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ message: "step is required" });
      const when = parsed.data.date ? new Date(`${parsed.data.date}T12:00:00Z`) : new Date();
      let updated = claim;
      if (parsed.data.step === "sent") {
        updated = await storage.updateClaim(claim.id, { airlineContactedAt: when, airlineDeadlineAt: new Date(when.getTime() + AIRLINE_RESPONSE_DAYS * 86400000) });
        await storage.updateClaimStatus(claim.id, "under-review", "Passenger sent the demand letter to the airline");
        await storage.addClaimEvent({ claimId: claim.id, type: "letter", message: `Passenger reports sending the demand letter on ${when.toISOString().slice(0, 10)}`, actorEmail: claim.email });
      } else if (parsed.data.step === "refused") {
        updated = await storage.updateClaim(claim.id, { airlineRefusedAt: when });
        await storage.addClaimEvent({ claimId: claim.id, type: "letter", message: "Passenger reports the airline refused", actorEmail: claim.email });
      } else {
        updated = await storage.updateClaimStatus(claim.id, "paid", "Passenger reports the airline paid (self-serve kit)");
        await storage.addClaimEvent({ claimId: claim.id, type: "payment", message: "Passenger reports being paid by the airline (kit)", actorEmail: claim.email });
      }
      res.json(kitStatus(updated));
    } catch (error) {
      console.error("Kit progress error:", error);
      res.status(500).json({ message: "Failed to save progress" });
    }
  });

  app.get("/api/claims/:claimId/kit.pdf", async (req, res) => {
    try {
      const { claim, allowed } = await loadClaimForPassenger(req);
      if (!claim) return res.status(404).json({ message: "Claim not found" });
      if (!allowed) return res.status(403).json({ message: "This link is not valid for this claim" });
      if (kitLocked(claim)) return res.status(402).json({ message: "The kit is unlocked after payment" });
      const pdf = await renderKitPdf(claim);
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `inline; filename="${kitFileName(claim.claimId)}"`);
      res.send(pdf);
    } catch (error) {
      console.error("Kit PDF error:", error);
      res.status(500).json({ message: "Failed to generate the kit" });
    }
  });

  app.get("/api/claims/:claimId/small-claims.pdf", async (req, res) => {
    try {
      const { claim, allowed } = await loadClaimForPassenger(req);
      if (!claim) return res.status(404).json({ message: "Claim not found" });
      if (!allowed) return res.status(403).json({ message: "This link is not valid for this claim" });
      const events = await storage.getClaimEvents(claim.id);
      const pdf = await renderSmallClaimsPdf(claim, [...events].reverse());
      await storage.addClaimEvent({ claimId: claim.id, type: "system", message: "Small-claims file generated", actorEmail: req.user?.email ?? claim.email });
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `inline; filename="${smallClaimsFileName(claim.claimId)}"`);
      res.send(pdf);
    } catch (error) {
      console.error("Small claims PDF error:", error);
      res.status(500).json({ message: "Failed to generate the file" });
    }
  });

  // Reply to an airline refusal (passenger link or signed-in owner/team). ?kind=safety|weather|knock_on|crew|voucher|silence|other
  app.get("/api/claims/:claimId/rebuttal", async (req, res) => {
    try {
      const { claim, allowed } = await loadClaimForPassenger(req);
      if (!claim) return res.status(404).json({ message: "Claim not found" });
      if (!allowed) return res.status(403).json({ message: "This link is not valid for this claim" });
      const kind = typeof req.query.kind === "string" && isRebuttalKind(req.query.kind) ? req.query.kind : "other";
      res.json({ kind, ...rebuttalLetter(claim, kind) });
    } catch (error) {
      console.error("Rebuttal letter error:", error);
      res.status(500).json({ message: "Failed to prepare the reply" });
    }
  });

  // Stripe: checkout.session.completed marks the commission paid.
  app.post("/api/stripe/webhook", async (req, res) => {
    const rawBody = (req as typeof req & { rawBody?: Buffer }).rawBody;
    if (!rawBody || !verifyStripeSignature(rawBody, req.get("Stripe-Signature"))) {
      return res.status(400).json({ message: "Invalid signature" });
    }
    try {
      const event = req.body as { type?: string; data?: { object?: { id?: string; payment_status?: string; metadata?: { kind?: string }; amount_total?: number } } };
      if (event.type === "checkout.session.completed" && event.data?.object?.id && event.data.object.payment_status === "paid" && event.data.object.metadata?.kind === "kit") {
        const claim = await storage.getClaimByKitSession(event.data.object.id);
        if (claim && !claim.kitPaidAt) {
          const paidCents = typeof event.data.object.amount_total === "number" ? event.data.object.amount_total : pricingConfig().kitPriceCents;
          const updated = await storage.updateClaim(claim.id, { kitPaidAt: new Date(), kitPaidCents: paidCents, serviceLevel: "kit" });
          await storage.addClaimEvent({ claimId: claim.id, type: "payment", message: "Self-serve kit paid through Stripe", metadata: { sessionId: event.data.object.id } });
          void sendStageEmail(updated, "kit_ready");
        }
        return res.json({ received: true });
      }
      if (event.type === "checkout.session.completed" && event.data?.object?.id && event.data.object.payment_status === "paid") {
        const claim = await storage.getClaimByStripeSession(event.data.object.id);
        if (claim && claim.paymentStatus !== "paid") {
          const updated = await storage.updateClaim(claim.id, { paymentStatus: "paid", paidAt: new Date() });
          await storage.updateClaimStatus(claim.id, "paid", "Commission paid through Stripe");
          await storage.addClaimEvent({ claimId: claim.id, type: "payment", message: "Commission paid through Stripe", metadata: { sessionId: event.data.object.id } });
          void sendStageEmail({ ...updated, status: "paid" }, "paid");
        }
      }
      res.json({ received: true });
    } catch (error) {
      console.error("Stripe webhook error:", error);
      res.status(500).json({ message: "Webhook processing failed" });
    }
  });

  // One-click unsubscribe (link signed with SESSION_SECRET, so it works without login).
  app.get("/api/unsubscribe", async (req, res) => {
    const email = typeof req.query.email === "string" ? req.query.email.toLowerCase() : "";
    const sig = typeof req.query.sig === "string" ? req.query.sig : "";
    try {
      if (!email || !sig || !verifyEmailSignature(email, sig)) {
        return res.redirect("/unsubscribed?ok=0");
      }
      const user = await storage.getUserByEmail(email);
      if (user) await storage.updateUser(user.id, { emailMarketingConsent: false });
      await consentManager.recordConsent({
        consentType: "emailMarketing",
        userEmail: email,
        userName: user ? `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() || email : email,
        timestamp: new Date().toISOString(),
        ipAddress: req.ip,
        userAgent: req.get("User-Agent"),
        documentVersion: LEGAL_VERSION,
        agreed: false,
      });
      res.redirect("/unsubscribed?ok=1");
    } catch (error) {
      console.error("Unsubscribe error:", error);
      res.redirect("/unsubscribed?ok=0");
    }
  });

  // -------------------------------------------------------------------------
  // FAQ, assistant, voice search
  // -------------------------------------------------------------------------
  app.get("/api/faqs", async (req, res) => {
    try {
      const { search } = req.query;
      const faqs =
        search && typeof search === "string" && search.trim()
          ? await storage.searchFaqs(search.trim())
          : await storage.getAllFaqs();
      res.json(faqs);
    } catch (error) {
      console.error("FAQ retrieval error:", error);
      res.status(500).json({ message: "Failed to retrieve FAQs" });
    }
  });

  app.post("/api/chatbot", lookupLimiter, async (req, res) => {
    try {
      const parsed = z.object({ query: z.string().trim().min(1).max(2000), context: z.string().max(2000).optional() }).safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Please enter a question", isHelpful: false });
      }
      res.json(await handleChatbotQuery(parsed.data.query, parsed.data.context));
    } catch (error) {
      console.error("Chatbot error:", error);
      res.status(500).json({
        message: "I'm experiencing technical difficulties. Please contact our support team.",
        isHelpful: false,
      });
    }
  });

  app.post("/api/voice-search", lookupLimiter, async (req, res) => {
    try {
      const parsed = z.object({ query: z.string().trim().min(1).max(2000) }).safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Please say or type a question" });
      }
      const faqs = await storage.searchFaqs(parsed.data.query);
      if (faqs.length === 0) {
        const chatbotResponse = await handleChatbotQuery(parsed.data.query);
        return res.json({ type: "chatbot", response: chatbotResponse.message });
      }
      res.json({ type: "faq", faqs: faqs.slice(0, 3) });
    } catch (error) {
      console.error("Voice search error:", error);
      res.status(500).json({ message: "Voice search failed" });
    }
  });

  // Real numbers only; nothing invented when the database is empty.
  app.get("/api/stats", async (_req, res) => {
    try {
      const claims = await storage.getAllClaims();
      const paidClaims = claims.filter((claim) => claim.status === "paid");
      const totalCompensation = paidClaims.reduce((sum, claim) => sum + Number(claim.compensationAmount ?? 0), 0);
      res.json({
        totalClaims: claims.length,
        successRate: claims.length > 0 ? Math.round((paidClaims.length / claims.length) * 100) : 0,
        avgCompensation: paidClaims.length > 0 ? Math.round(totalCompensation / paidClaims.length) : 0,
        commissionRate: 15,
      });
    } catch (error) {
      console.error("Stats retrieval error:", error);
      res.status(500).json({ message: "Failed to load statistics" });
    }
  });

  // -------------------------------------------------------------------------
  // Consent audit trail (admin only; contains names, emails and IP addresses)
  // -------------------------------------------------------------------------
  app.get("/api/consent/audit/:email", isSeniorAdmin, async (req, res) => {
    try {
      res.json(await consentManager.generateUserAuditTrail(req.params.email));
    } catch (error) {
      console.error("Error fetching consent audit trail:", error);
      res.status(500).json({ message: "Failed to fetch consent audit trail" });
    }
  });

  app.post("/api/consent/validate", isSeniorAdmin, async (req, res) => {
    try {
      const parsed = z.object({ email: z.string().email(), requiredConsents: z.array(z.string()).default([]) }).safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "email and requiredConsents are required" });
      }
      res.json(await consentManager.validateUserConsent(parsed.data.email, parsed.data.requiredConsents));
    } catch (error) {
      console.error("Error validating consent:", error);
      res.status(500).json({ message: "Failed to validate consent" });
    }
  });

  app.get("/api/consent/export", isSeniorAdmin, async (req, res) => {
    try {
      const { startDate, endDate } = req.query;
      const start = typeof startDate === "string" && startDate ? new Date(startDate) : undefined;
      const end = typeof endDate === "string" && endDate ? new Date(endDate) : undefined;
      res.json(await consentManager.exportConsentRecords(start, end));
    } catch (error) {
      console.error("Error exporting consent records:", error);
      res.status(500).json({ message: "Failed to export consent records" });
    }
  });

  app.post("/api/consent/record", isAuthenticated, async (req, res) => {
    try {
      const parsed = consentRecordInputSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.errors[0]?.message ?? "Invalid consent record" });
      }
      const filename = await consentManager.recordConsent({
        ...parsed.data,
        ipAddress: req.ip,
        userAgent: req.get("User-Agent"),
        timestamp: new Date().toISOString(),
      });
      res.json({ message: "Consent recorded successfully", filename });
    } catch (error) {
      console.error("Error recording consent:", error);
      res.status(500).json({ message: "Failed to record consent" });
    }
  });

  return createServer(app);
}
