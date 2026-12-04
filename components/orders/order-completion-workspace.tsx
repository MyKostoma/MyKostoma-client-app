"use client";

import {
  CheckCircle2,
  ChevronRight,
  FileText,
  Flag,
  Plus,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { OrderCompletionWorkspaceProps } from "./types";

export type { OrderCompletionWorkspaceProps } from "./types";

export function OrderCompletionWorkspace({
  order,
  onConfirmAndRelease,
  onRaiseConcern,
  onLeaveReview,
  onViewReceipt,
  onReorderService,
  onDisputeResolution,
  onViewHistory,
}: OrderCompletionWorkspaceProps) {
  const initials = order.providerName
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const isCompleted = order.status === "completed";
  const isCancelled = order.status === "cancelled";

  const releaseAmount =
    order.escrowSummary.remainingInEscrow &&
    order.escrowSummary.remainingInEscrow !== "₦0.00"
      ? order.escrowSummary.remainingInEscrow
      : order.totalAmount;

  return (
    <div className="space-y-6">
      {!isCompleted && !isCancelled ? (
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-7 shadow-2xs space-y-5">
          <div className="flex items-center justify-between gap-3 border-b border-border/70 pb-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="size-10 rounded-full bg-secondary text-foreground flex items-center justify-center shrink-0">
                <Flag className="size-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-bold text-foreground tracking-tight">
                  Confirm Completion
                </h2>
                <p className="text-xs text-muted-foreground">
                  Review final delivery and authorize milestone release for Order #{order.code}.
                </p>
              </div>
            </div>

            <div className="size-9 rounded-full border border-border bg-secondary/60 flex items-center justify-center font-bold text-xs text-foreground shrink-0">
              {initials}
            </div>
          </div>

          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed max-w-3xl">
            By confirming completion, you authorize the release of the remaining
            escrow funds ({releaseAmount}) to{" "}
            <span className="font-semibold text-foreground">
              {order.providerName}
            </span>
            . Please ensure you have inspected the final work and everything
            meets your project specifications.
          </p>

          <div className="rounded-xl border border-border/80 bg-secondary/35 p-4 max-w-2xl space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-foreground">
              <Plus className="size-3.5 shrink-0" />
              <span>Escrow Release Policy</span>
            </div>
            <p className="text-[11px] text-muted-foreground leading-relaxed pl-5">
              Once funds are released, they are non-refundable through the
              platform. If there are unresolved issues, consider opening a
              dispute instead.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={onConfirmAndRelease}
              className="h-10 px-5 rounded-lg text-xs font-semibold shadow-xs"
            >
              Confirm &amp; Release {releaseAmount}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRaiseConcern}
              className="h-10 px-5 rounded-lg text-xs font-semibold"
            >
              Raise a Concern
            </Button>
          </div>
        </div>
      ) : isCompleted ? (
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-2xs space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="size-11 rounded-full bg-success-bg text-success flex items-center justify-center shrink-0">
                <CheckCircle2 className="size-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-bold text-foreground tracking-tight">
                  Order Completed &amp; Escrow Released
                </h2>
                <p className="text-xs text-muted-foreground">
                  {order.title} • Completed {order.completedAt || "Recently"}
                </p>
              </div>
            </div>

            <span className="px-2.5 py-1 rounded-full bg-success-bg text-success text-[10px] font-bold uppercase tracking-wider">
              REF: {order.code}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-xl bg-secondary/35 border border-border/70 p-4 text-xs">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Service Provider
              </p>
              <p className="font-bold text-foreground mt-1">
                {order.providerName}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Total Released
              </p>
              <p className="font-bold text-foreground mt-1">
                {order.escrowSummary.fundsReleased !== "₦0.00"
                  ? order.escrowSummary.fundsReleased
                  : order.totalAmount}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Remaining in Escrow
              </p>
              <p className="font-bold text-success mt-1">
                {order.escrowSummary.remainingInEscrow}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={onLeaveReview}
              leadingIcon={<Star className="size-3.5" />}
              className="h-9 px-4 rounded-lg text-xs font-semibold shadow-xs"
            >
              Leave a Review
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onViewReceipt}
              className="h-9 px-4 rounded-lg text-xs font-semibold"
            >
              View Receipt
            </Button>

            {onReorderService && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onReorderService}
                leadingIcon={<RotateCcw className="size-3.5" />}
                className="h-9 px-4 rounded-lg text-xs font-semibold"
              >
                Re-order Service
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-2xs space-y-5">
          <div className="flex items-center justify-between gap-3 border-b border-border/70 pb-4">
            <div className="flex items-center gap-3.5">
              <div className="size-10 rounded-full bg-error-bg text-error flex items-center justify-center shrink-0">
                <XCircle className="size-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-foreground tracking-tight">
                  Order Cancelled
                </h2>
                <p className="text-xs text-muted-foreground">
                  {order.title} • {order.code}
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-secondary text-muted-foreground text-[10px] font-bold uppercase tracking-wider">
              CANCELLED
            </span>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Refund Status</span>
              <span className="font-semibold text-foreground">
                {order.refundStatusLabel || "Refunded to Wallet"}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Reason</span>
              <span className="font-semibold text-foreground">
                {order.cancelledReason || "Order cancelled by client"}
              </span>
            </div>
          </div>

          {onReorderService && (
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={onReorderService}
              leadingIcon={<RotateCcw className="size-3.5" />}
              className="h-9 px-4 rounded-lg text-xs font-semibold"
            >
              Re-order Service
            </Button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="rounded-2xl border border-border bg-card p-5 shadow-2xs space-y-3">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Escrow Details
          </span>

          <div className="flex items-center gap-3">
            <div className="size-9 rounded-xl bg-secondary text-muted-foreground flex items-center justify-center shrink-0">
              <FileText className="size-4" />
            </div>
            <div>
              <p className="text-[11px] text-muted-foreground">
                Released to Artisan
              </p>
              <p className="text-sm font-extrabold text-foreground">
                {order.escrowSummary.fundsReleased}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-2xs space-y-3">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Support
          </span>

          <div className="space-y-2 text-xs">
            <button
              type="button"
              onClick={onDisputeResolution}
              className="w-full flex items-center justify-between font-medium text-foreground hover:text-primary transition-colors cursor-pointer"
            >
              <span>Dispute Resolution</span>
              <SlidersHorizontal className="size-3.5 text-muted-foreground" />
            </button>

            <button
              type="button"
              onClick={onViewHistory}
              className="w-full flex items-center justify-between font-medium text-foreground hover:text-primary transition-colors cursor-pointer"
            >
              <span>View History</span>
              <ChevronRight className="size-3.5 text-muted-foreground" />
            </button>
          </div>
        </div>

        <div className="relative rounded-2xl bg-foreground text-background p-5 shadow-2xs space-y-2 overflow-hidden">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-background/70">
            Guarantee
          </span>
          <p className="text-xs font-medium text-background/90 leading-relaxed pr-6">
            This transaction is fully protected by the MyKostoma platform.
          </p>
          <ShieldCheck className="size-5 text-background/60 absolute bottom-4 right-4" />
        </div>
      </div>
    </div>
  );
}
