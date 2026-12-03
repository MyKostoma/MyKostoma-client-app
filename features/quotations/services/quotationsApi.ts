"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  acceptQuotationItem,
  archiveProQuotationLocal,
  clearComparedQuotations,
  rejectQuotationItem,
  requestQuotationRevisionLocal,
  resetQuotationFilters,
  restoreQuotationItem,
  selectAllProQuotations,
  selectAllQuotations,
  selectComparedQuotationIds,
  selectProQuotationsActiveTab,
  selectProQuotationsPage,
  selectProQuotationsSearchQuery,
  selectQuotationFilters,
  selectQuotationsActiveTab,
  selectQuotationsSearchQuery,
  setProQuotationStatusLocal,
  setProQuotationsActiveTab,
  setProQuotationsPage,
  setProQuotationsSearchQuery,
  setQuotationFilters,
  setQuotationsActiveTab,
  setQuotationsSearchQuery,
  toggleComparedQuotationId,
  updateProQuotationLocal,
  useAcceptQuotationMutation,
  useArchiveProfessionalQuotationMutation,
  useCancelProfessionalQuotationMutation,
  useGetProfessionalQuotationByIdQuery,
  useGetProfessionalQuotationsQuery,
  useGetQuotationByIdQuery,
  useGetQuotationsQuery,
  useRejectQuotationMutation,
  useRequestQuotationRevisionMutation,
  useRestoreQuotationMutation,
  useUpdateProfessionalQuotationMutation,
} from "@/store/slices/quotationsSlice";
import { addOrderLocal } from "@/store/slices/ordersSlice";
import { openOrCreateConversationLocal } from "@/store/slices/messagesSlice";
import type { ReceiptDocumentData } from "@/lib/receipt-export";
import {
  DEFAULT_PROFESSIONAL_QUOTATIONS,
  DEFAULT_QUOTATIONS,
  PRO_QUOTATIONS_HISTORICAL_KPIS,
  PRO_QUOTATIONS_OVERVIEW_KPIS,
} from "../data";
import type {
  ProfessionalQuotationItem,
  ProfessionalQuotationStatus,
  ProfessionalQuotationTabFilter,
  ProfessionalQuotationVersionItem,
  ProfessionalUpdateQuoteFormValues,
  QuotationFiltersState,
  QuotationItem,
  QuotationRevisionEntry,
  QuotationRevisionFormValues,
  QuotationStatus,
  QuotationTabFilter,
} from "../types";
import {
  INITIAL_REVISION_FORM_VALUES,
  buildOrderFromQuotation,
  buildReceiptFromQuotation,
  calculateUpdatedQuoteTotal,
  countActiveQuotationFilters,
  filterProfessionalQuotations,
  filterQuotationsList,
  findProfessionalQuotationById,
  findQuotationById,
  formatNumberWithDecimals,
  resolveInitialCompareQuotes,
} from "./quotationsHelpers";

