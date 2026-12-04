"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  cancelOrderLocal,
  completeProOrderLocal,
  confirmOrderCompletionLocal,
  depositOrderFundsLocal,
  disputeProOrderLocal,
  markProOrderReviewedLocal,
  resetProOrdersFilters,
  selectAllOrders,
  selectAllProOrders,
  selectOrdersActiveTab,
  selectOrdersSearchQuery,
  selectProOrdersActiveTab,
  selectProOrdersFilters,
  selectProOrdersPage,
  selectProOrdersSearchQuery,
  setOrdersActiveTab,
  setOrdersSearchQuery,
  setProOrdersActiveTab,
  setProOrdersFilters,
  setProOrdersPage,
  setProOrdersSearchQuery,
  startProOrderLocal,
  submitOrderReviewLocal,
  useCancelOrderMutation,
  useCompleteProfessionalOrderMutation,
  useDepositOrderFundsMutation,
  useGetOrderByIdQuery,
  useGetOrdersQuery,
  useGetProfessionalOrderByIdQuery,
  useGetProfessionalOrdersQuery,
  useRaiseOrderDisputeMutation,
  useReleaseOrderMilestoneMutation,
  useStartProfessionalOrderMutation,
  useSubmitOrderReviewMutation,
  useSubmitProfessionalOrderDisputeMutation,
  useSubmitProfessionalOrderReviewMutation,
} from "@/store/slices/ordersSlice";
import { openOrCreateConversationLocal } from "@/store/slices/messagesSlice";
import { createDisputeCaseLocal } from "@/store/slices/disputesSlice";
import { submitNewReviewLocal } from "@/store/slices/reviewsSlice";
import { selectCurrentUser } from "@/store/slices/authSlice";
import type { ReceiptDocumentData } from "@/lib/receipt-export";
import {
  DEFAULT_CONSUMER_ORDERS,
  DEFAULT_PROFESSIONAL_ORDERS,
} from "../data";
import type {
  ConsumerOrderItem,
  OrderDetailViewMode,
  OrderReviewFormValues,
  OrderTabFilter,
  OrdersFiltersState,
  ProfessionalOrderDisputeFormValues,
  ProfessionalOrderItem,
  ProfessionalOrderReviewFormValues,
  ProfessionalOrderTabFilter,
} from "../types";
import {
  DEFAULT_ORDER_FILTERS,
  INITIAL_ORDER_REVIEW_VALUES,
  INITIAL_PRO_ORDER_DISPUTE_VALUES,
  INITIAL_PRO_ORDER_REVIEW_VALUES,
  buildReceiptFromOrder,
  buildReceiptFromProOrder,
  computeProOrdersKpis,
  countActiveOrderFilters,
  filterOrdersList,
  filterProfessionalOrders,
  findOrderById,
  findProfessionalOrderById,
  parseOrderAmount,
  resolveNextEscrowMilestone,
} from "./ordersHelpers";

