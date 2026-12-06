import { Link, useRoute } from "wouter";
import { Printer } from "lucide-react";
import { Navigation } from "@/components/navigation";
import { Footer } from "@/components/footer";
import { useSeo } from "@/components/seo";
import { useLang } from "@/i18n";
import { SUPPORT_EMAIL } from "@shared/brand";
import { LEGAL_DOC_TYPES, legalDocument, type LegalDocType } from "@shared/legal";

const ALIASES: Record<string, LegalDocType> = { privacy: "privacy", terms: "terms" };

function resolveType(): LegalDocType {
  const path = window.location.pathname.replace(/\/+$/, "");
  const alias = ALIASES[path.slice(1)];
  if (alias) return alias;
  const last = path.split("/").pop() ?? "";
  return (LEGAL_DOC_TYPES as string[]).includes(last) ? (last as LegalDocType) : "terms";
}

const pathFor = (type: LegalDocType) => (type === "privacy" ? "/privacy" : type === "terms" ? "/terms" : `/legal/${type}`);

export default function LegalPage() {
  const { t, lang } = useLang();
  const [, params] = useRoute("/legal/:type");
  const type = (params?.type && (LEGAL_DOC_TYPES as string[]).includes(params.type) ? (params.type as LegalDocType) : resolveType());
  const doc = legalDocument(type, lang);
  const fr = lang === "fr";

  useSeo({ title: doc.title, description: doc.summary, path: pathFor(type) });

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <div className="container-page section">
        <div className="grid lg:grid-cols-[1fr_260px] gap-10">
          <article className="max-w-3xl">
            <p className="eyebrow mb-3">{t("legal.eyebrow")}</p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold mb-3">{doc.title}</h1>
            <p className="lead mb-2">{doc.summary}</p>
            <p className="text-sm text-muted-foreground mb-8">
              {t("legal.version", { v: doc.version, d: new Date(`${doc.updated}T12:00:00Z`).toLocaleDateString(fr ? "fr-CA" : "en-CA", { year: "numeric", month: "long", day: "numeric" }) })}
              {!fr && <> · {t("legal.frGoverns")}</>}
            </p>

            <div className="space-y-8">
              {doc.sections.map((section) => (
                <section key={section.heading} id={section.heading.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}>
                  <h2 className="text-xl font-semibold mb-3">{section.heading}</h2>
                  {section.paragraphs?.map((p, i) => (
                    <p key={i} className="text-[15px] leading-relaxed text-foreground/90 mb-3">{p}</p>
                  ))}
                  {section.bullets && (
                    <ul className="list-disc pl-5 space-y-2 mb-3">
                      {section.bullets.map((b, i) => (
                        <li key={i} className="text-[15px] leading-relaxed text-foreground/90">{b}</li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}
            </div>

            <div className="mt-10 surface p-4 text-sm text-muted-foreground">
              {t("legal.contact", { email: SUPPORT_EMAIL })}
            </div>
          </article>

          <aside className="lg:sticky lg:top-24 self-start space-y-4 print:hidden">
            <div className="card-soft !p-4">
              <h2 className="text-sm font-semibold mb-2">{t("legal.others")}</h2>
              <ul className="space-y-1.5">
                {LEGAL_DOC_TYPES.map((other) => (
                  <li key={other}>
                    <Link href={pathFor(other)} className={`text-sm ${other === type ? "font-semibold text-foreground" : "text-muted-foreground hover:text-foreground"}`}>
                      {legalDocument(other, lang).title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <button type="button" onClick={() => window.print()} className="btn-outline w-full text-sm">
              <Printer className="h-4 w-4" /> {t("legal.print")}
            </button>
          </aside>
        </div>
      </div>
      <Footer />
    </div>
  );
}