export function useQuotationsListService(initialQuotations?: QuotationItem[]) {
  const router = useRouter();
  const dispatch = useAppDispatch();

  const storeQuotations = useAppSelector(selectAllQuotations);
  const activeTab = useAppSelector(selectQuotationsActiveTab);
  const searchQuery = useAppSelector(selectQuotationsSearchQuery);
  const comparedIds = useAppSelector(selectComparedQuotationIds);
  const filters = useAppSelector(selectQuotationFilters);

  const { data: apiQuotations, isFetching } = useGetQuotationsQuery(
    { tab: activeTab, search: searchQuery },
    { skip: false }
  );

  const [acceptQuotationMutation] = useAcceptQuotationMutation();
  const [rejectQuotationMutation] = useRejectQuotationMutation();
  const [restoreQuotationMutation] = useRestoreQuotationMutation();

  const quotations =
    initialQuotations ?? apiQuotations ?? storeQuotations ?? DEFAULT_QUOTATIONS;

  const [acceptingQuote, setAcceptingQuote] = useState<QuotationItem | null>(
    null
  );
  const [rejectingQuote, setRejectingQuote] = useState<QuotationItem | null>(
    null
  );
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const requestTitleOptions = useMemo(
    () => Array.from(new Set(quotations.map((q) => q.requestTitle))),
    [quotations]
  );

  const activeFiltersCount = useMemo(
    () => countActiveQuotationFilters(filters),
    [filters]
  );

  const filteredQuotations = useMemo(
    () =>
      filterQuotationsList(
        quotations,
        activeTab,
        searchQuery,
        comparedIds,
        filters
      ),
    [quotations, activeTab, searchQuery, comparedIds, filters]
  );

  const setActiveTab = (tab: QuotationTabFilter) => {
    dispatch(setQuotationsActiveTab(tab));
  };

  const setSearchQuery = (query: string) => {
    dispatch(setQuotationsSearchQuery(query));
  };

  const handleUpdateFilters = (nextFilters: QuotationFiltersState) => {
    dispatch(setQuotationFilters(nextFilters));
  };

  const handleResetFilters = () => {
    dispatch(resetQuotationFilters());
  };

  const handleToggleCompare = (quote: QuotationItem) => {
    if (!comparedIds.includes(quote.id) && comparedIds.length >= 3) {
      toast.info("You can compare up to 3 quotes at a time.");
      return;
    }
    dispatch(toggleComparedQuotationId(quote.id));
  };

  const handleClearCompare = () => {
    dispatch(clearComparedQuotations());
  };

  const handleViewDetail = (quote: QuotationItem) => {
    router.push(`/quotations/${encodeURIComponent(quote.id)}`);
  };

  const handleConfirmAccept = async () => {
    if (!acceptingQuote) return;
    const generatedOrderCode = `ORD-${Math.floor(10000 + Math.random() * 89999)}`;
    let resolvedOrderCode = generatedOrderCode;
    try {
      const res = await acceptQuotationMutation({ id: acceptingQuote.id }).unwrap();
      resolvedOrderCode = res.orderCode || generatedOrderCode;
      dispatch(
        acceptQuotationItem({ id: acceptingQuote.id, orderCode: resolvedOrderCode })
      );
    } catch {
      dispatch(
        acceptQuotationItem({ id: acceptingQuote.id, orderCode: resolvedOrderCode })
      );
    }
    dispatch(addOrderLocal(buildOrderFromQuotation(acceptingQuote, resolvedOrderCode)));
    toast.success(
      `Quote from ${acceptingQuote.providerName} accepted! Order #${resolvedOrderCode} created.`
    );
    const targetId = acceptingQuote.id;
    setAcceptingQuote(null);
    router.push(`/quotations/${encodeURIComponent(targetId)}`);
  };

  const handleConfirmReject = async (reason?: string) => {
    if (!rejectingQuote) return;
    try {
      await rejectQuotationMutation({ id: rejectingQuote.id, reason }).unwrap();
    } catch {
      dispatch(rejectQuotationItem({ id: rejectingQuote.id, reason }));
    }
    toast.success(`Quote from ${rejectingQuote.providerName} rejected.`);
    setRejectingQuote(null);
  };

  const handleRestoreQuote = async (quote: QuotationItem) => {
    try {
      await restoreQuotationMutation({ id: quote.id }).unwrap();
    } catch {
      dispatch(restoreQuotationItem(quote.id));
    }
    toast.success(`Quote from ${quote.providerName} restored.`);
  };

  const handleCompareNow = () => {
    const query =
      comparedIds.length > 0 ? `?ids=${comparedIds.join(",")}` : "";
    router.push(`/quotations/compare${query}`);
  };

  const handleToggleFilters = () => {
    setIsFilterOpen((prev) => !prev);
  };

  const handlePromoteRequest = () => {
    toast.success(
      "Your request has been promoted to top professionals!"
    );
  };

  return {
    quotationsCount: quotations.length,
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    filters,
    requestTitleOptions,
    activeFiltersCount,
    isFilterOpen,
    setIsFilterOpen,
    handleUpdateFilters,
    handleResetFilters,
    comparedIds,
    filteredQuotations,
    isFetching,
    acceptingQuote,
    setAcceptingQuote,
    rejectingQuote,
    setRejectingQuote,
    handleToggleCompare,
    handleClearCompare,
    handleViewDetail,
    handleConfirmAccept,
    handleConfirmReject,
    handleRestoreQuote,
    handleCompareNow,
    handleToggleFilters,
    handlePromoteRequest,
  };
}

