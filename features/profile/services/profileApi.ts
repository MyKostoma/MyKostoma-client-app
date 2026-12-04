"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { selectUserRole, updateUser } from "@/store/slices/authSlice";
import { selectActivePerspective } from "@/store/slices/uiSlice";
import { openOrCreateConversationLocal } from "@/store/slices/messagesSlice";
import {
  selectFollowedProIds,
  toggleFollowedProfessional,
  useSendProfessionalInquiryMutation,
  useToggleFollowProfessionalMutation,
} from "@/store/slices/discoverSlice";
import { selectAllOrders } from "@/store/slices/ordersSlice";
import { selectAllRequests } from "@/store/slices/requestsSlice";
import { selectWalletSummary } from "@/store/slices/walletSlice";
import {
  selectCompanyVerificationRecord,
  selectIsCompanyVerified,
  selectIsProfessionalVerified,
} from "@/store/slices/verificationSlice";
import {
  addCompanyPortfolioProjectLocal,
  addCustomerReviewLocal,
  addPortfolioProjectLocal,
  deleteCompanyPortfolioProjectLocal,
  deleteConsumerAddressLocal,
  deleteConsumerWrittenReviewLocal,
  deletePortfolioProjectLocal,
  replyToReviewLocal,
  saveConsumerAddressLocal,
  selectConsumerProfile,
  selectCustomReviewsByProfileId,
  selectHelpfulReviewIds,
  selectOwnCompanyProfile,
  selectOwnProfessionalProfile,
  selectPendingContactUpdate,
  selectResponsesByReviewId,
  setDefaultConsumerAddressLocal,
  setPendingContactUpdateLocal,
  toggleConsumerSavedProLocal,
  toggleOwnAvailabilityLocal,
  toggleReviewHelpfulLocal,
  updateConsumerPhotoLocal,
  updateConsumerProfileLocal,
  updateConsumerWrittenReviewLocal,
  updateOwnCompanyPhotoLocal,
  updateOwnCompanyProfileLocal,
  updateOwnProfileLocal,
  updateOwnProfilePhotoLocal,
  useRequestContactUpdateMutation,
  useSubmitCustomerReviewMutation,
  useSubmitReviewResponseMutation,
  useUpdateConsumerPhotoMutation,
  useUpdateConsumerProfileMutation,
  useUpdateOwnCompanyPhotoMutation,
  useUpdateOwnCompanyProfileMutation,
  useUpdateOwnProfessionalProfileMutation,
  useUpdateOwnProfilePhotoMutation,
} from "@/store/slices/profileSlice";
import type {
  ConsumerContactPreference,
  ConsumerProfileTabId,
  ConsumerRecentActivityItem,
  ConsumerSavedAddress,
  ConsumerWrittenReview,
  ProfessionalProfileData,
  ProfileEntityMode,
  ProfilePortfolioItem,
  ProfileReviewFilter,
  ProfileReviewItem,
  ProfileServiceItem,
  ProfileSortPortfolio,
  ProfileSortReview,
  ProfileTabId,
} from "@/components/profile/types";
import type {
  AddPortfolioProjectPayload,
  ConsumerAddressFormValues,
  RequestContactUpdatePayload,
} from "../types";
import {
  DEFAULT_COMPANY_PROFILE,
  DEFAULT_PROFESSIONAL_PROFILE,
  getProfessionalProfileById,
} from "../data";
import {
  buildCompanyPhotoHref,
  buildCompanyProfileHref,
  buildEditCompanyProfileHref,
  buildEditProfileHref,
  buildProfileHref,
  buildProfilePhotoHref,
  buildPublicProfileHref,
  buildServiceInquiryPrefill,
  extractPortfolioCategories,
  filterAndSortPortfolioItems,
  filterAndSortReviews,
  formatConsumerNairaBalance,
  formatProfileDisplayDate,
  mergeProfileWithOverrides,
  normalizeConsumerProfileTab,
  normalizeProfileTab,
  paginateItems,
  resolveCompanyProfileDetails,
  resolveSavedProfessionalsList,
  validateProfilePhotoFile,
} from "./profileHelpers";

const PORTFOLIO_PAGE_SIZE = 4;
const REVIEWS_PAGE_SIZE = 4;

