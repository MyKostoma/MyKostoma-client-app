"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { openOrCreateConversationLocal } from "@/store/slices/messagesSlice";
import { selectAllOrders } from "@/store/slices/ordersSlice";
import { REQUEST_CATEGORY_OPTIONS } from "@/components/requests/request-form";
import {
  addRequestItem,
  closeRequestItem,
  resetProRequestsFilters,
  saveProSubmittedQuoteLocal,
  selectAllProRequests,
  selectAllRequests,
  selectProRequestsFilters,
  selectProRequestsPage,
  selectProSavedRequestIds,
  selectRequestsActiveTab,
  selectRequestsSearchQuery,
  setProRequestsFilters,
  setProRequestsPage,
  setRequestsActiveTab,
  setRequestsSearchQuery,
  toggleProSavedRequest,
  updateRequestItem,
  useCloseRequestMutation,
  useCreateRequestMutation,
  useGetProfessionalRequestByIdQuery,
  useGetProfessionalRequestsQuery,
  useGetRequestByIdQuery,
  useGetRequestsQuery,
  useSubmitProfessionalQuoteMutation,
  useToggleSaveProfessionalRequestMutation,
  useUpdateRequestMutation,
  useWithdrawProfessionalQuoteMutation,
  withdrawProSubmittedQuoteLocal,
} from "@/store/slices/requestsSlice";
import {
  DEFAULT_CONSUMER_REQUESTS,
  DEFAULT_EDIT_REQUEST_VALUES,
  DEFAULT_PROFESSIONAL_REQUESTS,
} from "../data";
import type {
  ConsumerRequestItem,
  ProfessionalRequestItem,
  ProfessionalRequestsFilterState,
  ProfessionalSubmittedQuote,
  ProfessionalSubmitQuoteFormValues,
  RequestFormValues,
  RequestTabFilter,
} from "../types";
import {
  INITIAL_REQUEST_FORM_VALUES,
  calculateMilestoneAllocation,
  filterProfessionalRequests,
  filterRequestsList,
  findProfessionalRequestById,
  findRequestById,
  formatNairaCompact,
  parseNairaAmount,
} from "./requestsHelpers";

export function useRequestsListService(initialRequests?: ConsumerRequestItem[]) {
  const router = useRouter();
  const dispatch = useAppDispatch();

  const storeRequests = useAppSelector(selectAllRequests);
  const activeTab = useAppSelector(selectRequestsActiveTab);
  const searchQuery = useAppSelector(selectRequestsSearchQuery);

  const { data: apiRequests, isFetching } = useGetRequestsQuery(
    { status: activeTab, search: searchQuery },
    { skip: false }
  );

  const requests =
    initialRequests ?? apiRequests ?? storeRequests ?? DEFAULT_CONSUMER_REQUESTS;

  const filteredRequests = useMemo(
    () => filterRequestsList(requests, activeTab, searchQuery),
    [requests, activeTab, searchQuery]
  );

  const setActiveTab = (tab: RequestTabFilter) => {
    dispatch(setRequestsActiveTab(tab));
  };

  const setSearchQuery = (query: string) => {
    dispatch(setRequestsSearchQuery(query));
  };

  const handleViewDetails = (request: ConsumerRequestItem) => {
    router.push(`/requests/${encodeURIComponent(request.id)}`);
  };

  const handleCreateRequest = () => {
    router.push("/requests/new");
  };

  const handleContactSupport = () => {
    dispatch(
      openOrCreateConversationLocal({
        participantId: "mykostoma-support",
        participantHandle: "@mykostoma_support",
        participantName: "MyKostoma Support",
        participantRole: "Escrow & Customer Care",
        participantVerified: true,
        contextTag: "Requests Support",
      })
    );
    router.push("/messages");
  };

  return {
    requestsCount: requests.length,
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    filteredRequests,
    isFetching,
    handleViewDetails,
    handleCreateRequest,
    handleContactSupport,
  };
}

