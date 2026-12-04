"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Image as ImageIcon,
  MessageSquare,
  SlidersHorizontal,
  Star,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { FallbackImage } from "@/components/ui/fallback-image";
import { cn } from "@/lib/utils";
import { RequestStatusBadge } from "./request-status-badge";
import { QuotesEmptyStateCard } from "./requests-state-cards";
import type { ConsumerRequestItem, RequestQuoteItem } from "./types";

export interface RequestWorkspaceDetailProps {
  request: ConsumerRequestItem;
  forceEmptyQuotes?: boolean;
  onViewAllQuotes?: () => void;
  onViewQuote?: (quote: RequestQuoteItem) => void;
  onEditRequest?: () => void;
  onPromoteRequest?: () => void;
  className?: string;
}

export function RequestWorkspaceDetail({
  request,
  forceEmptyQuotes = false,
  onViewAllQuotes,
  onViewQuote,
  onEditRequest,
  onPromoteRequest,
  className,
}: RequestWorkspaceDetailProps) {
  const effectiveQuotes = forceEmptyQuotes ? [] : request.quotes;
  const [showAllQuotes, setShowAllQuotes] = useState(false);
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);

  const photos = request.photos ?? [];
  const hasMoreThanTwoQuotes = effectiveQuotes.length > 2;
  const visibleQuotes = showAllQuotes
    ? effectiveQuotes
    : effectiveQuotes.slice(0, 2);

  useEffect(() => {
    if (previewIndex === null) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPreviewIndex(null);
      if (e.key === "ArrowRight" && photos.length > 1) {
        setPreviewIndex((prev) =>
          prev === null ? null : (prev + 1) % photos.length
        );
      }
      if (e.key === "ArrowLeft" && photos.length > 1) {
        setPreviewIndex((prev) =>
          prev === null ? null : (prev - 1 + photos.length) % photos.length
        );
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [previewIndex, photos.length]);

  const handleToggleAllQuotes = () => {
    setShowAllQuotes((prev) => !prev);
    onViewAllQuotes?.();
  };

  return (
    <div className={cn("w-full max-w-4xl mx-auto space-y-5", className)}>
      {/* 1. Request Overview Card */}
      <section className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-2xs space-y-6">
        {/* Title & Status */}
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-lg sm:text-xl font-bold text-foreground tracking-tight">
              {request.title}
            </h1>
            <RequestStatusBadge status={request.status} />
          </div>

          <p className="text-xs text-muted-foreground mt-1.5">
            Posted on {request.postedDateFull} • Request ID: {request.code}
          </p>
        </div>

        {/* 4-Column Metadata Row */}
        <div className="py-5 border-y border-border/70 grid grid-cols-2 sm:grid-cols-4 gap-5">
          <div>
            <span className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              CATEGORY
            </span>
            <div className="flex items-center gap-1.5 text-xs font-bold text-foreground mt-1.5">
              <SlidersHorizontal className="size-3.5 text-muted-foreground shrink-0" />
              <span>{request.category}</span>
            </div>
          </div>

          <div>
            <span className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              BUDGET
            </span>
            <p className="text-xs font-bold text-foreground mt-1.5">
              {request.budget}
            </p>
          </div>

          <div>
            <span className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              LOCATION
            </span>
            <div className="flex items-center gap-1.5 text-xs font-bold text-foreground mt-1.5">
              <CheckCircle2 className="size-3.5 text-foreground shrink-0" />
              <span>{request.location}</span>
            </div>
          </div>

          <div>
            <span className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              TIMELINE
            </span>
            <div className="flex items-center gap-1.5 text-xs font-bold text-foreground mt-1.5">
              <Clock className="size-3.5 text-muted-foreground shrink-0" />
              <span>{request.timeline}</span>
            </div>
          </div>
        </div>

        {/* Description */}
        <div className="space-y-2">
          <h2 className="text-xs font-bold text-foreground">Description</h2>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            {request.description}
          </p>
        </div>

        {/* Attached Photos */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold text-foreground">
              Attached Photos ({photos.length})
            </h2>
          </div>

          {photos.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-secondary/25 px-4 py-5 flex items-center gap-2.5 text-xs text-muted-foreground">
              <ImageIcon className="size-4 shrink-0" />
              <span>No photos attached to this request.</span>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3.5">
              {photos.map((photoSrc, idx) => (
                <button
                  key={`${photoSrc.slice(0, 32)}-${idx}`}
                  type="button"
                  onClick={() => setPreviewIndex(idx)}
                  aria-label={`View attached photo ${idx + 1}`}
                  className="group relative size-22 sm:size-26 rounded-xl overflow-hidden bg-secondary/70 border border-border hover:border-primary/60 transition-all shadow-2xs cursor-pointer"
                >
                  <FallbackImage
                    src={photoSrc}
                    alt={`${request.title} attachment ${idx + 1}`}
                    fallbackType="general"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 2. Quotes Received Section */}
      {effectiveQuotes.length === 0 ? (
        <QuotesEmptyStateCard
          onEditRequest={onEditRequest}
          onPromoteRequest={onPromoteRequest}
        />
      ) : (
        <section className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-2xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <h2 className="text-sm sm:text-base font-bold text-foreground tracking-tight">
                Quotes Received
              </h2>
              <span className="px-2.5 py-0.5 rounded-full border border-border text-[10px] font-semibold text-muted-foreground">
                {effectiveQuotes.length} Total
              </span>
            </div>

            {hasMoreThanTwoQuotes && (
              <Button
                type="button"
                variant="default"
                size="sm"
                onClick={handleToggleAllQuotes}
                trailingIcon={
                  showAllQuotes ? (
                    <ChevronUp className="size-3.5" />
                  ) : (
                    <ChevronDown className="size-3.5" />
                  )
                }
                className="h-8 px-3.5 rounded-lg text-[11px] font-semibold shadow-2xs"
              >
                {showAllQuotes
                  ? "Show Fewer Quotes"
                  : `View All Quotes (${effectiveQuotes.length})`}
              </Button>
            )}
          </div>

          <div className="space-y-3">
            {visibleQuotes.map((quote) => (
              <article
                key={quote.id}
                className="rounded-xl border border-border bg-card p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-border/90 transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <FallbackImage
                    src={quote.avatarUrl}
                    alt={quote.providerName}
                    fallbackType="user"
                    variant="avatar"
                    className="size-10 rounded-full object-cover bg-secondary shrink-0 select-none"
                  />

                  <div className="min-w-0">
                    <h3 className="text-xs sm:text-sm font-bold text-foreground leading-tight truncate">
                      {quote.providerName}
                    </h3>
                    {quote.rating !== undefined && (
                      <p className="inline-flex items-center gap-1 text-[11px] text-muted-foreground mt-0.5">
                        <Star className="size-3 text-foreground fill-foreground shrink-0" />
                        <span>
                          {quote.rating} ({quote.reviewCount} reviews)
                        </span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 pt-2.5 sm:pt-0 border-t sm:border-t-0 border-border/60 shrink-0">
                  <div className="text-left sm:text-right">
                    <span className="block text-[9px] font-bold uppercase tracking-wider text-muted-foreground">
                      QUOTE
                    </span>
                    <span className="block text-sm sm:text-base font-bold text-foreground">
                      {quote.amount}
                    </span>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onViewQuote?.(quote)}
                    className="h-8 px-3.5 rounded-lg text-xs font-semibold"
                  >
                    View Quote
                  </Button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* 3. Manage Your Request Info Banner */}
      <div className="rounded-2xl border border-border bg-secondary/45 p-5 flex items-start gap-3.5">
        <div className="size-9 rounded-full bg-card border border-border text-foreground flex items-center justify-center shrink-0 shadow-2xs">
          <MessageSquare className="size-4 fill-current" />
        </div>
        <div>
          <h3 className="text-xs font-bold text-foreground">
            Manage your request
          </h3>
          <p className="text-xs text-muted-foreground leading-relaxed mt-1">
            You can review each quote&apos;s details, check professional
            portfolios, and communicate directly through the messages tab before
            hiring. Once you choose a professional, click &apos;Hire&apos; on
            their quote to start the order.
          </p>
        </div>
      </div>

      {/* Photo Lightbox Preview Modal */}
      {previewIndex !== null && photos[previewIndex] && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Attached photo preview"
        >
          <div
            className="fixed inset-0 bg-black/80 backdrop-blur-xs"
            onClick={() => setPreviewIndex(null)}
            aria-hidden="true"
          />

          <div className="relative z-10 max-w-3xl w-full flex flex-col items-center gap-3">
            <div className="w-full flex items-center justify-between text-white px-1">
              <span className="text-xs font-semibold">
                Photo {previewIndex + 1} of {photos.length}
              </span>
              <button
                type="button"
                onClick={() => setPreviewIndex(null)}
                aria-label="Close photo preview"
                className="size-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="relative w-full max-h-[75vh] flex items-center justify-center rounded-2xl overflow-hidden bg-black/60 border border-white/15">
              <FallbackImage
                src={photos[previewIndex]}
                alt={`${request.title} preview ${previewIndex + 1}`}
                fallbackType="general"
                className="max-h-[75vh] w-auto object-contain"
              />

              {photos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewIndex(
                        (previewIndex - 1 + photos.length) % photos.length
                      )
                    }
                    aria-label="Previous photo"
                    className="absolute left-3 size-10 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="size-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewIndex((previewIndex + 1) % photos.length)
                    }
                    aria-label="Next photo"
                    className="absolute right-3 size-10 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="size-5" />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
