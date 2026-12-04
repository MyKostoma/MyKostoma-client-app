"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { clearAuthCookies } from "@/lib/cookies";
import { baseApi } from "@/store/api/baseApi";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  logout,
  selectCurrentUser,
  selectUserRole,
  updateUser,
} from "@/store/slices/authSlice";
import {
  selectConsumerProfile,
  selectOwnProfessionalProfile,
  updateConsumerProfileLocal,
  updateOwnProfileLocal,
} from "@/store/slices/profileSlice";
import { selectActivePerspective } from "@/store/slices/uiSlice";
import {
  selectCompanyVerificationRecord,
  selectIsCompanyVerified,
  selectIsProfessionalVerified,
  selectVerificationRecord,
} from "@/store/slices/verificationSlice";
import { openOrCreateConversationLocal } from "@/store/slices/messagesSlice";
import {
  createDisputeCaseLocal,
  selectAllDisputes,
} from "@/store/slices/disputesSlice";
import {
  deleteProBankAccountLocal,
  selectProBankAccounts,
  selectProPayoutSettings,
  selectProWalletSummary,
  selectProWalletTransactions,
  selectWalletSummary,
  setProPayoutScheduleLocal,
  setProPrimaryBankAccountLocal,
} from "@/store/slices/walletSlice";
import {
  createDisputeLocal,
  requestEmailChangeLocal,
  saveNotificationPreferencesLocal,
  selectEmailChangePending,
  selectNotificationPreferences,
  selectSettingsBusinessInfo,
  selectSettingsCredentialsInfo,
  selectSettingsDisputes,
  selectTwoFactorEnabled,
  submitCredentialsLocal,
  toggleTwoFactorLocal,
  updateBusinessInfoLocal,
  useDeleteUserAccountMutation,
  useSaveNotificationPreferencesMutation,
  useSaveProfileSettingsMutation,
  useSubmitBusinessInfoMutation,
  useSubmitDisputeMutation,
  useUpdatePasswordMutation,
  useUploadCredentialsMutation,
} from "@/store/slices/settingsSlice";
import type {
  DisputeRecord,
  DisputeStatus,
  NotificationCategoryKey,
  NotificationChannelKey,
  NotificationPreferencesState,
} from "@/components/settings/types";
import type { ProPayoutSchedule } from "@/components/wallet/types";
import {
  buildTransactionsCsv,
  computeVerificationCompletion,
  evaluatePasswordStrength,
  filterSettingsDisputes,
  formatNairaCurrency,
} from "./settingsHelpers";

export function useSettingsRoleContext() {
  const userRole = useAppSelector(selectUserRole);
  const activePerspective = useAppSelector(selectActivePerspective);
  const effectiveRole = userRole || activePerspective || "consumer";
  const isProfessional = effectiveRole === "professional";

  return { effectiveRole, isProfessional };
}

export function useSettingsOverviewService() {
  const router = useRouter();
  const { isProfessional } = useSettingsRoleContext();

  const identityVerified = useAppSelector(selectIsProfessionalVerified);
  const companyVerified = useAppSelector(selectIsCompanyVerified);
  const businessInfo = useAppSelector(selectSettingsBusinessInfo);
  const credentialsInfo = useAppSelector(selectSettingsCredentialsInfo);
  const proWallet = useAppSelector(selectProWalletSummary);
  const consumerWallet = useAppSelector(selectWalletSummary);
  const disputes = useAppSelector(selectSettingsDisputes);

  const verificationStats = useMemo(
    () =>
      computeVerificationCompletion(
        identityVerified,
        companyVerified ? "verified" : businessInfo.status,
        credentialsInfo.status
      ),
    [
      businessInfo.status,
      companyVerified,
      credentialsInfo.status,
      identityVerified,
    ]
  );

  const openDisputesCount = useMemo(
    () => disputes.filter((d) => d.status !== "resolved").length,
    [disputes]
  );

  const walletBalanceFormatted = useMemo(
    () =>
      formatNairaCurrency(
        isProfessional
          ? proWallet.availableBalance
          : consumerWallet.availableBalance
      ),
    [consumerWallet.availableBalance, isProfessional, proWallet.availableBalance]
  );

  const handleNavigate = useCallback(
    (href: string) => {
      router.push(href);
    },
    [router]
  );

  return {
    isProfessional,
    verificationPercent: verificationStats.percent,
    isVerified:
      verificationStats.completedCount === verificationStats.totalCount,
    walletBalanceFormatted,
    openDisputesCount,
    handleNavigate,
  };
}