export function useRequestDetailService(requestId = "REQ-2026-0842") {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const storeRequests = useAppSelector(selectAllRequests);

  const { data: apiRequest } = useGetRequestByIdQuery(requestId);
  const [closeRequestMutation] = useCloseRequestMutation();

  const [closeModalOpen, setCloseModalOpen] = useState(false);

  const request = useMemo<ConsumerRequestItem | undefined>(() => {
    return (
      apiRequest ??
      findRequestById(storeRequests, requestId) ??
      findRequestById(DEFAULT_CONSUMER_REQUESTS, requestId)
    );
  }, [apiRequest, storeRequests, requestId]);

  const resolvedRequest = request ?? DEFAULT_CONSUMER_REQUESTS[0];

  const handleBackToRequests = () => {
    router.push("/requests");
  };

  const handleEditRequest = () => {
    router.push(`/requests/${encodeURIComponent(resolvedRequest.id)}/edit`);
  };

  const handleViewQuote = (quote: { id: string }) => {
    router.push(`/quotations/${encodeURIComponent(quote.id)}`);
  };

  const handlePromoteRequest = () => {
    toast.success("Your request has been promoted!");
  };

  const handleConfirmClose = async () => {
    try {
      await closeRequestMutation({ id: resolvedRequest.id }).unwrap();
    } catch {
      dispatch(closeRequestItem(resolvedRequest.id));
    }
    setCloseModalOpen(false);
    toast.success("Request has been closed and archived.");
    router.push("/requests");
  };

  return {
    resolvedRequest,
    closeModalOpen,
    setCloseModalOpen,
    handleBackToRequests,
    handleEditRequest,
    handleViewQuote,
    handlePromoteRequest,
    handleConfirmClose,
  };
}

export function useCreateRequestService(initialSubmitted = false) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();
  const allOrders = useAppSelector(selectAllOrders);
  const [createRequestMutation] = useCreateRequestMutation();

  const reorderOrderId = searchParams.get("reorderOrderId");
  const reorderOrder = useMemo(
    () =>
      reorderOrderId
        ? allOrders.find(
            (o) =>
              o.id.toLowerCase() === reorderOrderId.toLowerCase() ||
              o.code.toLowerCase() === reorderOrderId.toLowerCase()
          )
        : undefined,
    [allOrders, reorderOrderId]
  );

  const [isSubmitted, setIsSubmitted] = useState(initialSubmitted);
  const [createdRequestId, setCreatedRequestId] = useState("REQ-2026-0842");
  const [formValues, setFormValues] = useState<RequestFormValues>(
    INITIAL_REQUEST_FORM_VALUES
  );

  useEffect(() => {
    if (!reorderOrder) return;

    const standardMatch = REQUEST_CATEGORY_OPTIONS.some(
      (opt) =>
        opt.value !== "Others" &&
        opt.value.toLowerCase() === reorderOrder.serviceArea.toLowerCase()
    );
    const numericBudget = reorderOrder.totalAmount
      .replace(/[^0-9]/g, "")
      .replace(/00$/, "");
    const formattedBudget = numericBudget
      ? Number(numericBudget).toLocaleString("en-NG")
      : "";

    setFormValues({
      title: reorderOrder.title,
      category: standardMatch ? reorderOrder.serviceArea : "Others",
      customCategory: standardMatch ? "" : reorderOrder.serviceArea,
      description: `Re-ordering "${reorderOrder.title}" previously completed by ${reorderOrder.providerName} (${reorderOrder.code}) at ${reorderOrder.workAddress}.`,
      budgetMin: formattedBudget,
      budgetMax: formattedBudget,
      timeline: "Within 1 week",
      location: reorderOrder.workAddress,
      photos: [],
    });
  }, [reorderOrder]);

  const reorderBannerText = reorderOrder
    ? `Autofilled from previous order ${reorderOrder.code} (${reorderOrder.title} with ${reorderOrder.providerName}). Review or adjust any details before submitting.`
    : undefined;

  const handleSaveDraft = () => {
    toast.success("Request saved as draft.");
  };

  const handleSubmit = async () => {
    const title = formValues.title.trim();
    const effectiveCategory =
      formValues.category === "Others"
        ? (formValues.customCategory ?? "").trim()
        : formValues.category.trim();
    const description = formValues.description.trim();

    if (!title) {
      toast.error("Please enter a request title.");
      return;
    }
    if (!effectiveCategory) {
      toast.error(
        formValues.category === "Others"
          ? "Please enter your custom category."
          : "Please select a category."
      );
      return;
    }
    if (!description) {
      toast.error("Please describe the work required.");
      return;
    }

    const newId = `REQ-2026-${Math.floor(1000 + Math.random() * 8999)}`;
    const minVal = parseNairaAmount(formValues.budgetMin);
    const maxVal = parseNairaAmount(formValues.budgetMax);
    const formattedBudget =
      minVal > 0 && maxVal > 0
        ? `₦${minVal.toLocaleString("en-NG")} — ₦${maxVal.toLocaleString("en-NG")}`
        : maxVal > 0
          ? `₦${maxVal.toLocaleString("en-NG")}.00`
          : minVal > 0
            ? `₦${minVal.toLocaleString("en-NG")}.00`
            : "Flexible Budget";

    const todayLabel = new Date().toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });

    const fallbackCreated: ConsumerRequestItem = {
      id: newId,
      code: newId,
      title,
      category: effectiveCategory,
      dateLabel: "Posted Just now",
      postedDateFull: todayLabel,
      budget: formattedBudget,
      budgetMin: formValues.budgetMin.trim() || undefined,
      budgetMax: formValues.budgetMax.trim() || undefined,
      budgetRangeLabel: formattedBudget,
      location: formValues.location.trim() || "Lagos, Nigeria",
      addressFull: formValues.location.trim() || "Lagos, Nigeria",
      timeline: formValues.timeline || "Flexible",
      quotesCount: 0,
      quotesBadgeLabel: "0 Quotes",
      status: "open",
      description,
      photosCount: formValues.photos.length,
      photos: formValues.photos,
      quotes: [],
    };

    try {
      const created = await createRequestMutation({
        ...formValues,
        category: effectiveCategory,
      }).unwrap();
      const mergedCreated: ConsumerRequestItem = {
        ...fallbackCreated,
        ...created,
        photos: formValues.photos,
        photosCount: formValues.photos.length,
      };
      dispatch(addRequestItem(mergedCreated));
      setCreatedRequestId(mergedCreated.id);
    } catch {
      dispatch(addRequestItem(fallbackCreated));
      setCreatedRequestId(fallbackCreated.id);
    }

    toast.success("Service request posted!");
    setIsSubmitted(true);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleBackToRequests = () => {
    router.push("/requests");
  };

  const handleViewRequestDetail = () => {
    router.push(`/requests/${encodeURIComponent(createdRequestId)}`);
  };

  const handleNotificationsClick = () => {
    router.push("/notifications");
  };

  const handleInboxClick = () => {
    router.push("/messages");
  };

  const handleSettingsClick = () => {
    router.push("/settings");
  };

  return {
    isSubmitted,
    formValues,
    setFormValues,
    reorderBannerText,
    handleSaveDraft,
    handleSubmit,
    handleBackToRequests,
    handleViewRequestDetail,
    handleNotificationsClick,
    handleInboxClick,
    handleSettingsClick,
  };
}