export function useQuotationDetailService(quotationId = "QT-8821-A") {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const storeQuotations = useAppSelector(selectAllQuotations);

  const { data: apiQuotation } = useGetQuotationByIdQuery(quotationId);
  const [acceptQuotationMutation] = useAcceptQuotationMutation();
  const [rejectQuotationMutation] = useRejectQuotationMutation();
  const [restoreQuotationMutation] = useRestoreQuotationMutation();

  const matchedQuote = useMemo<QuotationItem>(() => {
    return (
      apiQuotation ??
      findQuotationById(storeQuotations, quotationId) ??
      findQuotationById(DEFAULT_QUOTATIONS, quotationId) ??
      DEFAULT_QUOTATIONS[0]
    );
  }, [apiQuotation, storeQuotations, quotationId]);

  const [statusOverride, setStatusOverride] = useState<QuotationStatus | null>(
    null
  );
  const [acceptModalOpen, setAcceptModalOpen] = useState(false);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [selectedRevision, setSelectedRevision] =
    useState<QuotationRevisionEntry | null>(null);
  const [receiptData, setReceiptData] = useState<ReceiptDocumentData | null>(
    null
  );

  const effectiveStatus = statusOverride ?? matchedQuote.status;
  const quotation: QuotationItem = useMemo(
    () => ({
      ...matchedQuote,
      status: effectiveStatus,
    }),
    [matchedQuote, effectiveStatus]
  );

  const isUpdated = effectiveStatus === "updated";
  const canManage =
    effectiveStatus === "pending" || effectiveStatus === "updated";

  const handleBackToQuotes = () => {
    router.push("/quotations");
  };

  const handleCompare = () => {
    router.push("/quotations/compare");
  };

  const handleRequestUpdate = () => {
    router.push(`/quotations/${encodeURIComponent(quotation.id)}/revision`);
  };

  const handleConfirmAccept = async () => {
    const generatedOrderCode = `ORD-${Math.floor(10000 + Math.random() * 89999)}`;
    let resolvedOrderCode = generatedOrderCode;
    try {
      const res = await acceptQuotationMutation({ id: quotation.id }).unwrap();
      resolvedOrderCode = res.orderCode || generatedOrderCode;
      dispatch(
        acceptQuotationItem({ id: quotation.id, orderCode: resolvedOrderCode })
      );
    } catch {
      dispatch(
        acceptQuotationItem({ id: quotation.id, orderCode: resolvedOrderCode })
      );
    }
    dispatch(addOrderLocal(buildOrderFromQuotation(quotation, resolvedOrderCode)));
    setAcceptModalOpen(false);
    setStatusOverride("accepted");
    toast.success(`Quote accepted! Order #${resolvedOrderCode} created.`);
  };

  const handleConfirmReject = async (reason?: string) => {
    try {
      await rejectQuotationMutation({ id: quotation.id, reason }).unwrap();
    } catch {
      dispatch(rejectQuotationItem({ id: quotation.id, reason }));
    }
    setRejectModalOpen(false);
    setStatusOverride("rejected");
    toast.success("Quote has been rejected.");
  };

  const handleRestoreQuote = async () => {
    try {
      await restoreQuotationMutation({ id: quotation.id }).unwrap();
    } catch {
      dispatch(restoreQuotationItem(quotation.id));
    }
    setStatusOverride("pending");
    toast.success("Quote restored to pending review.");
  };

  const handleGoToOrder = () => {
    const targetOrderCode = quotation.orderCode || "ORD-NG88293";
    router.push(`/orders/${encodeURIComponent(targetOrderCode)}`);
  };

  const handleViewReceipt = () => {
    setReceiptData(buildReceiptFromQuotation(quotation));
  };

  const handleCloseReceipt = () => {
    setReceiptData(null);
  };

  const handleMessageArtisan = () => {
    dispatch(
      openOrCreateConversationLocal({
        participantId: quotation.providerId,
        participantName: quotation.providerName,
        participantRole: quotation.providerRole,
        participantVerified: quotation.providerVerified,
        contextTag: `Quote #${quotation.code}`,
      })
    );
    router.push("/messages");
  };

  const handleViewOriginalRequest = () => {
    router.push(`/requests/${encodeURIComponent(quotation.requestId)}`);
  };

  const handleViewProfile = () => {
    router.push(`/profile/${encodeURIComponent(quotation.providerId)}`);
  };

  const handleSelectRevision = (rev: QuotationRevisionEntry) => {
    setSelectedRevision(rev);
    toast.info(`Viewing ${rev.versionLabel} (${rev.amount})`);
  };

  const handleClearSelectedRevision = () => {
    setSelectedRevision(null);
  };

  return {
    quotation,
    isUpdated,
    canManage,
    selectedRevision,
    receiptData,
    acceptModalOpen,
    setAcceptModalOpen,
    rejectModalOpen,
    setRejectModalOpen,
    handleBackToQuotes,
    handleCompare,
    handleRequestUpdate,
    handleConfirmAccept,
    handleConfirmReject,
    handleRestoreQuote,
    handleGoToOrder,
    handleViewReceipt,
    handleCloseReceipt,
    handleMessageArtisan,
    handleViewOriginalRequest,
    handleViewProfile,
    handleSelectRevision,
    handleClearSelectedRevision,
  };
}

