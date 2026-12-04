"use client";

import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProQuotationHistoryTimeline } from "@/components/quotations/professional/pro-quotation-history-timeline";
import { DashboardTopBarSlot } from "@/providers/dashboard-top-bar-context";
import { ProfessionalQuotationSubpageTopBar } from "@/components/layouts/top-bars/quotations/professional-quotations-top-bar";
import { useProfessionalQuotationHistoryService } from "./services/quotationsApi";
import type { QuotationHistoryViewProps } from "./types";

export type { QuotationHistoryViewProps } from "./types";

export function QuotationHistoryView({
  quotationId = "QT-1024",
}: QuotationHistoryViewProps) {
  const {
    quotation,
    selectedSnapshot,
    setSelectedSnapshot,
    handleBackToDetail,
    handleViewVersion,
    handleExportAuditLog,
  } = useProfessionalQuotationHistoryService(quotationId);

  return (
    <>
      <DashboardTopBarSlot>
        <ProfessionalQuotationSubpageTopBar
          backLabel="Back to Quote Detail"
          onBack={handleBackToDetail}
        />
      </DashboardTopBarSlot>

      <ProQuotationHistoryTimeline
        quotation={quotation}
        onViewVersion={handleViewVersion}
        onExportAuditLog={handleExportAuditLog}
      />

      {selectedSnapshot && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
          onClick={() => setSelectedSnapshot(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-border/70">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-primary">
                  HISTORICAL SNAPSHOT • {selectedSnapshot.badgeLabel}
                </p>
                <h2 className="text-base sm:text-lg font-extrabold text-foreground mt-0.5">
                  {selectedSnapshot.versionTitle}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {selectedSnapshot.timestampLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSnapshot(null)}
                aria-label="Close snapshot preview"
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="rounded-xl border border-border/70 bg-secondary/35 p-4 space-y-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                CHANGE SUMMARY
              </p>
              <p className="text-xs sm:text-sm font-medium text-foreground">
                {selectedSnapshot.changeSummaryTitle}
              </p>
              <p className="text-sm font-extrabold text-primary">
                {selectedSnapshot.totalLabel}
              </p>
            </div>

            <div className="space-y-1.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                PROFESSIONAL NOTE AT REVISION
              </p>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed rounded-xl border border-border/60 bg-card p-3.5">
                &ldquo;{selectedSnapshot.professionalNote}&rdquo;
              </p>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSelectedSnapshot(null)}
                className="h-9 px-4 rounded-lg text-xs font-semibold"
              >
                Close Snapshot
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default QuotationHistoryView;
