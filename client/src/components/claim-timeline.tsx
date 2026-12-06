import { CheckCircle2, Circle, CircleDot, UserRound } from "lucide-react";
import { useLang } from "@/i18n";
import type { TranslationKey } from "@/i18n/en";
import type { Timeline, TimelineStep } from "@shared/timeline";

/** What the tracker and the account page need to tell the passenger where things stand. */
export interface TimelineViewModel {
  timeline: Timeline;
  handledBy?: string | null;
  flightDate?: string;
}

function stepLabel(t: (k: TranslationKey, p?: Record<string, string | number>) => string, step: TimelineStep): string {
  const base = `tl.step.${step.key}` as TranslationKey;
  if (step.variant) {
    const key = `tl.step.${step.key}.${step.variant}` as TranslationKey;
    const value = t(key);
    if (value !== key) return value;
  }
  return t(base);
}

export function ClaimTimeline({ view, compact = false }: { view: TimelineViewModel; compact?: boolean }) {
  const { t, lang } = useLang();
  const { steps, next, needs, deadline } = view.timeline;
  const fmt = (iso?: string | null) =>
    iso ? new Date(iso).toLocaleDateString(lang === "fr" ? "fr-CA" : "en-CA", { year: "numeric", month: "short", day: "numeric" }) : "";
  const nextText = t(`tl.next.${next}` as TranslationKey, { date: fmt(deadline) });

  return (
    <div className={compact ? "space-y-4" : "space-y-6"}>
      <ol className="relative space-y-0" aria-label={t("tl.title")}>
        {steps.map((step, i) => {
          const Icon = step.state === "done" ? CheckCircle2 : step.state === "current" ? CircleDot : Circle;
          const tone = step.state === "done" ? "text-secondary" : step.state === "current" ? "text-primary" : "text-muted-foreground/50";
          const last = i === steps.length - 1;
          return (
            <li key={step.key} className="relative flex gap-3 pb-4 last:pb-0">
              {!last && <span aria-hidden className={`absolute left-[9px] top-5 h-full w-px ${step.state === "done" ? "bg-secondary/50" : "bg-border"}`} />}
              <Icon className={`relative z-10 mt-0.5 h-5 w-5 flex-shrink-0 bg-card rounded-full ${tone}`} aria-hidden />
              <div className="min-w-0">
                <div className={`text-sm ${step.state === "current" ? "font-semibold text-foreground" : step.state === "done" ? "text-foreground" : "text-muted-foreground"}`}>
                  {stepLabel(t, step)}
                  {step.state === "current" && <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">{t("tl.now")}</span>}
                </div>
                {step.at && <div className="text-xs text-muted-foreground">{fmt(step.at)}</div>}
              </div>
            </li>
          );
        })}
      </ol>

      <div className="surface p-4 space-y-3">
        <div>
          <h4 className="text-sm font-semibold mb-1">{t("tl.nextTitle")}</h4>
          <p className="text-sm text-muted-foreground">{nextText}</p>
        </div>
        {needs.length > 0 && (
          <div>
            <h4 className="text-sm font-semibold mb-1">{t("tl.needTitle")}</h4>
            <ul className="list-disc pl-5 space-y-1">
              {needs.map((need) => (
                <li key={need} className="text-sm text-muted-foreground">{t(`tl.need.${need}` as TranslationKey)}</li>
              ))}
            </ul>
          </div>
        )}
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <UserRound className="h-4 w-4" aria-hidden />
          {view.handledBy ? t("tl.handledBy", { name: view.handledBy }) : t("tl.handledByNone")}
        </p>
      </div>
    </div>
  );
}
