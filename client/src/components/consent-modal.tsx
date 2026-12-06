import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useLang } from "@/i18n";
import { legalDocument, type LegalDocType } from "@shared/legal";

export type ConsentDocumentType = LegalDocType;

interface ConsentModalProps {
  isOpen: boolean;
  onClose: () => void;
  documentType: ConsentDocumentType;
}

/** Shows a legal document in the current language, from the same source as the public pages. */
export function ConsentModal({ isOpen, onClose, documentType }: ConsentModalProps) {
  const { t, lang } = useLang();
  const doc = legalDocument(documentType, lang);
  const pagePath = documentType === "privacy" ? "/privacy" : documentType === "terms" ? "/terms" : `/legal/${documentType}`;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[85vh] card-soft">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">{doc.title}</DialogTitle>
          <DialogDescription>{doc.summary} · {t("legal.version", { v: doc.version, d: doc.updated })}</DialogDescription>
        </DialogHeader>
        <ScrollArea className="mt-2 h-[55vh] surface p-4">
          <div className="space-y-5 pr-3">
            {doc.sections.map((section) => (
              <section key={section.heading}>
                <h3 className="font-semibold mb-1.5">{section.heading}</h3>
                {section.paragraphs?.map((p, i) => <p key={i} className="text-sm leading-relaxed mb-2">{p}</p>)}
                {section.bullets && (
                  <ul className="list-disc pl-5 space-y-1">
                    {section.bullets.map((b, i) => <li key={i} className="text-sm leading-relaxed">{b}</li>)}
                  </ul>
                )}
              </section>
            ))}
          </div>
        </ScrollArea>
        <div className="flex flex-wrap items-center justify-between gap-2 mt-3">
          <a href={pagePath} target="_blank" rel="noreferrer" className="text-sm underline text-muted-foreground">{t("legal.openPage")}</a>
          <Button onClick={onClose} className="btn-primary">{t("consent.close")}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
