import { ArrowRight, CheckCircle2 } from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { useLang } from "@/i18n";
import { FlightCheck } from "./flight-check";

export function Hero() {
  const { isAuthenticated, user } = useAuth();
  const { t } = useLang();

  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(60% 50% at 15% 0%, hsl(var(--accent) / 0.12) 0%, transparent 70%), radial-gradient(50% 40% at 90% 10%, hsl(var(--primary) / 0.10) 0%, transparent 70%)",
        }}
      />
      <div className="container-page pt-14 pb-16 sm:pt-20 sm:pb-24">
        <div className="grid lg:grid-cols-[1.1fr_1fr] gap-12 lg:gap-16 items-center">
          <div className="max-w-xl">
            <p className="eyebrow mb-4">{t("hero.eyebrow")}</p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.4rem] font-semibold text-foreground mb-5">
              {t("hero.title")}
            </h1>
            <p className="lead mb-8">{t("hero.lead")}</p>

            <div className="flex flex-wrap gap-3 mb-7">
              <button type="button" className="btn-primary text-base !px-6 !py-3" onClick={() => scrollTo("flight-check")}>
                {t("hero.ctaCheck")} <ArrowRight className="h-4 w-4" />
              </button>
              <button type="button" className="btn-outline text-base !px-6 !py-3" onClick={() => scrollTo("claims")}>
                {t("hero.ctaStart")}
              </button>
            </div>

            <ul className="grid sm:grid-cols-3 gap-3 text-sm text-muted-foreground">
              {(["hero.reassure1", "hero.reassure2", "hero.reassure3"] as const).map((key) => (
                <li key={key} className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 mt-0.5 text-secondary flex-shrink-0" />
                  <span>{t(key)}</span>
                </li>
              ))}
            </ul>

            {isAuthenticated ? (
              <p className="mt-6 text-sm text-muted-foreground">
                {t("hero.welcome", { name: user?.firstName || user?.email || "" })}{" "}
                <Link href="/my-claims" className="font-medium text-primary underline">{t("nav.myClaims")}</Link>
              </p>
            ) : null}
          </div>

          <div id="flight-check" className="scroll-mt-24">
            <FlightCheck />
          </div>
        </div>
      </div>
    </section>
  );
}