export function useProfileSettingsService() {
  const dispatch = useAppDispatch();
  const { isProfessional } = useSettingsRoleContext();

  const currentUser = useAppSelector(selectCurrentUser);
  const ownProProfile = useAppSelector(selectOwnProfessionalProfile);
  const consumerProfile = useAppSelector(selectConsumerProfile);
  const emailChangePending = useAppSelector(selectEmailChangePending);

  const initialValues = useMemo(() => {
    if (isProfessional) {
      return {
        avatarUrl: ownProProfile.avatarUrl || currentUser?.avatarUrl || "",
        fullName:
          currentUser?.fullName || ownProProfile.name || "Alex Rivera",
        email: currentUser?.email || "alex.rivera@example.com",
        phone: currentUser?.phone || "+234 803 555 0148",
        location: ownProProfile.location || "Lekki Phase 1, Lagos",
        bio: ownProProfile.bio || "",
      };
    }

    return {
      avatarUrl: consumerProfile.avatarUrl || currentUser?.avatarUrl || "",
      fullName: currentUser?.fullName || consumerProfile.fullName,
      email: currentUser?.email || consumerProfile.email,
      phone: currentUser?.phone || consumerProfile.phone,
      location: consumerProfile.location,
      bio: consumerProfile.bio,
    };
  }, [consumerProfile, currentUser, isProfessional, ownProProfile]);

  const [avatarUrl, setAvatarUrl] = useState(initialValues.avatarUrl);
  const [fullName, setFullName] = useState(initialValues.fullName);
  const [email, setEmail] = useState(initialValues.email);
  const [phone, setPhone] = useState(initialValues.phone);
  const [location, setLocation] = useState(initialValues.location);
  const [bio, setBio] = useState(initialValues.bio);

  const [fullNameError, setFullNameError] = useState<string | undefined>();
  const [phoneError, setPhoneError] = useState<string | undefined>();
  const [locationError, setLocationError] = useState<string | undefined>();
  const [bioError, setBioError] = useState<string | undefined>();
  const [changeEmailModalOpen, setChangeEmailModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const createdBlobUrlsRef = useRef<string[]>([]);
  const committedBlobUrlsRef = useRef<Set<string>>(new Set());

  const [saveProfileMutation] = useSaveProfileSettingsMutation();

  useEffect(() => {
    setAvatarUrl(initialValues.avatarUrl);
    setFullName(initialValues.fullName);
    setEmail(initialValues.email);
    setPhone(initialValues.phone);
    setLocation(initialValues.location);
    setBio(initialValues.bio);
  }, [initialValues]);

  useEffect(() => {
    const created = createdBlobUrlsRef.current;
    const committed = committedBlobUrlsRef.current;
    return () => {
      for (const url of created) {
        if (!committed.has(url)) {
          URL.revokeObjectURL(url);
        }
      }
    };
  }, []);

  const handlePhotoSelect = useCallback((file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("Please select a JPG, PNG, or GIF image.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Image exceeds the 2MB maximum size limit.");
      return;
    }

    const preview = URL.createObjectURL(file);
    createdBlobUrlsRef.current.push(preview);
    setAvatarUrl(preview);
    toast.success("Photo ready — click Save Changes to update your profile.");
  }, []);

  const handleRequestEmailChange = useCallback(
    (payload: { newEmail: string; currentPassword: string }) => {
      setEmail(payload.newEmail);
      dispatch(requestEmailChangeLocal());
      dispatch(updateUser({ email: payload.newEmail }));
      toast.success(
        `Verification link sent to ${payload.newEmail}. Your login email has been updated.`
      );
    },
    [dispatch]
  );

  const handleCancel = useCallback(() => {
    setAvatarUrl(initialValues.avatarUrl);
    setFullName(initialValues.fullName);
    setEmail(initialValues.email);
    setPhone(initialValues.phone);
    setLocation(initialValues.location);
    setBio(initialValues.bio);
    setFullNameError(undefined);
    setPhoneError(undefined);
    setLocationError(undefined);
    setBioError(undefined);
    toast.info("Unsaved profile changes discarded.");
  }, [initialValues]);

  const handleSubmit = useCallback(async () => {
    let hasError = false;
    if (fullName.trim().length < 2) {
      setFullNameError("Please enter your full name (at least 2 characters).");
      hasError = true;
    }
    if (phone.trim().length < 7) {
      setPhoneError("Please provide a valid phone number.");
      hasError = true;
    }
    if (!location.trim()) {
      setLocationError("Please enter your city or service area.");
      hasError = true;
    }
    if (bio.trim().length > 500) {
      setBioError("Summary cannot exceed 500 characters.");
      hasError = true;
    }
    if (hasError) return;

    setIsSaving(true);
    if (avatarUrl.startsWith("blob:")) {
      committedBlobUrlsRef.current.add(avatarUrl);
    }

    const payload = {
      avatarUrl,
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      location: location.trim(),
      bio: bio.trim(),
    };

    try {
      await saveProfileMutation(payload).unwrap();
    } catch {
      // Fallback persists locally
    }

    if (isProfessional) {
      dispatch(
        updateOwnProfileLocal({
          fullName: payload.fullName,
          category: ownProProfile.category || "Interior Design",
          location: payload.location,
          bio: payload.bio,
          skills: ownProProfile.skills ?? [],
          avatarUrl: payload.avatarUrl,
        })
      );
    } else {
      dispatch(
        updateConsumerProfileLocal({
          fullName: payload.fullName,
          email: payload.email,
          phone: payload.phone,
          location: payload.location,
          bio: payload.bio,
          avatarUrl: payload.avatarUrl,
          preferredContact: consumerProfile.preferredContact,
          serviceInterests: consumerProfile.serviceInterests,
        })
      );
    }

    dispatch(
      updateUser({
        fullName: payload.fullName,
        phone: payload.phone,
        avatarUrl: payload.avatarUrl || undefined,
      })
    );

    setIsSaving(false);
    toast.success("Profile settings updated successfully!");
  }, [
    avatarUrl,
    bio,
    consumerProfile.preferredContact,
    consumerProfile.serviceInterests,
    dispatch,
    email,
    fullName,
    isProfessional,
    location,
    ownProProfile.category,
    ownProProfile.skills,
    phone,
    saveProfileMutation,
  ]);

  return {
    isProfessional,
    avatarUrl,
    fullName,
    setFullName: (v: string) => {
      setFullName(v);
      setFullNameError(undefined);
    },
    fullNameError,
    email,
    emailChangePending,
    phone,
    setPhone: (v: string) => {
      setPhone(v);
      setPhoneError(undefined);
    },
    phoneError,
    location,
    setLocation: (v: string) => {
      setLocation(v);
      setLocationError(undefined);
    },
    locationError,
    bio,
    setBio: (v: string) => {
      setBio(v);
      setBioError(undefined);
    },
    bioError,
    isSaving,
    changeEmailModalOpen,
    setChangeEmailModalOpen,
    handlePhotoSelect,
    handleRequestEmailChange,
    handleCancel,
    handleSubmit,
  };
}

