import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, Clock, CheckCircle, XCircle, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiRequest } from "@/lib/queryClient";
import { useLang, useDynamicT } from "@/i18n";
import { ClaimTimeline } from "@/components/claim-timeline";
import type { Timeline } from "@shared/timeline";

/** Mirror of server/public-claim.ts: what the public tracker receives. */
export interface PublicClaimView {
  claimId: string;
  passengerFirstName: string;
  flightNumber: string;
  flightDate: string;
  filingLimit?: string;
  daysToFilingLimit?: number;
  filingUrgent?: boolean;
  airlineContactedAt?: string | null;
  paidAt?: string | null;
  departureAirport: string;
  arrivalAirport: string;
  issueType: string;
  status: string;
  serviceLevel: string | null;
  poaSigned: boolean;
  compensationAmount: string | null;
  commissionAmount: string | null;
  kitCredit: string | null;
  createdAt: string | null;
  handledBy: string | null;
  timeline: Timeline;
}

export function getStatusIcon(status: string) {
  switch (status) {
    case "submitted": return <Clock className="h-5 w-5 text-blue-500" />;
    case "under-review": return <AlertCircle className="h-5 w-5 text-yellow-500" />;
    case "approved": return <CheckCircle className="h-5 w-5 text-green-500" />;
    case "rejected": return <XCircle className="h-5 w-5 text-red-500" />;
    case "paid": return <CheckCircle className="h-5 w-5 text-green-600" />;
    default: return <Clock className="h-5 w-5 text-gray-500" />;
  }
}

export function ClaimStatus() {
  const { t, lang } = useLang();
  const dt = useDynamicT();
  const [claimId, setClaimId] = useState("");
  const [searchClaimId, setSearchClaimId] = useState("");

  const { data: claim, isLoading, error } = useQuery<PublicClaimView | null>({
    queryKey: ["/api/claims/status", searchClaimId],
    queryFn: async () => {
      if (!searchClaimId) return null;
      const response = await apiRequest("GET", `/api/claims/status/${encodeURIComponent(searchClaimId)}`);
      return response.json();
    },
    enabled: !!searchClaimId,
    retry: false,
  });

  const handleSearch = () => {
    if (claimId.trim()) setSearchClaimId(claimId.trim());
  };

  const compensation = claim?.compensationAmount ? Number(claim.compensationAmount) : 0;
  const commission = claim?.commissionAmount ? Number(claim.commissionAmount) : 0;
  const money = (n: number) => `$${n.toFixed(0)} CAD`;
  const fmt = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString(lang === "fr" ? "fr-CA" : "en-CA", { year: "numeric", month: "short", day: "numeric" }) : "");

  return (
    <section id="claim-status">
      <div className="max-w-2xl mx-auto">
        <div className="card-soft !p-6 sm:!p-8">
          <h3 className="font-semibold text-lg mb-1 flex items-center gap-2"><Search className="h-4 w-4 text-muted-foreground" />{t("status.heading")}</h3>
          <p className="text-sm text-muted-foreground mb-4">{t("status.help")}</p>

          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-2">
              <label htmlFor="track-claim-id" className="sr-only">{t("status.claimId")}</label>
              <Input
                id="track-claim-id"
                value={claimId}
                onChange={(e) => setClaimId(e.target.value)}
                placeholder={t("status.placeholder")}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                className="h-11 flex-1 font-mono"
                autoCapitalize="characters"
                autoComplete="off"
              />
              <Button onClick={handleSearch} disabled={!claimId.trim() || isLoading} className="btn-primary h-11">
                <Search className="h-4 w-4" />
                {isLoading ? t("status.searching") : t("status.search")}
              </Button>
            </div>

            {error && (
              <div className="surface p-3 border-destructive/40" role="alert">
                <p className="text-sm text-destructive">{t("status.notFound")}</p>
              </div>
            )}

            {claim && (
              <div className="space-y-5">
                <div className="surface p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                    <div>
                      <div className="font-mono text-sm">{claim.claimId}</div>
                      <div className="text-sm text-muted-foreground">
                        {claim.passengerFirstName} · {claim.flightNumber} · {claim.flightDate} · {claim.departureAirport} → {claim.arrivalAirport}
                      </div>
                      {claim.filingUrgent && !claim.airlineContactedAt && !claim.paidAt && (
                        <div className="text-sm font-medium text-amber-700 dark:text-amber-400" role="status">{t("status.limitSoon", { days: claim.daysToFilingLimit ?? 0, date: claim.filingLimit ?? "" })}</div>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-sm">
                      {getStatusIcon(claim.status)}
                      <span className="font-medium">{dt("status.label", claim.status)}</span>
                    </span>
                  </div>
                  <dl className="grid sm:grid-cols-3 gap-2 text-sm">
                    <div><dt className="text-muted-foreground">{t("status.submittedOn")}</dt><dd>{fmt(claim.createdAt)}</dd></div>
                    <div><dt className="text-muted-foreground">{t("status.compensation")}</dt><dd className="font-semibold">{compensation > 0 ? money(compensation) : "—"}</dd></div>
                    {compensation > 0 && (
                      <div>
                        {claim.serviceLevel === "kit" || commission === 0 ? (
                          <><dt className="text-muted-foreground">{t("status.yourShare")}</dt><dd className="font-semibold text-secondary">{t("status.kitKeep")}</dd></>
                        ) : (
                          <><dt className="text-muted-foreground">{t("status.youReceive")}</dt><dd className="font-semibold text-secondary">{money(compensation - commission)} <span className="font-normal text-muted-foreground">({t("status.afterFee", { fee: money(commission) })}{claim.kitCredit ? `; ${t("status.kitCredit", { credit: money(Number(claim.kitCredit)) })}` : ""})</span></dd></>
                        )}
                      </div>
                    )}
                  </dl>
                </div>

                <div>
                  <h4 className="font-semibold mb-3">{t("tl.title")}</h4>
                  <ClaimTimeline view={{ timeline: claim.timeline, handledBy: claim.handledBy }} />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