export function useEditRequestService(
  requestId = "REQ-2026-0842",
  initialValues?: RequestFormValues
) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const storeRequests = useAppSelector(selectAllRequests);
  const [updateRequestMutation] = useUpdateRequestMutation();

  const existingRequest = useMemo(
    () =>
      findRequestById(storeRequests, requestId) ??
      findRequestById(DEFAULT_CONSUMER_REQUESTS, requestId),
    [storeRequests, requestId]
  );

  const resolvedInitialValues = useMemo<RequestFormValues>(() => {
    if (initialValues) return initialValues;
    if (!existingRequest) return DEFAULT_EDIT_REQUEST_VALUES;

    const isStandardCategory = REQUEST_CATEGORY_OPTIONS.some(
      (opt) =>
        opt.value !== "Others" &&
        opt.value.toLowerCase() === existingRequest.category.toLowerCase()
    );

    return {
      title: existingRequest.title,
      category: isStandardCategory ? existingRequest.category : "Others",
      customCategory: isStandardCategory ? "" : existingRequest.category,
      description: existingRequest.description,
      budgetMin: existingRequest.budgetMin ?? "",
      budgetMax: existingRequest.budgetMax ?? "",
      timeline: existingRequest.timeline,
      location: existingRequest.addressFull || existingRequest.location,
      photos: existingRequest.photos ?? [],
    };
  }, [existingRequest, initialValues]);

  const [formValues, setFormValues] =
    useState<RequestFormValues>(resolvedInitialValues);

  useEffect(() => {
    setFormValues(resolvedInitialValues);
  }, [resolvedInitialValues]);

  const handleBackToDetail = () => {
    router.push(`/requests/${encodeURIComponent(requestId)}`);
  };

  const handleSaveChanges = async () => {
    const title = formValues.title.trim();
    const effectiveCategory =
      formValues.category === "Others"
        ? (formValues.customCategory ?? "").trim()
        : formValues.category.trim();
    const description = formValues.description.trim();

    if (!title || !effectiveCategory || !description) {
      toast.error("Title, category, and description are required.");
      return;
    }

    const minVal = parseNairaAmount(formValues.budgetMin);
    const maxVal = parseNairaAmount(formValues.budgetMax);
    const formattedBudget =
      minVal > 0 && maxVal > 0
        ? `₦${minVal.toLocaleString("en-NG")} — ₦${maxVal.toLocaleString("en-NG")}`
        : maxVal > 0
          ? `₦${maxVal.toLocaleString("en-NG")}.00`
          : existingRequest?.budget || "Flexible Budget";

    const baseItem = existingRequest ?? DEFAULT_CONSUMER_REQUESTS[0];
    const updatedItem: ConsumerRequestItem = {
      ...baseItem,
      id: baseItem.id,
      code: baseItem.code,
      title,
      category: effectiveCategory,
      description,
      budgetMin: formValues.budgetMin,
      budgetMax: formValues.budgetMax,
      budget: formattedBudget,
      budgetRangeLabel: formattedBudget,
      timeline: formValues.timeline || baseItem.timeline,
      location: formValues.location.trim() || baseItem.location,
      addressFull: formValues.location.trim() || baseItem.addressFull,
      photos: formValues.photos,
      photosCount: formValues.photos.length,
    };

    try {
      const updated = await updateRequestMutation({
        id: requestId,
        values: {
          ...formValues,
          category: effectiveCategory,
        },
      }).unwrap();
      dispatch(
        updateRequestItem({
          ...updatedItem,
          ...updated,
          photos: formValues.photos,
          photosCount: formValues.photos.length,
        })
      );
    } catch {
      dispatch(updateRequestItem(updatedItem));
    }

    toast.success("Request changes saved successfully.");
    router.push(`/requests/${encodeURIComponent(requestId)}`);
  };

  return {
    formValues,
    setFormValues,
    handleBackToDetail,
    handleSaveChanges,
  };
}