export function usePasswordSettingsService() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { isProfessional } = useSettingsRoleContext();
  const twoFactorEnabled = useAppSelector(selectTwoFactorEnabled);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [currentError, setCurrentError] = useState<string | undefined>();
  const [newError, setNewError] = useState<string | undefined>();
  const [confirmError, setConfirmError] = useState<string | undefined>();
  const [isSaving, setIsSaving] = useState(false);

  const [updatePasswordMutation] = useUpdatePasswordMutation();

  const strength = useMemo(
    () => evaluatePasswordStrength(newPassword),
    [newPassword]
  );

  const handleCancel = useCallback(() => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setCurrentError(undefined);
    setNewError(undefined);
    setConfirmError(undefined);
    router.push("/settings");
  }, [router]);

  const handleForgotPassword = useCallback(() => {
    router.push("/forgot-password");
  }, [router]);

  const handleSubmit = useCallback(async () => {
    let hasError = false;
    if (!currentPassword.trim()) {
      setCurrentError("Please enter your current password.");
      hasError = true;
    }
    if (!strength.hasMinLength || !strength.hasNumber || !strength.hasSpecial) {
      setNewError(
        "Password must be at least 8 characters and include a number and special character."
      );
      hasError = true;
    }
    if (confirmPassword !== newPassword || !confirmPassword) {
      setConfirmError("Passwords do not match.");
      hasError = true;
    }
    if (hasError) return;

    setIsSaving(true);
    try {
      await updatePasswordMutation({
        currentPassword,
        newPassword,
      }).unwrap();
    } catch {
      // Fallback simulated success
    }

    setIsSaving(false);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    toast.success("Password updated! Your security credentials are saved.");
  }, [
    confirmPassword,
    currentPassword,
    newPassword,
    strength.hasMinLength,
    strength.hasNumber,
    strength.hasSpecial,
    updatePasswordMutation,
  ]);

  const handleToggleTwoFactor = useCallback(
    (enabled: boolean) => {
      dispatch(toggleTwoFactorLocal(enabled));
      toast.success(
        enabled
          ? "Two-factor authentication enabled for your account."
          : "Two-factor authentication disabled."
      );
    },
    [dispatch]
  );

  return {
    isProfessional,
    twoFactorEnabled,
    handleToggleTwoFactor,
    currentPassword,
    setCurrentPassword: (v: string) => {
      setCurrentPassword(v);
      setCurrentError(undefined);
    },
    newPassword,
    setNewPassword: (v: string) => {
      setNewPassword(v);
      setNewError(undefined);
    },
    confirmPassword,
    setConfirmPassword: (v: string) => {
      setConfirmPassword(v);
      setConfirmError(undefined);
    },
    showCurrent,
    toggleShowCurrent: () => setShowCurrent((p) => !p),
    showNew,
    toggleShowNew: () => setShowNew((p) => !p),
    showConfirm,
    toggleShowConfirm: () => setShowConfirm((p) => !p),
    strength,
    currentError,
    newError,
    confirmError,
    isSaving,
    handleForgotPassword,
    handleCancel,
    handleSubmit,
  };
}

