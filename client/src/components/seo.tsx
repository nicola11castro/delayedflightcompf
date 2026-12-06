import { useEffect } from "react";
import { useLang } from "@/i18n";
import { BRAND_NAME, DEFAULT_APP_URL } from "@shared/brand";

interface SeoOptions {
  title: string;
  description: string;
  /** path without query, e.g. "/pricing" */
  path: string;
  /** optional structured data, serialised as JSON-LD */
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
  noindex?: boolean;
}

function upsertMeta(selector: string, attrs: Record<string, string>) {
  let el = document.head.querySelector<HTMLElement>(selector);
  if (!el) {
    el = document.createElement(selector.startsWith("link") ? "link" : "meta");
    document.head.appendChild(el);
  }
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
}

/**
 * Per-page title, description, canonical, Open Graph and hreflang tags, kept
 * in sync with the current language. Small on purpose: no extra dependency.
 */
export function useSeo({ title, description, path, jsonLd, noindex }: SeoOptions) {
  const { lang } = useLang();
  useEffect(() => {
    const origin = typeof window !== "undefined" && window.location.origin.startsWith("http") ? window.location.origin : DEFAULT_APP_URL;
    const url = `${origin}${path}`;
    const fullTitle = title.includes(BRAND_NAME) ? title : `${title} · ${BRAND_NAME}`;
    document.title = fullTitle;
    document.documentElement.lang = lang === "fr" ? "fr-CA" : "en-CA";
    upsertMeta('meta[name="description"]', { name: "description", content: description });
    upsertMeta('meta[name="robots"]', { name: "robots", content: noindex ? "noindex, nofollow" : "index, follow" });
    upsertMeta('link[rel="canonical"]', { rel: "canonical", href: url });
    upsertMeta('link[rel="alternate"][hreflang="fr-CA"]', { rel: "alternate", hreflang: "fr-CA", href: `${url}?lang=fr` });
    upsertMeta('link[rel="alternate"][hreflang="en-CA"]', { rel: "alternate", hreflang: "en-CA", href: `${url}?lang=en` });
    upsertMeta('link[rel="alternate"][hreflang="x-default"]', { rel: "alternate", hreflang: "x-default", href: url });
    upsertMeta('meta[property="og:title"]', { property: "og:title", content: fullTitle });
    upsertMeta('meta[property="og:description"]', { property: "og:description", content: description });
    upsertMeta('meta[property="og:url"]', { property: "og:url", content: url });
    upsertMeta('meta[property="og:type"]', { property: "og:type", content: "website" });
    upsertMeta('meta[property="og:site_name"]', { property: "og:site_name", content: BRAND_NAME });
    upsertMeta('meta[property="og:locale"]', { property: "og:locale", content: lang === "fr" ? "fr_CA" : "en_CA" });
    upsertMeta('meta[property="og:locale:alternate"]', { property: "og:locale:alternate", content: lang === "fr" ? "en_CA" : "fr_CA" });
    upsertMeta('meta[name="twitter:card"]', { name: "twitter:card", content: "summary" });

    const scriptId = "seo-jsonld";
    document.getElementById(scriptId)?.remove();
    if (jsonLd) {
      const script = document.createElement("script");
      script.type = "application/ld+json";
      script.id = scriptId;
      script.text = JSON.stringify(jsonLd);
      document.head.appendChild(script);
    }
  }, [title, description, path, lang, noindex, JSON.stringify(jsonLd)]);
}

/** Organization markup shared by the public pages. */
export function organizationJsonLd(lang: "en" | "fr") {
  return {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    name: BRAND_NAME,
    url: DEFAULT_APP_URL,
    areaServed: { "@type": "Country", name: "Canada" },
    address: { "@type": "PostalAddress", addressLocality: "Montréal", addressRegion: "QC", addressCountry: "CA" },
    availableLanguage: ["fr-CA", "en-CA"],
    description:
      lang === "fr"
        ? "Aide québécoise et bilingue pour obtenir l'indemnisation prévue par le Règlement sur la protection des passagers aériens."
        : "Québec-based, bilingual help to obtain the compensation set by Canada's Air Passenger Protection Regulations.",
  };
}
