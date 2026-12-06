import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Navigation } from "@/components/navigation";
import { Footer } from "@/components/footer";
import { useLang } from "@/i18n";
import { useSeo } from "@/components/seo";
import { BookOpen, Handshake, Scale, CheckCircle } from "lucide-react";

interface Config {
  pricing?: { commissionPct: number; escalatedCommissionPct: number | null; kitPriceCents: number; kitRequiresPayment: boolean; kitPaymentLive?: boolean };
}

export default function Pricing() {
  const { t } = useLang();
  useSeo({ title: t("seo.pricing.title"), description: t("seo.pricing.desc"), path: "/pricing" });
  const { data } = useQuery<Config>({ queryKey: ["/api/config"] });
  const pricing = data?.pricing;
  const dollars = (cents: number) => `$${Number.isInteger(cents / 100) ? cents / 100 : (cents / 100).toFixed(2)} CAD`;
  const kitPrice = pricing ? (pricing.kitPriceCents > 0 ? dollars(pricing.kitPriceCents) : t("pricing.tba")) : "";
  const kitExtra = pricing && pricing.kitPriceCents > 0 ? `${t("pricing.kitCredit", { price: kitPrice })}${pricing.kitPaymentLive ? "" : ` ${t("pricing.kitOnUs")}`}` : undefined;
  const escalated = pricing?.escalatedCommissionPct ? t("pricing.escalatedFee", { pct: pricing.escalatedCommissionPct }) : t("pricing.tba");

  const tiers = [
    { icon: BookOpen, title: t("pricing.kitTitle"), who: t("pricing.kitWho"), includes: t("pricing.kitIncludes"), price: kitPrice, note: t("pricing.kitKeep"), extra: kitExtra, cta: { href: "/#claims", label: t("hero.submit") } },
    { icon: Handshake, title: t("pricing.managedTitle"), who: t("pricing.managedWho"), includes: t("pricing.managedIncludes"), price: t("pricing.managedFee", { pct: pricing?.commissionPct ?? 15 }), note: t("pricing.noWin"), cta: { href: "/#claims", label: t("hero.submit") } },
    { icon: Scale, title: t("pricing.escalatedTitle"), who: t("pricing.escalatedWho"), includes: t("pricing.escalatedIncludes"), price: escalated, note: t("pricing.noWin"), cta: { href: "/appr-guide", label: t("footer.guide") } },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <div className="container-page section space-y-10">
        <div className="max-w-2xl">
          <p className="eyebrow mb-3">{t("nav.pricing")}</p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold mb-4">{t("pricing.title")}</h1>
          <p className="lead">{t("pricing.lead")}</p>
        </div>
        <div className="grid md:grid-cols-3 gap-5">
          {tiers.map((tier, i) => (
            <div key={tier.title} className={`card-soft flex flex-col gap-4 ${i === 1 ? "border-primary/40 ring-1 ring-primary/20" : ""}`}>
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary"><tier.icon className="h-5 w-5" /></span>
              <div className="min-h-[4.5rem]">
                <h2 className="font-semibold text-xl">{tier.title}</h2>
                <p className="text-sm text-muted-foreground">{tier.who}</p>
              </div>
              <div className="font-display text-2xl leading-tight font-semibold break-words min-h-[4rem] flex items-end">{tier.price}</div>
              <p className="text-sm text-muted-foreground flex-1">{tier.includes}</p>
              <p className="text-sm flex items-start gap-2"><CheckCircle className="h-4 w-4 mt-0.5 text-secondary flex-shrink-0" />{tier.note}</p>
              {"extra" in tier && tier.extra && <p className="text-xs text-muted-foreground">{tier.extra}</p>}
              <Link href={tier.cta.href} className={`mt-auto ${i === 1 ? "btn-primary" : "btn-outline"} w-full`}>{tier.cta.label}</Link>
            </div>
          ))}
        </div>
        <p className="text-sm text-muted-foreground max-w-2xl">{t("pricing.compare")}</p>
      </div>
      <Footer />
    </div>
  );
}