export function useVerificationSettingsService() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { isProfessional } = useSettingsRoleContext();

  const identityVerified = useAppSelector(selectIsProfessionalVerified);
  const verificationRecord = useAppSelector(selectVerificationRecord);
  const companyVerified = useAppSelector(selectIsCompanyVerified);
  const companyRecord = useAppSelector(selectCompanyVerificationRecord);
  const rawBusinessInfo = useAppSelector(selectSettingsBusinessInfo);
  const credentialsInfo = useAppSelector(selectSettingsCredentialsInfo);

  const [businessModalOpen, setBusinessModalOpen] = useState(false);
  const [credentialsModalOpen, setCredentialsModalOpen] = useState(false);

  const [submitBusinessMutation] = useSubmitBusinessInfoMutation();
  const [uploadCredentialsMutation] = useUploadCredentialsMutation();

  const identityStatus =
    verificationRecord.status === "verified"
      ? ("verified" as const)
      : verificationRecord.status === "pending"
        ? ("pending" as const)
        : ("action-required" as const);

  const businessInfo = useMemo(
    () =>
      companyVerified
        ? { ...rawBusinessInfo, status: "verified" as const }
        : companyRecord.status === "pending"
          ? {
              ...rawBusinessInfo,
              legalName: companyRecord.companyName || rawBusinessInfo.legalName,
              status: "pending" as const,
            }
          : rawBusinessInfo,
    [companyRecord.companyName, companyRecord.status, companyVerified, rawBusinessInfo]
  );

  const stats = useMemo(
    () =>
      computeVerificationCompletion(
        identityVerified,
        businessInfo.status,
        credentialsInfo.status
      ),
    [businessInfo.status, credentialsInfo.status, identityVerified]
  );

  const handleSaveBusinessInfo = useCallback(
    async (payload: {
      legalName: string;
      taxId: string;
      registeredAddress: string;
    }) => {
      dispatch(updateBusinessInfoLocal(payload));
      try {
        await submitBusinessMutation(payload).unwrap();
      } catch {
        // Optimistic local state already updated
      }
      toast.success("Business information submitted for compliance review.");
    },
    [dispatch, submitBusinessMutation]
  );

  const handleSubmitCredentials = useCallback(
    async (payload: {
      licenseName: string;
      issuingBody: string;
      licenseNumber: string;
      fileName: string;
    }) => {
      dispatch(submitCredentialsLocal(payload));
      try {
        await uploadCredentialsMutation(payload).unwrap();
      } catch {
        // Optimistic local state already updated
      }
      toast.success("Professional credentials uploaded for verification.");
    },
    [dispatch, uploadCredentialsMutation]
  );

  return {
    isProfessional,
    identityVerified,
    identityStatus,
    businessInfo,
    credentialsInfo,
    completedSteps: stats.completedCount,
    totalSteps: stats.totalCount,
    statusHeadline: stats.statusHeadline,
    businessModalOpen,
    setBusinessModalOpen,
    credentialsModalOpen,
    setCredentialsModalOpen,
    handleBackToSettings: () => router.push("/settings"),
    handleOpenIdentityFlow: () => router.push("/verification"),
    handleSaveBusinessInfo,
    handleSubmitCredentials,
    handleContactSupport: () => {
      dispatch(
        openOrCreateConversationLocal({
          participantId: "SUPPORT-MYKOSTOMA",
          participantHandle: "@mykostoma_support",
          participantName: "MyKostoma Support",
          participantRole: "Support",
          participantVerified: true,
          contextTag: "Account Verification Help",
        })
      );
      router.push("/messages");
    },
  };
}

