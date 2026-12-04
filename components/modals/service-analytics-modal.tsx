"use client";

import { useEffect } from "react";
import { BarChart3, Eye, ShoppingCart, Star, TrendingUp, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ServiceAnalyticsModalProps } from "./types";

export type { ServiceAnalyticsModalProps } from "./types";

export function ServiceAnalyticsModal({
  isOpen,
  service,
  onClose,
}: ServiceAnalyticsModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !service) return null;

  const impressionsNum =
    Number(service.insights.impressions.replace(/[^0-9]/g, "")) || 1;
  const conversionRate = Math.min(
    100,
    (service.insights.orders / Math.max(impressionsNum, 1)) * 100
  ).toFixed(2);
  const estimatedRevenue = service.price * service.insights.orders;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="service-analytics-title"
    >
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-xl space-y-5 animate-in zoom-in-95 duration-150">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-border/70">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="size-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <BarChart3 className="size-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                30-DAY PERFORMANCE
              </p>
              <h2
                id="service-analytics-title"
                className="text-base font-extrabold text-foreground truncate"
              >
                {service.title}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close analytics modal"
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3.5">
          <div className="rounded-xl border border-border/70 bg-secondary/30 p-4 space-y-1">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              <Eye className="size-3.5 text-primary" />
              Impressions
            </span>
            <p className="text-xl font-extrabold text-foreground">
              {service.insights.impressions}
            </p>
          </div>

          <div className="rounded-xl border border-border/70 bg-secondary/30 p-4 space-y-1">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              <ShoppingCart className="size-3.5 text-primary" />
              Total Orders
            </span>
            <p className="text-xl font-extrabold text-foreground">
              {service.insights.orders}
            </p>
          </div>

          <div className="rounded-xl border border-border/70 bg-secondary/30 p-4 space-y-1">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              <TrendingUp className="size-3.5 text-success" />
              Conversion Rate
            </span>
            <p className="text-xl font-extrabold text-foreground">
              {conversionRate}%
            </p>
          </div>

          <div className="rounded-xl border border-border/70 bg-secondary/30 p-4 space-y-1">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              <Star className="size-3.5 text-warning fill-warning" />
              Avg. Rating
            </span>
            <p className="text-xl font-extrabold text-foreground">
              {service.insights.avgRating.toFixed(1)}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-primary/20 bg-accent/30 p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              ESTIMATED GROSS BOOKINGS
            </p>
            <p className="text-lg font-extrabold text-primary">
              ₦{estimatedRevenue.toLocaleString("en-NG")}
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-card border border-border text-[10px] font-bold uppercase text-foreground">
            {service.status}
          </span>
        </div>

        <div className="flex justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            className="h-9 px-5 rounded-xl text-xs font-semibold"
          >
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