// ============================================================================
// PROFESSIONAL REQUESTS SERVICE HOOKS
// ============================================================================

export function useProfessionalRequestsListService() {
  const router = useRouter();
  const dispatch = useAppDispatch();

  const storeRequests = useAppSelector(selectAllProRequests);
  const appliedFilters = useAppSelector(selectProRequestsFilters);
  const savedIds = useAppSelector(selectProSavedRequestIds);
  const currentPage = useAppSelector(selectProRequestsPage);

  const [draftFilters, setDraftFilters] =
    useState<ProfessionalRequestsFilterState>(appliedFilters);

  const { data: apiRequests, isFetching } = useGetProfessionalRequestsQuery(
    appliedFilters,
    { skip: false }
  );
  const [toggleSaveMutation] = useToggleSaveProfessionalRequestMutation();

  const requests =
    apiRequests ?? storeRequests ?? DEFAULT_PROFESSIONAL_REQUESTS;

  const filteredRequests = useMemo(
    () => filterProfessionalRequests(requests, appliedFilters),
    [requests, appliedFilters]
  );

  const totalPages = 3;

  const handleApplyFilters = () => {
    dispatch(setProRequestsFilters(draftFilters));
    toast.success("Request filters updated.");
  };

  const handleResetFilters = () => {
    const empty: ProfessionalRequestsFilterState = {
      category: "all",
      budgetRange: "any",
      location: "all",
    };
    setDraftFilters(empty);
    dispatch(resetProRequestsFilters());
    toast.info("Filters reset.");
  };

  const handlePageChange = (page: number) => {
    dispatch(setProRequestsPage(page));
  };

  const handleViewDetails = (request: ProfessionalRequestItem) => {
    router.push(`/requests/${encodeURIComponent(request.id)}`);
  };

  const handleToggleSave = async (request: ProfessionalRequestItem) => {
    const isCurrentlySaved = savedIds.includes(request.id);
    try {
      await toggleSaveMutation({ requestId: request.id }).unwrap();
    } catch {
      // Fallback to local state toggle
    }
    dispatch(toggleProSavedRequest(request.id));
    toast.success(
      isCurrentlySaved
        ? `Removed "${request.title}" from saved requests.`
        : `Saved "${request.title}" for later.`
    );
  };

  const handleLearnMoreVerification = () => {
    router.push("/verification");
  };

  return {
    draftFilters,
    setDraftFilters,
    filteredRequests,
    savedIds,
    currentPage,
    totalPages,
    isFetching,
    handleApplyFilters,
    handleResetFilters,
    handlePageChange,
    handleViewDetails,
    handleToggleSave,
    handleLearnMoreVerification,
  };
}