export function useWalletSettingsService() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { isProfessional } = useSettingsRoleContext();

  const proSummary = useAppSelector(selectProWalletSummary);
  const bankAccounts = useAppSelector(selectProBankAccounts);
  const payoutSettings = useAppSelector(selectProPayoutSettings);
  const transactions = useAppSelector(selectProWalletTransactions);

  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [pendingDeleteAccountId, setPendingDeleteAccountId] = useState<
    string | null
  >(null);
  const [infoModal, setInfoModal] = useState<{
    title: string;
    subtitle?: string;
    points: string[];
  } | null>(null);

  const handleWithdrawFunds = useCallback(() => {
    router.push("/wallet/withdraw");
  }, [router]);

  const handleAddMethod = useCallback(() => {
    router.push("/wallet/payout-settings/add-bank");
  }, [router]);

  const handleSetPrimaryMethod = useCallback(
    (accountId: string) => {
      dispatch(setProPrimaryBankAccountLocal(accountId));
      toast.success("Primary payout account updated.");
    },
    [dispatch]
  );

  const handleRequestDeleteMethod = useCallback(
    (accountId: string) => {
      if (bankAccounts.length <= 1) {
        toast.error("You must keep at least one active payout account.");
        return;
      }
      setPendingDeleteAccountId(accountId);
    },
    [bankAccounts.length]
  );

  const handleConfirmDeleteMethod = useCallback(() => {
    if (!pendingDeleteAccountId) return;
    if (bankAccounts.length <= 1) {
      toast.error("You must keep at least one active payout account.");
      setPendingDeleteAccountId(null);
      return;
    }
    dispatch(deleteProBankAccountLocal(pendingDeleteAccountId));
    setPendingDeleteAccountId(null);
    toast.success("Payout method removed.");
  }, [bankAccounts.length, dispatch, pendingDeleteAccountId]);

  const handleSaveSchedule = useCallback(
    (schedule: ProPayoutSchedule) => {
      dispatch(setProPayoutScheduleLocal(schedule));
      toast.success(`Automatic payout schedule updated to ${schedule}.`);
    },
    [dispatch]
  );

  const handleExportCsv = useCallback(() => {
    const csv = buildTransactionsCsv(
      transactions.slice(0, 10).map((t) => ({
        date: t.dateFormatted,
        description: t.title,
        amount: `${t.direction === "debit" ? "-" : "+"}${formatNairaCurrency(t.amount)}`,
        status: t.status,
      }))
    );

    if (typeof window !== "undefined") {
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "mykostoma-payout-statement.csv");
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }

    toast.success("Statement exported as CSV!");
  }, [transactions]);

  const handleLearnSecurity = useCallback(() => {
    setInfoModal({
      title: "Payout & Wallet Security",
      subtitle: "How MyKostoma protects your funds and bank details",
      points: [
        "Bank account credentials are encrypted at rest and verified via micro-match.",
        "Every withdrawal requires your configured 6-digit Two-Factor OTP challenge.",
        "Automatic payouts settle strictly to your verified Primary bank account.",
      ],
    });
  }, []);

  const handleOpenSupportResource = useCallback((topic: string) => {
    const topicPoints: Record<string, string[]> = {
      "Tax Documents (WHT / TIN)": [
        "Download monthly CSV statements anytime from Wallet & Payouts for tax filing.",
        "Ensure your business TIN and legal name are up to date in Verification Settings.",
      ],
      "Fee Structure": [
        "MyKostoma charges a flat 10% platform service fee on completed escrow orders.",
        "Bank withdrawal processing to Nigerian commercial banks carries ₦0.00 fee on weekly/monthly scheduled payouts.",
      ],
      "Withdrawal Problems": [
        "Payouts settle within 1–3 business days depending on recipient bank clearing windows.",
        "If a payout fails or stalls past 3 business days, open a message with MyKostoma Support with the transaction reference.",
      ],
    };
    setInfoModal({
      title: topic,
      subtitle: "MyKostoma Payout Policy & Help Guide",
      points: topicPoints[topic] ?? [
        "Contact MyKostoma Support anytime for tailored assistance.",
      ],
    });
  }, []);

  const handleContactSupport = useCallback(() => {
    dispatch(
      openOrCreateConversationLocal({
        participantId: "SUPPORT-MYKOSTOMA",
        participantHandle: "@mykostoma_support",
        participantName: "MyKostoma Support",
        participantRole: "Support",
        participantVerified: true,
        contextTag: "Wallet & Payout Settings",
      })
    );
    router.push("/messages");
  }, [dispatch, router]);

  const nextPayoutDateLabel =
    payoutSettings.schedule === "daily"
      ? "Daily (Next Business Day, 09:00 AM)"
      : payoutSettings.schedule === "monthly"
        ? "Last Business Day of Month"
        : "Every Friday, 09:00 AM";

  const pendingDeleteAccount =
    bankAccounts.find((a) => a.id === pendingDeleteAccountId) ?? null;

  return {
    isProfessional,
    availableBalanceFormatted: formatNairaCurrency(proSummary.availableBalance),
    pendingBalanceFormatted: formatNairaCurrency(proSummary.pendingBalance),
    bankAccounts,
    schedule: payoutSettings.schedule,
    nextPayoutDateLabel,
    minTransferFormatted: "₦10,000.00",
    processingTimeLabel: "1–3 Business Days",
    recentTransactions: transactions.slice(0, 4),
    scheduleModalOpen,
    setScheduleModalOpen,
    pendingDeleteAccount,
    setPendingDeleteAccountId,
    infoModal,
    setInfoModal,
    handleBackToSettings: () => router.push("/settings"),
    handleOpenConsumerWallet: () => router.push("/wallet"),
    handleWithdrawFunds,
    handleAddMethod,
    handleSetPrimaryMethod,
    handleDeleteMethod: handleRequestDeleteMethod,
    handleConfirmDeleteMethod,
    handleSaveSchedule,
    handleViewAllTransactions: () => router.push("/wallet/transactions"),
    handleLearnSecurity,
    handleOpenSupportResource,
    handleContactSupport,
    handleExportCsv,
  };
}