export function useProfileService(options?: {
  profile?: ProfessionalProfileData;
  entityMode?: ProfileEntityMode;
  forcePerspective?: "owner" | "customer";
  initialTab?: ProfileTabId;
  initialMessagingOpen?: boolean;
  initialFollowing?: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();

  const userRole = useAppSelector(selectUserRole);
  const activePerspective = useAppSelector(selectActivePerspective);
  const ownProfile = useAppSelector(selectOwnProfessionalProfile);
  const ownCompanyProfile = useAppSelector(selectOwnCompanyProfile);
  const helpfulReviewIds = useAppSelector(selectHelpfulReviewIds);
  const customReviewsByProfileId = useAppSelector(
    selectCustomReviewsByProfileId
  );
  const responsesByReviewId = useAppSelector(selectResponsesByReviewId);
  const isIndividualVerified = useAppSelector(selectIsProfessionalVerified);
  const isCompanyVerified = useAppSelector(selectIsCompanyVerified);
  const companyVerificationRecord = useAppSelector(
    selectCompanyVerificationRecord
  );

  const effectiveRole = userRole || activePerspective || "consumer";
  const resolvedPerspective =
    options?.forcePerspective ??
    (effectiveRole === "professional" ? "owner" : "customer");
  const isOwnerRole = resolvedPerspective === "owner";

  const isCompanyProfile = Boolean(
    options?.entityMode === "company" ||
      options?.profile?.verificationType === "company"
  );

  const [isPreviewingAsClient, setIsPreviewingAsClient] = useState(false);
  const isOwner = isOwnerRole && !isPreviewingAsClient;

  const baseProfile = useMemo(() => {
    const raw =
      isOwnerRole && !options?.profile
        ? isCompanyProfile
          ? ownCompanyProfile
          : ownProfile
        : (options?.profile ??
            (isCompanyProfile
              ? DEFAULT_COMPANY_PROFILE
              : DEFAULT_PROFESSIONAL_PROFILE));

    if (!isOwnerRole) return raw;

    if (isCompanyProfile) {
      if (isCompanyVerified && companyVerificationRecord) {
        return {
          ...raw,
          name: companyVerificationRecord.companyName || raw.name,
          verificationType: "company" as const,
          verificationLabel: "BUSINESS VERIFIED",
          companyDetails: raw.companyDetails
            ? {
                ...raw.companyDetails,
                cacNumber: companyVerificationRecord.cacRegistrationNumber
                  ? `RC: ${companyVerificationRecord.cacRegistrationNumber}`
                  : raw.companyDetails.cacNumber,
                cacStatusLabel: "ACTIVE & VERIFIED",
              }
            : undefined,
        };
      }
      return raw;
    }

    if (isCompanyVerified) {
      return {
        ...raw,
        verificationType: "company" as const,
        verificationLabel: "BUSINESS VERIFIED",
      };
    }

    if (isIndividualVerified) {
      return {
        ...raw,
        verificationType: "individual" as const,
        verificationLabel: "INDIVIDUAL VERIFIED",
      };
    }

    return raw;
  }, [
    companyVerificationRecord,
    isCompanyProfile,
    isCompanyVerified,
    isIndividualVerified,
    isOwnerRole,
    options?.profile,
    ownCompanyProfile,
    ownProfile,
  ]);

  const profile = useMemo(() => {
    const customReviews = customReviewsByProfileId[baseProfile.id] ?? [];
    return mergeProfileWithOverrides(
      baseProfile,
      customReviews,
      responsesByReviewId,
      helpfulReviewIds
    );
  }, [
    baseProfile,
    customReviewsByProfileId,
    helpfulReviewIds,
    responsesByReviewId,
  ]);

  const companyDetails = useMemo(
    () => (isCompanyProfile ? resolveCompanyProfileDetails(profile) : undefined),
    [isCompanyProfile, profile]
  );

  const tabFromUrl = searchParams.get("tab");
  const initialResolvedTab = tabFromUrl
    ? normalizeProfileTab(tabFromUrl)
    : (options?.initialTab ?? "overview");

  const initialMessagingOpen = options?.initialMessagingOpen ?? false;
  const initialFollowing = options?.initialFollowing ?? false;

  const [activeTab, setActiveTab] = useState<ProfileTabId>(initialResolvedTab);
  const [isFollowing, setIsFollowing] = useState<boolean>(initialFollowing);
  const [isMessagingOpen, setIsMessagingOpen] =
    useState<boolean>(initialMessagingOpen);
  const [messageText, setMessageText] = useState<string>("");
  const [messageAttachments, setMessageAttachments] = useState<
    { name: string; sizeLabel: string; url: string; mimeType: string }[]
  >([]);

  const [servicesSearchQuery, setServicesSearchQuery] = useState("");
  const [portfolioCategory, setPortfolioCategory] = useState("All Projects");
  const [portfolioSort, setPortfolioSort] =
    useState<ProfileSortPortfolio>("newest");
  const [portfolioPage, setPortfolioPage] = useState(1);

  const [reviewsSort, setReviewsSort] = useState<ProfileSortReview>("recent");
  const [reviewsFilter, setReviewsFilter] =
    useState<ProfileReviewFilter>("all");
  const [reviewsPage, setReviewsPage] = useState(1);

  const [portfolioModalOpen, setPortfolioModalOpen] = useState(false);
  const [portfolioModalMode, setPortfolioModalMode] = useState<
    "view" | "create"
  >("view");
  const [selectedPortfolioItem, setSelectedPortfolioItem] =
    useState<ProfilePortfolioItem | null>(null);
  const [writeReviewModalOpen, setWriteReviewModalOpen] = useState(false);

  const [toggleFollowMutation] = useToggleFollowProfessionalMutation();
  const [sendInquiryMutation] = useSendProfessionalInquiryMutation();
  const [submitReviewResponseMutation] = useSubmitReviewResponseMutation();
  const [submitCustomerReviewMutation] = useSubmitCustomerReviewMutation();

  useEffect(() => {
    if (tabFromUrl) {
      setActiveTab(normalizeProfileTab(tabFromUrl));
    }
  }, [tabFromUrl]);

  useEffect(() => {
    setIsMessagingOpen(initialMessagingOpen);
    setIsFollowing(initialFollowing);
    setMessageText("");
    setPortfolioCategory("All Projects");
    setPortfolioPage(1);
    setReviewsPage(1);
    setServicesSearchQuery("");
  }, [profile.id, initialMessagingOpen, initialFollowing]);

  const filteredServices = useMemo(() => {
    const q = servicesSearchQuery.trim().toLowerCase();
    if (!q) return profile.services;
    return profile.services.filter((svc) => {
      const hay = [
        svc.title,
        svc.description,
        ...(svc.categoryTags ?? []),
        ...svc.tags,
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [profile.services, servicesSearchQuery]);

  const portfolioCategories = useMemo(
    () => extractPortfolioCategories(profile.portfolio),
    [profile.portfolio]
  );

  const filteredPortfolio = useMemo(
    () =>
      filterAndSortPortfolioItems(
        profile.portfolio,
        portfolioCategory,
        portfolioSort
      ),
    [portfolioCategory, portfolioSort, profile.portfolio]
  );

  const paginatedPortfolio = useMemo(
    () => paginateItems(filteredPortfolio, portfolioPage, PORTFOLIO_PAGE_SIZE),
    [filteredPortfolio, portfolioPage]
  );

  const filteredReviews = useMemo(
    () => filterAndSortReviews(profile.reviews, reviewsSort, reviewsFilter),
    [profile.reviews, reviewsFilter, reviewsSort]
  );

  const paginatedReviews = useMemo(
    () => paginateItems(filteredReviews, reviewsPage, REVIEWS_PAGE_SIZE),
    [filteredReviews, reviewsPage]
  );

  const repliedReviewsCount = useMemo(
    () => profile.reviews.filter((r) => Boolean(r.professionalResponse)).length,
    [profile.reviews]
  );

  const handleTabChange = useCallback((tab: ProfileTabId) => {
    setActiveTab(tab);
    setIsMessagingOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const handleToggleFollow = useCallback(async () => {
    const nextFollowing = !isFollowing;
    setIsFollowing(nextFollowing);
    dispatch(toggleFollowedProfessional(profile.id));
    try {
      await toggleFollowMutation({
        id: profile.id,
        following: nextFollowing,
      }).unwrap();
    } catch {
      // Fallback already updated local state
    }
  }, [dispatch, isFollowing, profile.id, toggleFollowMutation]);

  const handleToggleMessaging = useCallback(() => {
    setIsMessagingOpen((prev) => !prev);
  }, []);

  const handleServiceAction = useCallback(
    (service: ProfileServiceItem) => {
      if (isOwner) {
        router.push(`/shop/service/${encodeURIComponent(service.id)}`);
        return;
      }
      setMessageText(buildServiceInquiryPrefill(profile.name, service));
      setIsMessagingOpen(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [isOwner, profile.name, router]
  );

  const handleManageService = useCallback(
    (service?: ProfileServiceItem) => {
      if (service?.id) {
        router.push(`/shop/service/${encodeURIComponent(service.id)}/edit`);
      } else {
        router.push("/shop");
      }
    },
    [router]
  );

  const handleAddNewService = useCallback(() => {
    router.push("/shop/new");
  }, [router]);

  const handleAttachMessageFiles = useCallback((files: FileList) => {
    Array.from(files).forEach((file) => {
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`${file.name} exceeds 5MB limit.`);
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const url = typeof reader.result === "string" ? reader.result : "";
        if (!url) return;
        const sizeLabel =
          file.size < 1024 * 1024
            ? `${Math.max(1, Math.round(file.size / 1024))} KB`
            : `${(file.size / (1024 * 1024)).toFixed(1)} MB`;
        setMessageAttachments((prev) => [
          ...prev,
          {
            name: file.name,
            sizeLabel,
            url,
            mimeType: file.type || "application/octet-stream",
          },
        ]);
      };
      reader.readAsDataURL(file);
    });
  }, []);

  const handleRemoveMessageAttachment = useCallback((index: number) => {
    setMessageAttachments((prev) => prev.filter((_, idx) => idx !== index));
  }, []);

  const handleSendMessage = useCallback(async () => {
    const trimmed = messageText.trim();
    if (!trimmed && messageAttachments.length === 0) {
      toast.error("Please enter a message or attach a file before sending.");
      return;
    }
    try {
      await sendInquiryMutation({
        recipientId: profile.id,
        message: trimmed || `Shared ${messageAttachments.length} attachment(s)`,
      }).unwrap();
    } catch {
      // Fallback simulated success
    }
    const attachmentSummary =
      messageAttachments.length > 0
        ? `\n[Attachments: ${messageAttachments.map((a) => a.name).join(", ")}]`
        : "";
    dispatch(
      openOrCreateConversationLocal({
        participantId: profile.id,
        participantName: profile.name,
        participantRole: profile.roleTitle || "Service Professional",
        participantLocation: profile.location,
        participantVerified: true,
        avatarUrl: profile.avatarUrl,
        initialMessage: `${trimmed}${attachmentSummary}`.trim(),
      })
    );
    toast.success(`Conversation started with ${profile.name}!`);
    setMessageText("");
    setMessageAttachments([]);
    setIsMessagingOpen(false);
    router.push("/messages");
  }, [
    dispatch,
    messageAttachments,
    messageText,
    profile.avatarUrl,
    profile.id,
    profile.location,
    profile.name,
    profile.roleTitle,
    router,
    sendInquiryMutation,
  ]);

  const handleEditProfileClick = useCallback(() => {
    router.push(
      isCompanyProfile ? buildEditCompanyProfileHref() : buildEditProfileHref()
    );
  }, [isCompanyProfile, router]);

  const handleEditPhotoClick = useCallback(() => {
    router.push(
      isCompanyProfile ? buildCompanyPhotoHref() : buildProfilePhotoHref()
    );
  }, [isCompanyProfile, router]);

  const handleShareProfileClick = useCallback(async () => {
    const targetPath = isCompanyProfile
      ? `/profile/${profile.id}`
      : `/profile/${profile.id}`;
    const shareUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${targetPath}`
        : targetPath;
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
      }
      toast.success("Profile link copied to clipboard!");
    } catch {
      toast.success("Profile link ready to share!");
    }
  }, [isCompanyProfile, profile.id]);

  const handleTogglePreviewAsClient = useCallback(() => {
    setIsPreviewingAsClient((prev) => !prev);
    setIsMessagingOpen(false);
  }, []);

  const handleToggleAvailability = useCallback(() => {
    dispatch(
      toggleOwnAvailabilityLocal({
        mode: isCompanyProfile ? "company" : "individual",
      })
    );
    const nextState = isCompanyProfile
      ? !(companyDetails?.isCurrentlyOpen ?? true)
      : !(profile.isAvailableForWork ?? true);
    toast.success(
      isCompanyProfile
        ? nextState
          ? "Company status set to Open Now."
          : "Company status set to Closed."
        : nextState
        ? "Status set to Available for Work."
        : "Status set to Unavailable."
    );
  }, [
    companyDetails?.isCurrentlyOpen,
    dispatch,
    isCompanyProfile,
    profile.isAvailableForWork,
  ]);

  const handleOpenPortfolioItem = useCallback(
    (item: ProfilePortfolioItem) => {
      setSelectedPortfolioItem(item);
      setPortfolioModalMode("view");
      setPortfolioModalOpen(true);
    },
    []
  );

  const handleOpenAddProjectModal = useCallback(() => {
    setSelectedPortfolioItem(null);
    setPortfolioModalMode("create");
    setPortfolioModalOpen(true);
  }, []);

  const handleCreatePortfolioProject = useCallback(
    (payload: AddPortfolioProjectPayload) => {
      const now = new Date();
      const monthYear = now
        .toLocaleDateString("en-US", { month: "short", year: "numeric" })
        .toUpperCase();
      const newProject: ProfilePortfolioItem = {
        id: `proj-${Date.now()}`,
        title: payload.title,
        category: payload.filterCategory,
        filterCategory: payload.filterCategory,
        dateLabel: monthYear,
        createdAtISO: now.toISOString().slice(0, 10),
        description: payload.description,
        tags: payload.tags,
        imageUrl: payload.imageUrl,
      };
      dispatch(
        isCompanyProfile
          ? addCompanyPortfolioProjectLocal(newProject)
          : addPortfolioProjectLocal(newProject)
      );
      setPortfolioCategory("All Projects");
      setPortfolioPage(1);
      toast.success("Portfolio project added!");
    },
    [dispatch, isCompanyProfile]
  );

  const handleDeletePortfolioProject = useCallback(
    (projectId: string) => {
      dispatch(
        isCompanyProfile
          ? deleteCompanyPortfolioProjectLocal({ projectId })
          : deletePortfolioProjectLocal({ projectId })
      );
      toast.success("Project removed from portfolio.");
    },
    [dispatch, isCompanyProfile]
  );

  const handleReplyToReview = useCallback(
    async (reviewId: string, responseText: string) => {
      const trimmed = responseText.trim();
      if (!trimmed) {
        toast.error("Please enter a response before submitting.");
        return;
      }
      const date = formatProfileDisplayDate(new Date());
      try {
        await submitReviewResponseMutation({
          reviewId,
          response: trimmed,
        }).unwrap();
      } catch {
        // Fallback already persists locally
      }
      dispatch(replyToReviewLocal({ reviewId, text: trimmed, date }));
      toast.success("Response published!");
    },
    [dispatch, submitReviewResponseMutation]
  );

  const handleSubmitCustomerReview = useCallback(
    async (payload: { rating: number; comment: string }) => {
      const now = new Date();
      const review: ProfileReviewItem = {
        id: `rev-${Date.now()}`,
        authorName: "You (Verified Client)",
        authorRole: "Verified Purchase",
        timeAgo: "Just now",
        dateLabel: formatProfileDisplayDate(now),
        createdAtISO: now.toISOString().slice(0, 10),
        verifiedPurchase: true,
        avatarUrl: "",
        rating: payload.rating,
        helpfulCount: 0,
        comment: payload.comment,
      };
      try {
        await submitCustomerReviewMutation({
          profileId: profile.id,
          rating: payload.rating,
          comment: payload.comment,
        }).unwrap();
      } catch {
        // Fallback persists in Redux
      }
      dispatch(addCustomerReviewLocal({ profileId: profile.id, review }));
      setReviewsPage(1);
      toast.success("Thank you for your review!");
    },
    [dispatch, profile.id, submitCustomerReviewMutation]
  );

  const handleToggleReviewHelpful = useCallback(
    (reviewId: string) => {
      dispatch(toggleReviewHelpfulLocal({ reviewId }));
    },
    [dispatch]
  );

  const handleShareReview = useCallback(
    async (review: ProfileReviewItem) => {
      const url =
        typeof window !== "undefined"
          ? `${window.location.origin}/profile/${profile.id}?tab=reviews`
          : `/profile/${profile.id}?tab=reviews`;
      try {
        if (typeof navigator !== "undefined" && navigator.clipboard) {
          await navigator.clipboard.writeText(url);
        }
        toast.success(`Link to ${review.authorName}'s review copied!`);
      } catch {
        toast.success("Review link ready to share!");
      }
    },
    [profile.id]
  );

  const handleSocialClick = useCallback((platform: string) => {
    toast.success(`Opening ${profile.name} on ${platform}`);
  }, [profile.name]);

  return {
    router,
    profile,
    isCompanyProfile,
    companyDetails,
    isOwner,
    isOwnerRole,
    isPreviewingAsClient,
    activeTab,
    isFollowing,
    isMessagingOpen,
    setIsMessagingOpen,
    messageText,
    setMessageText,
    messageAttachments,
    handleAttachMessageFiles,
    handleRemoveMessageAttachment,
    servicesSearchQuery,
    setServicesSearchQuery,
    filteredServices,
    portfolioCategories,
    portfolioCategory,
    setPortfolioCategory: (cat: string) => {
      setPortfolioCategory(cat);
      setPortfolioPage(1);
    },
    portfolioSort,
    setPortfolioSort: (sort: ProfileSortPortfolio) => {
      setPortfolioSort(sort);
      setPortfolioPage(1);
    },
    paginatedPortfolio,
    setPortfolioPage,
    reviewsSort,
    setReviewsSort: (sort: ProfileSortReview) => {
      setReviewsSort(sort);
      setReviewsPage(1);
    },
    reviewsFilter,
    setReviewsFilter: (filter: ProfileReviewFilter) => {
      setReviewsFilter(filter);
      setReviewsPage(1);
    },
    paginatedReviews,
    filteredReviewsCount: filteredReviews.length,
    setReviewsPage,
    repliedReviewsCount,
    helpfulReviewIds,
    portfolioModalOpen,
    setPortfolioModalOpen,
    portfolioModalMode,
    selectedPortfolioItem,
    writeReviewModalOpen,
    setWriteReviewModalOpen,
    handleTabChange,
    handleToggleFollow,
    handleToggleMessaging,
    handleServiceAction,
    handleManageService,
    handleAddNewService,
    handleSendMessage,
    handleEditProfileClick,
    handleEditPhotoClick,
    handleShareProfileClick,
    handleTogglePreviewAsClient,
    handleToggleAvailability,
    handleOpenPortfolioItem,
    handleOpenAddProjectModal,
    handleCreatePortfolioProject,
    handleDeletePortfolioProject,
    handleReplyToReview,
    handleSubmitCustomerReview,
    handleToggleReviewHelpful,
    handleShareReview,
    handleSocialClick,
  };
}

export function useEditProfileService(mode: ProfileEntityMode = "individual") {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const ownProfile = useAppSelector(selectOwnProfessionalProfile);
  const ownCompanyProfile = useAppSelector(selectOwnCompanyProfile);
  const pendingContactUpdate = useAppSelector(selectPendingContactUpdate);
  const activeSourceProfile =
    mode === "company" ? ownCompanyProfile : ownProfile;

  const [updateMutation, { isLoading: isUpdatingIndividual }] =
    useUpdateOwnProfessionalProfileMutation();
  const [updateCompanyMutation, { isLoading: isUpdatingCompany }] =
    useUpdateOwnCompanyProfileMutation();
  const [requestContactMutation] = useRequestContactUpdateMutation();

  const [fullName, setFullName] = useState(activeSourceProfile.name);
  const [category, setCategory] = useState(
    activeSourceProfile.category ||
      (mode === "company"
        ? "Interior Architecture & Renovation"
        : "Interior Design")
  );
  const [location, setLocation] = useState(activeSourceProfile.location);
  const [bio, setBio] = useState(activeSourceProfile.bio);
  const [skills, setSkills] = useState<string[]>(
    activeSourceProfile.skills ?? []
  );
  const [skillInput, setSkillInput] = useState("");
  const [avatarUrl, setAvatarUrl] = useState(activeSourceProfile.avatarUrl);
  const [teamStrength, setTeamStrength] = useState(
    activeSourceProfile.companyDetails?.teamStrength ?? ""
  );
  const [websiteUrl, setWebsiteUrl] = useState(
    activeSourceProfile.companyDetails?.socialLinks?.website ?? ""
  );
  const [instagramUrl, setInstagramUrl] = useState(
    activeSourceProfile.companyDetails?.socialLinks?.instagram ?? ""
  );
  const [linkedinUrl, setLinkedinUrl] = useState(
    activeSourceProfile.companyDetails?.socialLinks?.linkedin ?? ""
  );
  const [facebookUrl, setFacebookUrl] = useState(
    activeSourceProfile.companyDetails?.socialLinks?.facebook ?? ""
  );
  const [showMapPicker, setShowMapPicker] = useState(false);
  const [contactModalOpen, setContactModalOpen] = useState(false);

  const [fullNameError, setFullNameError] = useState<string | undefined>(
    undefined
  );
  const [locationError, setLocationError] = useState<string | undefined>(
    undefined
  );
  const [bioError, setBioError] = useState<string | undefined>(undefined);
  const [isSavingLocal, setIsSavingLocal] = useState(false);

  useEffect(() => {
    setAvatarUrl(activeSourceProfile.avatarUrl);
  }, [activeSourceProfile.avatarUrl]);

  const handleFullNameChange = useCallback((value: string) => {
    setFullName(value);
    setFullNameError(undefined);
  }, []);

  const handleLocationChange = useCallback((value: string) => {
    setLocation(value);
    setLocationError(undefined);
  }, []);

  const handleBioChange = useCallback((value: string) => {
    if (value.length <= 500) {
      setBio(value);
      setBioError(undefined);
    }
  }, []);

  const handleSelectPresetLocation = useCallback((preset: string) => {
    setLocation(preset);
    setLocationError(undefined);
    setShowMapPicker(false);
  }, []);

  const handleAddSkill = useCallback(
    (explicit?: string) => {
      const candidate = (explicit ?? skillInput).replace(/,/g, "").trim();
      if (!candidate) return;

      if (skills.length >= 10) {
        toast.error("Maximum of 10 items allowed.");
        return;
      }

      const duplicate = skills.some(
        (s) => s.toLowerCase() === candidate.toLowerCase()
      );
      if (duplicate) {
        setSkillInput("");
        return;
      }

      setSkills((prev) => [...prev, candidate]);
      setSkillInput("");
    },
    [skillInput, skills]
  );

  const handleRemoveSkill = useCallback((skillToRemove: string) => {
    setSkills((prev) => prev.filter((s) => s !== skillToRemove));
  }, []);

  const handleUploadPhotoClick = useCallback(() => {
    const baseHref =
      mode === "company" ? buildCompanyPhotoHref() : buildProfilePhotoHref();
    const returnTo =
      mode === "company" ? buildEditCompanyProfileHref() : buildEditProfileHref();
    const sep = baseHref.includes("?") ? "&" : "?";
    router.push(`${baseHref}${sep}returnTo=${encodeURIComponent(returnTo)}`);
  }, [mode, router]);

  const handleRemovePhoto = useCallback(() => {
    setAvatarUrl("");
  }, []);

  const handleCancel = useCallback(() => {
    router.push(
      mode === "company" ? buildCompanyProfileHref() : buildProfileHref()
    );
  }, [mode, router]);

  const handleSubmit = useCallback(async () => {
    const trimmedName = fullName.trim();
    const trimmedLocation = location.trim();
    const trimmedBio = bio.trim();

    let hasError = false;
    if (trimmedName.length < 2) {
      setFullNameError(
        mode === "company"
          ? "Please enter your business name (at least 2 characters)."
          : "Please enter your full name (at least 2 characters)."
      );
      hasError = true;
    }
    if (trimmedLocation.length < 2) {
      setLocationError("Please provide your primary service location.");
      hasError = true;
    }
    if (trimmedBio.length > 500) {
      setBioError("Bio cannot exceed 500 characters.");
      hasError = true;
    }

    if (hasError) {
      toast.error("Please fix the highlighted fields.");
      return;
    }

    setIsSavingLocal(true);
    const payload = {
      fullName: trimmedName,
      category,
      location: trimmedLocation,
      bio: trimmedBio,
      skills,
      avatarUrl,
      ...(mode === "company"
        ? {
            teamStrength: teamStrength.trim(),
            websiteUrl: websiteUrl.trim(),
            instagramUrl: instagramUrl.trim(),
            linkedinUrl: linkedinUrl.trim(),
            facebookUrl: facebookUrl.trim(),
          }
        : {}),
    };

    try {
      if (mode === "company") {
        await updateCompanyMutation(payload).unwrap();
      } else {
        await updateMutation(payload).unwrap();
      }
    } catch {
      // Mock fallback: persist local profile updates
    } finally {
      dispatch(
        mode === "company"
          ? updateOwnCompanyProfileLocal(payload)
          : updateOwnProfileLocal(payload)
      );
      if (mode === "individual") {
        const parts = trimmedName.split(/\s+/);
        dispatch(
          updateUser({
            fullName: trimmedName,
            firstName: parts[0] || trimmedName,
            lastName: parts.slice(1).join(" "),
            avatarUrl,
            category,
          })
        );
      }
      setIsSavingLocal(false);
    }

    toast.success(
      mode === "company"
        ? "Company profile updated!"
        : "Profile changes saved!"
    );
    router.push(
      mode === "company" ? buildCompanyProfileHref() : buildProfileHref()
    );
  }, [
    avatarUrl,
    bio,
    category,
    dispatch,
    facebookUrl,
    fullName,
    instagramUrl,
    linkedinUrl,
    location,
    mode,
    router,
    skills,
    teamStrength,
    updateCompanyMutation,
    updateMutation,
    websiteUrl,
  ]);

  const handleSubmitContactUpdate = useCallback(
    async (payload: RequestContactUpdatePayload) => {
      try {
        await requestContactMutation(payload).unwrap();
      } catch {
        // Fallback mock submission
      }
      dispatch(
        setPendingContactUpdateLocal({
          email: payload.email,
          phone: payload.phone,
          reason: payload.reason,
          submittedAt: new Date().toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          }),
          status: "pending",
        })
      );
      toast.success(
        "Your contact information update request has been submitted for verification."
      );
    },
    [dispatch, requestContactMutation]
  );

  const pendingContactUpdateSummary = pendingContactUpdate
    ? [pendingContactUpdate.email, pendingContactUpdate.phone]
        .filter(Boolean)
        .join(" • ")
    : undefined;

  return {
    fullName,
    fullNameError,
    category,
    setCategory,
    location,
    locationError,
    bio,
    bioError,
    skills,
    skillInput,
    setSkillInput,
    avatarUrl,
    teamStrength,
    setTeamStrength,
    websiteUrl,
    setWebsiteUrl,
    instagramUrl,
    setInstagramUrl,
    linkedinUrl,
    setLinkedinUrl,
    facebookUrl,
    setFacebookUrl,
    pendingContactUpdateSummary,
    showMapPicker,
    setShowMapPicker,
    contactModalOpen,
    setContactModalOpen,
    isSaving: isSavingLocal || isUpdatingIndividual || isUpdatingCompany,
    handleFullNameChange,
    handleLocationChange,
    handleBioChange,
    handleSelectPresetLocation,
    handleAddSkill,
    handleRemoveSkill,
    handleUploadPhotoClick,
    handleRemovePhoto,
    handleCancel,
    handleSubmit,
    handleSubmitContactUpdate,
  };
}

export function useProfilePhotoService(mode: ProfileEntityMode = "individual") {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnToParam = searchParams.get("returnTo");
  const dispatch = useAppDispatch();
  const ownProfile = useAppSelector(selectOwnProfessionalProfile);
  const ownCompanyProfile = useAppSelector(selectOwnCompanyProfile);
  const consumerProfile = useAppSelector(selectConsumerProfile);

  const activeSourceProfile =
    mode === "company"
      ? ownCompanyProfile
      : mode === "consumer"
        ? {
            name: consumerProfile.fullName,
            avatarUrl: consumerProfile.avatarUrl,
          }
        : ownProfile;

  const [updatePhotoMutation, { isLoading: isMutatingIndividual }] =
    useUpdateOwnProfilePhotoMutation();
  const [updateCompanyPhotoMutation, { isLoading: isMutatingCompany }] =
    useUpdateOwnCompanyPhotoMutation();
  const [updateConsumerPhotoMutation, { isLoading: isMutatingConsumer }] =
    useUpdateConsumerPhotoMutation();

  const [previewUrl, setPreviewUrl] = useState(activeSourceProfile.avatarUrl);
  const [pendingDataUrl, setPendingDataUrl] = useState<string | null>(null);
  const [selectedFileName, setSelectedFileName] = useState<
    string | undefined
  >(undefined);
  const [isRemoved, setIsRemoved] = useState(false);
  const [fileError, setFileError] = useState<string | undefined>(undefined);
  const [dimensionWarning, setDimensionWarning] = useState<
    string | undefined
  >(undefined);
  const [isSavingLocal, setIsSavingLocal] = useState(false);

  const handleFileSelect = useCallback((file: File) => {
    const validation = validateProfilePhotoFile(file);
    if (!validation.valid) {
      setFileError(validation.error);
      toast.error(validation.error ?? "Invalid image file.");
      return;
    }

    setFileError(undefined);
    setDimensionWarning(undefined);
    setSelectedFileName(file.name);
    setIsRemoved(false);

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      if (!dataUrl) return;
      setPreviewUrl(dataUrl);
      setPendingDataUrl(dataUrl);

      const probe = new Image();
      probe.onload = () => {
        if (probe.naturalWidth < 400 || probe.naturalHeight < 400) {
          setDimensionWarning(
            `Image is ${probe.naturalWidth}x${probe.naturalHeight}px. Minimum recommended size is 400x400px.`
          );
        }
      };
      probe.src = dataUrl;
    };
    reader.readAsDataURL(file);
  }, []);

  const handleRemovePhoto = useCallback(() => {
    setPreviewUrl("");
    setPendingDataUrl("");
    setSelectedFileName(undefined);
    setFileError(undefined);
    setDimensionWarning(undefined);
    setIsRemoved(true);
  }, []);

  const fallbackReturnHref =
    returnToParam && returnToParam.startsWith("/profile")
      ? returnToParam
      : mode === "company"
      ? buildCompanyProfileHref()
      : buildProfileHref();

  const handleCancel = useCallback(() => {
    router.push(fallbackReturnHref);
  }, [fallbackReturnHref, router]);

  const handleSubmit = useCallback(async () => {
    const nextAvatarUrl = isRemoved ? "" : (pendingDataUrl ?? previewUrl);

    setIsSavingLocal(true);
    try {
      if (mode === "company") {
        await updateCompanyPhotoMutation({ avatarUrl: nextAvatarUrl }).unwrap();
      } else if (mode === "consumer") {
        await updateConsumerPhotoMutation({ avatarUrl: nextAvatarUrl }).unwrap();
      } else {
        await updatePhotoMutation({ avatarUrl: nextAvatarUrl }).unwrap();
      }
    } catch {
      // Mock fallback: persist local photo update
    } finally {
      if (mode === "company") {
        dispatch(updateOwnCompanyPhotoLocal({ avatarUrl: nextAvatarUrl }));
      } else if (mode === "consumer") {
        dispatch(updateConsumerPhotoLocal({ avatarUrl: nextAvatarUrl }));
      } else {
        dispatch(updateOwnProfilePhotoLocal({ avatarUrl: nextAvatarUrl }));
        dispatch(updateUser({ avatarUrl: nextAvatarUrl }));
      }
      setIsSavingLocal(false);
    }

    toast.success(
      isRemoved
        ? mode === "company"
          ? "Company logo removed."
          : "Profile photo removed."
        : mode === "company"
          ? "Company logo updated!"
          : "Profile photo updated!"
    );
    router.push(fallbackReturnHref);
  }, [
    dispatch,
    fallbackReturnHref,
    isRemoved,
    mode,
    pendingDataUrl,
    previewUrl,
    router,
    updateCompanyPhotoMutation,
    updateConsumerPhotoMutation,
    updatePhotoMutation,
  ]);

  return {
    displayName: activeSourceProfile.name,
    previewUrl,
    hasCustomPhoto: Boolean(previewUrl),
    selectedFileName,
    fileError,
    dimensionWarning,
    isSaving:
      isSavingLocal ||
      isMutatingIndividual ||
      isMutatingCompany ||
      isMutatingConsumer,
    handleFileSelect,
    handleRemovePhoto,
    handleCancel,
    handleSubmit,
  };
}

export function useConsumerProfileService() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();

  const consumerProfile = useAppSelector(selectConsumerProfile);
  const orders = useAppSelector(selectAllOrders);
  const requests = useAppSelector(selectAllRequests);
  const walletSummary = useAppSelector(selectWalletSummary);
  const followedProIds = useAppSelector(selectFollowedProIds);
  const customReviewsByProfileId = useAppSelector(
    selectCustomReviewsByProfileId
  );

  const tabFromUrl = searchParams.get("tab");
  const [activeTab, setActiveTab] = useState<ConsumerProfileTabId>(
    tabFromUrl ? normalizeConsumerProfileTab(tabFromUrl) : "overview"
  );
  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [editingAddress, setEditingAddress] =
    useState<ConsumerSavedAddress | null>(null);

  useEffect(() => {
    if (tabFromUrl) {
      setActiveTab(normalizeConsumerProfileTab(tabFromUrl));
    }
  }, [tabFromUrl]);

  const savedProfessionals = useMemo(
    () =>
      resolveSavedProfessionalsList([
        ...followedProIds,
        ...consumerProfile.savedProIds,
      ]),
    [consumerProfile.savedProIds, followedProIds]
  );

  const writtenReviews: ConsumerWrittenReview[] = useMemo(() => {
    const customList: ConsumerWrittenReview[] = [];
    for (const [proId, items] of Object.entries(customReviewsByProfileId)) {
      const pro = getProfessionalProfileById(proId);
      for (const item of items) {
        customList.push({
          id: item.id,
          professionalId: proId,
          professionalName: pro.name,
          professionalAvatar: pro.avatarUrl,
          professionalCategory: pro.roleTitle,
          rating: item.rating,
          dateLabel: item.dateLabel || item.timeAgo,
          comment: item.comment,
          professionalResponse: item.professionalResponse,
        });
      }
    }
    return [...customList, ...consumerProfile.writtenReviews];
  }, [consumerProfile.writtenReviews, customReviewsByProfileId]);

  const stats = useMemo(() => {
    const activeOrdersCount = orders.filter(
      (o) => o.status !== "completed" && o.status !== "cancelled"
    ).length;
    const openRequestsCount = requests.filter(
      (r) => r.status === "open" || r.status === "in-progress"
    ).length;

    return {
      activeOrdersCount,
      openRequestsCount,
      walletBalanceFormatted: formatConsumerNairaBalance(
        walletSummary.availableBalance
      ),
      savedProsCount: savedProfessionals.length,
    };
  }, [orders, requests, savedProfessionals.length, walletSummary.availableBalance]);

  const recentActivity: ConsumerRecentActivityItem[] = useMemo(() => {
    const orderItems: ConsumerRecentActivityItem[] = orders
      .slice(0, 2)
      .map((order) => ({
        id: order.id,
        kind: "order",
        title: order.title,
        subtitle: `${order.providerName} • Order ${order.code}`,
        statusLabel: order.status.replace(/-/g, " "),
        statusVariant:
          order.status === "completed"
            ? "success"
            : order.status === "in-progress"
              ? "info"
              : order.status === "awaiting-confirmation"
                ? "warning"
                : "muted",
        href: `/orders/${order.id}`,
      }));

    const requestItems: ConsumerRecentActivityItem[] = requests
      .slice(0, 2)
      .map((req) => ({
        id: req.id,
        kind: "request",
        title: req.title,
        subtitle: `${req.category} • ${req.quotesBadgeLabel}`,
        statusLabel: req.status.replace(/-/g, " "),
        statusVariant:
          req.status === "open"
            ? "info"
            : req.status === "in-progress"
              ? "warning"
              : req.status === "completed"
                ? "success"
                : "muted",
        href: `/requests/${req.id}`,
      }));

    return [...orderItems, ...requestItems].slice(0, 4);
  }, [orders, requests]);

  const defaultAddress = useMemo(
    () =>
      consumerProfile.savedAddresses.find((a) => a.isDefault) ??
      consumerProfile.savedAddresses[0],
    [consumerProfile.savedAddresses]
  );

  const handleTabChange = useCallback((tab: ConsumerProfileTabId) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const handleEditProfile = useCallback(() => {
    router.push(buildEditProfileHref());
  }, [router]);

  const handleEditPhoto = useCallback(() => {
    router.push(buildProfilePhotoHref());
  }, [router]);

  const handlePostRequest = useCallback(() => {
    router.push("/requests/new");
  }, [router]);

  const handleOpenAddAddress = useCallback(() => {
    setEditingAddress(null);
    setAddressModalOpen(true);
  }, []);

  const handleOpenEditAddress = useCallback((address: ConsumerSavedAddress) => {
    setEditingAddress(address);
    setAddressModalOpen(true);
  }, []);

  const handleSaveAddress = useCallback(
    (values: ConsumerAddressFormValues) => {
      dispatch(saveConsumerAddressLocal(values));
      toast.success(
        values.id ? "Service address updated!" : "Service address added!"
      );
    },
    [dispatch]
  );

  const handleDeleteAddress = useCallback(
    (addressId: string) => {
      dispatch(deleteConsumerAddressLocal({ addressId }));
      toast.success("Service address removed.");
    },
    [dispatch]
  );

  const handleSetDefaultAddress = useCallback(
    (addressId: string) => {
      dispatch(setDefaultConsumerAddressLocal({ addressId }));
      toast.success("Default service address updated.");
    },
    [dispatch]
  );

  const handleRemoveSavedPro = useCallback(
    (proId: string) => {
      if (consumerProfile.savedProIds.includes(proId)) {
        dispatch(toggleConsumerSavedProLocal({ proId }));
      }
      if (followedProIds.includes(proId)) {
        dispatch(toggleFollowedProfessional(proId));
      }
      toast.success("Removed from saved professionals.");
    },
    [consumerProfile.savedProIds, dispatch, followedProIds]
  );

  const handleEditWrittenReview = useCallback(
    (reviewId: string, rating: number, comment: string) => {
      dispatch(updateConsumerWrittenReviewLocal({ reviewId, rating, comment }));
      toast.success("Your review was updated.");
    },
    [dispatch]
  );

  const handleDeleteWrittenReview = useCallback(
    (reviewId: string) => {
      dispatch(deleteConsumerWrittenReviewLocal({ reviewId }));
      toast.success("Review deleted.");
    },
    [dispatch]
  );

  return {
    profile: consumerProfile,
    stats,
    defaultAddress,
    recentActivity,
    savedProfessionals,
    writtenReviews,
    activeTab,
    addressModalOpen,
    setAddressModalOpen,
    editingAddress,
    handleTabChange,
    handleEditProfile,
    handleEditPhoto,
    handlePostRequest,
    handleOpenAddAddress,
    handleOpenEditAddress,
    handleSaveAddress,
    handleDeleteAddress,
    handleSetDefaultAddress,
    handleRemoveSavedPro,
    handleEditWrittenReview,
    handleDeleteWrittenReview,
    handleViewPro: (proId: string) => router.push(buildPublicProfileHref(proId)),
    handleMessagePro: () => router.push("/messages"),
    handleExplorePros: () => router.push("/search"),
    handleBrowseOrders: () => router.push("/orders"),
    handleOpenWallet: () => router.push("/wallet"),
    handleOpenOrders: () => router.push("/orders"),
    handleOpenRequests: () => router.push("/requests"),
  };
}

export function useConsumerEditProfileService() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const consumerProfile = useAppSelector(selectConsumerProfile);
  const [updateConsumerMutation, { isLoading: isMutating }] =
    useUpdateConsumerProfileMutation();

  const [fullName, setFullName] = useState(consumerProfile.fullName);
  const [email, setEmail] = useState(consumerProfile.email);
  const [phone, setPhone] = useState(consumerProfile.phone);
  const [location, setLocation] = useState(consumerProfile.location);
  const [bio, setBio] = useState(consumerProfile.bio);
  const [preferredContact, setPreferredContact] =
    useState<ConsumerContactPreference>(consumerProfile.preferredContact);
  const [serviceInterests, setServiceInterests] = useState<string[]>(
    consumerProfile.serviceInterests
  );
  const [avatarUrl, setAvatarUrl] = useState(consumerProfile.avatarUrl);
  const [showMapPicker, setShowMapPicker] = useState(false);

  const [fullNameError, setFullNameError] = useState<string | undefined>(
    undefined
  );
  const [emailError, setEmailError] = useState<string | undefined>(undefined);
  const [phoneError, setPhoneError] = useState<string | undefined>(undefined);
  const [locationError, setLocationError] = useState<string | undefined>(
    undefined
  );
  const [bioError, setBioError] = useState<string | undefined>(undefined);
  const [isSavingLocal, setIsSavingLocal] = useState(false);

  useEffect(() => {
    setAvatarUrl(consumerProfile.avatarUrl);
  }, [consumerProfile.avatarUrl]);

  const handleToggleInterest = useCallback((interest: string) => {
    setServiceInterests((prev) =>
      prev.includes(interest)
        ? prev.filter((item) => item !== interest)
        : [...prev, interest]
    );
  }, []);

  const handleSelectPresetLocation = useCallback((preset: string) => {
    setLocation(preset);
    setLocationError(undefined);
    setShowMapPicker(false);
  }, []);

  const handleCancel = useCallback(() => {
    router.push(buildProfileHref());
  }, [router]);

  const handleSubmit = useCallback(async () => {
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();
    const trimmedLocation = location.trim();
    const trimmedBio = bio.trim();

    let hasError = false;
    if (trimmedName.length < 2) {
      setFullNameError("Please enter your full name.");
      hasError = true;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setEmailError("Please enter a valid email address.");
      hasError = true;
    }
    if (trimmedPhone.length < 7) {
      setPhoneError("Please enter a valid phone number.");
      hasError = true;
    }
    if (trimmedLocation.length < 2) {
      setLocationError("Please select or enter your location.");
      hasError = true;
    }
    if (trimmedBio.length > 300) {
      setBioError("About notes cannot exceed 300 characters.");
      hasError = true;
    }

    if (hasError) {
      toast.error("Please fix the highlighted fields.");
      return;
    }

    setIsSavingLocal(true);
    const payload = {
      fullName: trimmedName,
      email: trimmedEmail,
      phone: trimmedPhone,
      location: trimmedLocation,
      bio: trimmedBio,
      preferredContact,
      serviceInterests,
      avatarUrl,
    };

    try {
      await updateConsumerMutation(payload).unwrap();
    } catch {
      // Mock fallback persists in Redux
    } finally {
      dispatch(updateConsumerProfileLocal(payload));
      setIsSavingLocal(false);
    }

    toast.success("Your profile has been updated!");
    router.push(buildProfileHref());
  }, [
    avatarUrl,
    bio,
    dispatch,
    email,
    fullName,
    location,
    phone,
    preferredContact,
    router,
    serviceInterests,
    updateConsumerMutation,
  ]);

  return {
    fullName,
    fullNameError,
    email,
    emailError,
    phone,
    phoneError,
    location,
    locationError,
    bio,
    bioError,
    preferredContact,
    setPreferredContact,
    serviceInterests,
    avatarUrl,
    showMapPicker,
    setShowMapPicker,
    isSaving: isSavingLocal || isMutating,
    onFullNameChange: (val: string) => {
      setFullName(val);
      setFullNameError(undefined);
    },
    onEmailChange: (val: string) => {
      setEmail(val);
      setEmailError(undefined);
    },
    onPhoneChange: (val: string) => {
      setPhone(val);
      setPhoneError(undefined);
    },
    onLocationChange: (val: string) => {
      setLocation(val);
      setLocationError(undefined);
    },
    onBioChange: (val: string) => {
      if (val.length <= 300) {
        setBio(val);
        setBioError(undefined);
      }
    },
    handleSelectPresetLocation,
    handleToggleInterest,
    handleUploadPhotoClick: () => router.push(buildProfilePhotoHref()),
    handleRemovePhoto: () => setAvatarUrl(""),
    handleCancel,
    handleSubmit,
  };
}
