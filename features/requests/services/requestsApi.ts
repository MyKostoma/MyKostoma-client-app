"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { openOrCreateConversationLocal } from "@/store/slices/messagesSlice";
import { selectAllOrders } from "@/store/slices/ordersSlice";
import {
  addProQuotationLocal,
  withdrawProQuotationByRequestIdLocal,
} from "@/store/slices/quotationsSlice";
import { selectCurrentUser } from "@/store/slices/authSlice";
import { selectNotificationsUnreadCount } from "@/store/slices/notificationsSlice";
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

  useEffect(() => {
    setDraftFilters(appliedFilters);
  }, [appliedFilters]);

  const { data: apiRequests, isFetching } = useGetProfessionalRequestsQuery(
    appliedFilters,
    { skip: true }
  );
  const [toggleSaveMutation] = useToggleSaveProfessionalRequestMutation();

  const requests =
    apiRequests ?? storeRequests ?? DEFAULT_PROFESSIONAL_REQUESTS;

  const filteredRequests = useMemo(
    () => filterProfessionalRequests(requests, appliedFilters, savedIds),
    [requests, appliedFilters, savedIds]
  );

  const PAGE_SIZE = 4;
  const totalPages = Math.max(
    1,
    Math.ceil(filteredRequests.length / PAGE_SIZE)
  );
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const paginatedRequests = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredRequests.slice(start, start + PAGE_SIZE);
  }, [filteredRequests, safePage]);

  const handleApplyFilters = () => {
    dispatch(setProRequestsFilters(draftFilters));
    toast.success("Request filters updated.");
  };

  const handleToggleSavedOnly = () => {
    const next = { ...draftFilters, savedOnly: !draftFilters.savedOnly };
    setDraftFilters(next);
    dispatch(setProRequestsFilters(next));
  };

  const handleResetFilters = () => {
    const empty: ProfessionalRequestsFilterState = {
      category: "all",
      budgetRange: "any",
      location: "all",
      searchQuery: "",
      savedOnly: false,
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
    paginatedRequests,
    savedIds,
    currentPage: safePage,
    totalPages,
    isFetching,
    handleApplyFilters,
    handleToggleSavedOnly,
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

  const { data: apiRequest } = useGetProfessionalRequestByIdQuery(requestId, {
    skip: true,
  });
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

  const handleViewSimilarRequests = () => {
    dispatch(
      setProRequestsFilters({
        category: request.categorySlug || "all",
        budgetRange: "any",
        location: "all",
        searchQuery: "",
        savedOnly: false,
      })
    );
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
    if (request.attachment.url) {
      const link = document.createElement("a");
      link.href = request.attachment.url;
      link.download = request.attachment.fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success(`Downloading ${request.attachment.fileName}...`);
      return;
    }
    const content = [
      `MyKostoma Client Request Brief — ${request.code}`,
      `Project: ${request.title}`,
      `Category: ${request.category}`,
      `Budget: ${request.budgetLabel}`,
      `Location: ${request.location}`,
      `Timeline: ${request.timeline}`,
      "",
      "Description:",
      ...request.fullDescription,
      "",
      "Requirements:",
      ...request.requirements.map((r, i) => `${i + 1}. ${r}`),
    ].join("\n");
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = request.attachment.fileName.replace(/\.pdf$/i, ".txt");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success(`Downloaded ${request.attachment.fileName}`);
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
    dispatch(withdrawProQuotationByRequestIdLocal(request.id));
    toast.success("Your submitted quote has been withdrawn.");
  };

  const handleCompleteVerification = () => {
    router.push("/verification");
  };

  const handleUpdateProfileCategory = () => {
    router.push("/profile/edit");
  };

  const handleContactSupport = () => {
    dispatch(
      openOrCreateConversationLocal({
        participantId: "mykostoma-support",
        participantHandle: "@mykostoma_support",
        participantName: "MyKostoma Professional Support",
        participantRole: "Resolution & Category Specialist",
        participantVerified: true,
        contextTag: `Request #${request.code}`,
      })
    );
    router.push("/messages");
  };

  return {
    request,
    isSaved,
    handleBackToRequests,
    handleViewSimilarRequests,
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
  const currentUser = useAppSelector(selectCurrentUser);
  const unreadNotifCount = useAppSelector(selectNotificationsUnreadCount);
  const [submitQuoteMutation] = useSubmitProfessionalQuoteMutation();

  const request = useMemo<ProfessionalRequestItem>(() => {
    return (
      findProfessionalRequestById(storeRequests, requestId) ??
      findProfessionalRequestById(DEFAULT_PROFESSIONAL_REQUESTS, requestId) ??
      DEFAULT_PROFESSIONAL_REQUESTS[0]
    );
  }, [storeRequests, requestId]);

  const isEditing = Boolean(request.submittedQuote);

  const buildInitialFormValues = (
    req: ProfessionalRequestItem
  ): ProfessionalSubmitQuoteFormValues => {
    if (req.submittedQuote) {
      return {
        totalQuotePrice: String(req.submittedQuote.totalPrice),
        estimatedDuration: req.submittedQuote.estimatedDuration,
        professionalNote: req.submittedQuote.professionalNote,
        milestones: req.submittedQuote.milestones.map((m) => ({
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
          name: "",
          amount: "",
        },
        {
          id: "ms-2",
          name: "",
          amount: "",
        },
      ],
    };
  };

  const [values, setValues] = useState<ProfessionalSubmitQuoteFormValues>(
    () => buildInitialFormValues(request)
  );

  useEffect(() => {
    setValues(buildInitialFormValues(request));
  }, [request.id]);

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
    if (totalQuoteNumeric <= 0) {
      toast.error("Please enter a valid Total Quote Price greater than ₦0.");
      return;
    }
    const effectiveDuration = values.estimatedDuration.trim();
    if (!effectiveDuration) {
      toast.error("Please enter an estimated duration for the project.");
      return;
    }
    const effectiveNote = values.professionalNote.trim();
    if (!effectiveNote) {
      toast.error("Please add a short proposal note for the client.");
      return;
    }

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

    if (
      nonEmptyMilestones.length > 0 &&
      Math.abs(totalMilestoneAllocation - totalQuoteNumeric) > 1
    ) {
      toast.error(
        `Milestone allocation (${formatNairaCompact(
          totalMilestoneAllocation
        )}) must equal Total Quote Price (${formatNairaCompact(totalQuoteNumeric)}).`
      );
      return;
    }

    const resolvedMilestones =
      nonEmptyMilestones.length > 0
        ? nonEmptyMilestones
        : [
            {
              id: "ms-full",
              name: "Full Project Completion",
              amount: totalQuoteNumeric,
              amountFormatted: formatNairaCompact(totalQuoteNumeric),
            },
          ];

    const summary: ProfessionalSubmittedQuote = {
      totalPrice: totalQuoteNumeric,
      totalPriceFormatted: formatNairaCompact(totalQuoteNumeric),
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

    const quoteCode = `QT-${request.code.replace(/[^A-Z0-9-]/gi, "")}`;
    const todayDate = new Date();
    const todayFormatted = todayDate.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    const validDate = new Date(todayDate.getTime() + 14 * 24 * 60 * 60 * 1000);
    const validDateInput = validDate.toISOString().slice(0, 10);
    const validUntilLabel = validDate.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    const totalFormatted = `₦${totalQuoteNumeric.toLocaleString("en-NG", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
    const serviceFee = Math.round(totalQuoteNumeric * 0.75);
    const materialsCost = Math.round(totalQuoteNumeric * 0.2);
    const logisticsCost = totalQuoteNumeric - serviceFee - materialsCost;

    dispatch(
      addProQuotationLocal({
        id: quoteCode,
        code: quoteCode,
        requestId: request.id,
        title: `${request.title} for ${request.client.name}`,
        description: request.shortDescription,
        status: "pending",
        dateSubmitted: todayFormatted,
        createdAtLabel: todayFormatted,
        validUntilLabel,
        validityDateInput: validDateInput,
        validityPeriodLabel: `Valid until ${validUntilLabel}`,
        duration: effectiveDuration,
        price: formatNairaCompact(totalQuoteNumeric),
        totalAmountFormatted: totalFormatted,
        serviceFee,
        serviceFeeLabel: `Service Fee (Est. ${effectiveDuration})`,
        materialsCost,
        logisticsCost,
        serviceRequested: request.title,
        consumerName: request.client.name,
        consumerAvatarUrl: request.client.avatarUrl,
        location: request.location,
        requestedDateTime: todayFormatted,
        originalRequestDescription: request.fullDescription[0] || request.shortDescription,
        professionalNote: effectiveNote,
        referenceCode: request.code,
        versions: [
          {
            id: `ver-${Date.now()}`,
            versionNumber: "v1",
            versionTitle: "v1 (Current)",
            badgeLabel: "ACTIVE",
            timestampLabel: `${todayFormatted} (Just now)`,
            changeSummaryTitle: `Initial quotation submitted by ${
              currentUser?.fullName || "you"
            }.`,
            totalLabel: `Total: ${totalFormatted}`,
            professionalNote: effectiveNote,
            isCurrent: true,
          },
        ],
      })
    );

    setSubmittedQuote(summary);
    toast.success(
      isEditing
        ? "Updated quote saved and synced to My Quotations!"
        : "Quote submitted and added to My Quotations!"
    );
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
    isEditing,
    unreadNotifCount,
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

