import { BRAND_NAME, SUPPORT_EMAIL } from "@shared/brand";

/** English strings. Keys are the contract; fr.ts must define every key. */
export const en = {
  // Navigation
  "nav.submit": "Start a claim",
  "nav.track": "Track my claim",
  "nav.calculator": "What am I owed?",
  "nav.faq": "Questions",
  "nav.register": "Create an account",
  "nav.login": "Sign in",
  "nav.logout": "Sign out",
  "nav.myClaims": "My claims",
  "nav.admin": "Admin",
  "nav.language": "FR",
  "nav.languageTitle": "Passer en français",
  "nav.theme": "Toggle theme",

  // Hero
  "hero.title": "Your flight was late. The law says you are owed money. We make the airline pay it.",
  "hero.subtitle": "15% Fee, No Win No Pay",
  "hero.lead": "Delayed, cancelled or bumped on a flight to, from or within Canada? The Air Passenger Protection Regulations give you up to $2,400 per passenger. We know the rules, we verify the flight data, and if the airline refuses, we take it further. Check for free in two minutes.",
  "hero.commissionTitle": "Transparent Commission Structure",
  "hero.compensation": "Compensation",
  "hero.ourFee": "Our Fee (15%)",
  "hero.youReceive": "You Receive",
  "hero.ifNoWin": "If No Win",
  "hero.noFee": "$0 Fee",
  "hero.submit": "Start a claim",
  "hero.calculate": "See what I am owed",
  "hero.welcome": "Welcome back, {name}.",
  "hero.newUser": "New User? Register here",
  "hero.haveAccount": "Have an account? Login",
  "hero.quickTitle": "Quick Claim Process",
  "hero.quickLead": "Submit your claim in under 5 minutes. We check your eligibility against the APPR rules instantly.",
  "hero.quick1": "Flight details & documents",
  "hero.quick2": "Instant APPR eligibility check",
  "hero.quick3": "Commission only on success",
  "claim.eyebrow": "Start here",
  "calc.eyebrow": "Estimate",
  "faq.eyebrow": "Questions",
  "choice.recommended": "Our suggestion for you",
  "hero.eyebrow": "Québec · Français & English · APPR flight compensation",
  "hero.ctaCheck": "Check my flight, free",
  "hero.ctaStart": "Start a claim",
  "hero.reassure1": "Free check. If we handle your claim, we are paid only when you are",
  "hero.reassure2": "Your file is built on flight data, not the airline's word",
  "hero.reassure3": "Refusals get escalated, not accepted",
  "how.eyebrow": "How it works",
  "how.title": "Three steps, no jargon.",
  "how.lead": "We built this for people who do not want to argue with an airline. You tell us what happened; we tell you where you stand and handle the rest if you wish.",
  "how.s1t": "Tell us what happened",
  "how.s1d": "Flight number, date, and a few plain questions. We check your situation against the regulation straight away.",
  "how.s2t": "Get a clear verdict",
  "how.s2d": "Strong, uncertain or not eligible: we tell you straight, with the rule behind it. Then you choose the self-serve kit or hand us the file.",
  "how.s3t": "Get paid",
  "how.s3d": "The airline has 30 days. If it stalls or refuses, we press on: formal demand, Québec small claims or the federal agency, whichever gets you paid fastest.",
  "trust.upfront": "Free to check",
  "trust.upfrontLabel": "managed claims cost nothing unless you are paid; the self-serve kit is a small flat fee",
  "trust.local": "Montréal",
  "trust.localLabel": "a bilingual team you can actually reach",
  "trust.aria": "Why people trust us",
  "status.eyebrow": "Already started?",
  "footer.disclaimer": "Practical help with your claim, not legal advice.",
  "check.footnote": "Free, no account needed. Nothing is sent to the airline.",

  // Trust indicators
  "trust.maxAmount": "Up to $2,400",
  "trust.maxLabel": "per passenger, set by Canadian law",
  "trust.commission": "15%",
  "trust.commissionLabel": "Our commission, only if you win",
  "trust.noWin": "$0",
  "trust.noWinLabel": "If the claim is unsuccessful",

  // Calculator
  "calc.title": "What would you receive?",
  "calc.lead": "The amounts are set by Canada's Air Passenger Protection Regulations. They depend on what happened, the airline's size and how late you arrived. Our fee only applies if we handle your claim and you are paid.",
  "calc.heading": "Your situation",
  "calc.issue": "What happened? *",
  "calc.issuePlaceholder": "Select what happened",
  "calc.airline": "Airline *",
  "calc.airlinePlaceholder": "Select your airline",
  "calc.largeGroup": "Large airlines ($400 – $1,000)",
  "calc.smallGroup": "Small airlines ($125 – $500)",
  "calc.otherLarge": "Other large airline",
  "calc.otherSmall": "Other small airline",
  "calc.delay": "Delay at arrival *",
  "calc.delayPlaceholder": "Select delay duration",
  "calc.reason": "Reason given by the airline *",
  "calc.reasonPlaceholder": "Select delay reason",
  "calc.vouchers": "Meal vouchers received",
  "calc.vouchersPlaceholder": "e.g., $15 or leave blank",
  "calc.vouchersHelp": "If you received meal vouchers, specify the amount in CAD. Otherwise leave blank.",
  "calc.button": "Calculate Compensation",
  "calc.calculating": "Calculating...",
  "calc.resultTitle": "Your Compensation Breakdown",
  "calc.appr": "APPR compensation ({carrier})",
  "calc.deniedBoarding": "Denied boarding compensation",
  "calc.voucherDeduct": "Meal vouchers already received",
  "calc.total": "Total Compensation",
  "calc.commission": "Our Commission (15%)",
  "calc.youReceive": "You Receive",
  "calc.reviewNote": "We will confirm the cause of the disruption with the airline before anything is paid.",
  "calc.submitNow": "Submit Your Claim Now",
  "calc.stillSubmit": "Not sure the airline was right? You can still submit and our team will verify the real cause.",
  "calc.carrierLarge": "large carrier",
  "calc.carrierSmall": "small carrier",

  // Issue types, delay bands, reasons
  "issue.delayed": "Flight Delayed",
  "issue.cancelled": "Flight Cancelled",
  "issue.denied-boarding": "Denied Boarding (overbooked)",
  "issue.missed-connection": "Missed Connection",
  "band.0-3": "Less than 3 hours",
  "band.3-6": "3–6 hours",
  "band.6-9": "6–9 hours",
  "band.9+": "9+ hours",
  "reason.maintenance_non_safety": "Maintenance Issues (Non-Safety)",
  "reason.crew_scheduling": "Crew Scheduling Problems",
  "reason.overbooking": "Overbooking or Boarding Issues",
  "reason.operational_decisions": "Operational Decisions",
  "reason.it_failure": "IT System Failures",
  "reason.ground_handling": "Ground Handling Delays",
  "reason.fueling_deicing": "Fueling or De-Icing Delays (Non-Weather)",
  "reason.weather": "Weather Conditions",
  "reason.atc": "Air Traffic Control (ATC) Restrictions",
  "reason.security": "Security Incidents",
  "reason.airport_failure": "Airport Operational Issues",
  "reason.safety_maintenance": "Safety-Related Maintenance",
  "reason.third_party_strikes": "Third-Party Strikes",
  "reason.government_delays": "Government or Regulatory Delays",
  "reason.medical_emergencies": "Medical Emergencies",
  "reason.cyberattacks": "Cyberattacks",
  "reason.unknown": "I don't know / the airline didn't say",
  "reasonDesc.maintenance_non_safety": "Routine maintenance issues that don't affect flight safety, such as cabin equipment repairs or cosmetic fixes.",
  "reasonDesc.crew_scheduling": "Problems with crew scheduling, including missed connections, insufficient rest time, or staffing shortages.",
  "reasonDesc.overbooking": "Flight oversold by the airline or passenger denied boarding due to seating capacity issues.",
  "reasonDesc.operational_decisions": "Airline business decisions like route changes, aircraft swaps, or schedule adjustments.",
  "reasonDesc.it_failure": "Computer system failures, booking system crashes, or technical issues with airline operations.",
  "reasonDesc.ground_handling": "Delays in baggage loading, refueling, or other ground operations not related to weather.",
  "reasonDesc.fueling_deicing": "Delays in aircraft fueling or de-icing when not caused by weather conditions.",
  "reasonDesc.weather": "Severe weather conditions that make flying unsafe, including storms, fog, or high winds.",
  "reasonDesc.atc": "Air traffic control restrictions, airport congestion, or airspace closures imposed by authorities.",
  "reasonDesc.security": "Security incidents, bomb threats, or enhanced security screening procedures.",
  "reasonDesc.airport_failure": "Issues with airport infrastructure, power outages, or equipment failures at the airport.",
  "reasonDesc.safety_maintenance": "Mandatory safety-related maintenance discovered during pre-flight checks or inspections.",
  "reasonDesc.third_party_strikes": "Strikes by air traffic controllers, airport workers, or other third-party service providers.",
  "reasonDesc.government_delays": "Government-imposed restrictions, border control issues, or regulatory delays.",
  "reasonDesc.medical_emergencies": "Medical emergencies requiring flight diversion or passenger removal for health reasons.",
  "reasonDesc.cyberattacks": "Cybersecurity incidents affecting airline operations or airport systems.",
  "reasonDesc.unknown": "Airlines must tell you the reason. If they didn't, we request it from them and verify it.",

  // Claim form
  "claim.title": "Start your claim",
  "claim.lead": "Four short steps: your flight, a few honest questions, your documents, your agreement. Take your time; nothing is sent to the airline until you decide.",
  "claim.received": "Claim received",
  "claim.saveId": "Save your Claim ID. You need it to track progress, and we quote it in every email we send you.",
  "claim.estimate": "Estimated APPR compensation: {amount} CAD (our 15% is only charged if you win).",
  "claim.reviewPending": "The cause of your disruption will be verified with the airline before we confirm the amount.",
  "claim.track": "Track this claim",
  "claim.another": "Submit another claim",
  "claim.step": "Step {n} of {total}",
  "claim.step1": "Flight Details",
  "claim.step2": "Supporting Documents",
  "claim.step3": "Agreement & Submission",
  "claim.flightNumber": "Flight Number *",
  "claim.flightNumberPlaceholder": "e.g., AC 123",
  "claim.flightDate": "Flight Date *",
  "claim.departure": "Departure Airport *",
  "claim.departurePlaceholder": "e.g., Montreal (YUL)",
  "claim.arrival": "Arrival Airport *",
  "claim.arrivalPlaceholder": "e.g., Vancouver (YVR)",
  "claim.passengerInfo": "Passenger Information",
  "claim.fullName": "Full Name *",
  "claim.fullNamePlaceholder": "As shown on boarding pass",
  "claim.email": "Email Address *",
  "claim.emailPlaceholder": "your@email.com",
  "claim.prefilled": "Filled from your account. Change it if the passenger is someone else.",
  "claim.details": "What went wrong",
  "claim.whatHappened": "What happened? *",
  "claim.selectIssue": "Select issue type",
  "claim.delayDuration": "How late did you arrive? *",
  "claim.selectDelay": "Select delay duration",
  "claim.delayReason": "Reason given by the airline *",
  "claim.selectReason": "Select delay reason",
  "claim.reasonHelp": "Not sure? Pick \"I don't know\". We will get the reason from the airline.",
  "claim.vouchers": "Meal Vouchers Received",
  "claim.vouchersPlaceholder": "e.g., $15 or leave blank",
  "claim.vouchersHelp": "If you received meal vouchers, specify the amount in CAD. Otherwise leave blank.",
  "claim.docs": "Supporting Documents",
  "claim.uploadLead": "Upload your boarding pass and any relevant documents",
  "claim.uploadHelp": "PDF, PNG, or JPG files up to 10MB each, maximum 5 files",
  "claim.chooseFiles": "Choose Files",
  "claim.uploadedFiles": "Uploaded Files",
  "claim.remove": "Remove",
  "claim.consentsTitle": "Required Consents & Commission Agreement",
  "claim.feeTitle": "Our transparent fee structure:",
  "claim.fee1": "15% commission only charged on successful claims",
  "claim.fee2": "No upfront fees or hidden costs",
  "claim.fee3": "Full support throughout the process",
  "claim.fee4": "Expert negotiation with airlines",
  "claim.commissionAgree": "I agree to the fee structure: 15% of the compensation, only if you handle my claim and I am paid *",
  "claim.commissionAgreeHelp": "This fee covers our service and is deducted from your compensation before transfer.",
  "claim.previous": "Previous",
  "claim.next": "Next",
  "claim.submit": "Submit Claim for Review",
  "claim.submitting": "Submitting...",
  "claim.successToast": "Claim Submitted Successfully",
  "claim.successDesc": "Your Claim ID is {id}. Keep it to track your claim.",
  "claim.failToast": "Please check the form",
  "claim.failDesc": "There was an error submitting your claim. Please try again.",
  "claim.invalidFiles": "Invalid Files",
  "claim.invalidFilesDesc": "Some files were rejected. Only PDF, PNG, and JPG files up to 10MB are allowed.",
  "claim.commissionRequired": "You must agree to the commission structure to submit a claim",
  "claim.consentRequired": "You must accept all Terms of Service and agreements to submit a claim",

  // Claim status / tracking
  "status.sectionTitle": "Where is my claim?",
  "status.sectionLead": "Enter the claim number from your confirmation email. You will see the current step and what happens next.",
  "status.heading": "Check Claim Status",
  "status.help": "Enter your Claim ID to track your compensation progress",
  "status.placeholder": "Enter Claim ID (e.g., YUL-abc123-def456)",
  "status.search": "Search",
  "status.searching": "Searching...",
  "status.notFound": "Claim not found. Please check your Claim ID and try again.",
  "status.details": "Claim Details",
  "status.claimId": "Claim ID:",
  "status.passenger": "Passenger:",
  "status.status": "Status:",
  "status.submittedOn": "Submitted:",
  "status.compensation": "Compensation:",
  "status.commission": "Our Commission (15%):",
  "status.youReceive": "You Receive:",
  "status.kitKeep": "Self-serve kit: you keep 100%",
  "status.nextSteps": "Next Steps",
  "status.label.submitted": "Submitted",
  "status.label.under-review": "Under Review",
  "status.label.approved": "Approved",
  "status.label.rejected": "Rejected",
  "status.label.paid": "Paid",
  "status.msg.submitted": "Your claim has been submitted and is being reviewed by our team.",
  "status.msg.under-review": "Your claim is currently under review with the airline. We'll update you soon.",
  "status.msg.approved": "Congratulations! Your claim has been approved. Payment is being processed.",
  "status.msg.rejected": "Unfortunately, your claim was not eligible for compensation under APPR regulations.",
  "status.msg.paid": "Your compensation has been paid! Thank you for using our service.",

  // FAQ
  "faq.title": "Questions people ask us",
  "faq.lead": "Plain answers. If yours is not here, write to us and a person will reply.",
  "faq.placeholder": "Search FAQs or ask a question...",
  "faq.listening": "🎤 Listening... Click mic to stop",
  "faq.assistant": "Assistant Response",
  "faq.close": "Close",
  "faq.loading": "Loading FAQs...",
  "faq.noResults": "No FAQs found for \"{q}\". Try asking our FAQ Assistant!",
  "faq.processing": "Processing...",
  "faq.askButton": "FAQ Assistant",
  "faq.stillTitle": "Still unsure?",
  "faq.stillLead": "Ask us anything about your flight or the process. A person reads every message.",
  "faq.unavailable": "Assistant Unavailable",
  "faq.unavailableDesc": "Please try again later or contact our support team.",
  "faq.voiceUnsupported": "Voice Search Not Supported",
  "faq.voiceUnsupportedDesc": "Please use a modern browser with voice recognition support.",
  "faq.voiceError": "Voice Recognition Error",
  "faq.voiceErrorDesc": "Please try again or type your question.",
  "faq.voiceFailed": "Voice Search Failed",
  "faq.voiceFailedDesc": "Please try typing your question instead.",
  "faq.q1": "What does it cost?",
  "faq.a1": "Checking your flight is free. If you choose the self-serve kit, you keep 100% of the compensation. If we handle the claim for you, our fee is 15% of what you actually receive, and nothing if you receive nothing.",
  "faq.q2": "Why do you ask me to sign a mandate?",
  "faq.a2": "A signed Power of Attorney lets us write to the airline in your name and receive the payment on your behalf. We transfer your share within days. Without it, the airline pays you directly and we invoice our fee afterwards. You can read the full document before signing.",
  "faq.q3": "What if the airline says it was the weather?",
  "faq.a3": "Airlines must tell you the real reason and it must be true. We ask for the flight's actual data and compare it with other passengers on the same flight. Weather and safety are legitimate reasons; crew shortages and planning are not.",
  "faq.q4": "How long does it take?",
  "faq.a4": "The airline has 30 days to answer under the regulation. Many pay within that time. If it refuses, we explain your options, including Québec small claims, which is usually faster than the federal agency's backlog.",

  // Footer
  "footer.tagline": "A Québec team that knows the Air Passenger Protection Regulations inside out and holds airlines to them. In French and in English, without the runaround.",
  "footer.promise": "What we promise",
  "footer.p1": "A straight verdict on your case, with the rule behind it",
  "footer.p2": "Checking is free; our fee for handling a claim comes out of what we recover, never before",
  "footer.p3": "Your documents stay private and are used only for your claim",
  "footer.p4": "A named person who pursues your file to the end",
  "footer.services": "Services",
  "footer.submit": "Start a claim",
  "footer.track": "Track my claim",
  "footer.calculator": "What am I owed?",
  "footer.guide": "APPR Rights Guide",
  "footer.support": "Support",
  "footer.faq": "FAQ",
  "footer.contact": "Write to us",
  "footer.privacy": "Privacy Policy",
  "footer.terms": "Terms of Service",
  "footer.rights": `© {year} ${BRAND_NAME}. All rights reserved. PIPEDA and Law 25 compliant.`,

  // Auth
  "auth.loginTitle": `Sign in to ${BRAND_NAME}`,
  "auth.loginLead": "Track your claims and manage your account",
  "auth.email": "Email Address",
  "auth.password": "Password",
  "auth.signIn": "Sign In",
  "auth.signingIn": "Signing in...",
  "auth.newHere": "New here?",
  "auth.createAccount": "Create an account",
  "auth.backHome": "Back to home",
  "auth.forgot": "Forgot your password?",
  "auth.welcomeBack": "Welcome back",
  "auth.signedInAs": "Signed in as {email}",
  "auth.loginFailed": "Login failed",
  "auth.registerTitle": `Register for ${BRAND_NAME}`,
  "auth.registerLead": "Create your account to submit and track flight compensation claims",
  "auth.personal": "Personal Information",
  "auth.firstName": "First Name *",
  "auth.lastName": "Last Name *",
  "auth.emailRequired": "Email Address *",
  "auth.passwordRequired": "Password *",
  "auth.confirmPassword": "Confirm Password *",
  "auth.minChars": "At least 8 characters.",
  "auth.create": "Create Account",
  "auth.creating": "Creating Account...",
  "auth.haveAccount": "Already have an account?",
  "auth.signInHere": "Sign in here",
  "auth.explore": "Want to explore first?",
  "auth.goHome": "Go back to home",
  "auth.registered": "Registration Successful",
  "auth.registeredDesc": "Your account has been created and you are now signed in. Check your inbox to verify your email.",
  "auth.registerFailed": "Registration Failed",
  "auth.passwordsMismatch": "Passwords do not match",
  "auth.confirmRequired": "Please confirm your password",
  "auth.forgotTitle": "Reset your password",
  "auth.forgotLead": "Enter your email and we will send you a link to choose a new password.",
  "auth.sendLink": "Send reset link",
  "auth.sending": "Sending...",
  "auth.forgotSent": "If an account exists for that email, a reset link is on its way. Check your inbox and spam folder.",
  "auth.resetTitle": "Choose a new password",
  "auth.resetLead": "Enter a new password for your account.",
  "auth.newPassword": "New Password",
  "auth.resetButton": "Update password",
  "auth.resetting": "Updating...",
  "auth.resetDone": "Your password has been updated and you are signed in.",
  "auth.resetFailed": "Could not reset password",
  "auth.resetInvalid": "This reset link is invalid or has expired. Request a new one.",

  // Consents
  "consent.required": "Required Consents",
  "consent.allAgree": `I have read and agree to all of ${BRAND_NAME}'s Terms of Service and agreements. *`,
  "consent.terms": "Terms of Service",
  "consent.privacy": "Privacy Policy",
  "consent.retention": "Data Retention Policy",
  "consent.marketing": "Email Marketing",
  "consent.marketingPrefix": "I consent to",
  "consent.optional": "(Optional)",
  "consent.preAgreed": "✓ You have already agreed to our Terms of Service, Privacy Policy, and Data Retention Policy during registration.",
  "consent.claimTitle": "Claim-Specific Consents",
  "consent.poa": "Power of Attorney Agreement",
  "consent.poaRequired": "Required to proceed with your claim processing",
  "consent.marketingHelp": "Updates about your claim and service improvements",
  "consent.close": "Close",
  "consent.docTitle.terms": "Terms of Service",
  "consent.docTitle.privacy": "Privacy Policy",
  "consent.docTitle.dataRetention": "Data Retention Policy",
  "consent.docTitle.poa": "Power of Attorney Agreement",
  "consent.docTitle.emailMarketing": "Email Marketing Consent",
  "consent.doc.terms": `Terms of Service
${BRAND_NAME}

This agreement governs your use of the ${BRAND_NAME} service.

1.1 Service Description
We assist in processing flight disruption claims under Canada's Air Passenger Protection Regulations (APPR) for flights to, from, or within Canada.

1.2 Commission
A 15% commission (e.g., $105 on a $700 claim) is charged only on successful claims. You receive the remaining 85% (e.g., $595).

1.3 User Obligations
You must provide accurate information, including flight number, date, delay duration, the reason given by the airline, and boarding pass. Misrepresentation may result in claim rejection.

1.4 Limitations
Compensation is not guaranteed and depends on airline liability under APPR. We are not responsible for airline rejections or delays.

1.5 Dispute Resolution
Contact us at ${SUPPORT_EMAIL}. We respond within 48 hours, per Quebec's Consumer Protection Act.

1.6 Acceptance
By checking the box, you agree to these terms.`,
  "consent.doc.privacy": `Privacy Policy
${BRAND_NAME}

This policy outlines how we handle your personal information, per Canada's PIPEDA and Quebec's Law 25.

1.1 Data Collected
We collect: name, email, flight number, flight date, delay duration, delay reason, and boarding pass.

1.2 Usage
Data is used for claim processing, airline submissions, and email updates (marketing only with consent).

1.3 Storage
Data is stored in our encrypted database and retained for 1 year, per APPR, even if you delete your account.

1.4 Sharing
Data is shared with airlines and regulators for claims. No other third-party sharing occurs.

1.5 User Rights
You may access, correct, or delete your data (except claims, per APPR). Contact ${SUPPORT_EMAIL}.

1.6 Acceptance
By checking the box, you agree to this policy.`,
  "consent.doc.dataRetention": `Data Retention Consent
${BRAND_NAME}

This consent addresses data retention for APPR compliance.

1.1 Retention
Claim data (flight details, boarding pass) is retained for 1 year, per APPR, even if you delete your account.

1.2 User Rights
You may delete personal data (name, email), but claim data remains for regulatory purposes. Contact ${SUPPORT_EMAIL}.

1.3 Compliance
This complies with PIPEDA and Quebec's Law 25.

1.4 Acceptance
By checking the box, you acknowledge claim data retention.`,
  "consent.doc.poa": `Power of Attorney Agreement
${BRAND_NAME}

This agreement authorizes our service to act on your behalf for APPR claims.

1.1 Scope
We are authorized to submit claims, negotiate, and collect compensation for your specified flight disruption.

1.2 Commission
We deduct a 15% commission (e.g., $105 on $700) and forward the remaining 85% (e.g., $595) to you.

1.3 Consent
You provide this authority electronically. You may revoke it with 7 days notice to ${SUPPORT_EMAIL}.

1.4 Compliance
This agreement complies with Quebec's Civil Code and Consumer Protection Act.

1.5 Acceptance
By checking the box, you grant this power of attorney.`,
  "consent.doc.emailMarketing": `Email Marketing Consent
${BRAND_NAME}

This consent allows us to send you promotional emails.

1.1 Scope
You agree to receive emails about passenger rights, service updates, and offers.

1.2 Opt-Out
Unsubscribe at any time via the link in our emails or by contacting ${SUPPORT_EMAIL}.

1.3 Compliance
This complies with Canada's Anti-Spam Legislation (CASL) and PIPEDA.

1.4 Acceptance
By checking the box, you consent to receive marketing emails.`,

  // My claims
  "my.title": "My Claims",
  "my.lead": "Every claim linked to your account, with its current status.",
  "my.none": "You have not submitted a claim yet.",
  "my.newClaim": "Submit a claim",
  "my.verifyBanner": "Your email address is not verified yet. Verify it so we can reach you about your claims.",
  "my.resend": "Resend verification email",
  "my.resent": "Verification email sent. Check your inbox.",
  "my.verifiedToast": "Email verified. Thank you!",
  "my.flight": "Flight",
  "my.submittedOn": "Submitted",
  "my.estimate": "Estimated compensation",
  "my.pendingReview": "Pending verification",
  "my.history": "History",
  "my.documents": "{n} document(s) uploaded",

  // APPR modal
  "appr.title": "APPR Eligibility Notice",
  "appr.msg.weather": "Weather conditions are considered extraordinary circumstances under APPR and are not eligible for compensation.",
  "appr.msg.atc": "Air Traffic Control restrictions are outside airline control and not eligible for compensation.",
  "appr.msg.security": "Security incidents are extraordinary circumstances not covered by APPR compensation.",
  "appr.msg.airport_failure": "Airport operational issues are outside airline control and not eligible for compensation.",
  "appr.msg.safety_maintenance": "Safety-related maintenance is required by law and not eligible for compensation under APPR.",
  "appr.msg.third_party_strikes": "Third-party strikes are extraordinary circumstances outside airline control.",
  "appr.msg.government_delays": "Government or regulatory delays are outside airline control and not compensable.",
  "appr.msg.medical_emergencies": "Medical emergencies are extraordinary circumstances not covered by APPR.",
  "appr.msg.cyberattacks": "Cyberattacks are extraordinary circumstances outside normal airline operations.",
  "appr.msg.default": "This delay reason is not eligible for compensation under Canadian APPR regulations.",
  "appr.alternatives": "Good to know:",
  "appr.alt1": "Airlines sometimes misstate the reason. We can ask them to justify it.",
  "appr.alt2": "International flights may qualify under the Montreal Convention instead.",
  "appr.alt3": "Check your travel insurance policy for coverage.",
  "appr.understand": "I Understand",
  "appr.learnMore": "Learn More About APPR",
  "appr.submitAnyway": "Submit anyway for verification",
  "appr.submitAnywayHelp": "No fee unless we win. Our team will check the airline's stated reason.",

  // APPR guide
  "guide.back": "Back to Home",
  "guide.title": "Canadian APPR Compensation Guide",
  "guide.lead": "Understanding which flight disruptions qualify for compensation under Canada's Air Passenger Protection Regulations (APPR).",
  "guide.overview": "Overview",
  "guide.overviewText": "The Air Passenger Protection Regulations (APPR) require airlines to compensate passengers for delays and cancellations caused by issues within the airline's control that are not related to safety, and for denied boarding.",
  "guide.amounts": "Compensation amounts (per passenger, by delay at arrival):",
  "guide.large": "Large airlines (Air Canada, WestJet, 2M+ passengers/year):",
  "guide.small": "Small airlines (under 2M passengers/year):",
  "guide.denied": "Denied boarding (any airline):",
  "guide.admissible": "Admissible Delay Reasons",
  "guide.admissibleLead": "These delays are within airline control, not safety-related, and eligible for compensation.",
  "guide.inadmissible": "Non-Admissible Delay Reasons",
  "guide.inadmissibleLead": "These are extraordinary circumstances outside airline control or safety-related issues.",
  "guide.resources": "Additional Resources",
  "guide.cta": "Official APPR Regulations (CTA)",
  "guide.notes": "Important Notes:",
  "guide.note1": "Airlines must notify passengers of delays or cancellations less than 14 days before departure for compensation to apply",
  "guide.note2": "Airlines have 30 days to respond to a claim; unresolved claims can be escalated to the Canadian Transportation Agency",
  "guide.note3": "International flights may also be covered under the Montreal Convention",
  "guide.note4": "Keep all receipts and documentation related to your flight disruption",

  // Assistant (Côney)
  "clippy.name": "Côney Assistant",
  "clippy.moreTips": "More Tips",
  "clippy.show": "Show Assistant",
  "clippy.clickHelp": "Click for help, eh!",
  "clippy.welcome": "Salut! I'm Côney, your Montreal construction cone assistant. I help navigate flight compensation like I navigate Montreal traffic - with style!",
  "clippy.claim-start": "Great! You're starting a claim. Pro tip: Have your boarding pass, flight confirmation, and any delay notifications ready for faster processing.",
  "clippy.documentation": "Document everything! Upload clear photos of your boarding pass, delay announcements, meal vouchers, and hotel receipts if provided by the airline.",
  "clippy.commission-info": "Our transparent 15% commission is only charged when we WIN your case. No success = No fee. You keep 85% of all compensation!",
  "clippy.poa-explanation": "The Power of Attorney is standard practice and allows us to negotiate directly with airlines. It's secure and can be revoked anytime!",
  "clippy.delay-tip": "Flight wisdom: in Canada, a 3+ hour delay within the airline's control pays $125 to $1,000, and denied boarding pays up to $2,400!",
  "clippy.tracking-help": "Lost your claim details? No worries! Use your Claim ID to track progress. We'll also send regular updates to your inbox.",
  "clippy.faq-tip": "Got questions? Check our FAQ or ask me directly - I know all the airline tricks!",
  "clippy.easter-egg": "Eh! You found me! I'm Côney the cone - Montreal's favorite traffic director, now helping with flight delays. Construction season never ends!",
  "clippy.delay-reason-valid": "Good news! This delay reason typically qualifies for compensation. Airlines are responsible for crew issues, maintenance, and operational problems.",
  "clippy.delay-reason-invalid": "Heads up! This delay reason is usually considered 'extraordinary circumstances' - airlines typically aren't required to pay compensation for weather, ATC, or security issues.",
  "clippy.airline-large": "You're dealing with a large airline! They pay the higher APPR amounts ($400-$1,000) but may have more complex claim processes.",
  "clippy.airline-small": "This is a smaller airline with lower APPR amounts ($125-$500), but they often have simpler claim processes and faster response times.",

  // Unsubscribe page
  "unsub.title": "You're unsubscribed",
  "unsub.text": "You will no longer receive marketing emails from us. Claim updates are not affected.",
  "unsub.invalid": "This unsubscribe link is invalid. Contact us at " + SUPPORT_EMAIL + " and we will remove you manually.",


  // Power of Attorney signing
  "sign.title": "Sign your Power of Attorney",
  "sign.lead": "This lets us claim on your behalf. It takes one minute: read, draw your signature, type your name.",
  "sign.claim": "Claim",
  "sign.flight": "Flight",
  "sign.estimate": "Estimated compensation",
  "sign.commission": "Our commission (15%, only if you win)",
  "sign.readDoc": "Read the full Power of Attorney",
  "sign.draw": "Draw your signature below (mouse or finger)",
  "sign.clear": "Clear",
  "sign.typedName": "Type your full legal name",
  "sign.agree": "I have read the Power of Attorney and I sign it electronically. I understand it has the same effect as a handwritten signature.",
  "sign.button": "Sign the Power of Attorney",
  "sign.signing": "Signing...",
  "sign.done": "Signed! A copy has been emailed to you.",
  "sign.alreadySigned": "This Power of Attorney was already signed on {date}.",
  "sign.download": "Download the signed PDF",
  "sign.invalid": "This link is not valid. Open it from your My Claims page or from our email.",
  "sign.needSignature": "Please draw your signature first.",
  "sign.failed": "Could not sign",
  "sign.backToClaims": "Go to My Claims",

  // My claims: actions
  "my.signPoa": "Sign the Power of Attorney",
  "my.poaSigned": "Power of Attorney signed",
  "my.downloadPoa": "Download POA",
  "my.payCommission": "Pay the commission",
  "my.commissionPaid": "Commission paid",
  "my.paidToast": "Thank you, your payment was received.",
  "my.paidCancelled": "Payment was cancelled. You can try again from your claim.",
  "my.airlineDeadline": "Airline response due",
  "my.escalated": "Escalated to the CTA",


  // Flight check (landing page first step)
  "check.title": "Check your flight, free",
  "check.lead": "Flight number and date. We look it up and tell you what the regulation says, in plain words.",
  "check.flightNumber": "Flight number",
  "check.flightNumberPlaceholder": "e.g., AC 123",
  "check.date": "Flight date",
  "check.button": "Check my flight",
  "check.checking": "Checking...",
  "check.invalid": "Enter a flight number like AC123 and the date of the flight.",
  "check.foundTitle": "We found your flight",
  "check.notFound": "We could not find that flight in our data, but you can still claim: we will verify it with the airline.",
  "check.offline": "Flight lookup is not active yet. Start your claim and we will verify the flight with the airline.",
  "check.airline": "Airline",
  "check.route": "Route",
  "check.status": "Status",
  "check.delay": "Delay at arrival",
  "check.delayUnknown": "not available",
  "check.eligibleBand": "That is in the {band} APPR band: up to {amount} if the cause was within the airline's control.",
  "check.underThreshold": "Under 3 hours at arrival is not compensable for delays, but denied boarding still is.",
  "check.carrierOnly": "{airline} is a {size} carrier: APPR pays {range} for delays of 3 hours or more within its control.",
  "check.start": "Start my claim with these details",
  "check.startManual": "Start my claim",
  "check.sizeLarge": "large",
  "check.sizeSmall": "small",

  // Boarding pass scan
  "scan.button": "Scan my boarding pass",
  "scan.help": "Take a photo or upload the boarding pass: we fill the flight details for you.",
  "scan.reading": "Reading the boarding pass...",
  "scan.done": "Boarding pass read. Please check the fields before continuing.",
  "scan.partial": "We could read some fields. Please complete the rest.",
  "scan.failed": "We could not read this image. Please fill the fields manually.",
  "scan.ocrFallback": "Reading on your device (this can take a few seconds)...",


  // Service choice after submitting
  "choice.title": "How would you like to proceed?",
  "choice.kitTitle": "I'll claim it myself with your kit",
  "choice.kitLead": "A complete kit in your language: eligibility summary, evidence checklist, ready-to-send demand letter, 30-day countdown and next steps. You keep 100% of the compensation.",
  "choice.kitPrice": "Small one-time fee",
  "choice.kitFree": "Free for now",
  "choice.kitButton": "Get my kit",
  "choice.managedTitle": "Handle it for me",
  "choice.managedLead": "Sign the mandate and a named person at our Montreal office runs the file: letter, follow-ups, escalation if needed. Our commission applies only if you are paid.",
  "choice.managedButton": "Sign the mandate",
  "choice.later": "I'll decide later from My Claims",

  // Kit page
  "kit.title": "Your claim kit",
  "kit.lead": "Everything you need to claim on your own. Follow the steps in order; we track your deadlines with you.",
  "kit.locked": "Your kit is ready to be unlocked.",
  "kit.unlock": "Unlock my kit",
  "kit.unlocking": "Preparing...",
  "kit.paidToast": "Thank you, your kit is unlocked.",
  "kit.paidCancelled": "Payment was cancelled. You can unlock the kit whenever you are ready.",
  "kit.download": "Download the kit (PDF)",
  "kit.step1": "Step 1 · Gather your evidence",
  "kit.step2": "Step 2 · Send the demand letter",
  "kit.step3": "Step 3 · Wait 30 days",
  "kit.waitHelp": "Once you record the date you sent the letter, we count the airline's 30 days here and remind you by email.",
  "kit.step4": "Step 4 · If the airline refuses",
  "kit.letterHelp": "Copy this letter into the airline's claim form and email it to customer relations. Then record the date below.",
  "kit.copy": "Copy the letter",
  "kit.copied": "Letter copied",
  "kit.sentOn": "I sent the letter on",
  "kit.markSent": "Record",
  "kit.sentRecorded": "Date recorded. The airline has 30 days to respond.",
  "kit.deadline": "Airline response due",
  "kit.daysLeft": "{n} day(s) left",
  "kit.overdue": "{n} day(s) overdue",
  "kit.filingLimit": "Last day to claim (one year after the flight)",
  "kit.paid": "The airline paid me",
  "kit.refused": "The airline refused or did not answer",
  "kit.refusedRecorded": "Recorded. Your options are below.",
  "kit.paidRecorded": "Wonderful. Your file is closed.",
  "kit.optionCta": "Option A · Complaint to the Canadian Transportation Agency",
  "kit.optionCtaText": "Free and online, but the queue is long (often more than a year). Suitable if you do not want to appear anywhere.",
  "kit.optionCtaLink": "Open the CTA complaint portal",
  "kit.optionCourt": "Option B · Québec small claims",
  "kit.optionCourtText": "Up to $15,000, no lawyers, free mediation, a hearing within months. You attend yourself; we prepare the complete file for you.",
  "kit.optionCourtButton": "Download my small-claims file (PDF)",
  "kit.optionManaged": "Option C · Hand the file to us",
  "kit.optionManagedText": "Sign the mandate and we take over from here.",
  "kit.evidenceCount": "{n} document(s) in your file",
  "kit.addEvidence": "Add documents from the claim form",
  "kit.notLegal": "This kit is practical guidance and not legal advice.",

  // Pricing page
  "pricing.title": "Simple, visible pricing",
  "pricing.lead": "Three ways to get your compensation. You choose after seeing your assessment. No hidden fees, ever.",
  "pricing.kitTitle": "Self-serve kit",
  "pricing.kitWho": "For people who want to do it themselves",
  "pricing.kitIncludes": "Eligibility summary · evidence checklist · bilingual demand letter · 30-day countdown · next-step guide · small-claims file if the airline refuses",
  "pricing.kitKeep": "You keep 100% of the compensation.",
  "pricing.managedTitle": "We handle it",
  "pricing.managedWho": "For people who want a named person on their file",
  "pricing.managedIncludes": "Signed mandate · letter and follow-ups with the airline · evidence verification with flight data · updates in your language · escalation if needed",
  "pricing.managedFee": "{pct}% of the compensation, only if you are paid",
  "pricing.escalatedTitle": "If we must escalate",
  "pricing.escalatedWho": "When the airline refuses and we take it further",
  "pricing.escalatedIncludes": "CTA complaint or Québec small-claims file prepared by us · hearing coaching · nothing to pay if you lose",
  "pricing.escalatedFee": "{pct}% of the compensation, only if you are paid",
  "pricing.tba": "Amount to be announced",
  "pricing.noWin": "No win, no fee. If you are not paid, you owe us nothing.",
  "pricing.compare": "For comparison, large international services charge 35% and up to 50% with legal action, and most do not take Canadian APPR claims at all.",

  // My claims additions
  "my.kitOpen": "Open my kit",
  "my.getKit": "Get the self-serve kit",
  "my.smallClaims": "Small-claims file",
  "my.serviceKit": "Self-serve kit",
  "my.serviceManaged": "Handled by us",
  "nav.pricing": "Pricing",


  // Intake triage
  "triage.title": "A few questions that decide your case",
  "triage.lead": "The regulation turns on these details. Honest answers now mean a file the airline cannot refuse later.",
  "triage.ticketType": "What kind of ticket was it?",
  "triage.ticketType.paid": "Paid ticket (including a travel agency or package)",
  "triage.ticketType.points": "Points or reward ticket",
  "triage.ticketType.free_staff": "Free or staff/industry fare",
  "triage.noticeTiming": "When did the airline tell you about the disruption?",
  "triage.noticeTiming.at_airport": "At the airport or on the day of travel",
  "triage.noticeTiming.under_14_days": "Less than 14 days before departure",
  "triage.noticeTiming.over_14_days": "14 days or more before departure",
  "triage.noticeTiming.not_told": "I was never told",
  "triage.outcome": "What happened next?",
  "triage.outcome.rebooked_same": "The airline rebooked me and I arrived late",
  "triage.outcome.rebooked_other": "I was rebooked on another airline",
  "triage.outcome.refund": "I took a refund instead of travelling",
  "triage.outcome.still_travelled_late": "Same flight, just late",
  "triage.reasonSource": "How did you learn the reason?",
  "triage.reasonSource.written": "In writing (email, text, app)",
  "triage.reasonSource.verbal": "Announcement or staff told me",
  "triage.reasonSource.not_told": "No reason was given",
  "triage.deniedVoluntary": "Did you give up your seat voluntarily?",
  "triage.deniedVoluntary.involuntary": "No, I was refused boarding",
  "triage.deniedVoluntary.volunteered": "Yes, I volunteered for an offer",
  "triage.presentedOnTime": "Were you checked in and at the gate on time with valid documents?",
  "triage.priorClaim": "Have you already asked the airline for compensation?",
  "triage.priorClaim.none": "Not yet",
  "triage.priorClaim.waiting": "Yes, waiting for an answer",
  "triage.priorClaim.denied": "Yes, they refused",
  "triage.priorClaim.paid": "Yes, they paid",
  "triage.priorDenialReason": "What reason did they give for refusing?",
  "triage.settlement": "Did you accept anything \"for the inconvenience\"? (meals and hotel do not count)",
  "triage.settlement.none": "Nothing",
  "triage.settlement.voucher": "A travel voucher or points",
  "triage.settlement.cash": "Cash compensation",
  "triage.partySize": "How many passengers on the same booking, children included?",
  "triage.evidence": "What do you have?",
  "triage.hasBoardingPass": "Boarding pass or booking confirmation",
  "triage.hasWrittenReason": "The airline's reason in writing",
  "triage.hasArrivalProof": "Proof of the actual arrival time",
  "triage.yes": "Yes",
  "triage.no": "No",

  // Result shown after submission
  "result.strong": "Strong case",
  "result.medium": "Good case, some verification needed",
  "result.weak": "Difficult case",
  "result.ineligible": "Not eligible under the APPR",
  "result.party": "{n} passengers × {amount} = {total} CAD",
  "result.recommendManaged": "We recommend letting us handle it: this is the kind of file airlines pay.",
  "result.recommendKit": "We recommend the self-serve kit: the odds are lower, so keep 100% and let us prepare the file if the airline refuses.",
  "result.recommendNone": "We will not take a mandate on this claim, and we do not want you to pay for one. Here is why:",
  "gate.free_ticket": "Free and staff fares are excluded from the APPR.",
  "gate.notice_14_days": "When the airline gives 14 days or more notice, no compensation is owed.",
  "gate.volunteered": "Volunteering for an offer waives denied-boarding compensation.",
  "gate.not_presented": "Compensation requires having been checked in and at the gate on time.",
  "gate.already_paid": "The airline has already paid compensation for this disruption.",
  "gate.under_3h": "Arrival delays under 3 hours are not compensable (except denied boarding).",
  "amount.refund_rule": "You took a refund, so the flat amount applies regardless of delay.",
  "amount.party": "Every passenger on the booking is entitled to the amount.",
  "odds.reason_inadmissible": "The stated reason is normally not compensable; we would have to contest it.",
  "odds.reason_unknown": "The cause must be obtained from the airline.",
  "odds.reason_admissible": "The stated reason is within the airline's control.",
  "odds.airline_silent": "The airline failed its duty to give a reason, which helps you.",
  "odds.written_reason": "A written reason is strong evidence.",
  "odds.no_boarding_pass": "Find the boarding pass or booking confirmation; it is required.",
  "odds.no_arrival_proof": "Proof of arrival time strengthens the file; we can obtain flight data.",
  "odds.voucher_accepted": "An accepted voucher may be argued as settlement; we will check its wording.",
  "odds.denied_but_admissible": "A refusal on an admissible reason is contestable and often reversed.",
  "odds.denied_contested": "The airline's refusal cites an exemption we would need to disprove.",
  "odds.waiting_airline": "The airline has 30 days to answer; we track the deadline.",
  "odds.carrier_unknown": "We could not identify the airline from the flight number.",
  "odds.provider_mismatch": "Flight data does not match the reported delay.",
  "odds.provider_match": "Flight data confirms the reported delay.",

  // Common
  "common.loading": "Loading...",
  "common.cad": "CAD",
} as const;

export type TranslationKey = keyof typeof en;
