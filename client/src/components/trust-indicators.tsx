import { Search, FileCheck2, HandCoins, MapPin, ShieldCheck, Languages } from "lucide-react";
import { useLang } from "@/i18n";

/** "How it works" in three honest steps, then the three reasons people can trust us. No invented numbers. */
export function TrustIndicators() {
  const { t } = useLang();

  const steps = [
    { icon: Search, title: t("how.s1t"), text: t("how.s1d") },
    { icon: FileCheck2, title: t("how.s2t"), text: t("how.s2d") },
    { icon: HandCoins, title: t("how.s3t"), text: t("how.s3d") },
  ];

  const facts = [
    { icon: ShieldCheck, value: t("trust.maxAmount"), label: t("trust.maxLabel") },
    { icon: HandCoins, value: t("trust.upfront"), label: t("trust.upfrontLabel") },
    { icon: MapPin, value: t("trust.local"), label: t("trust.localLabel"), extraIcon: Languages },
  ];

  return (
    <>
      <section className="section bg-muted/50 border-y border-border/70" aria-labelledby="how-title">
        <div className="container-page">
          <div className="max-w-2xl mb-10">
            <p className="eyebrow mb-3">{t("how.eyebrow")}</p>
            <h2 id="how-title" className="font-display text-3xl sm:text-4xl font-semibold mb-3">{t("how.title")}</h2>
            <p className="lead">{t("how.lead")}</p>
          </div>
          <ol className="grid md:grid-cols-3 gap-5">
            {steps.map((step, i) => (
              <li key={step.title} className="card-soft relative">
                <span className="absolute right-5 top-4 font-display text-4xl text-muted-foreground/30 select-none">{i + 1}</span>
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary mb-4">
                  <step.icon className="h-5 w-5" />
                </span>
                <h3 className="text-lg font-semibold mb-1.5">{step.title}</h3>
                <p className="text-sm text-muted-foreground">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="py-10 border-b border-border/70" aria-label={t("trust.aria")}>
        <div className="container-page">
          <div className="grid sm:grid-cols-3 gap-6 sm:gap-10">
            {facts.map((fact) => (
              <div key={fact.label} className="flex items-start gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-secondary/10 text-secondary flex-shrink-0">
                  <fact.icon className="h-5 w-5" />
                </span>
                <div>
                  <div className="font-display text-2xl font-semibold leading-tight">{fact.value}</div>
                  <div className="text-sm text-muted-foreground">{fact.label}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
