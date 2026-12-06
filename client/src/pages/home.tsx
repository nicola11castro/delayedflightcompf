import { Navigation } from "@/components/navigation";
import { Hero } from "@/components/hero";
import { TrustIndicators } from "@/components/trust-indicators";
import { ClaimForm } from "@/components/claim-form";
import { CommissionCalculator } from "@/components/commission-calculator";
import { ClaimStatus } from "@/components/claim-status";
import { FaqSection } from "@/components/faq-section";
import { Footer } from "@/components/footer";
import { useLang } from "@/i18n";
import { useSeo, organizationJsonLd } from "@/components/seo";

export default function Home() {
  const { t, lang } = useLang();
  useSeo({
    title: t("seo.home.title"),
    description: t("seo.home.desc"),
    path: "/",
    jsonLd: [
      organizationJsonLd(lang),
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: (["1", "2", "3", "4", "5", "6"] as const).map((n) => ({
          "@type": "Question",
          name: t(`faq.q${n}` as const),
          acceptedAnswer: { "@type": "Answer", text: t(`faq.a${n}` as const) },
        })),
      },
    ],
  });
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navigation />
      <Hero />
      <TrustIndicators />

      <section id="claims" className="section scroll-mt-20">
        <ClaimForm />
      </section>

      <section id="calculator" className="section scroll-mt-20 bg-muted/50 border-y border-border/70">
        <CommissionCalculator />
      </section>

      <section id="track" className="section scroll-mt-20">
        <div className="container-page">
          <div className="max-w-2xl mx-auto text-center mb-10">
            <p className="eyebrow mb-3">{t("status.eyebrow")}</p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold mb-3">{t("status.sectionTitle")}</h2>
            <p className="lead">{t("status.sectionLead")}</p>
          </div>
          <ClaimStatus />
        </div>
      </section>

      <section id="faq" className="section scroll-mt-20 bg-muted/50 border-t border-border/70">
        <FaqSection />
      </section>

      <Footer />
    </div>
  );
}