export function useOrdersListService(initialOrders?: ConsumerOrderItem[]) {
  const router = useRouter();
  const dispatch = useAppDispatch();

  const storeOrders = useAppSelector(selectAllOrders);
  const activeTab = useAppSelector(selectOrdersActiveTab);
  const searchQuery = useAppSelector(selectOrdersSearchQuery);

  const { data: apiOrders, isFetching } = useGetOrdersQuery(
    { tab: activeTab, search: searchQuery },
    { skip: false }
  );

  const [depositOrderFundsMutation] = useDepositOrderFundsMutation();
  const [cancelOrderMutation] = useCancelOrderMutation();

  const orders =
    initialOrders ?? apiOrders ?? storeOrders ?? DEFAULT_CONSUMER_ORDERS;

  const [cancellingOrder, setCancellingOrder] =
    useState<ConsumerOrderItem | null>(null);
  const [receiptData, setReceiptData] = useState<ReceiptDocumentData | null>(
    null
  );
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filters, setFilters] = useState<OrdersFiltersState>(
    DEFAULT_ORDER_FILTERS
  );

  const serviceAreaOptions = useMemo(
    () => Array.from(new Set(orders.map((o) => o.serviceArea))),
    [orders]
  );

  const activeFiltersCount = useMemo(
    () => countActiveOrderFilters(filters),
    [filters]
  );

  const filteredOrders = useMemo(
    () => filterOrdersList(orders, activeTab, searchQuery, filters),
    [orders, activeTab, searchQuery, filters]
  );

  const setActiveTab = (tab: OrderTabFilter) => {
    dispatch(setOrdersActiveTab(tab));
  };

  const setSearchQuery = (query: string) => {
    dispatch(setOrdersSearchQuery(query));
  };

  const handleViewDetails = (order: ConsumerOrderItem) => {
    router.push(`/orders/${encodeURIComponent(order.id)}`);
  };

  const handleMessagePro = (order: ConsumerOrderItem) => {
    dispatch(
      openOrCreateConversationLocal({
        participantId: order.providerId,
        participantName: order.providerName,
        participantRole: `${order.serviceArea} Professional`,
        participantVerified: order.providerVerified,
        avatarUrl: order.providerAvatar,
        contextTag: `Order #${order.code}`,
      })
    );
    router.push("/messages");
  };

  const handleDepositFunds = async (order: ConsumerOrderItem) => {
    try {
      await depositOrderFundsMutation({ id: order.id }).unwrap();
    } catch {
      dispatch(depositOrderFundsLocal(order.id));
    }
    toast.success(
      `Escrow funds (${order.totalAmount}) deposited for Order #${order.code}!`
    );
  };

  const handleConfirmMilestone = (order: ConsumerOrderItem) => {
    router.push(`/orders/${encodeURIComponent(order.id)}/completion`);
  };

  const handleConfirmCancelOrder = async (reason: string) => {
    if (!cancellingOrder) return;
    try {
      await cancelOrderMutation({
        id: cancellingOrder.id,
        reason,
      }).unwrap();
    } catch {
      dispatch(cancelOrderLocal({ id: cancellingOrder.id, reason }));
    }
    toast.success(`Order #${cancellingOrder.code} has been cancelled.`);
    setCancellingOrder(null);
  };

  const handleDownloadReceipt = (order: ConsumerOrderItem) => {
    setReceiptData(buildReceiptFromOrder(order));
  };

  const handleCloseReceipt = () => {
    setReceiptData(null);
  };

  const handleReorderService = (order: ConsumerOrderItem) => {
    router.push(
      `/requests/new?reorderOrderId=${encodeURIComponent(order.id)}`
    );
  };

  const handleToggleFilters = () => {
    setIsFilterOpen((prev) => !prev);
  };

  const handleResetFilters = () => {
    setFilters(DEFAULT_ORDER_FILTERS);
  };

  const handleContactSupport = () => {
    dispatch(
      openOrCreateConversationLocal({
        participantId: "mykostoma-support",
        participantHandle: "@mykostoma_support",
        participantName: "MyKostoma Support",
        participantRole: "Escrow & Customer Care",
        participantVerified: true,
        contextTag: "Orders Support",
      })
    );
    router.push("/messages");
  };

  return {
    ordersCount: orders.length,
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    filters,
    setFilters,
    serviceAreaOptions,
    activeFiltersCount,
    isFilterOpen,
    setIsFilterOpen,
    handleResetFilters,
    filteredOrders,
    isFetching,
    cancellingOrder,
    setCancellingOrder,
    receiptData,
    handleCloseReceipt,
    handleViewDetails,
    handleMessagePro,
    handleDepositFunds,
    handleConfirmMilestone,
    handleConfirmCancelOrder,
    handleDownloadReceipt,
    handleReorderService,
    handleToggleFilters,
    handleContactSupport,
  };
}

