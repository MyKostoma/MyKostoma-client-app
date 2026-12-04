import type {
  ConsumerOrderItem,
  OrderMilestoneItem,
  OrderReviewFormValues,
  OrderTabFilter,
  OrdersFiltersState,
  ProfessionalOrderDisputeFormValues,
  ProfessionalOrderItem,
  ProfessionalOrderKpiCard,
  ProfessionalOrderReviewFormValues,
  ProfessionalOrderTabFilter,
} from "../types";
import type { ReceiptDocumentData } from "@/lib/receipt-export";

export const INITIAL_ORDER_REVIEW_VALUES: OrderReviewFormValues = {
  rating: 4,
  comment: "",
  photos: [],
  isAnonymous: false,
};

export const DEFAULT_ORDER_FILTERS: OrdersFiltersState = {
  sortBy: "newest",
  minAmount: "",
  maxAmount: "",
  serviceArea: "all",
};

export const INITIAL_PRO_ORDER_DISPUTE_VALUES: ProfessionalOrderDisputeFormValues =
  {
    reason: "",
    description: "",
    evidenceFiles: ["chat_history_export.pdf"],
  };

export const INITIAL_PRO_ORDER_REVIEW_VALUES: ProfessionalOrderReviewFormValues =
  {
    overallRating: 4,
    communicationRating: 5,
    requirementsClarityRating: 4,
    feedback: "",
    wouldRecommend: true,
  };

export function parseOrderAmount(value: string | number): number {
  if (typeof value === "number") return value;
  const cleaned = value.replace(/[^0-9.]/g, "");
  return Number(cleaned) || 0;
}

export function countActiveOrderFilters(filters: OrdersFiltersState): number {
  let count = 0;
  if (filters.sortBy !== "newest") count += 1;
  if (filters.minAmount.trim()) count += 1;
  if (filters.maxAmount.trim()) count += 1;
  if (filters.serviceArea && filters.serviceArea !== "all") count += 1;
  return count;
}