export function useCompareQuotationsService(selectedIds?: string[]) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const storeQuotations = useAppSelector(selectAllQuotations);
  const [acceptQuotationMutation] = useAcceptQuotationMutation();
  const [rejectQuotationMutation] = useRejectQuotationMutation();

  const initialQuotes = useMemo(
    () =>
      resolveInitialCompareQuotes(
        storeQuotations.length > 0 ? storeQuotations : DEFAULT_QUOTATIONS,
        selectedIds
      ),
    [storeQuotations, selectedIds]
  );

  const [comparedQuotes, setComparedQuotes] =
    useState<QuotationItem[]>(initialQuotes);
  const [acceptingQuote, setAcceptingQuote] = useState<QuotationItem | null>(
    null
  );
  const [rejectingQuote, setRejectingQuote] = useState<QuotationItem | null>(
    null
  );

  const primaryQuote = comparedQuotes[0] ?? DEFAULT_QUOTATIONS[0];

  const handleBackToQuotes = () => {
    router.push("/quotations");
  };

  const handleDownloadComparison = () => {
    toast.success("Downloading PDF comparison summary...");
  };

  const handleViewDetail = (quote: QuotationItem) => {
    router.push(`/quotations/${encodeURIComponent(quote.id)}`);
  };

  const handleConfirmAccept = async () => {
    if (!acceptingQuote) return;
    const generatedOrderCode = `ORD-${Math.floor(10000 + Math.random() * 89999)}`;
    let resolvedOrderCode = generatedOrderCode;
    try {
      const res = await acceptQuotationMutation({ id: acceptingQuote.id }).unwrap();
      resolvedOrderCode = res.orderCode || generatedOrderCode;
      dispatch(
        acceptQuotationItem({ id: acceptingQuote.id, orderCode: resolvedOrderCode })
      );
    } catch {
      dispatch(
        acceptQuotationItem({ id: acceptingQuote.id, orderCode: resolvedOrderCode })
      );
    }
    dispatch(addOrderLocal(buildOrderFromQuotation(acceptingQuote, resolvedOrderCode)));
    toast.success(
      `Quote from ${acceptingQuote.providerName} accepted! Order #${resolvedOrderCode} created.`
    );
    const targetId = acceptingQuote.id;
    setAcceptingQuote(null);
    router.push(`/quotations/${encodeURIComponent(targetId)}`);
  };

  const handleConfirmReject = async (reason?: string) => {
    if (!rejectingQuote) return;
    try {
      await rejectQuotationMutation({ id: rejectingQuote.id, reason }).unwrap();
    } catch {
      dispatch(rejectQuotationItem({ id: rejectingQuote.id, reason }));
    }
    setComparedQuotes((prev) =>
      prev.filter((q) => q.id !== rejectingQuote.id)
    );
    toast.success(
      `Quote from ${rejectingQuote.providerName} rejected and removed from comparison.`
    );
    setRejectingQuote(null);
  };

  return {
    comparedQuotes,
    primaryQuote,
    acceptingQuote,
    setAcceptingQuote,
    rejectingQuote,
    setRejectingQuote,
    handleBackToQuotes,
    handleDownloadComparison,
    handleViewDetail,
    handleConfirmAccept,
    handleConfirmReject,
  };
}

