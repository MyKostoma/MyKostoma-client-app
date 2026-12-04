"use client";

import { useMemo, useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { useAppSelector } from "@/store/hooks";
import { selectCurrentUser } from "@/store/slices/authSlice";
import {
  selectProfessionalDashboardData,
  useGetProfessionalDashboardQuery,
} from "@/store/slices/professionalDashboardSlice";
import { selectAllProRequests } from "@/store/slices/requestsSlice";
import { selectAllProQuotations } from "@/store/slices/quotationsSlice";
import { selectAllProOrders } from "@/store/slices/ordersSlice";
import { selectProShopServices } from "@/store/slices/shopSlice";
import {
  selectProWalletSummary,
  selectProWalletTransactions,
} from "@/store/slices/walletSlice";
import { selectReceivedReviews } from "@/store/slices/reviewsSlice";
import { selectOwnProfessionalProfile } from "@/store/slices/profileSlice";
import { selectVerificationRecord } from "@/store/slices/verificationSlice";
import { DEFAULT_PROFESSIONAL_DASHBOARD } from "../data";
import type {
  EarningsChartPoint,
  EarningsPeriod,
  ProfessionalActiveRequest,
  ProfessionalDashboardData,
  ProfessionalPendingQuotation,
} from "../types";

const MONTHLY_EARNINGS_DATA: EarningsChartPoint[] = [
  { day: "Wk 1", amount: 480000 },
  { day: "Wk 2", amount: 720000 },
  { day: "Wk 3", amount: 615000 },
  { day: "Wk 4", amount: 940000 },
];

const QUARTERLY_EARNINGS_DATA: EarningsChartPoint[] = [
  { day: "Aug", amount: 1850000 },
  { day: "Sep", amount: 2340000 },
  { day: "Oct", amount: 2755000 },
];

export function useProfessionalDashboardService(
  initialData?: ProfessionalDashboardData
) {
  const router = useRouter();
  const [earningsPeriod, setEarningsPeriod] = useState<EarningsPeriod>("week");

  const user = useAppSelector(selectCurrentUser);
  const storeData = useAppSelector(selectProfessionalDashboardData);
  const ownProfile = useAppSelector(selectOwnProfessionalProfile);
  const verification = useAppSelector(selectVerificationRecord);
  const proRequests = useAppSelector(selectAllProRequests);
  const proQuotations = useAppSelector(selectAllProQuotations);
  const proOrders = useAppSelector(selectAllProOrders);
  const proShopServices = useAppSelector(selectProShopServices);
  const proWalletSummary = useAppSelector(selectProWalletSummary);
  const proWalletTransactions = useAppSelector(selectProWalletTransactions);
  const receivedReviews = useAppSelector(selectReceivedReviews);

  const {
    data: apiData,
    isLoading: isQueryLoading,
    isError: isQueryError,
    refetch,
  } = useGetProfessionalDashboardQuery(undefined, {
    skip: true,
  });

  const dashboardData = useMemo<ProfessionalDashboardData>(() => {
    const base =
      initialData ?? apiData ?? storeData ?? DEFAULT_PROFESSIONAL_DASHBOARD;

    const resolvedFullName =
      user?.fullName ||
      (user?.firstName
        ? `${user.firstName} ${user.lastName ?? ""}`.trim()
        : ownProfile?.name || base.fullName);
    const resolvedFirstName =
      user?.firstName ||
      resolvedFullName.split(" ")[0] ||
      base.firstName;

    const isVerified =
      verification.status === "verified" || (user?.verified ?? base.isVerified);
    const verificationLabel =
      verification.status === "verified"
        ? "Individual Verified"
        : verification.status === "pending"
        ? "Verification Pending"
        : isVerified
        ? base.verificationLabel
        : "Unverified Account";

    const activeServicesCount = proShopServices.filter(
      (s) => s.status === "active"
    ).length;
    const actionOrdersCount = proOrders.filter(
      (o) => o.status === "pending" || o.status === "in-progress"
    ).length;
    const unrespondedReviewsCount = receivedReviews.filter(
      (r) => !r.response
    ).length;

    const openRequests = proRequests.filter(
      (r) => r.availabilityState !== "unavailable" && r.availabilityState !== "permission-error"
    );
    const activeRequests: ProfessionalActiveRequest[] =
      openRequests.length > 0
        ? openRequests.slice(0, 3).map((req) => ({
            id: req.id,
            clientName: req.client.name,
            clientAvatarUrl: req.client.avatarUrl,
            projectTitle: req.title,
            status: req.submittedQuote ? "quoted" : "new-request",
            timeAgo: req.postedAgoLabel,
            href: `/requests/${encodeURIComponent(req.id)}`,
          }))
        : base.activeRequests;

    const pendingQuotesSource = proQuotations.filter(
      (q) => q.status === "pending"
    );
    const pendingQuotations: ProfessionalPendingQuotation[] =
      pendingQuotesSource.length > 0
        ? pendingQuotesSource.slice(0, 4).map((q) => ({
            id: q.id,
            clientName: q.consumerName,
            service: q.serviceRequested,
            estimate: q.price,
            status: "waiting" as const,
            actionLabel: "View Details",
            href: `/quotations/${encodeURIComponent(q.id)}`,
          }))
        : base.pendingQuotations;

    const recentTransactions =
      proWalletTransactions.length > 0
        ? proWalletTransactions.slice(0, 3).map((tx) => ({
            id: tx.id,
            title: tx.title,
            date: tx.dateFormatted,
            amount: tx.amount,
            type:
              tx.direction === "credit"
                ? ("credit" as const)
                : ("withdrawal" as const),
            href: `/wallet/transactions/${encodeURIComponent(tx.id)}`,
          }))
        : base.recentTransactions;

    const weeklyEarnings =
      earningsPeriod === "month"
        ? MONTHLY_EARNINGS_DATA
        : earningsPeriod === "quarter"
        ? QUARTERLY_EARNINGS_DATA
        : base.weeklyEarnings;

    return {
      ...base,
      firstName: resolvedFirstName,
      fullName: resolvedFullName,
      avatarUrl: user?.avatarUrl ?? ownProfile?.avatarUrl ?? base.avatarUrl,
      isVerified,
      verificationLabel,
      newRequestsCount: openRequests.filter((r) => !r.submittedQuote).length,
      pendingQuotationsCount: pendingQuotesSource.length,
      currentBalance:
        proWalletSummary?.availableBalance ?? base.currentBalance,
      quickStats: [
        {
          id: "manage-shop",
          title: "Manage Shop",
          subtitle: `${activeServicesCount} active listing${activeServicesCount === 1 ? "" : "s"}`,
          href: "/shop",
          variant: "info",
          iconName: "shop",
        },
        {
          id: "pending-orders",
          title: "Pending Orders",
          subtitle: `${actionOrdersCount} order${actionOrdersCount === 1 ? "" : "s"} awaiting action`,
          href: "/orders",
          variant: "warning",
          iconName: "orders",
        },
        {
          id: "new-reviews",
          title: "Reviews",
          subtitle:
            unrespondedReviewsCount > 0
              ? `${unrespondedReviewsCount} awaiting reply`
              : `${receivedReviews.length} total testimonials`,
          href: "/reviews",
          variant: "primary",
          iconName: "reviews",
        },
      ],
      activeRequests,
      weeklyEarnings,
      recentTransactions,
      pendingQuotations,
    };
  }, [
    initialData,
    apiData,
    storeData,
    user,
    ownProfile,
    verification.status,
    proRequests,
    proQuotations,
    proOrders,
    proShopServices,
    proWalletSummary,
    proWalletTransactions,
    receivedReviews,
    earningsPeriod,
  ]);

  const handleNewProduct = useCallback(() => {
    router.push("/shop/new");
  }, [router]);

  const handleCreateQuote = useCallback(() => {
    router.push("/requests");
  }, [router]);

  const handleWithdrawFunds = useCallback(() => {
    router.push("/wallet/withdraw");
  }, [router]);

  return {
    data: dashboardData,
    earningsPeriod,
    setEarningsPeriod,
    isLoading: isQueryLoading && !initialData && !storeData,
    isError: isQueryError && !initialData && !storeData,
    refetch,
    handleNewProduct,
    handleCreateQuote,
    handleWithdrawFunds,
  };
}