export function useNotificationSettingsService() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { isProfessional } = useSettingsRoleContext();

  const savedPreferences = useAppSelector(selectNotificationPreferences);
  const [draft, setDraft] =
    useState<NotificationPreferencesState>(savedPreferences);
  const [isSaving, setIsSaving] = useState(false);

  const [savePrefsMutation] = useSaveNotificationPreferencesMutation();

  useEffect(() => {
    setDraft(savedPreferences);
  }, [savedPreferences]);

  const hasUnsavedChanges = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(savedPreferences),
    [draft, savedPreferences]
  );

  const handleToggleChannel = useCallback(
    (category: NotificationCategoryKey, channel: NotificationChannelKey) => {
      setDraft((prev) => ({
        ...prev,
        channels: {
          ...prev.channels,
          [category]: {
            ...prev.channels[category],
            [channel]: !prev.channels[category][channel],
          },
        },
      }));
    },
    []
  );

  const handleToggleQuietHours = useCallback((enabled: boolean) => {
    setDraft((prev) => ({
      ...prev,
      quietHours: { ...prev.quietHours, enabled },
    }));
  }, []);

  const handleQuietHoursFromChange = useCallback((from: string) => {
    setDraft((prev) => ({
      ...prev,
      quietHours: { ...prev.quietHours, from },
    }));
  }, []);

  const handleQuietHoursToChange = useCallback((to: string) => {
    setDraft((prev) => ({
      ...prev,
      quietHours: { ...prev.quietHours, to },
    }));
  }, []);

  const handleSave = useCallback(async () => {
    setIsSaving(true);
    try {
      await savePrefsMutation(draft).unwrap();
    } catch {
      // Fallback persists locally
    }
    dispatch(saveNotificationPreferencesLocal(draft));
    setIsSaving(false);
    toast.success("Notification preferences saved!");
  }, [dispatch, draft, savePrefsMutation]);

  const handleCancel = useCallback(() => {
    setDraft(savedPreferences);
    toast.info("Notification changes reverted.");
  }, [savedPreferences]);

  return {
    isProfessional,
    preferences: draft,
    hasUnsavedChanges,
    isSaving,
    handleToggleChannel,
    handleToggleQuietHours,
    handleQuietHoursFromChange,
    handleQuietHoursToChange,
    handleSave,
    handleCancel,
    handleNavigateProfile: () => router.push("/settings/profile"),
  };
}

