"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  FileDown,
  ImageDown,
  Receipt,
  ShieldCheck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  downloadReceiptAsPdf,
  downloadReceiptAsPng,
} from "@/lib/receipt-export";
import type { ReceiptModalProps } from "./types";

export type { ReceiptModalProps } from "./types";

export function ReceiptModal({ isOpen, receipt, onClose }: ReceiptModalProps) {
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !receipt) return null;

  const handleDownloadImage = () => {
    try {
      downloadReceiptAsPng(receipt);
      toast.success("Receipt image downloaded (PNG).");
    } catch {
      toast.error("Failed to generate receipt image.");
    }
  };

  const handleDownloadPdf = async () => {
    setIsExportingPdf(true);
    try {
      await downloadReceiptAsPdf(receipt);
      toast.success("Receipt PDF downloaded.");
    } catch {
      toast.error("Failed to generate receipt PDF.");
    } finally {
      setIsExportingPdf(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-modal-title"
    >
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-xs animate-in fade-in duration-150"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-xl max-h-[90vh] flex flex-col rounded-2xl border border-border bg-card shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150">
        {/* Top Accent Strip */}
        <div className="h-1.5 w-full bg-primary shrink-0" />

        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-border shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="size-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Receipt className="size-4.5" />
            </div>
            <div className="min-w-0">
              <h2
                id="receipt-modal-title"
                className="text-sm sm:text-base font-bold text-foreground truncate"
              >
                Transaction Receipt
              </h2>
              <p className="text-[11px] text-muted-foreground truncate">
                {receipt.receiptNumber} • {receipt.issuedDate}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt modal"
            className="size-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Scrollable Receipt Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Brand & Status */}
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-border">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <img
                  src="/mykostoma_full_logo.png"
                  alt="MyKostoma"
                  className="h-6 w-auto object-contain dark:hidden"
                />
                <img
                  src="/mykostoma_full_logo_white.png"
                  alt="MyKostoma"
                  className="h-6 w-auto object-contain hidden dark:block"
                />
              </div>
              <p className="text-xs font-semibold text-foreground pt-1">
                {receipt.title}
              </p>
            </div>

            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-success-bg text-success text-[11px] font-bold uppercase tracking-wider">
              <CheckCircle2 className="size-3.5" />
              <span>{receipt.statusLabel}</span>
            </span>
          </div>

          {/* Metadata Grid */}
          <div className="grid grid-cols-2 gap-3.5 rounded-xl bg-secondary/40 border border-border/70 p-4 text-xs">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Reference
              </p>
              <p className="font-semibold text-foreground mt-0.5 break-all">
                {receipt.referenceCode}
              </p>
            </div>

            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Provider / Party
              </p>
              <p className="font-semibold text-foreground mt-0.5">
                {receipt.providerName}
              </p>
            </div>

            {receipt.orderCode && (
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Order Code
                </p>
                <p className="font-semibold text-foreground mt-0.5">
                  {receipt.orderCode}
                </p>
              </div>
            )}

            {receipt.quoteCode && (
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Quote Code
                </p>
                <p className="font-semibold text-foreground mt-0.5">
                  {receipt.quoteCode}
                </p>
              </div>
            )}

            {receipt.paymentMethod && (
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Payment Method
                </p>
                <p className="font-semibold text-foreground mt-0.5">
                  {receipt.paymentMethod}
                </p>
              </div>
            )}

            {receipt.escrowStatus && (
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Escrow Status
                </p>
                <p className="font-semibold text-foreground mt-0.5">
                  {receipt.escrowStatus}
                </p>
              </div>
            )}
          </div>

          {/* Line Items */}
          <div className="rounded-xl border border-border overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2.5 bg-secondary/60 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              <span>Item / Description</span>
              <span>Amount</span>
            </div>

            <div className="divide-y divide-border/70">
              {receipt.items.map((item, index) => (
                <div
                  key={`${item.label}-${index}`}
                  className="flex items-start justify-between gap-4 px-4 py-3 text-xs"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-semibold text-foreground">
                      {item.label}
                    </p>
                    {item.description && (
                      <p className="text-[11px] text-muted-foreground leading-relaxed">
                        {item.description}
                      </p>
                    )}
                  </div>
                  <span className="font-bold text-foreground shrink-0 tabular-nums">
                    {item.amount}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Totals */}
          <div className="rounded-xl border border-border bg-secondary/30 p-4 space-y-2 text-xs">
            <div className="flex items-center justify-between text-muted-foreground">
              <span>Subtotal</span>
              <span className="font-semibold text-foreground tabular-nums">
                {receipt.subtotal}
              </span>
            </div>

            {receipt.feeLabel && receipt.feeAmount && (
              <div className="flex items-center justify-between text-muted-foreground">
                <span>{receipt.feeLabel}</span>
                <span className="font-semibold text-foreground tabular-nums">
                  {receipt.feeAmount}
                </span>
              </div>
            )}

            <div className="pt-2 border-t border-border flex items-center justify-between">
              <span className="text-sm font-extrabold text-foreground">
                Total
              </span>
              <span className="text-base sm:text-lg font-extrabold text-primary tabular-nums">
                {receipt.totalAmount}
              </span>
            </div>
          </div>

          {receipt.notes && (
            <div className="rounded-xl bg-accent/60 border border-border px-4 py-3 text-[11px] text-foreground leading-relaxed">
              {receipt.notes}
            </div>
          )}

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground pt-1">
            <ShieldCheck className="size-3.5 text-success shrink-0" />
            <span>Verified by MyKostoma Escrow Protection</span>
          </div>
        </div>

        {/* Footer Export Actions */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 px-6 py-4 border-t border-border bg-secondary/20 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleDownloadImage}
            leadingIcon={<ImageDown className="size-3.5" />}
            className="h-9 px-4 rounded-lg text-xs font-semibold"
          >
            Download Image (PNG)
          </Button>

          <Button
            type="button"
            variant="default"
            size="sm"
            loading={isExportingPdf}
            loadingText="Generating PDF..."
            onClick={handleDownloadPdf}
            leadingIcon={<FileDown className="size-3.5" />}
            className="h-9 px-4 rounded-lg text-xs font-semibold shadow-xs"
          >
            Download PDF
          </Button>
        </div>
      </div>
    </div>
  );
}
