import type {
  QuotationFiltersState,
  QuotationItem,
  QuotationRevisionFormValues,
  QuotationTabFilter,
  ProfessionalQuotationItem,
  ProfessionalQuotationKpiMetric,
  ProfessionalQuotationTabFilter,
  ProfessionalUpdateQuoteFormValues,
} from "../types";
import type { ConsumerOrderItem } from "@/components/orders/types";
import type { ReceiptDocumentData } from "@/lib/receipt-export";

export const INITIAL_REVISION_FORM_VALUES: QuotationRevisionFormValues = {
  changesDescription: "",
  attachments: [],
};

export const DEFAULT_QUOTATION_FILTERS: QuotationFiltersState = {
  sortBy: "newest",
  minPrice: "",
  maxPrice: "",
  verifiedOnly: false,
  minRating: 0,
  requestTitle: "all",
};

export function parseQuotationPrice(value: string | number): number {
  if (typeof value === "number") return value;
  const cleaned = value.replace(/[^0-9.]/g, "");
  return Number(cleaned) || 0;
}

export function countActiveQuotationFilters(
  filters: QuotationFiltersState
): number {
  let count = 0;
  if (filters.sortBy !== "newest") count += 1;
  if (filters.minPrice.trim()) count += 1;
  if (filters.maxPrice.trim()) count += 1;
  if (filters.verifiedOnly) count += 1;
  if (filters.minRating > 0) count += 1;
  if (filters.requestTitle && filters.requestTitle !== "all") count += 1;
  return count;
}