export function useOrderDetailService(
  orderId = "ORD-5547",
  initialMode: OrderDetailViewMode = "overview"
) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const storeOrders = useAppSelector(selectAllOrders);

  const { data: apiOrder } = useGetOrderByIdQuery(orderId);
  const [releaseOrderMilestoneMutation] = useReleaseOrderMilestoneMutation();

  const [activeMode, setActiveMode] =
    useState<OrderDetailViewMode>(initialMode);
  const [releaseModalOpen, setReleaseModalOpen] = useState(false);
  const [receiptData, setReceiptData] = useState<ReceiptDocumentData | null>(
    null
  );

  const order = useMemo<ConsumerOrderItem>(() => {
    return (
      apiOrder ??
      findOrderById(storeOrders, orderId) ??
      findOrderById(DEFAULT_CONSUMER_ORDERS, orderId) ??
      DEFAULT_CONSUMER_ORDERS[1] ??
      DEFAULT_CONSUMER_ORDERS[0]
    );
  }, [apiOrder, storeOrders, orderId]);

  const completedReferenceOrder = useMemo(
    () =>
      storeOrders.find((o) => o.code === "ORD-7720") ??
      DEFAULT_CONSUMER_ORDERS.find((o) => o.code === "ORD-7720"),
    [storeOrders]
  );

  const cancelledReferenceOrder = useMemo(
    () =>
      storeOrders.find((o) => o.code === "ORD-9012") ??
      DEFAULT_CONSUMER_ORDERS.find((o) => o.code === "ORD-9012"),
    [storeOrders]
  );

  const nextMilestone = useMemo(
    () => resolveNextEscrowMilestone(order),
    [order]
  );

  const handleBackToOrders = () => {
    router.push("/orders");
  };

  const handleMessagePro = () => {
    dispatch(
      openOrCreateConversationLocal({
        participantId: order.providerId,
        participantName: order.providerName,
        participantRole: `${order.serviceArea} Professional`,
        participantVerified: order.providerVerified,
        avatarUrl: order.providerAvatar,
        contextTag: `Order #${order.code}`,
      })
    );
    router.push("/messages");
  };

  const handleManageOrder = () => {
    setActiveMode((prev) => (prev === "overview" ? "status" : "completion"));
  };

  const handleViewOriginalQuote = () => {
    router.push(`/quotations/${encodeURIComponent(order.quoteId)}`);
  };

  const handleViewProfile = () => {
    router.push(`/profile/${encodeURIComponent(order.providerId)}`);
  };

  const handleLeaveReview = () => {
    router.push(`/orders/${encodeURIComponent(order.id)}/feedback`);
  };

  const handleDisputeOrder = () => {
    router.push(`/orders/${encodeURIComponent(order.id)}/feedback`);
  };

  const handleContactSupport = () => {
    dispatch(
      openOrCreateConversationLocal({
        participantId: "mykostoma-support",
        participantHandle: "@mykostoma_support",
        participantName: "MyKostoma Support",
        participantRole: "Escrow & Customer Care",
        participantVerified: true,
        contextTag: `Order #${order.code} Support`,
      })
    );
    router.push("/messages");
  };

  const handleViewPaymentHistory = () => {
    router.push("/wallet/transactions");
  };

  const handleViewProjectSpecs = () => {
    router.push(`/requests/${encodeURIComponent(order.requestId)}`);
  };

  const handleEscrowFaq = () => {
    toast.info(
      "Escrow holds your payment safely and only releases milestones upon your approval."
    );
  };

  const handleViewReceipt = () => {
    setReceiptData(buildReceiptFromOrder(order));
  };

  const handleCloseReceipt = () => {
    setReceiptData(null);
  };

  const handleReorderService = () => {
    router.push(
      `/requests/new?reorderOrderId=${encodeURIComponent(order.id)}`
    );
  };

  const handleConfirmRelease = async () => {
    try {
      await releaseOrderMilestoneMutation({
        id: order.id,
        milestoneId: nextMilestone.id,
      }).unwrap();
    } catch {
      dispatch(confirmOrderCompletionLocal(order.id));
    }
    setReleaseModalOpen(false);
    setActiveMode("completion");
    toast.success(
      `Escrow funds released to ${order.providerName}! Order marked as completed.`
    );
  };

  return {
    order,
    completedReferenceOrder,
    cancelledReferenceOrder,
    nextMilestone,
    activeMode,
    setActiveMode,
    releaseModalOpen,
    setReleaseModalOpen,
    receiptData,
    handleCloseReceipt,
    handleBackToOrders,
    handleMessagePro,
    handleManageOrder,
    handleViewOriginalQuote,
    handleViewProfile,
    handleLeaveReview,
    handleDisputeOrder,
    handleContactSupport,
    handleViewPaymentHistory,
    handleViewProjectSpecs,
    handleEscrowFaq,
    handleViewReceipt,
    handleReorderService,
    handleConfirmRelease,
  };
}

export function useOrderFeedbackService(orderId = "ORD-8821") {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const storeOrders = useAppSelector(selectAllOrders);
  const currentUser = useAppSelector(selectCurrentUser);

  const [submitReviewMutation] = useSubmitOrderReviewMutation();
  const [raiseDisputeMutation] = useRaiseOrderDisputeMutation();

  const order = useMemo<ConsumerOrderItem>(() => {
    return (
      findOrderById(storeOrders, orderId) ??
      findOrderById(DEFAULT_CONSUMER_ORDERS, orderId) ??
      DEFAULT_CONSUMER_ORDERS[0]
    );
  }, [storeOrders, orderId]);

  const [formValues, setFormValues] = useState<OrderReviewFormValues>(
    INITIAL_ORDER_REVIEW_VALUES
  );
  const [disputeModalOpen, setDisputeModalOpen] = useState(false);

  const handleBackToOrder = () => {
    router.push(`/orders/${encodeURIComponent(order.id)}`);
  };

  const handleMessagePro = () => {
    dispatch(
      openOrCreateConversationLocal({
        participantId: order.providerId,
        participantName: order.providerName,
        participantRole: `${order.serviceArea} Professional`,
        participantVerified: order.providerVerified,
        avatarUrl: order.providerAvatar,
        contextTag: `Order #${order.code}`,
      })
    );
    router.push("/messages");
  };

  const handleSubmitReview = async () => {
    try {
      await submitReviewMutation({
        id: order.id,
        values: formValues,
      }).unwrap();
    } catch {
      dispatch(
        submitOrderReviewLocal({ id: order.id, rating: formValues.rating })
      );
    }
    toast.success(
      `Thank you! Your ${formValues.rating}.0-star review for ${order.providerName} has been submitted.`
    );
    router.push(`/orders/${encodeURIComponent(order.id)}`);
  };

  const handleConfirmDispute = async (reason: string, description: string) => {
    const newDisputeId = `DSP-${Math.floor(1000 + Math.random() * 8999)}`;
    const creatorName =
      currentUser?.fullName ||
      (currentUser?.firstName
        ? `${currentUser.firstName} ${currentUser.lastName ?? ""}`.trim()
        : "Sarah Jenkins");

    try {
      await raiseDisputeMutation({
        id: order.id,
        values: { reason, description },
      }).unwrap();
    } catch {
      dispatch(
        createDisputeCaseLocal({
          id: newDisputeId,
          code: newDisputeId,
          orderId: order.id,
          orderCode: order.code,
          serviceTitle: order.title,
          totalAmount: parseOrderAmount(order.totalAmount),
          consumerName: creatorName,
          consumerAvatarUrl: currentUser?.avatarUrl,
          professionalName: order.providerName,
          professionalAvatarUrl: order.providerAvatar,
          creatorRole: "consumer",
          creatorName,
          creatorAvatarUrl: currentUser?.avatarUrl,
          reason,
          description,
        })
      );
    }
    setDisputeModalOpen(false);
    toast.success(
      `Resolution ticket ${newDisputeId} opened for Order #${order.code}. Escrow funds are now frozen pending review.`
    );
    router.push(`/orders/${encodeURIComponent(order.id)}`);
  };

  const handleLearnResolutionPolicy = () => {
    toast.info(
      "MyKostoma's Resolution Center mediates all escrow disputes within 24–48 business hours."
    );
  };

  return {
    order,
    formValues,
    setFormValues,
    disputeModalOpen,
    setDisputeModalOpen,
    handleBackToOrder,
    handleMessagePro,
    handleSubmitReview,
    handleConfirmDispute,
    handleLearnResolutionPolicy,
  };
}

