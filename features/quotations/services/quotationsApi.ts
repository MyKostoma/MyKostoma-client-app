"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { selectCurrentUser } from "@/store/slices/authSlice";
import {
  acceptQuotationItem,
  archiveProQuotationLocal,
  clearComparedQuotations,
  rejectQuotationItem,
  requestQuotationRevisionLocal,
  resetProQuotationFilters,
  resetQuotationFilters,
  restoreQuotationItem,
  selectAllProQuotations,
  selectAllQuotations,
  selectComparedQuotationIds,
  selectProArchivedQuotationIds,
  selectProQuotationFilters,
  selectProQuotationsActiveTab,
  selectProQuotationsPage,
  selectProQuotationsSearchQuery,
  selectQuotationFilters,
  selectQuotationsActiveTab,
  selectQuotationsSearchQuery,
  setProQuotationFilters,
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
  buildReceiptFromProQuotation,
  buildReceiptFromQuotation,
  calculateUpdatedQuoteTotal,
  computeProQuotationHistoricalKpis,
  computeProQuotationOverviewKpis,
  countActiveProQuotationFilters,
  countActiveQuotationFilters,
  DEFAULT_QUOTATION_FILTERS,
  filterProfessionalQuotations,
  filterQuotationsList,
  findProfessionalQuotationById,
  findQuotationById,
  formatNumberWithDecimals,
  parseCurrencyNumber,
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
  const archivedIds = useAppSelector(selectProArchivedQuotationIds);
  const activeTab = useAppSelector(selectProQuotationsActiveTab);
  const searchQuery = useAppSelector(selectProQuotationsSearchQuery);
  const filters = useAppSelector(selectProQuotationFilters);
  const currentPage = useAppSelector(selectProQuotationsPage);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const { data: apiQuotations, isFetching } = useGetProfessionalQuotationsQuery(
    { tab: activeTab, search: searchQuery },
    { skip: true }
  );

  const baseQuotations = useMemo(() => {
    const raw =
      initialQuotations ??
      apiQuotations ??
      storeQuotations ??
      DEFAULT_PROFESSIONAL_QUOTATIONS;
    return raw.filter(
      (q) =>
        !archivedIds.some(
          (id) =>
            id.toLowerCase() === q.id.toLowerCase() ||
            id.toLowerCase() === q.code.toLowerCase()
        )
    );
  }, [initialQuotations, apiQuotations, storeQuotations, archivedIds]);

  const serviceOptions = useMemo(
    () =>
      Array.from(
        new Set(baseQuotations.map((q) => q.serviceRequested).filter(Boolean))
      ),
    [baseQuotations]
  );

  const filteredQuotations = useMemo(
    () =>
      filterProfessionalQuotations(
        baseQuotations,
        activeTab,
        searchQuery,
        filters
      ),
    [baseQuotations, activeTab, searchQuery, filters]
  );

  const PAGE_SIZE = 5;
  const totalCount = filteredQuotations.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const paginatedQuotations = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredQuotations.slice(start, start + PAGE_SIZE);
  }, [filteredQuotations, safePage]);

  const activeFiltersCount = useMemo(
    () => countActiveProQuotationFilters(filters),
    [filters]
  );

  const kpis = useMemo(
    () =>
      baseQuotations.length > 0
        ? computeProQuotationOverviewKpis(baseQuotations)
        : PRO_QUOTATIONS_OVERVIEW_KPIS,
    [baseQuotations]
  );

  const setActiveTab = (tab: ProfessionalQuotationTabFilter) => {
    dispatch(setProQuotationsActiveTab(tab));
  };

  const setSearchQuery = (query: string) => {
    dispatch(setProQuotationsSearchQuery(query));
  };

  const setCurrentPage = (page: number) => {
    dispatch(setProQuotationsPage(page));
  };

  const handleUpdateFilters = (next: QuotationFiltersState) => {
    dispatch(setProQuotationFilters(next));
  };

  const handleResetFilters = () => {
    dispatch(resetProQuotationFilters());
    toast.info("Quotation filters reset.");
  };

  const handleViewQuote = (quote: ProfessionalQuotationItem) => {
    router.push(`/quotations/${encodeURIComponent(quote.id)}`);
  };

  const handleMessageClient = (quote: ProfessionalQuotationItem) => {
    dispatch(
      openOrCreateConversationLocal({
        participantId: `consumer-${quote.consumerName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")}`,
        participantName: quote.consumerName,
        participantRole: "Client",
        participantLocation: quote.location,
        participantVerified: true,
        contextTag: `Quotation #${quote.code}`,
      })
    );
    router.push("/messages");
  };

  const handleCreateNewQuote = () => {
    router.push("/requests");
  };

  const handleToggleFilters = () => {
    setIsFilterOpen((prev) => !prev);
  };

  return {
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    filters,
    serviceOptions,
    activeFiltersCount,
    isFilterOpen,
    setIsFilterOpen,
    handleUpdateFilters,
    handleResetFilters,
    currentPage: safePage,
    setCurrentPage,
    totalCount,
    totalPages,
    filteredQuotations: paginatedQuotations,
    isFetching,
    kpis,
    handleViewQuote,
    handleMessageClient,
    handleCreateNewQuote,
    handleToggleFilters,
  };
}

