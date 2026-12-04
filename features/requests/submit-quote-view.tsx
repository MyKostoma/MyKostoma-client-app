"use client";

import { Button } from "@/components/ui/button";
import { ProSubmitQuoteForm } from "@/components/requests/professional/pro-submit-quote-form";
import { ProQuoteSubmittedConfirmation } from "@/components/requests/professional/pro-quote-submitted-confirmation";
import { DashboardTopBarSlot } from "@/providers/dashboard-top-bar-context";
import { ProfessionalRequestsTopBar } from "@/components/layouts/top-bars/requests/professional-requests-top-bar";
import { useProfessionalSubmitQuoteService } from "./services/requestsApi";
import type { SubmitQuoteViewProps } from "./types";

export type { SubmitQuoteViewProps } from "./types";

export function SubmitQuoteView({
  requestId = "RQ-2026-882",
}: SubmitQuoteViewProps) {
  const {
    request,
    isEditing,
    values,
    setValues,
    submittedQuote,
    totalMilestoneAllocationFormatted,
    handleAddMilestone,
    handleRemoveMilestone,
    handleUpdateMilestone,
    handleSubmit,
    handleBackToDetail,
    handleGoToMyQuotes,
    handleDone,
  } = useProfessionalSubmitQuoteService(requestId);

  const isRestricted =
    request.availabilityState === "unavailable" ||
    request.availabilityState === "permission-error";

  return (
    <>
      <DashboardTopBarSlot>
        <ProfessionalRequestsTopBar
          breadcrumbs={[
            { label: "Requests", href: "/requests" },
            {
              label: request.title,
              href: `/requests/${encodeURIComponent(request.id)}`,
            },
            { label: isEditing ? "Edit Quote" : "Submit Quote" },
          ]}
          showVerifiedProBadge={false}
        />
      </DashboardTopBarSlot>

      {submittedQuote ? (
        <ProQuoteSubmittedConfirmation
          submittedQuote={submittedQuote}
          onGoToMyQuotes={handleGoToMyQuotes}
          onDone={handleDone}
        />
      ) : isRestricted ? (
        <div className="max-w-xl mx-auto rounded-2xl border border-border bg-card p-8 text-center space-y-4">
          <h1 className="text-lg font-extrabold text-foreground">
            Quoting Unavailable for This Request
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            {request.availabilityState === "permission-error"
              ? "Your current verification level or service category restricts quoting on this request."
              : "This client request is closed or no longer accepting new quotes."}
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={handleBackToDetail}
            className="rounded-xl text-xs font-semibold"
          >
            Back to Request Details
          </Button>
        </div>
      ) : (
        <ProSubmitQuoteForm
          request={request}
          isEditing={isEditing}
          values={values}
          totalMilestoneAllocationFormatted={totalMilestoneAllocationFormatted}
          onChange={setValues}
          onAddMilestone={handleAddMilestone}
          onRemoveMilestone={handleRemoveMilestone}
          onUpdateMilestone={handleUpdateMilestone}
          onSubmit={handleSubmit}
          onCancel={handleBackToDetail}
        />
      )}
    </>
  );
}

export default SubmitQuoteView;