export function filterQuotationsList(
  quotations: QuotationItem[],
  activeTab: QuotationTabFilter,
  searchQuery: string,
  comparedIds: string[],
  filters: QuotationFiltersState = DEFAULT_QUOTATION_FILTERS
): QuotationItem[] {
  const q = searchQuery.trim().toLowerCase();
  const minVal = filters.minPrice.trim()
    ? parseQuotationPrice(filters.minPrice)
    : 0;
  const maxVal = filters.maxPrice.trim()
    ? parseQuotationPrice(filters.maxPrice)
    : Infinity;

  const filtered = quotations.filter((item) => {
    if (activeTab === "pending") {
      if (item.status !== "pending" && item.status !== "updated") {
        return false;
      }
    } else if (activeTab === "accepted") {
      if (item.status !== "accepted") return false;
    } else if (activeTab === "rejected") {
      if (item.status !== "rejected") return false;
    } else if (activeTab === "comparison") {
      if (!comparedIds.includes(item.id)) return false;
    }

    if (q) {
      const haystack =
        `${item.providerName} ${item.requestTitle} ${item.requestCode} ${item.message} ${item.code}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    if (filters.verifiedOnly && !item.providerVerified) {
      return false;
    }

    if (filters.minRating > 0 && item.rating < filters.minRating) {
      return false;
    }

    if (
      filters.requestTitle &&
      filters.requestTitle !== "all" &&
      item.requestTitle.toLowerCase() !== filters.requestTitle.toLowerCase()
    ) {
      return false;
    }

    const price = parseQuotationPrice(item.totalAmount);
    if (minVal > 0 && price < minVal) return false;
    if (Number.isFinite(maxVal) && maxVal > 0 && price > maxVal) return false;

    return true;
  });

  if (filters.sortBy === "price-asc") {
    return [...filtered].sort(
      (a, b) =>
        parseQuotationPrice(a.totalAmount) - parseQuotationPrice(b.totalAmount)
    );
  }

  if (filters.sortBy === "price-desc") {
    return [...filtered].sort(
      (a, b) =>
        parseQuotationPrice(b.totalAmount) - parseQuotationPrice(a.totalAmount)
    );
  }

  if (filters.sortBy === "rating-desc") {
    return [...filtered].sort((a, b) => b.rating - a.rating);
  }

  return filtered;
}

export function buildOrderFromQuotation(
  quotation: QuotationItem,
  orderCode: string
): ConsumerOrderItem {
  const totalNum = parseQuotationPrice(quotation.totalAmount);
  const formattedTotal =
    totalNum > 0
      ? `₦${totalNum.toLocaleString("en-NG", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`
      : quotation.totalAmount;

  const todayShort = new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return {
    id: orderCode,
    code: orderCode,
    title: quotation.requestTitle,
    serviceArea: quotation.requestService,
    status: "pending",
    providerId: quotation.providerId,
    providerName: quotation.providerName,
    providerVerified: quotation.providerVerified,
    providerRating: quotation.rating,
    providerReviewsCount: quotation.reviewsCount,
    providerLocation: quotation.requestLocation,
    providerMemberSince: "2024",
    providerResponseTime: "~1 hour",
    workAddress: quotation.requestLocation,
    quoteId: quotation.id,
    requestId: quotation.requestId,
    totalAmount: formattedTotal,
    escrowStatusLabel: "Awaiting Deposit",
    orderedAt: todayShort,
    expectedStartAt: "Within 48 hours",
    estimatedCompletionAt: quotation.estimatedDuration,
    lastUpdatedLabel: "Created just now",
    completionPercentage: 0,
    timelineSteps: [
      { id: "placed", label: "Order Placed", dateLabel: "Today", state: "completed" },
      { id: "in-progress", label: "In Progress", dateLabel: "Pending", state: "current" },
      { id: "review", label: "Review", dateLabel: "-", state: "upcoming" },
      { id: "completed", label: "Completed", dateLabel: "-", state: "upcoming" },
    ],
    lifecycleSteps: [
      {
        id: "pending",
        label: "Pending",
        dateLabel: todayShort,
        state: "current",
        statusSublabel: "Awaiting Escrow Deposit",
      },
      { id: "in-progress", label: "In Progress", dateLabel: "Upcoming", state: "upcoming" },
      { id: "completed", label: "Completed", dateLabel: quotation.estimatedDuration, state: "upcoming" },
    ],
    milestones:
      quotation.breakdown.length > 0
        ? quotation.breakdown.map((b, idx) => ({
            id: `ms-${orderCode}-${idx + 1}`,
            title: b.label,
            subtitle: "Pending Escrow",
            amount: b.amount,
            status: "pending" as const,
          }))
        : [
            {
              id: `ms-${orderCode}-1`,
              title: `${quotation.requestTitle} Execution`,
              subtitle: "Pending Escrow",
              amount: formattedTotal,
              status: "pending" as const,
            },
          ],
    escrowSummary: {
      totalAmount: formattedTotal,
      fundsReleased: "₦0.00",
      remainingInEscrow: "₦0.00",
      nextMilestoneName: quotation.breakdown[0]?.label || "Initial Deposit",
    },
  };
}

export function buildReceiptFromQuotation(
  quotation: QuotationItem
): ReceiptDocumentData {
  const orderCode = quotation.orderCode || "ORD-NG88293";
  return {
    receiptNumber: `RCP-${orderCode.replace("ORD-", "")}`,
    issuedDate: new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }),
    statusLabel: "Accepted • Escrow Ready",
    title: quotation.requestTitle,
    referenceCode: orderCode,
    orderCode,
    quoteCode: quotation.code,
    providerName: quotation.providerName,
    providerLocation: quotation.requestLocation,
    paymentMethod: "MyKostoma Wallet Escrow",
    escrowStatus: "Milestone Protected",
    items: quotation.breakdown.map((b) => ({
      label: b.label,
      description: b.savingsLabel ? `Discount applied (${b.savingsLabel})` : undefined,
      amount: b.amount,
    })),
    subtotal: quotation.totalAmount,
    feeLabel: "Escrow Service Fee",
    feeAmount: "₦0.00 (Covered)",
    totalAmount: quotation.totalAmount,
    notes: `Warranty: ${quotation.warrantyLabel}. Estimated timeline: ${quotation.estimatedDuration}.`,
  };
}

export function findQuotationById(
  quotations: QuotationItem[],
  quotationId: string
): QuotationItem | undefined {
  return quotations.find(
    (q) => q.id.toLowerCase() === quotationId.toLowerCase()
  );
}

export function resolveInitialCompareQuotes(
  quotations: QuotationItem[],
  selectedIds?: string[]
): QuotationItem[] {
  if (selectedIds && selectedIds.length > 0) {
    const matched = quotations.filter((q) => selectedIds.includes(q.id));
    if (matched.length > 0) return matched;
  }
  return quotations
    .filter((q) => q.status === "pending" || q.status === "updated")
    .slice(0, 3);
}

// ============================================================================
// PROFESSIONAL QUOTATIONS HELPERS
// ============================================================================

export function filterProfessionalQuotations(
  quotations: ProfessionalQuotationItem[],
  activeTab: ProfessionalQuotationTabFilter,
  searchQuery: string,
  filters?: QuotationFiltersState
): ProfessionalQuotationItem[] {
  const q = searchQuery.trim().toLowerCase();
  const minP = filters ? parseCurrencyNumber(filters.minPrice) : 0;
  const maxP = filters ? parseCurrencyNumber(filters.maxPrice) : 0;

  const filtered = quotations.filter((item) => {
    if (activeTab !== "all" && item.status !== activeTab) {
      return false;
    }

    if (
      filters?.requestTitle &&
      filters.requestTitle !== "all" &&
      item.serviceRequested !== filters.requestTitle
    ) {
      return false;
    }

    const totalNum = item.serviceFee + item.materialsCost + item.logisticsCost;
    if (minP > 0 && totalNum < minP) return false;
    if (maxP > 0 && totalNum > maxP) return false;

    if (q) {
      const haystack =
        `${item.code} ${item.title} ${item.description} ${item.consumerName} ${item.serviceRequested} ${item.price}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });

  if (filters?.sortBy === "price-asc") {
    return [...filtered].sort(
      (a, b) =>
        a.serviceFee +
        a.materialsCost +
        a.logisticsCost -
        (b.serviceFee + b.materialsCost + b.logisticsCost)
    );
  }
  if (filters?.sortBy === "price-desc") {
    return [...filtered].sort(
      (a, b) =>
        b.serviceFee +
        b.materialsCost +
        b.logisticsCost -
        (a.serviceFee + a.materialsCost + a.logisticsCost)
    );
  }
  return filtered;
}

export function countActiveProQuotationFilters(
  filters: QuotationFiltersState
): number {
  let count = 0;
  if (filters.sortBy !== "newest") count += 1;
  if (filters.requestTitle !== "all") count += 1;
  if (filters.minPrice.trim()) count += 1;
  if (filters.maxPrice.trim()) count += 1;
  return count;
}

export function computeProQuotationOverviewKpis(
  quotations: ProfessionalQuotationItem[]
): ProfessionalQuotationKpiMetric[] {
  const activeCount = quotations.filter(
    (q) => q.status === "pending" || q.status === "approved"
  ).length;
  const decided = quotations.filter(
    (q) =>
      q.status === "approved" ||
      q.status === "completed" ||
      q.status === "rejected"
  );
  const won = quotations.filter(
    (q) => q.status === "approved" || q.status === "completed"
  );
  const approvalRate =
    decided.length > 0 ? Math.round((won.length / decided.length) * 100) : 0;

  const wonRevenue = won.reduce(
    (sum, q) => sum + q.serviceFee + q.materialsCost + q.logisticsCost,
    0
  );
  const pendingValue = quotations
    .filter((q) => q.status === "pending")
    .reduce(
      (sum, q) => sum + q.serviceFee + q.materialsCost + q.logisticsCost,
      0
    );

  const fmtCompact = (val: number) =>
    val >= 1_000_000
      ? `₦${(val / 1_000_000).toFixed(1)}M`
      : val >= 1_000
        ? `₦${Math.round(val / 1_000)}k`
        : `₦${val.toLocaleString("en-NG")}`;

  return [
    {
      id: "kpi-active-quotes",
      label: "TOTAL ACTIVE QUOTES",
      value: String(activeCount),
    },
    {
      id: "kpi-approval-rate",
      label: "APPROVAL RATE",
      value: `${approvalRate}%`,
    },
    {
      id: "kpi-total-revenue",
      label: "TOTAL REVENUE (2026)",
      value: fmtCompact(wonRevenue),
    },
    {
      id: "kpi-pending-value",
      label: "PENDING VALUE",
      value: fmtCompact(pendingValue),
    },
  ];
}

export function computeProQuotationHistoricalKpis(
  quotations: ProfessionalQuotationItem[]
): ProfessionalQuotationKpiMetric[] {
  const completed = quotations.filter((q) => q.status === "completed");
  const avgRating =
    completed.length > 0
      ? (
          completed.reduce(
            (sum, q) => sum + (q.clientReview?.rating ?? 5),
            0
          ) / completed.length
        ).toFixed(1)
      : "5.0";
  const revenue = quotations
    .filter((q) => q.status === "approved" || q.status === "completed")
    .reduce(
      (sum, q) => sum + q.serviceFee + q.materialsCost + q.logisticsCost,
      0
    );

  const fmtCompact = (val: number) =>
    val >= 1_000_000
      ? `₦${(val / 1_000_000).toFixed(1)}M`
      : val >= 1_000
        ? `₦${Math.round(val / 1_000)}k`
        : `₦${val.toLocaleString("en-NG")}`;

  return [
    {
      id: "kpi-completed-quotes",
      label: "COMPLETED QUOTES",
      value: String(completed.length),
    },
    {
      id: "kpi-average-rating",
      label: "AVERAGE RATING",
      value: avgRating,
      showStar: true,
    },
    {
      id: "kpi-historical-revenue",
      label: "TOTAL REVENUE (2026)",
      value: fmtCompact(revenue),
    },
    {
      id: "kpi-client-retention",
      label: "CLIENT RETENTION",
      value: "92%",
    },
  ];
}

export function buildReceiptFromProQuotation(
  quotation: ProfessionalQuotationItem,
  proName = "MyKostoma Professional"
): ReceiptDocumentData {
  const orderCode = quotation.orderCode || quotation.code;
  return {
    receiptNumber: `RCP-${quotation.code}`,
    issuedDate:
      quotation.completionDateLabel ||
      quotation.hiredDateLabel ||
      quotation.dateSubmitted,
    statusLabel:
      quotation.status === "completed"
        ? "Completed • Paid"
        : quotation.status === "approved"
          ? "Accepted • Active Order"
          : quotation.status,
    title: quotation.serviceRequested || quotation.title,
    referenceCode: quotation.referenceCode || quotation.code,
    orderCode,
    quoteCode: quotation.code,
    providerName: proName,
    providerLocation: quotation.location,
    customerName: quotation.consumerName,
    paymentMethod: "MyKostoma Wallet Escrow",
    escrowStatus:
      quotation.status === "completed" ? "Released to Wallet" : "Escrow Protected",
    items: [
      {
        label: quotation.serviceFeeLabel || "Service Fee",
        amount: formatNairaWithDecimals(quotation.serviceFee),
      },
      {
        label: "Materials & Supplies",
        amount: formatNairaWithDecimals(quotation.materialsCost),
      },
      {
        label: "Logistics / Transport",
        amount: formatNairaWithDecimals(quotation.logisticsCost),
      },
    ],
    subtotal: quotation.totalAmountFormatted,
    feeLabel: "Platform Settlement",
    feeAmount: "₦0.00 (Included)",
    totalAmount: quotation.totalAmountFormatted,
    notes: quotation.completionSummary || quotation.professionalNote,
  };
}

export function findProfessionalQuotationById(
  quotations: ProfessionalQuotationItem[],
  quotationId: string
): ProfessionalQuotationItem | undefined {
  return quotations.find(
    (q) =>
      q.id.toLowerCase() === quotationId.toLowerCase() ||
      q.code.toLowerCase() === quotationId.toLowerCase()
  );
}

export function parseCurrencyNumber(value: string | number): number {
  if (typeof value === "number") return value;
  const cleaned = value.replace(/[^0-9.]/g, "");
  return Number(cleaned) || 0;
}

export function formatNairaWithDecimals(amount: number): string {
  return `₦${amount.toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatNumberWithDecimals(amount: number): string {
  return amount.toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function calculateUpdatedQuoteTotal(
  values: Pick<
    ProfessionalUpdateQuoteFormValues,
    "serviceFee" | "materialsCost" | "logisticsCost"
  >
): number {
  return (
    parseCurrencyNumber(values.serviceFee) +
    parseCurrencyNumber(values.materialsCost) +
    parseCurrencyNumber(values.logisticsCost)
  );
}