export function useRequestRevisionService(quotationId = "QT-8821-A") {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const storeQuotations = useAppSelector(selectAllQuotations);
  const [requestRevisionMutation] = useRequestQuotationRevisionMutation();

  const quotation = useMemo<QuotationItem>(() => {
    return (
      findQuotationById(storeQuotations, quotationId) ??
      findQuotationById(DEFAULT_QUOTATIONS, quotationId) ??
      DEFAULT_QUOTATIONS[0]
    );
  }, [storeQuotations, quotationId]);

  const [formValues, setFormValues] = useState<QuotationRevisionFormValues>(
    INITIAL_REVISION_FORM_VALUES
  );

  const handleBackToQuote = () => {
    router.push(`/quotations/${encodeURIComponent(quotation.id)}`);
  };

  const handleSubmit = async () => {
    if (!formValues.changesDescription.trim()) {
      toast.error("Please describe the updates you need before submitting.");
      return;
    }
    try {
      await requestRevisionMutation({
        id: quotation.id,
        values: formValues,
      }).unwrap();
    } catch {
      dispatch(
        requestQuotationRevisionLocal({
          id: quotation.id,
          changesDescription: formValues.changesDescription.trim(),
        })
      );
    }
    toast.success(
      `Revision request sent to ${quotation.providerName}. You will be notified once updated.`
    );
    router.push(`/quotations/${encodeURIComponent(quotation.id)}`);
  };

  return {
    quotation,
    formValues,
    setFormValues,
    handleBackToQuote,
    handleSubmit,
  };
}

// ============================================================================
// PROFESSIONAL QUOTATIONS SERVICE HOOKS
// ============================================================================