export function useProfessionalQuotationDetailService(
  quotationId = "QT-1024"
) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const currentUser = useAppSelector(selectCurrentUser);
  const storeQuotations = useAppSelector(selectAllProQuotations);
  const archivedIds = useAppSelector(selectProArchivedQuotationIds);

  const { data: apiQuotation } = useGetProfessionalQuotationByIdQuery(
    quotationId,
    { skip: true }
  );
  const [cancelQuoteMutation] = useCancelProfessionalQuotationMutation();
  const [archiveQuoteMutation] = useArchiveProfessionalQuotationMutation();

  const isArchived = archivedIds.some(
    (id) => id.toLowerCase() === quotationId.toLowerCase()
  );

  const matchedQuote = useMemo<ProfessionalQuotationItem | null>(() => {
    if (isArchived) return null;
    const found =
      apiQuotation ??
      findProfessionalQuotationById(storeQuotations, quotationId) ??
      findProfessionalQuotationById(
        DEFAULT_PROFESSIONAL_QUOTATIONS,
        quotationId
      );
    return found ?? null;
  }, [apiQuotation, isArchived, storeQuotations, quotationId]);

  const [statusOverride, setStatusOverride] =
    useState<ProfessionalQuotationStatus | null>(null);
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);

  useEffect(() => {
    setStatusOverride(null);
  }, [quotationId]);

  const baseQuotation = matchedQuote ?? DEFAULT_PROFESSIONAL_QUOTATIONS[0];
  const effectiveStatus = statusOverride ?? baseQuotation.status;
  const quotation: ProfessionalQuotationItem = useMemo(
    () => ({
      ...baseQuotation,
      status: effectiveStatus,
    }),
    [baseQuotation, effectiveStatus]
  );

  const overviewKpis = useMemo(
    () => computeProQuotationOverviewKpis(storeQuotations),
    [storeQuotations]
  );

  const historicalKpis = useMemo(
    () => computeProQuotationHistoricalKpis(storeQuotations),
    [storeQuotations]
  );

  const receiptData: ReceiptDocumentData = useMemo(
    () =>
      buildReceiptFromProQuotation(
        quotation,
        currentUser?.fullName || "MyKostoma Professional"
      ),
    [currentUser?.fullName, quotation]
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
      // Fallback handled unconditionally below
    }
    dispatch(
      setProQuotationStatusLocal({
        id: quotation.id,
        status: "rejected",
        cancelledByPro: true,
      })
    );
    setStatusOverride("rejected");
    toast.success(`Quotation #${quotation.code} has been cancelled.`);
  };

  const handleArchiveQuote = async () => {
    try {
      await archiveQuoteMutation({ id: quotation.id }).unwrap();
    } catch {
      // Fallback handled unconditionally below
    }
    dispatch(archiveProQuotationLocal(quotation.id));
    toast.success(`Quotation #${quotation.code} archived.`);
    router.push("/quotations");
  };

  const handleViewOtherRequests = () => {
    router.push("/requests");
  };

  const handleOpenChat = () => {
    dispatch(
      openOrCreateConversationLocal({
        participantId: `consumer-${quotation.consumerName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")}`,
        participantName: quotation.consumerName,
        participantRole: "Client",
        participantLocation: quotation.location,
        participantVerified: true,
        contextTag: `Quotation #${quotation.code}`,
      })
    );
    router.push("/messages");
  };

  const handleGoToOrder = () => {
    const orderCode = quotation.orderCode || "ORD-2026-001";
    router.push(`/orders/${encodeURIComponent(orderCode)}`);
  };

  const handleDownloadReceipt = () => {
    setIsReceiptOpen(true);
  };

  const handleViewReview = () => {
    router.push("/reviews");
  };

  const handleContactSupport = () => {
    dispatch(
      openOrCreateConversationLocal({
        participantId: "mykostoma-support",
        participantHandle: "@mykostoma_support",
        participantName: "MyKostoma Support",
        participantRole: "Resolution & Billing Desk",
        participantVerified: true,
        contextTag: `Quotation #${quotation.code}`,
      })
    );
    router.push("/messages");
  };

  return {
    isArchivedOrMissing: matchedQuote === null,
    quotation,
    overviewKpis:
      storeQuotations.length > 0
        ? overviewKpis
        : PRO_QUOTATIONS_OVERVIEW_KPIS,
    historicalKpis:
      storeQuotations.length > 0
        ? historicalKpis
        : PRO_QUOTATIONS_HISTORICAL_KPIS,
    receiptData,
    isReceiptOpen,
    setIsReceiptOpen,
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

  const buildInitialUpdateValues = (
    q: ProfessionalQuotationItem
  ): ProfessionalUpdateQuoteFormValues => ({
    serviceFee: formatNumberWithDecimals(q.serviceFee),
    materialsCost: formatNumberWithDecimals(q.materialsCost),
    logisticsCost: formatNumberWithDecimals(q.logisticsCost),
    estimatedDuration: q.duration || "4 hours",
    validityPeriod: q.validityDateInput || "2026-02-12",
    updatedNote: q.professionalNote || "",
  });

  const [values, setValues] = useState<ProfessionalUpdateQuoteFormValues>(
    () => buildInitialUpdateValues(quotation)
  );

  useEffect(() => {
    setValues(buildInitialUpdateValues(quotation));
  }, [quotation.id]);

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
    if (parseCurrencyNumber(values.serviceFee) <= 0 || calculatedTotal <= 0) {
      toast.error("Please enter a valid positive Service Fee and Total Price.");
      return;
    }
    if (!values.updatedNote.trim()) {
      toast.error("Please include a brief note explaining your update.");
      return;
    }
    try {
      await updateMutation({ id: quotation.id, values }).unwrap();
    } catch {
      // Fallback handled unconditionally below
    }
    dispatch(updateProQuotationLocal({ id: quotation.id, values }));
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
  const [selectedSnapshot, setSelectedSnapshot] =
    useState<ProfessionalQuotationVersionItem | null>(null);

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
    setSelectedSnapshot(version);
  };

  const handleExportAuditLog = () => {
    const lines = [
      `MyKostoma Quotation Audit Log — #${quotation.code}`,
      `Title: ${quotation.title}`,
      `Client: ${quotation.consumerName}`,
      `Current Status: ${quotation.status.toUpperCase()}`,
      `Current Total: ${quotation.totalAmountFormatted}`,
      `Exported: ${new Date().toISOString()}`,
      "",
      "--- REVISION TIMELINE ---",
      ...quotation.versions.map(
        (v, idx) =>
          `\n[${idx + 1}] ${v.versionTitle} (${v.badgeLabel})\nTimestamp: ${v.timestampLabel}\nTotal: ${v.totalLabel}\nSummary: ${v.changeSummaryTitle}\nNote: "${v.professionalNote}"`
      ),
    ].join("\n");
    const blob = new Blob([lines], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `quotation-${quotation.code}-audit-log.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success(`Exported audit log for #${quotation.code}.`);
  };

  return {
    quotation,
    selectedSnapshot,
    setSelectedSnapshot,
    handleBackToDetail,
    handleViewVersion,
    handleExportAuditLog,
  };
}