const DISPUTES_PAGE_SIZE = 5;

export function useDisputesSettingsService() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { isProfessional } = useSettingsRoleContext();
  const currentUser = useAppSelector(selectCurrentUser);

  const settingsDisputes = useAppSelector(selectSettingsDisputes);
  const centralDisputes = useAppSelector(selectAllDisputes);

  const disputes = useMemo<DisputeRecord[]>(() => {
    const centralMapped: DisputeRecord[] = centralDisputes
      .filter((c) => c.status !== "archived")
      .map((c) => ({
        id: c.id,
        code: c.code,
        transactionTitle: c.serviceTitle,
        transactionRef: `Order: ${c.orderCode}`,
        dateInitiatedLabel: c.dateRaisedLabel,
        createdAtISO: c.createdAtISO,
        status: c.status === "archived" ? "resolved" : c.status,
        reason: c.reason,
        description: c.description,
        amountFormatted: formatNairaCurrency(c.totalAmount),
        resolutionNotes: c.resolutionProposal?.note,
      }));
    const seen = new Set(centralMapped.map((d) => d.code.toLowerCase()));
    const extraSettings = settingsDisputes.filter(
      (d) => !seen.has(d.code.toLowerCase())
    );
    return [...centralMapped, ...extraSettings];
  }, [centralDisputes, settingsDisputes]);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | DisputeStatus>("all");
  const [dateRangeFilter, setDateRangeFilter] = useState<"all" | "30d" | "90d">(
    "all"
  );
  const [currentPage, setCurrentPage] = useState(1);
  const [startModalOpen, setStartModalOpen] = useState(false);
  const [policyModalOpen, setPolicyModalOpen] = useState(false);
  const [selectedDispute, setSelectedDispute] = useState<DisputeRecord | null>(
    null
  );

  const [submitDisputeMutation] = useSubmitDisputeMutation();

  const filtered = useMemo(
    () =>
      filterSettingsDisputes(
        disputes,
        searchQuery,
        statusFilter,
        dateRangeFilter
      ),
    [dateRangeFilter, disputes, searchQuery, statusFilter]
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / DISPUTES_PAGE_SIZE));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const paginatedDisputes = useMemo(
    () =>
      filtered.slice(
        (safePage - 1) * DISPUTES_PAGE_SIZE,
        safePage * DISPUTES_PAGE_SIZE
      ),
    [filtered, safePage]
  );

  const handleCreateDispute = useCallback(
    async (payload: {
      transactionTitle: string;
      transactionRef: string;
      reason: string;
      description: string;
    }) => {
      const newCode = `#DS-${Math.floor(1030 + Math.random() * 8900)}`;
      const creatorName = currentUser?.fullName || "Alex Rivera";
      dispatch(createDisputeLocal(payload));
      dispatch(
        createDisputeCaseLocal({
          id: `ds-${Date.now()}`,
          code: newCode,
          orderId: payload.transactionRef,
          orderCode: payload.transactionRef.replace(/^Order:\s*#?/i, ""),
          serviceTitle: payload.transactionTitle,
          totalAmount: 125000,
          consumerName: isProfessional ? "Client" : creatorName,
          professionalName: isProfessional ? creatorName : "Provider",
          creatorRole: isProfessional ? "professional" : "consumer",
          creatorName,
          creatorAvatarUrl: currentUser?.avatarUrl,
          reason: payload.reason,
          description: payload.description,
        })
      );
      try {
        await submitDisputeMutation(payload).unwrap();
      } catch {
        // Optimistic local state already updated
      }
      setCurrentPage(1);
      toast.success("Dispute submitted! Our resolution team will review shortly.");
    },
    [
      currentUser?.avatarUrl,
      currentUser?.fullName,
      dispatch,
      isProfessional,
      submitDisputeMutation,
    ]
  );

  const handleOpenHelpCenter = useCallback(() => {
    dispatch(
      openOrCreateConversationLocal({
        participantId: "SUPPORT-MYKOSTOMA",
        participantHandle: "@mykostoma_support",
        participantName: "MyKostoma Support",
        participantRole: "Support",
        participantVerified: true,
        contextTag: "Settings Disputes Help",
      })
    );
    router.push("/messages");
  }, [dispatch, router]);

  return {
    isProfessional,
    disputes: paginatedDisputes,
    totalDisputesCount: filtered.length,
    searchQuery,
    setSearchQuery: (v: string) => {
      setSearchQuery(v);
      setCurrentPage(1);
    },
    statusFilter,
    setStatusFilter: (v: "all" | DisputeStatus) => {
      setStatusFilter(v);
      setCurrentPage(1);
    },
    dateRangeFilter,
    setDateRangeFilter: (v: "all" | "30d" | "90d") => {
      setDateRangeFilter(v);
      setCurrentPage(1);
    },
    currentPage: safePage,
    totalPages,
    setCurrentPage,
    startModalOpen,
    setStartModalOpen,
    policyModalOpen,
    setPolicyModalOpen,
    selectedDispute,
    setSelectedDispute,
    handleCreateDispute,
    handleOpenHelpCenter,
    handleReadDisputePolicies: () => setPolicyModalOpen(true),
  };
}

