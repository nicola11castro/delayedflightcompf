import { useState } from "react";
import { Link } from "wouter";
import { Plane, Moon, Sun, Menu, X, LogOut, FolderOpen, Shield } from "lucide-react";
import { useThemeContext } from "@/components/theme-provider";
import { useAuth } from "@/hooks/useAuth";
import { useLang } from "@/i18n";
import { BRAND_NAME } from "@shared/brand";

export function Navigation() {
  const [open, setOpen] = useState(false);
  const { theme, toggleTheme } = useThemeContext();
  const { isAuthenticated, isAdmin, user } = useAuth();
  const { t, lang, setLang } = useLang();

  const navItems = [
    { href: "#claims", label: t("nav.submit") },
    { href: "#track", label: t("nav.track") },
    { href: "#calculator", label: t("nav.calculator") },
    { href: "/pricing", label: t("nav.pricing") },
    { href: "#faq", label: t("nav.faq") },
  ];

  const go = (href: string) => {
    setOpen(false);
    if (href.startsWith("/")) {
      window.location.href = href;
      return;
    }
    const el = document.getElementById(href.slice(1));
    if (el) el.scrollIntoView({ behavior: "smooth" });
    else window.location.href = `/${href}`;
  };

  const linkCls = "px-2.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap text-muted-foreground hover:text-foreground hover:bg-muted transition";

  const utilities = (
    <>
      <button
        type="button"
        className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-border hover:bg-muted transition"
        onClick={() => setLang(lang === "en" ? "fr" : "en")}
        title={t("nav.languageTitle")}
        aria-label={t("nav.languageTitle")}
      >
        {t("nav.language")}
      </button>
      <button type="button" onClick={toggleTheme} className="p-2 rounded-lg hover:bg-muted transition" title={t("nav.theme")} aria-label={t("nav.theme")}>
        {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </button>
    </>
  );

  const account = (mobile: boolean) =>
    isAuthenticated ? (
      <>
        <Link href="/my-claims" className={`${linkCls} inline-flex items-center gap-1.5 ${mobile ? "w-full" : ""}`} onClick={() => setOpen(false)}>
          <FolderOpen className="h-4 w-4" />
          {t("nav.myClaims")}
        </Link>
        {isAdmin && (
          <Link href="/admin" className={`${linkCls} inline-flex items-center gap-1.5 ${mobile ? "w-full" : ""}`} onClick={() => setOpen(false)}>
            <Shield className="h-4 w-4" />
            {t("nav.admin")}
          </Link>
        )}
        <a href="/api/logout" className={`${linkCls} inline-flex items-center gap-1.5 ${mobile ? "w-full" : ""}`} title={user?.email ?? ""}>
          <LogOut className="h-4 w-4" />
          {t("nav.logout")}
        </a>
      </>
    ) : (
      <>
        <Link href="/login" className={`${linkCls} ${mobile ? "w-full inline-block" : ""}`} onClick={() => setOpen(false)}>
          {t("nav.login")}
        </Link>
        <Link href="/register" className={`btn-primary !py-2 whitespace-nowrap ${mobile ? "w-full" : ""}`} onClick={() => setOpen(false)}>
          {t("nav.register")}
        </Link>
      </>
    );

  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="container-page">
        <div className="flex h-16 items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2 no-underline">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-primary-foreground">
              <Plane className="h-4 w-4" />
            </span>
            <span className="font-display text-lg font-semibold tracking-tight">{BRAND_NAME}</span>
          </Link>

          <nav className="hidden xl:flex items-center gap-0.5 min-w-0" aria-label="Main">
            {navItems.map((item) => (
              <button key={item.href} type="button" onClick={() => go(item.href)} className={linkCls}>
                {item.label}
              </button>
            ))}
          </nav>

          <div className="hidden xl:flex items-center gap-2 shrink-0">
            {utilities}
            <span className="mx-1 h-6 w-px bg-border" aria-hidden />
            {account(false)}
          </div>

          <div className="xl:hidden flex items-center gap-1">
            {utilities}
            <button type="button" onClick={() => setOpen(!open)} className="p-2 rounded-lg hover:bg-muted" aria-label="Menu" aria-expanded={open}>
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {open && (
          <div className="xl:hidden pb-4 animate-fade-in">
            <div className="flex flex-col gap-1 rounded-2xl border border-border bg-card p-2">
              {navItems.map((item) => (
                <button key={item.href} type="button" onClick={() => go(item.href)} className={`${linkCls} text-left`}>
                  {item.label}
                </button>
              ))}
              <div className="my-1 h-px bg-border" />
              <div className="flex flex-col gap-1 p-1">{account(true)}</div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