export function useProfessionalRequestDetailService(
  requestId = "RQ-2026-882"
) {
  const router = useRouter();
  const dispatch = useAppDispatch();

  const storeRequests = useAppSelector(selectAllProRequests);
  const savedIds = useAppSelector(selectProSavedRequestIds);

  const { data: apiRequest } = useGetProfessionalRequestByIdQuery(requestId);
  const [toggleSaveMutation] = useToggleSaveProfessionalRequestMutation();
  const [withdrawQuoteMutation] = useWithdrawProfessionalQuoteMutation();

  const request = useMemo<ProfessionalRequestItem>(() => {
    return (
      apiRequest ??
      findProfessionalRequestById(storeRequests, requestId) ??
      findProfessionalRequestById(DEFAULT_PROFESSIONAL_REQUESTS, requestId) ??
      DEFAULT_PROFESSIONAL_REQUESTS[0]
    );
  }, [apiRequest, storeRequests, requestId]);

  const isSaved = savedIds.includes(request.id);

  const handleBackToRequests = () => {
    router.push("/requests");
  };

  const handleSubmitQuote = () => {
    router.push(`/requests/${encodeURIComponent(request.id)}/quote`);
  };

  const handleToggleSave = async () => {
    try {
      await toggleSaveMutation({ requestId: request.id }).unwrap();
    } catch {
      // Local fallback
    }
    dispatch(toggleProSavedRequest(request.id));
    toast.success(
      isSaved
        ? `Removed "${request.title}" from saved requests.`
        : `Saved "${request.title}" for later.`
    );
  };

  const handleDownloadAttachment = () => {
    if (!request.attachment) return;
    toast.success(`Downloading ${request.attachment.fileName}...`);
  };

  const handleEditQuote = () => {
    router.push(`/requests/${encodeURIComponent(request.id)}/quote`);
  };

  const handleWithdrawQuote = async () => {
    try {
      await withdrawQuoteMutation({ requestId: request.id }).unwrap();
    } catch {
      // Local fallback
    }
    dispatch(withdrawProSubmittedQuoteLocal(request.id));
    toast.success("Your submitted quote has been withdrawn.");
  };

  const handleCompleteVerification = () => {
    router.push("/verification");
  };

  const handleUpdateProfileCategory = () => {
    router.push("/settings");
  };

  const handleContactSupport = () => {
    toast.info("Opening MyKostoma Professional Support...");
  };

  return {
    request,
    isSaved,
    handleBackToRequests,
    handleSubmitQuote,
    handleToggleSave,
    handleDownloadAttachment,
    handleEditQuote,
    handleWithdrawQuote,
    handleCompleteVerification,
    handleUpdateProfileCategory,
    handleContactSupport,
  };
}