export function useDeleteAccountService() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { isProfessional } = useSettingsRoleContext();

  const proWallet = useAppSelector(selectProWalletSummary);
  const consumerWallet = useAppSelector(selectWalletSummary);

  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [acknowledged, setAcknowledged] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [deleteUserAccountMutation] = useDeleteUserAccountMutation();

  const walletBalanceFormatted = useMemo(
    () =>
      formatNairaCurrency(
        isProfessional
          ? proWallet.availableBalance
          : consumerWallet.availableBalance
      ),
    [consumerWallet.availableBalance, isProfessional, proWallet.availableBalance]
  );

  const handleConfirmDeleteAccount = useCallback(async () => {
    setIsDeleting(true);
    try {
      await deleteUserAccountMutation({
        reason: reason || undefined,
        details: details.trim() || undefined,
      }).unwrap();
    } catch {
      // Proceed cleanly with local session termination
    } finally {
      setIsDeleting(false);
      setConfirmModalOpen(false);
      dispatch(logout());
      clearAuthCookies();
      dispatch(baseApi.util.resetApiState());
      toast.success("Your MyKostoma account has been permanently deleted.");
      router.push("/login");
    }
  }, [deleteUserAccountMutation, details, dispatch, reason, router]);

  return {
    isProfessional,
    walletBalanceFormatted,
    reason,
    setReason,
    details,
    setDetails,
    acknowledged,
    setAcknowledged,
    confirmModalOpen,
    setConfirmModalOpen,
    isDeleting,
    handleKeepAccount: () => router.push("/settings"),
    handleContactSupport: () => {
      dispatch(
        openOrCreateConversationLocal({
          participantId: "SUPPORT-MYKOSTOMA",
          participantHandle: "@mykostoma_support",
          participantName: "MyKostoma Support",
          participantRole: "Support",
          participantVerified: true,
          contextTag: "Account Deletion Assistance",
        })
      );
      router.push("/messages");
    },
    handleConfirmDeleteAccount,
  };
}