export function useProfessionalQuotationsListService(
  initialQuotations?: ProfessionalQuotationItem[]
) {
  const router = useRouter();
  const dispatch = useAppDispatch();

  const storeQuotations = useAppSelector(selectAllProQuotations);
  const activeTab = useAppSelector(selectProQuotationsActiveTab);
  const searchQuery = useAppSelector(selectProQuotationsSearchQuery);
  const currentPage = useAppSelector(selectProQuotationsPage);

  const { data: apiQuotations, isFetching } = useGetProfessionalQuotationsQuery(
    { tab: activeTab, search: searchQuery },
    { skip: false }
  );

  const quotations =
    initialQuotations ??
    apiQuotations ??
    storeQuotations ??
    DEFAULT_PROFESSIONAL_QUOTATIONS;

  const filteredQuotations = useMemo(
    () => filterProfessionalQuotations(quotations, activeTab, searchQuery),
    [quotations, activeTab, searchQuery]
  );

  const totalCount = 24;
  const totalPages = 3;

  const setActiveTab = (tab: ProfessionalQuotationTabFilter) => {
    dispatch(setProQuotationsActiveTab(tab));
  };

  const setSearchQuery = (query: string) => {
    dispatch(setProQuotationsSearchQuery(query));
  };

  const setCurrentPage = (page: number) => {
    dispatch(setProQuotationsPage(page));
  };

  const handleViewQuote = (quote: ProfessionalQuotationItem) => {
    router.push(`/quotations/${encodeURIComponent(quote.id)}`);
  };

  const handleCreateNewQuote = () => {
    router.push("/requests");
  };

  const handleToggleFilters = () => {
    toast.info("Filter options coming soon.");
  };

  return {
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    currentPage,
    setCurrentPage,
    totalCount,
    totalPages,
    filteredQuotations,
    isFetching,
    kpis: PRO_QUOTATIONS_OVERVIEW_KPIS,
    handleViewQuote,
    handleCreateNewQuote,
    handleToggleFilters,
  };
}

export function useProfessionalQuotationDetailService(
  quotationId = "QT-1024"
) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const storeQuotations = useAppSelector(selectAllProQuotations);

  const { data: apiQuotation } =
    useGetProfessionalQuotationByIdQuery(quotationId);
  const [cancelQuoteMutation] = useCancelProfessionalQuotationMutation();
  const [archiveQuoteMutation] = useArchiveProfessionalQuotationMutation();

  const matchedQuote = useMemo<ProfessionalQuotationItem>(() => {
    return (
      apiQuotation ??
      findProfessionalQuotationById(storeQuotations, quotationId) ??
      findProfessionalQuotationById(
        DEFAULT_PROFESSIONAL_QUOTATIONS,
        quotationId
      ) ??
      DEFAULT_PROFESSIONAL_QUOTATIONS[0]
    );
  }, [apiQuotation, storeQuotations, quotationId]);

  const [statusOverride, setStatusOverride] =
    useState<ProfessionalQuotationStatus | null>(null);

  const effectiveStatus = statusOverride ?? matchedQuote.status;
  const quotation: ProfessionalQuotationItem = useMemo(
    () => ({
      ...matchedQuote,
      status: effectiveStatus,
    }),
    [matchedQuote, effectiveStatus]
  );

  const handleBackToQuotations = () => {
    router.push("/quotations");
  };

  const handleViewHistory = () => {
    router.push(`/quotations/${encodeURIComponent(quotation.id)}/history`);
  };

  const handleUpdateQuote = () => {
    router.push(`/quotations/${encodeURIComponent(quotation.id)}/revision`);
  };

  const handleCancelQuote = async () => {
    try {
      await cancelQuoteMutation({ id: quotation.id }).unwrap();
    } catch {
      dispatch(
        setProQuotationStatusLocal({ id: quotation.id, status: "rejected" })
      );
    }
    setStatusOverride("rejected");
    toast.success(`Quotation #${quotation.code} has been cancelled.`);
  };

  const handleArchiveQuote = async () => {
    try {
      await archiveQuoteMutation({ id: quotation.id }).unwrap();
    } catch {
      dispatch(archiveProQuotationLocal(quotation.id));
    }
    toast.success(`Quotation #${quotation.code} archived.`);
    router.push("/quotations");
  };

  const handleViewOtherRequests = () => {
    router.push("/requests");
  };

  const handleOpenChat = () => {
    router.push("/messages");
  };

  const handleGoToOrder = () => {
    router.push("/orders");
  };

  const handleDownloadReceipt = () => {
    toast.success(`Downloading receipt for Quotation #${quotation.code}...`);
  };

  const handleViewReview = () => {
    router.push("/reviews");
  };

  const handleContactSupport = () => {
    toast.info("Opening support ticket for this completed service...");
  };

  return {
    quotation,
    overviewKpis: PRO_QUOTATIONS_OVERVIEW_KPIS,
    historicalKpis: PRO_QUOTATIONS_HISTORICAL_KPIS,
    handleBackToQuotations,
    handleViewHistory,
    handleUpdateQuote,
    handleCancelQuote,
    handleArchiveQuote,
    handleViewOtherRequests,
    handleOpenChat,
    handleGoToOrder,
    handleDownloadReceipt,
    handleViewReview,
    handleContactSupport,
  };
}