export function useProfessionalSubmitQuoteService(requestId = "RQ-2026-882") {
  const router = useRouter();
  const dispatch = useAppDispatch();

  const storeRequests = useAppSelector(selectAllProRequests);
  const [submitQuoteMutation] = useSubmitProfessionalQuoteMutation();

  const request = useMemo<ProfessionalRequestItem>(() => {
    return (
      findProfessionalRequestById(storeRequests, requestId) ??
      findProfessionalRequestById(DEFAULT_PROFESSIONAL_REQUESTS, requestId) ??
      DEFAULT_PROFESSIONAL_REQUESTS[0]
    );
  }, [storeRequests, requestId]);

  const [values, setValues] = useState<ProfessionalSubmitQuoteFormValues>(
    () => {
      if (request.submittedQuote) {
        return {
          totalQuotePrice: String(request.submittedQuote.totalPrice),
          estimatedDuration: request.submittedQuote.estimatedDuration,
          professionalNote: request.submittedQuote.professionalNote,
          milestones: request.submittedQuote.milestones.map((m) => ({
            id: m.id,
            name: m.name,
            amount: String(m.amount),
          })),
        };
      }
      return {
        totalQuotePrice: "",
        estimatedDuration: "",
        professionalNote: "",
        milestones: [
          {
            id: "ms-1",
            name: "Initial Deposit & Material Sourcing",
            amount: "150,000",
          },
          {
            id: "ms-2",
            name: "",
            amount: "",
          },
        ],
      };
    }
  );

  const [submittedQuote, setSubmittedQuote] =
    useState<ProfessionalSubmittedQuote | null>(null);

  const totalMilestoneAllocation = useMemo(
    () => calculateMilestoneAllocation(values.milestones),
    [values.milestones]
  );

  const totalQuoteNumeric = useMemo(
    () => parseNairaAmount(values.totalQuotePrice),
    [values.totalQuotePrice]
  );

  const handleAddMilestone = () => {
    setValues((prev) => ({
      ...prev,
      milestones: [
        ...prev.milestones,
        {
          id: `ms-${Date.now()}`,
          name: "",
          amount: "",
        },
      ],
    }));
  };

  const handleRemoveMilestone = (milestoneId: string) => {
    setValues((prev) => {
      if (prev.milestones.length <= 1) return prev;
      return {
        ...prev,
        milestones: prev.milestones.filter((m) => m.id !== milestoneId),
      };
    });
  };

  const handleUpdateMilestone = (
    milestoneId: string,
    field: "name" | "amount",
    value: string
  ) => {
    setValues((prev) => ({
      ...prev,
      milestones: prev.milestones.map((m) =>
        m.id === milestoneId ? { ...m, [field]: value } : m
      ),
    }));
  };

  const handleSubmit = async () => {
    const effectiveTotal =
      totalQuoteNumeric > 0
        ? totalQuoteNumeric
        : totalMilestoneAllocation > 0
          ? totalMilestoneAllocation
          : 580000;

    const effectiveDuration =
      values.estimatedDuration.trim() || "10-14 Business Days";

    const effectiveNote =
      values.professionalNote.trim() ||
      "I have extensive experience with residential rewiring in Lagos. My quote includes premium materials and a 12-month warranty on labor.";

    const nonEmptyMilestones = values.milestones
      .filter((m) => m.name.trim() || parseNairaAmount(m.amount) > 0)
      .map((m, idx) => {
        const amt = parseNairaAmount(m.amount);
        return {
          id: m.id,
          name: m.name.trim() || `Milestone ${idx + 1}`,
          amount: amt,
          amountFormatted: formatNairaCompact(amt),
        };
      });

    const resolvedMilestones =
      nonEmptyMilestones.length > 0
        ? nonEmptyMilestones
        : [
            {
              id: "ms-default-1",
              name: "Initial Deposit & Materials",
              amount: 150000,
              amountFormatted: "₦150,000",
            },
            {
              id: "ms-default-2",
              name: "Wiring Completion",
              amount: 300000,
              amountFormatted: "₦300,000",
            },
            {
              id: "ms-default-3",
              name: "Final Testing & Handover",
              amount: 130000,
              amountFormatted: "₦130,000",
            },
          ];

    const summary: ProfessionalSubmittedQuote = {
      totalPrice: effectiveTotal,
      totalPriceFormatted: formatNairaCompact(effectiveTotal),
      estimatedDuration: effectiveDuration,
      professionalNote: effectiveNote,
      milestones: resolvedMilestones,
      submittedAtLabel: "Just now",
    };

    try {
      await submitQuoteMutation({
        requestId: request.id,
        values,
      }).unwrap();
    } catch {
      // Fallback to local state persistence
    }

    dispatch(
      saveProSubmittedQuoteLocal({
        requestId: request.id,
        quote: summary,
      })
    );

    setSubmittedQuote(summary);
    toast.success("Quote submitted successfully!");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleBackToDetail = () => {
    router.push(`/requests/${encodeURIComponent(request.id)}`);
  };

  const handleGoToMyQuotes = () => {
    router.push("/quotations");
  };

  const handleDone = () => {
    router.push(`/requests/${encodeURIComponent(request.id)}`);
  };

  return {
    request,
    values,
    setValues,
    submittedQuote,
    totalMilestoneAllocation,
    totalMilestoneAllocationFormatted: formatNairaCompact(
      totalMilestoneAllocation
    ),
    totalQuoteNumeric,
    handleAddMilestone,
    handleRemoveMilestone,
    handleUpdateMilestone,
    handleSubmit,
    handleBackToDetail,
    handleGoToMyQuotes,
    handleDone,
  };
}

