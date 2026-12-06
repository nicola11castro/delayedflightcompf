import { Plane, CheckCircle2, Mail } from "lucide-react";
import { Link } from "wouter";
import { useLang } from "@/i18n";
import { BRAND_NAME, SUPPORT_EMAIL } from "@shared/brand";

export function Footer() {
  const { t } = useLang();
  const go = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
    else window.location.href = `/#${id}`;
  };
  const linkCls = "text-sm text-muted-foreground hover:text-foreground transition";

  return (
    <footer className="border-t border-border bg-muted/40">
      <div className="container-page py-14">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-primary-foreground"><Plane className="h-4 w-4" /></span>
              <span className="font-display text-lg font-semibold">{BRAND_NAME}</span>
            </div>
            <p className="text-sm text-muted-foreground max-w-sm mb-5">{t("footer.tagline")}</p>
            <h4 className="text-sm font-semibold mb-2">{t("footer.promise")}</h4>
            <ul className="space-y-1.5">
              {(["footer.p1", "footer.p2", "footer.p3", "footer.p4"] as const).map((key) => (
                <li key={key} className="flex items-start gap-2 text-sm text-muted-foreground">
                  <CheckCircle2 className="h-4 w-4 mt-0.5 text-secondary flex-shrink-0" />
                  {t(key)}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold mb-3">{t("footer.services")}</h3>
            <ul className="space-y-2">
              <li><button type="button" onClick={() => go("claims")} className={linkCls}>{t("footer.submit")}</button></li>
              <li><button type="button" onClick={() => go("track")} className={linkCls}>{t("footer.track")}</button></li>
              <li><button type="button" onClick={() => go("calculator")} className={linkCls}>{t("footer.calculator")}</button></li>
              <li><Link href="/pricing" className={linkCls}>{t("nav.pricing")}</Link></li>
              <li><Link href="/appr-guide" className={linkCls}>{t("footer.guide")}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold mb-3">{t("footer.support")}</h3>
            <ul className="space-y-2">
              <li><button type="button" onClick={() => go("faq")} className={linkCls}>{t("footer.faq")}</button></li>
              <li>
                <a href={`mailto:${SUPPORT_EMAIL}`} className={`${linkCls} inline-flex items-center gap-1.5`}>
                  <Mail className="h-3.5 w-3.5" />{SUPPORT_EMAIL}
                </a>
              </li>
              <li><Link href="/privacy" className={linkCls}>{t("footer.privacy")}</Link></li>
              <li><Link href="/terms" className={linkCls}>{t("footer.terms")}</Link></li>
              <li><Link href="/legal/dataRetention" className={linkCls}>{t("footer.retention")}</Link></li>
              <li><Link href="/legal/poa" className={linkCls}>{t("footer.mandate")}</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-border/70 flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">{t("footer.rights", { year: new Date().getFullYear() })}</p>
          <p className="text-xs text-muted-foreground">{t("footer.disclaimer")}</p>
        </div>
      </div>
    </footer>
  );
}