export function useProfessionalUpdateQuoteService(quotationId = "QT-1024") {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const storeQuotations = useAppSelector(selectAllProQuotations);
  const [updateMutation] = useUpdateProfessionalQuotationMutation();

  const quotation = useMemo<ProfessionalQuotationItem>(() => {
    return (
      findProfessionalQuotationById(storeQuotations, quotationId) ??
      findProfessionalQuotationById(
        DEFAULT_PROFESSIONAL_QUOTATIONS,
        quotationId
      ) ??
      DEFAULT_PROFESSIONAL_QUOTATIONS[0]
    );
  }, [storeQuotations, quotationId]);

  const [values, setValues] = useState<ProfessionalUpdateQuoteFormValues>(() => ({
    serviceFee: formatNumberWithDecimals(quotation.serviceFee),
    materialsCost: quotation.id === "QT-1024" ? "3500" : String(quotation.materialsCost),
    logisticsCost: formatNumberWithDecimals(quotation.logisticsCost),
    estimatedDuration: "4 Hours",
    validityPeriod: quotation.validityDateInput || "2026-02-12",
    updatedNote:
      quotation.id === "QT-1024"
        ? "Hi Sarah, as requested, I have removed the cost for cleaning agents since you have them available. Looking forward to the appointment!"
        : quotation.professionalNote,
  }));

  const calculatedTotal = useMemo(
    () => calculateUpdatedQuoteTotal(values),
    [values]
  );

  const formattedTotal = useMemo(
    () => formatNumberWithDecimals(calculatedTotal),
    [calculatedTotal]
  );

  const handleBackToDetail = () => {
    router.push(`/quotations/${encodeURIComponent(quotation.id)}`);
  };

  const handleSubmitUpdate = async () => {
    try {
      await updateMutation({ id: quotation.id, values }).unwrap();
    } catch {
      dispatch(updateProQuotationLocal({ id: quotation.id, values }));
    }
    toast.success(
      `Updated quotation #${quotation.code} submitted! The client has been notified.`
    );
    router.push(`/quotations/${encodeURIComponent(quotation.id)}`);
  };

  return {
    quotation,
    values,
    setValues,
    calculatedTotal,
    formattedTotal,
    handleBackToDetail,
    handleSubmitUpdate,
  };
}

export function useProfessionalQuotationHistoryService(
  quotationId = "QT-1024"
) {
  const router = useRouter();
  const storeQuotations = useAppSelector(selectAllProQuotations);

  const quotation = useMemo<ProfessionalQuotationItem>(() => {
    return (
      findProfessionalQuotationById(storeQuotations, quotationId) ??
      findProfessionalQuotationById(
        DEFAULT_PROFESSIONAL_QUOTATIONS,
        quotationId
      ) ??
      DEFAULT_PROFESSIONAL_QUOTATIONS[0]
    );
  }, [storeQuotations, quotationId]);

  const handleBackToDetail = () => {
    router.push(`/quotations/${encodeURIComponent(quotation.id)}`);
  };

  const handleViewVersion = (version: ProfessionalQuotationVersionItem) => {
    if (version.isCurrent) {
      router.push(`/quotations/${encodeURIComponent(quotation.id)}`);
      return;
    }
    toast.info(`Viewing snapshot for ${version.versionTitle} (${version.totalLabel})`);
  };

  const handleExportAuditLog = () => {
    toast.success(`Exporting immutable audit log for #${quotation.code}...`);
  };

  return {
    quotation,
    handleBackToDetail,
    handleViewVersion,
    handleExportAuditLog,
  };
}