export function filterOrdersList(
  orders: ConsumerOrderItem[],
  activeTab: OrderTabFilter,
  searchQuery: string,
  filters: OrdersFiltersState = DEFAULT_ORDER_FILTERS
): ConsumerOrderItem[] {
  const q = searchQuery.trim().toLowerCase();
  const minVal = filters.minAmount.trim()
    ? parseOrderAmount(filters.minAmount)
    : 0;
  const maxVal = filters.maxAmount.trim()
    ? parseOrderAmount(filters.maxAmount)
    : Infinity;

  const filtered = orders.filter((order) => {
    if (activeTab === "active") {
      if (
        order.status !== "in-progress" &&
        order.status !== "pending" &&
        order.status !== "awaiting-confirmation"
      ) {
        return false;
      }
    } else if (activeTab === "completed") {
      if (order.status !== "completed") return false;
    } else if (activeTab === "cancelled") {
      if (order.status !== "cancelled") return false;
    }

    if (q) {
      const haystack =
        `${order.title} ${order.providerName} ${order.code} ${order.serviceArea}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    if (
      filters.serviceArea &&
      filters.serviceArea !== "all" &&
      order.serviceArea.toLowerCase() !== filters.serviceArea.toLowerCase()
    ) {
      return false;
    }

    const amountNum = parseOrderAmount(order.totalAmount);
    if (minVal > 0 && amountNum < minVal) return false;
    if (Number.isFinite(maxVal) && maxVal > 0 && amountNum > maxVal) {
      return false;
    }

    return true;
  });

  if (filters.sortBy === "amount-asc") {
    return [...filtered].sort(
      (a, b) =>
        parseOrderAmount(a.totalAmount) - parseOrderAmount(b.totalAmount)
    );
  }

  if (filters.sortBy === "amount-desc") {
    return [...filtered].sort(
      (a, b) =>
        parseOrderAmount(b.totalAmount) - parseOrderAmount(a.totalAmount)
    );
  }

  return filtered;
}

export function buildReceiptFromOrder(
  order: ConsumerOrderItem
): ReceiptDocumentData {
  return {
    receiptNumber: `RCP-${order.code.replace("ORD-", "")}`,
    issuedDate:
      order.completedAt ||
      order.orderedAt ||
      new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
    statusLabel: order.status.toUpperCase(),
    title: order.title,
    referenceCode: order.code,
    orderCode: order.code,
    quoteCode: order.quoteId,
    providerName: order.providerName,
    providerLocation: order.providerLocation,
    paymentMethod: "MyKostoma Wallet Escrow",
    escrowStatus: order.escrowStatusLabel,
    items:
      order.milestones.length > 0
        ? order.milestones.map((ms) => ({
            label: ms.title,
            description: `${ms.subtitle} (${ms.status})`,
            amount: ms.amount,
          }))
        : [
            {
              label: order.title,
              description: order.serviceArea,
              amount: order.totalAmount,
            },
          ],
    subtotal: order.totalAmount,
    feeLabel: "Platform Escrow Fee",
    feeAmount: "₦0.00 (Included)",
    totalAmount: order.totalAmount,
    notes: `Service address: ${order.workAddress}. Funds released: ${order.escrowSummary.fundsReleased}.`,
  };
}

export function findOrderById(
  orders: ConsumerOrderItem[],
  orderId: string
): ConsumerOrderItem | undefined {
  return orders.find(
    (o) =>
      o.id.toLowerCase() === orderId.toLowerCase() ||
      o.code.toLowerCase() === orderId.toLowerCase()
  );
}

export function resolveNextEscrowMilestone(
  order: ConsumerOrderItem
): OrderMilestoneItem {
  const active =
    order.milestones.find((m) => m.status === "in-escrow") ??
    order.milestones.find((m) => m.status === "pending") ??
    order.milestones[order.milestones.length - 1];

  return (
    active ?? {
      id: "ms-final",
      title: order.escrowSummary.nextMilestoneName || "Final Project Milestone",
      subtitle: "In Progress",
      amount:
        order.escrowSummary.remainingInEscrow !== "₦0.00"
          ? order.escrowSummary.remainingInEscrow
          : order.totalAmount,
      status: "in-escrow",
    }
  );
}

// ============================================================================
// PROFESSIONAL ORDERS HELPERS
// ============================================================================

export function filterProfessionalOrders(
  orders: ProfessionalOrderItem[],
  activeTab: ProfessionalOrderTabFilter,
  searchQuery: string,
  filters: OrdersFiltersState = DEFAULT_ORDER_FILTERS
): ProfessionalOrderItem[] {
  const q = searchQuery.trim().toLowerCase();
  const minVal = filters.minAmount.trim()
    ? parseOrderAmount(filters.minAmount)
    : 0;
  const maxVal = filters.maxAmount.trim()
    ? parseOrderAmount(filters.maxAmount)
    : Infinity;

  const filtered = orders.filter((order) => {
    if (activeTab === "pending" && order.status !== "pending") return false;
    if (activeTab === "active" && order.status !== "in-progress") return false;
    if (activeTab === "completed" && order.status !== "completed") return false;
    if (activeTab === "disputed" && order.status !== "disputed") return false;

    if (q) {
      const haystack =
        `${order.code} ${order.consumerName} ${order.serviceTitle} ${order.serviceCategory} ${order.totalAmountFormatted}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    if (
      filters.serviceArea &&
      filters.serviceArea !== "all" &&
      order.serviceCategory.toLowerCase() !== filters.serviceArea.toLowerCase()
    ) {
      return false;
    }

    const amountNum = parseOrderAmount(order.totalAmountFormatted);
    if (minVal > 0 && amountNum < minVal) return false;
    if (Number.isFinite(maxVal) && maxVal > 0 && amountNum > maxVal) {
      return false;
    }

    return true;
  });

  if (filters.sortBy === "amount-asc") {
    return [...filtered].sort(
      (a, b) =>
        parseOrderAmount(a.totalAmountFormatted) -
        parseOrderAmount(b.totalAmountFormatted)
    );
  }

  if (filters.sortBy === "amount-desc") {
    return [...filtered].sort(
      (a, b) =>
        parseOrderAmount(b.totalAmountFormatted) -
        parseOrderAmount(a.totalAmountFormatted)
    );
  }

  return filtered;
}

export function computeProOrdersKpis(
  orders: ProfessionalOrderItem[]
): ProfessionalOrderKpiCard[] {
  const activeOrders = orders.filter(
    (o) => o.status === "pending" || o.status === "in-progress"
  );
  const totalActiveValue = activeOrders.reduce(
    (sum, o) => sum + parseOrderAmount(o.totalAmountFormatted),
    0
  );
  const totalDays = orders.reduce((sum, o) => {
    const match = o.durationLabel.match(/\d+/);
    return sum + (match ? Number(match[0]) : 5);
  }, 0);
  const avgDays =
    orders.length > 0 ? (totalDays / orders.length).toFixed(1) : "0.0";

  return [
    {
      id: "kpi-active-value",
      label: "TOTAL ACTIVE VALUE",
      value: `₦${totalActiveValue.toLocaleString("en-NG", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`,
      iconType: "wallet",
    },
    {
      id: "kpi-pending-delivery",
      label: "PENDING DELIVERY",
      value: `${activeOrders.length} ${activeOrders.length === 1 ? "Order" : "Orders"}`,
      iconType: "clock",
    },
    {
      id: "kpi-fulfillment-time",
      label: "AVG. EST. DURATION",
      value: `${avgDays} Days`,
      iconType: "zap",
    },
  ];
}

export function buildReceiptFromProOrder(
  order: ProfessionalOrderItem
): ReceiptDocumentData {
  return {
    receiptNumber: `RCP-${order.code.replace("ORD-", "")}`,
    issuedDate:
      order.completedDateShort ||
      order.dateShort ||
      new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
    statusLabel: order.status.toUpperCase(),
    title: order.serviceTitle,
    referenceCode: order.escrowRef,
    orderCode: order.code,
    providerName: order.consumerName,
    providerLocation: order.consumerLocation,
    paymentMethod: order.paymentMethod,
    escrowStatus:
      order.escrowStatus === "released"
        ? "Released to Wallet"
        : order.escrowStatus === "pending-release"
          ? "Pending Consumer Confirmation"
          : "Held in Escrow",
    items: [
      {
        label: `${order.serviceTitle} (${order.serviceSubtitle})`,
        description: `${order.durationLabel} • ${order.revisionsLabel}`,
        amount: order.totalAmountFormatted,
      },
    ],
    subtotal: order.totalAmountFormatted,
    feeLabel: "Platform Service Fee (10%)",
    feeAmount: order.platformFeeFormatted,
    totalAmount: order.netEarningsFormatted,
    notes: `Consumer: ${order.consumerName} (${order.consumerLocation}). Escrow Reference: ${order.escrowRef}.`,
  };
}

export function findProfessionalOrderById(
  orders: ProfessionalOrderItem[],
  orderId: string
): ProfessionalOrderItem | undefined {
  return orders.find(
    (o) =>
      o.id.toLowerCase() === orderId.toLowerCase() ||
      o.code.toLowerCase() === orderId.toLowerCase()
  );
}