// ============================================================================
// PROFESSIONAL ORDERS SERVICE HOOKS
// ============================================================================

const PRO_ORDERS_PAGE_SIZE = 5;

function formatBytesLabel(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function triggerFileDownload(fileName: string, content: string, mime = "text/plain") {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function useProfessionalOrdersListService() {
  const router = useRouter();
  const dispatch = useAppDispatch();

  const storeOrders = useAppSelector(selectAllProOrders);
  const activeTab = useAppSelector(selectProOrdersActiveTab);
  const searchQuery = useAppSelector(selectProOrdersSearchQuery);
  const filters = useAppSelector(selectProOrdersFilters);
  const currentPage = useAppSelector(selectProOrdersPage);

  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [receiptData, setReceiptData] = useState<ReceiptDocumentData | null>(
    null
  );

  const { isFetching } = useGetProfessionalOrdersQuery(
    { tab: activeTab, search: searchQuery },
    { skip: true }
  );
  const [startOrderMutation] = useStartProfessionalOrderMutation();

  const orders = storeOrders ?? DEFAULT_PROFESSIONAL_ORDERS;

  const serviceCategoryOptions = useMemo(() => {
    const unique = new Set<string>();
    orders.forEach((order) => {
      if (order.serviceCategory) unique.add(order.serviceCategory);
    });
    return Array.from(unique);
  }, [orders]);

  const activeFiltersCount = useMemo(
    () => countActiveOrderFilters(filters),
    [filters]
  );

  const filteredOrders = useMemo(
    () => filterProfessionalOrders(orders, activeTab, searchQuery, filters),
    [orders, activeTab, searchQuery, filters]
  );

  const totalCount = filteredOrders.length;
  const totalPages = Math.max(
    1,
    Math.ceil(totalCount / PRO_ORDERS_PAGE_SIZE)
  );
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const paginatedOrders = useMemo(() => {
    const start = (safeCurrentPage - 1) * PRO_ORDERS_PAGE_SIZE;
    return filteredOrders.slice(start, start + PRO_ORDERS_PAGE_SIZE);
  }, [filteredOrders, safeCurrentPage]);

  const kpis = useMemo(() => computeProOrdersKpis(orders), [orders]);

  const setActiveTab = (tab: ProfessionalOrderTabFilter) => {
    dispatch(setProOrdersActiveTab(tab));
  };

  const setSearchQuery = (query: string) => {
    dispatch(setProOrdersSearchQuery(query));
  };

  const setFilters = (nextFilters: OrdersFiltersState) => {
    dispatch(setProOrdersFilters(nextFilters));
  };

  const handleResetFilters = () => {
    dispatch(resetProOrdersFilters());
  };

  const setCurrentPage = (page: number) => {
    dispatch(setProOrdersPage(page));
  };

  const handleViewOrder = (order: ProfessionalOrderItem) => {
    router.push(`/orders/${encodeURIComponent(order.id)}`);
  };

  const handleRowPrimaryAction = async (order: ProfessionalOrderItem) => {
    if (order.status === "pending") {
      dispatch(startProOrderLocal(order.id));
      try {
        await startOrderMutation({ id: order.id }).unwrap();
      } catch {
        // Optimistic local state already updated
      }
      toast.success(`Order #${order.code} started! Now In Progress.`);
      router.push(`/orders/${encodeURIComponent(order.id)}`);
      return;
    }
    if (order.status === "disputed") {
      router.push(`/disputes?search=${encodeURIComponent(order.code)}`);
      return;
    }
    router.push(`/orders/${encodeURIComponent(order.id)}`);
  };

  const handleMessageConsumer = (order: ProfessionalOrderItem) => {
    dispatch(
      openOrCreateConversationLocal({
        participantId:
          order.consumerId ||
          `CON-${order.consumerName.toUpperCase().replace(/\s+/g, "-")}`,
        participantName: order.consumerName,
        participantRole: "Consumer",
        participantLocation: order.consumerLocation,
        avatarUrl: order.consumerAvatarUrl,
        contextTag: `Order #${order.code}`,
      })
    );
    router.push("/messages");
  };

  const handleViewReceipt = (order: ProfessionalOrderItem) => {
    setReceiptData(buildReceiptFromProOrder(order));
  };

  const handleCloseReceipt = () => {
    setReceiptData(null);
  };

  const handleToggleFilters = () => {
    setIsFilterOpen((prev) => !prev);
  };

  const handleExportOrders = () => {
    if (filteredOrders.length === 0) {
      toast.error("No orders match your current filters to export.");
      return;
    }
    const headers = [
      "Order Code",
      "Consumer",
      "Service",
      "Category",
      "Gross Amount",
      "Platform Fee",
      "Net Earnings",
      "Status",
      "Escrow Status",
      "Date",
    ];
    const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;
    const rows = filteredOrders.map((order) =>
      [
        order.code,
        order.consumerName,
        order.serviceTitle,
        order.serviceCategory,
        order.totalAmountFormatted,
        order.platformFeeFormatted,
        order.netEarningsFormatted,
        order.status,
        order.escrowStatus,
        order.dateShort,
      ]
        .map(escapeCsv)
        .join(",")
    );
    const csvContent = [headers.join(","), ...rows].join("\n");
    triggerFileDownload(
      `mykostoma-orders-${new Date().toISOString().slice(0, 10)}.csv`,
      csvContent,
      "text/csv"
    );
    toast.success(`Exported ${filteredOrders.length} orders to CSV.`);
  };

  return {
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    filters,
    setFilters,
    serviceCategoryOptions,
    activeFiltersCount,
    isFilterOpen,
    setIsFilterOpen,
    handleResetFilters,
    currentPage: safeCurrentPage,
    setCurrentPage,
    totalCount,
    totalPages,
    pageSize: PRO_ORDERS_PAGE_SIZE,
    filteredOrders: paginatedOrders,
    isFetching,
    kpis,
    receiptData,
    handleCloseReceipt,
    handleViewReceipt,
    handleMessageConsumer,
    handleViewOrder,
    handleRowPrimaryAction,
    handleToggleFilters,
    handleExportOrders,
  };
}

export function useProfessionalOrderDetailService(orderId = "ORD-2026-001") {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const storeOrders = useAppSelector(selectAllProOrders);

  useGetProfessionalOrderByIdQuery(orderId, { skip: true });
  const [startOrderMutation] = useStartProfessionalOrderMutation();
  const [completeOrderMutation] = useCompleteProfessionalOrderMutation();

  const order = useMemo<ProfessionalOrderItem>(() => {
    return (
      findProfessionalOrderById(storeOrders, orderId) ??
      findProfessionalOrderById(DEFAULT_PROFESSIONAL_ORDERS, orderId) ??
      DEFAULT_PROFESSIONAL_ORDERS[0]
    );
  }, [storeOrders, orderId]);

  const [completionNotes, setCompletionNotes] = useState("");
  const [uploadedDeliverable, setUploadedDeliverable] = useState<{
    name: string;
    size: string;
    type: "pdf" | "image" | "archive";
    dataUrl: string;
  } | null>(null);
  const [consumerProfileOpen, setConsumerProfileOpen] = useState(false);
  const [receiptData, setReceiptData] = useState<ReceiptDocumentData | null>(
    null
  );
  const [policyModal, setPolicyModal] = useState<{
    title: string;
    subtitle: string;
    points: string[];
  } | null>(null);

  const handleBackToOrders = () => {
    router.push("/orders");
  };

  const handleBackToOrderDetail = () => {
    router.push(`/orders/${encodeURIComponent(order.id)}`);
  };

  const handleStartOrder = async () => {
    dispatch(startProOrderLocal(order.id));
    try {
      await startOrderMutation({ id: order.id }).unwrap();
    } catch {
      // Optimistic local state already updated
    }
    toast.success(`Order #${order.code} is now In Progress.`);
  };

  const handleMarkCompleted = async () => {
    if (!uploadedDeliverable && !completionNotes.trim()) {
      toast.error(
        "Please upload final deliverables or add completion notes before submitting."
      );
      return;
    }

    const deliverableName =
      uploadedDeliverable?.name ??
      `${order.code.replace("#", "")}_Final_Deliverable.txt`;
    const noteText =
      completionNotes.trim() ||
      order.completionNote ||
      "Work completed as agreed and submitted for consumer review.";

    dispatch(
      completeProOrderLocal({
        id: order.id,
        completionNote: noteText,
        deliverableName,
        deliverableSize: uploadedDeliverable?.size ?? "2 KB",
        deliverableType: uploadedDeliverable?.type ?? "archive",
        deliverableDataUrl: uploadedDeliverable?.dataUrl,
      })
    );

    try {
      await completeOrderMutation({
        id: order.id,
        completionNote: noteText,
        deliverableName,
      }).unwrap();
    } catch {
      // Optimistic local state already updated
    }
    toast.success(
      `Order #${order.code} submitted for review! The consumer has been notified.`
    );
  };

  const handleUploadDeliverable = (file: File) => {
    if (file.size > 50 * 1024 * 1024) {
      toast.error("Deliverable exceeds the 50MB file limit.");
      return;
    }
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    const deliverableType: "pdf" | "image" | "archive" =
      ext === "pdf"
        ? "pdf"
        : ["png", "jpg", "jpeg", "webp"].includes(ext)
          ? "image"
          : "archive";

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setUploadedDeliverable({
          name: file.name,
          size: formatBytesLabel(file.size),
          type: deliverableType,
          dataUrl: reader.result,
        });
        toast.success(`Attached "${file.name}" (${formatBytesLabel(file.size)}).`);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleMessageConsumer = () => {
    dispatch(
      openOrCreateConversationLocal({
        participantId:
          order.consumerId ||
          `CON-${order.consumerName.toUpperCase().replace(/\s+/g, "-")}`,
        participantName: order.consumerName,
        participantRole: "Consumer",
        participantLocation: order.consumerLocation,
        avatarUrl: order.consumerAvatarUrl,
        contextTag: `Order #${order.code}`,
      })
    );
    router.push("/messages");
  };

  const handleViewConsumerProfile = () => {
    setConsumerProfileOpen(true);
  };

  const handleViewEscrowDetails = () => {
    router.push(`/orders/${encodeURIComponent(order.id)}/status`);
  };

  const handleViewReceipt = () => {
    setReceiptData(buildReceiptFromProOrder(order));
  };

  const handleCloseReceipt = () => {
    setReceiptData(null);
  };

  const handleRaiseDispute = () => {
    if (order.status === "disputed") {
      router.push(`/disputes?search=${encodeURIComponent(order.code)}`);
      return;
    }
    router.push(`/orders/${encodeURIComponent(order.id)}/dispute`);
  };

  const handleLeaveReview = () => {
    if (order.reviewedByPro) {
      router.push("/reviews");
      return;
    }
    router.push(`/orders/${encodeURIComponent(order.id)}/feedback`);
  };

  const handleDownloadAttachment = (fileName: string, dataUrl?: string) => {
    if (dataUrl) {
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success(`Downloaded ${fileName}.`);
      return;
    }

    const summaryContent = [
      `MyKostoma Order Attachment Summary`,
      `==================================`,
      `Order: #${order.code} (${order.serviceTitle})`,
      `Consumer: ${order.consumerName} (${order.consumerLocation})`,
      `Attachment: ${fileName}`,
      `Escrow Ref: ${order.escrowRef}`,
      ``,
      `Requirements:`,
      order.requirementsNote,
    ].join("\n");
    triggerFileDownload(
      fileName.endsWith(".txt") ? fileName : `${fileName}.txt`,
      summaryContent
    );
    toast.success(`Downloaded ${fileName}.`);
  };

  const handleOrderGuidelines = () => {
    setPolicyModal({
      title: "MyKostoma Order Guidelines",
      subtitle: `Best practices for Order #${order.code}`,
      points: [
        "Always confirm requirements and expected milestones in MyKostoma Messages before starting work.",
        "Upload clear deliverable evidence and completion notes before clicking Mark Completed.",
        "Keep all payments and revisions inside MyKostoma Escrow so both you and the client remain protected.",
      ],
    });
  };

  const handleContactSupport = () => {
    dispatch(
      openOrCreateConversationLocal({
        participantId: "SUPPORT-MYKOSTOMA",
        participantHandle: "@mykostoma_support",
        participantName: "MyKostoma Support",
        participantRole: "Support",
        participantVerified: true,
        contextTag: `Escrow #${order.escrowRef}`,
      })
    );
    router.push("/messages");
  };

  const handleReadEscrowPolicy = () => {
    setPolicyModal({
      title: "Escrow Protection Policy",
      subtitle: `Escrow Reference: ${order.escrowRef}`,
      points: [
        "Client funds are verified and locked in MyKostoma Escrow before you begin work.",
        "Standard platform service fee is 10%, deducted only upon settlement.",
        "Funds release automatically 3 days after client confirmation, or 14 days after submission if no dispute is filed.",
      ],
    });
  };

  return {
    order,
    completionNotes,
    setCompletionNotes,
    uploadedDeliverableName: uploadedDeliverable?.name ?? null,
    consumerProfileOpen,
    setConsumerProfileOpen,
    receiptData,
    handleCloseReceipt,
    handleViewReceipt,
    policyModal,
    setPolicyModal,
    handleBackToOrders,
    handleBackToOrderDetail,
    handleStartOrder,
    handleMarkCompleted,
    handleUploadDeliverable,
    handleMessageConsumer,
    handleViewConsumerProfile,
    handleViewEscrowDetails,
    handleRaiseDispute,
    handleLeaveReview,
    handleDownloadAttachment,
    handleOrderGuidelines,
    handleContactSupport,
    handleReadEscrowPolicy,
  };
}

export function useProfessionalOrderDisputeService(orderId = "ORD-2026-001") {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const storeOrders = useAppSelector(selectAllProOrders);
  const currentUser = useAppSelector(selectCurrentUser);
  const [submitDisputeMutation] = useSubmitProfessionalOrderDisputeMutation();

  const order = useMemo<ProfessionalOrderItem>(() => {
    return (
      findProfessionalOrderById(storeOrders, orderId) ??
      findProfessionalOrderById(DEFAULT_PROFESSIONAL_ORDERS, orderId) ??
      DEFAULT_PROFESSIONAL_ORDERS[0]
    );
  }, [storeOrders, orderId]);

  const [values, setValues] = useState<ProfessionalOrderDisputeFormValues>(
    INITIAL_PRO_ORDER_DISPUTE_VALUES
  );
  const [policyModalOpen, setPolicyModalOpen] = useState(false);

  const handleBackToEscrow = () => {
    router.push(`/orders/${encodeURIComponent(order.id)}/status`);
  };

  const handleAddEvidence = (file: File) => {
    if (file.size > 25 * 1024 * 1024) {
      toast.error("File exceeds the 25MB evidence limit.");
      return;
    }
    if (values.evidenceFiles.includes(file.name)) {
      toast.info(`"${file.name}" is already attached.`);
      return;
    }
    setValues((prev) => ({
      ...prev,
      evidenceFiles: [...prev.evidenceFiles, file.name],
    }));
    toast.success(`Added evidence file "${file.name}".`);
  };

  const handleRemoveEvidence = (fileName: string) => {
    setValues((prev) => ({
      ...prev,
      evidenceFiles: prev.evidenceFiles.filter((f) => f !== fileName),
    }));
  };

  const handleSubmitDispute = async () => {
    if (!values.reason) {
      toast.error("Please select a reason for the dispute.");
      return;
    }
    if (values.description.trim().length < 10) {
      toast.error(
        "Please provide a detailed description (at least 10 characters)."
      );
      return;
    }

    const creatorName =
      currentUser?.fullName ||
      (currentUser?.firstName
        ? `${currentUser.firstName} ${currentUser.lastName ?? ""}`.trim()
        : "Adebayo Johnson");
    const newDisputeCode = `DSP-${Math.floor(1000 + Math.random() * 8999)}`;

    dispatch(disputeProOrderLocal(order.id));
    dispatch(
      createDisputeCaseLocal({
        id: newDisputeCode,
        code: newDisputeCode,
        orderId: order.id,
        orderCode: order.code,
        serviceTitle: order.serviceTitle,
        totalAmount: parseOrderAmount(order.totalAmountFormatted),
        consumerName: order.consumerName,
        consumerAvatarUrl: order.consumerAvatarUrl,
        professionalName: creatorName,
        professionalAvatarUrl: currentUser?.avatarUrl,
        creatorRole: "professional",
        creatorName,
        creatorAvatarUrl: currentUser?.avatarUrl,
        reason: values.reason,
        description: values.description.trim(),
        attachments: values.evidenceFiles.map((fileName, idx) => ({
          id: `ev-${Date.now()}-${idx}`,
          label: fileName,
          fileName,
          fileType: /\.(png|jpg|jpeg|webp)$/i.test(fileName)
            ? "image"
            : "document",
          sizeLabel: "Attached",
        })),
      })
    );

    try {
      await submitDisputeMutation({ id: order.id, values }).unwrap();
    } catch {
      // Optimistic local state already updated
    }

    toast.success(
      `Dispute ${newDisputeCode} opened for Order #${order.code}. Escrow funds are frozen pending moderation.`
    );
    router.push(`/orders/${encodeURIComponent(order.id)}`);
  };

  const handleMessageConsumer = () => {
    dispatch(
      openOrCreateConversationLocal({
        participantId:
          order.consumerId ||
          `CON-${order.consumerName.toUpperCase().replace(/\s+/g, "-")}`,
        participantName: order.consumerName,
        participantRole: "Consumer",
        participantLocation: order.consumerLocation,
        avatarUrl: order.consumerAvatarUrl,
        contextTag: `Order #${order.code}`,
      })
    );
    router.push("/messages");
  };

  const handleContactSupport = () => {
    dispatch(
      openOrCreateConversationLocal({
        participantId: "SUPPORT-MYKOSTOMA",
        participantHandle: "@mykostoma_support",
        participantName: "MyKostoma Support",
        participantRole: "Support",
        participantVerified: true,
        contextTag: `Dispute Inquiry • #${order.code}`,
      })
    );
    router.push("/messages");
  };

  return {
    order,
    values,
    setValues,
    policyModalOpen,
    setPolicyModalOpen,
    handleBackToEscrow,
    handleAddEvidence,
    handleRemoveEvidence,
    handleSubmitDispute,
    handleMessageConsumer,
    handleContactSupport,
  };
}

export function useProfessionalOrderReviewService(orderId = "ORD-2026-001") {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const storeOrders = useAppSelector(selectAllProOrders);
  const currentUser = useAppSelector(selectCurrentUser);
  const [submitReviewMutation] = useSubmitProfessionalOrderReviewMutation();

  const order = useMemo<ProfessionalOrderItem>(() => {
    return (
      findProfessionalOrderById(storeOrders, orderId) ??
      findProfessionalOrderById(DEFAULT_PROFESSIONAL_ORDERS, orderId) ??
      DEFAULT_PROFESSIONAL_ORDERS[0]
    );
  }, [storeOrders, orderId]);

  const [values, setValues] = useState<ProfessionalOrderReviewFormValues>(
    INITIAL_PRO_ORDER_REVIEW_VALUES
  );
  const [guidelinesModalOpen, setGuidelinesModalOpen] = useState(false);

  const handleBackToDetail = () => {
    router.push(`/orders/${encodeURIComponent(order.id)}`);
  };

  const handleSubmitReview = async () => {
    if (values.feedback.trim().length < 5) {
      toast.error("Please write a short review before submitting.");
      return;
    }

    const authorName =
      currentUser?.fullName ||
      (currentUser?.firstName
        ? `${currentUser.firstName} ${currentUser.lastName ?? ""}`.trim()
        : "Adebayo Johnson");
    const now = new Date();
    const dateLabel = now.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

    dispatch(markProOrderReviewedLocal(order.id));
    dispatch(
      submitNewReviewLocal({
        completedOrderId: order.id,
        review: {
          id: `rev-pro-${Date.now()}`,
          direction: "given",
          authorName,
          authorRole: "Professional",
          authorAvatarUrl:
            currentUser?.avatarUrl ||
            "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=256&auto=format&fit=crop",
          recipientName: order.consumerName,
          recipientRole: "Consumer",
          recipientAvatarUrl:
            order.consumerAvatarUrl ||
            "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=256&auto=format&fit=crop",
          rating: values.overallRating,
          headline: `${order.serviceTitle} Collaboration`,
          comment: values.feedback.trim(),
          dateLabel,
          createdAtISO: now.toISOString(),
          orderId: order.id,
          orderCode: order.code,
          serviceTitle: order.serviceTitle,
          verifiedPurchase: true,
          locationLabel: order.consumerLocation,
        },
      })
    );

    try {
      await submitReviewMutation({ id: order.id, values }).unwrap();
    } catch {
      // Optimistic local state already updated
    }
    toast.success(
      `Your ${values.overallRating}.0-star review for ${order.consumerName} has been submitted!`
    );
    router.push(`/orders/${encodeURIComponent(order.id)}`);
  };

  const handleMessageConsumer = () => {
    dispatch(
      openOrCreateConversationLocal({
        participantId:
          order.consumerId ||
          `CON-${order.consumerName.toUpperCase().replace(/\s+/g, "-")}`,
        participantName: order.consumerName,
        participantRole: "Consumer",
        participantLocation: order.consumerLocation,
        avatarUrl: order.consumerAvatarUrl,
        contextTag: `Order #${order.code}`,
      })
    );
    router.push("/messages");
  };

  const handleContactSupport = () => {
    dispatch(
      openOrCreateConversationLocal({
        participantId: "SUPPORT-MYKOSTOMA",
        participantHandle: "@mykostoma_support",
        participantName: "MyKostoma Support",
        participantRole: "Support",
        participantVerified: true,
        contextTag: `Review Help • #${order.code}`,
      })
    );
    router.push("/messages");
  };

  return {
    order,
    values,
    setValues,
    guidelinesModalOpen,
    setGuidelinesModalOpen,
    handleBackToDetail,
    handleSubmitReview,
    handleMessageConsumer,
    handleContactSupport,
  };
}

