import fs from 'fs/promises';
import path from 'path';
import { format } from 'date-fns';
import { storage } from '../storage';
import type { ConsentRecord as StoredConsentRecord } from '@shared/schema';
import { LEGAL_DOC_TYPES, LEGAL_VERSION, legalDocument, legalMarkdown, type LegalDocType, type LegalLang } from '@shared/legal';

export interface ConsentRecord {
  consentType: string;
  userEmail: string;
  userName: string;
  claimId?: string;
  timestamp: string;
  ipAddress?: string;
  userAgent?: string;
  documentVersion: string;
  agreed: boolean;
}

export interface ConsentDocument {
  type: string;
  title: string;
  content: string;
  version: string;
  mandatory: boolean;
  category: 'registration' | 'claim' | 'marketing';
}

/**
 * Consent audit trail.
 *
 * Records are stored in the `consent_records` table (source of truth, survives
 * redeploys). A JSON copy named ConsentType_FirstName_LastName_Email_ClaimID_Timestamp.json
 * is also written to consent-records/ when the filesystem allows it; set
 * CONSENT_FILES=false to disable the copies on hosts with ephemeral disks.
 */
export class ConsentManager {
  private consentDocsPath = path.resolve(process.env.CONSENT_DOCS_DIR || 'consent-documents');
  private consentRecordsPath = path.resolve(process.env.CONSENT_RECORDS_DIR || 'consent-records');
  private filesEnabled = process.env.CONSENT_FILES !== 'false';

  private async ensureDirectories(): Promise<boolean> {
    try {
      await fs.mkdir(this.consentDocsPath, { recursive: true });
      await fs.mkdir(this.consentRecordsPath, { recursive: true });
      return true;
    } catch (error) {
      console.warn('Consent directories are not writable; JSON copies disabled.', error);
      this.filesEnabled = false;
      return false;
    }
  }

  private toConsentRecord(row: StoredConsentRecord): ConsentRecord {
    return {
      consentType: row.consentType,
      userEmail: row.userEmail,
      userName: row.userName,
      claimId: row.claimId ?? undefined,
      timestamp: row.recordedAt.toISOString(),
      ipAddress: row.ipAddress ?? undefined,
      userAgent: row.userAgent ?? undefined,
      documentVersion: row.documentVersion,
      agreed: row.agreed,
    };
  }

  // The documents come from shared/legal.ts (French governing, English courtesy); one markdown copy per language.
  async generateConsentDocuments() {
    const categories: Record<LegalDocType, ConsentDocument["category"]> = {
      terms: 'registration', privacy: 'registration', dataRetention: 'registration', poa: 'claim', emailMarketing: 'marketing',
    };
    const documents: (ConsentDocument & { lang: LegalLang })[] = [];
    for (const type of LEGAL_DOC_TYPES) {
      for (const lang of ["fr", "en"] as LegalLang[]) {
        const doc = legalDocument(type, lang);
        documents.push({
          type, lang,
          title: doc.title,
          content: legalMarkdown(type, lang).split("\n").slice(1).join("\n").trim(),
          version: LEGAL_VERSION,
          mandatory: type !== 'emailMarketing',
          category: categories[type],
        });
      }
    }

    if (await this.ensureDirectories()) {
      for (const doc of documents) {
        try {
          await this.saveConsentDocument(doc);
        } catch (error) {
          console.warn(`Could not write consent document ${doc.type}:`, error);
        }
      }
    }

    return documents;
  }

  // Save consent document as a file
  private async saveConsentDocument(document: ConsentDocument & { lang: LegalLang }) {
    const filename = `${document.type}_v${document.version}.${document.lang}.md`;
    const filepath = path.join(this.consentDocsPath, filename);
    
    const body = `# ${document.title}
Version: ${document.version}
Category: ${document.category}
Mandatory: ${document.mandatory}
Generated: __GENERATED__

---

${document.content}`;

    // Only rewrite when the legal text changed, so the files do not churn on every start.
    const stripGenerated = (text: string) => text.replace(/^Generated: .*$/m, 'Generated: __GENERATED__');
    try {
      const existing = await fs.readFile(filepath, 'utf-8');
      if (stripGenerated(existing) === body) return;
    } catch {
      // file does not exist yet
    }

    await fs.writeFile(filepath, body.replace('__GENERATED__', new Date().toISOString()), 'utf-8');
  }

  // Record user consent with detailed tracking
  async recordConsent(record: ConsentRecord): Promise<string> {
    const timestamp = format(new Date(), 'yyyy-MM-dd_HH-mm-ss');
    const sanitizedEmail = record.userEmail.replace(/[^a-zA-Z0-9@.-]/g, '_');
    const sanitizedName = record.userName.replace(/[^a-zA-Z0-9\s]/g, '_').replace(/\s+/g, '_');
    
    // Generate unique filename: ConsentType_FirstName_LastName_Email_ClaimID_Timestamp.json
    const filename = [
      record.consentType,
      sanitizedName,
      sanitizedEmail,
      record.claimId || 'NO_CLAIM',
      timestamp
    ].join('_') + '.json';

    const stored = await storage.createConsentRecord({
      consentType: record.consentType,
      userEmail: record.userEmail.toLowerCase(),
      userName: record.userName,
      claimId: record.claimId ?? null,
      documentVersion: record.documentVersion,
      agreed: record.agreed,
      ipAddress: record.ipAddress ?? null,
      userAgent: record.userAgent ?? null,
      filename,
    });

    if (this.filesEnabled) {
      const fullRecord = {
        ...record,
        id: stored.id,
        filename,
        recordedAt: stored.recordedAt.toISOString(),
        documentPath: path.join('consent-documents', `${record.consentType}_v${record.documentVersion}.md`)
      };
      try {
        await fs.mkdir(this.consentRecordsPath, { recursive: true });
        await fs.writeFile(path.join(this.consentRecordsPath, filename), JSON.stringify(fullRecord, null, 2), 'utf-8');
      } catch (error) {
        console.warn('Consent record saved to database but JSON copy failed:', error);
      }
    }

    return filename;
  }

  // Generate audit trail for a user
  async generateUserAuditTrail(userEmail: string): Promise<ConsentRecord[]> {
    try {
      const rows = await storage.getConsentRecordsByEmail(userEmail);
      return rows.map(row => this.toConsentRecord(row));
    } catch (error) {
      console.error('Error generating audit trail:', error);
      return [];
    }
  }

  // Export all consent records for compliance
  async exportConsentRecords(startDate?: Date, endDate?: Date): Promise<ConsentRecord[]> {
    try {
      const rows = await storage.getConsentRecords(startDate, endDate);
      return rows.map(row => this.toConsentRecord(row));
    } catch (error) {
      console.error('Error exporting consent records:', error);
      return [];
    }
  }

  // Validate consent status for a user
  async validateUserConsent(userEmail: string, requiredConsents: string[]): Promise<{
    valid: boolean;
    missing: string[];
    records: ConsentRecord[];
  }> {
    const userRecords = await this.generateUserAuditTrail(userEmail);
    const validConsents = userRecords
      .filter(record => record.agreed)
      .map(record => record.consentType);
    
    const missing = requiredConsents.filter(consent => !validConsents.includes(consent));
    
    return {
      valid: missing.length === 0,
      missing,
      records: userRecords
    };
  }
}

export const consentManager = new ConsentManager();