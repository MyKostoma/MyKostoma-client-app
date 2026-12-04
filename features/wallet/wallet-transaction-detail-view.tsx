"use client";

import { WalletTransactionDetailCards } from "@/components/wallet/wallet-transaction-detail-cards";
import { ProWalletTransactionDetail } from "@/components/wallet/professional/pro-wallet-transaction-detail";
import { ReceiptModal } from "@/components/modals/receipt-modal";
import { WalletTopBar } from "@/components/layouts/top-bars/wallet/wallet-top-bar";
import { ProfessionalWalletTopBar } from "@/components/layouts/top-bars/wallet/professional-wallet-top-bar";
import { DashboardTopBarSlot } from "@/providers/dashboard-top-bar-context";
import { useAppSelector } from "@/store/hooks";
import { selectUserRole } from "@/store/slices/authSlice";
import { selectActivePerspective } from "@/store/slices/uiSlice";
import { DEFAULT_PRO_WALLET_TRANSACTIONS } from "./data";
import {
  useProWalletTransactionDetailService,
  useWalletTransactionDetailService,
} from "./services/walletApi";
import type { WalletTransactionDetailViewProps } from "./types";

function ConsumerWalletTransactionDetailView({
  transactionId,
}: WalletTransactionDetailViewProps) {
  const {
    transaction,
    copiedReference,
    receiptData,
    handleCloseReceipt,
    handleCopyReference,
    handleDownloadReceipt,
    handleShareDetails,
    handleContactSupport,
    handleBackToTransactions,
  } = useWalletTransactionDetailService(transactionId);

  return (
    <>
      <DashboardTopBarSlot>
        <WalletTopBar
          title="Transaction Detail"
          breadcrumbParentLabel="Transactions"
          breadcrumbCurrentLabel="Details"
          onBreadcrumbParentClick={handleBackToTransactions}
        />
      </DashboardTopBarSlot>

      <div className="space-y-6">
        <WalletTransactionDetailCards
          transaction={transaction}
          copiedReference={copiedReference}
          onCopyReference={handleCopyReference}
          onDownloadReceipt={handleDownloadReceipt}
          onShareDetails={handleShareDetails}
          onContactSupport={handleContactSupport}
        />
      </div>

      <ReceiptModal
        isOpen={Boolean(receiptData)}
        receipt={receiptData}
        onClose={handleCloseReceipt}
      />
    </>
  );
}

export function ProfessionalWalletTransactionDetailView({
  transactionId,
}: WalletTransactionDetailViewProps) {
  const {
    transaction,
    copiedReference,
    receiptData,
    handleCloseReceipt,
    handleCopyReference,
    handleBackToHistory,
    handleDownloadReceipt,
    handleOpenRelatedProject,
    handleMessageClient,
    handleContactSupport,
    handleReportIssue,
  } = useProWalletTransactionDetailService(transactionId);

  if (!transaction) {
    return (
      <>
        <DashboardTopBarSlot>
          <ProfessionalWalletTopBar
            breadcrumbs={[
              { label: "Wallet", href: "/wallet" },
              { label: "Transaction History", href: "/wallet/transactions" },
              { label: "Not Found" },
            ]}
          />
        </DashboardTopBarSlot>

        <div className="rounded-xl border border-border bg-card p-8 text-center">
          <h2 className="text-base font-semibold text-foreground">
            Transaction not found
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            This transaction reference does not match your current wallet history.
          </p>
          <button
            type="button"
            onClick={handleBackToHistory}
            className="mt-4 inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Back to Transaction History
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      <DashboardTopBarSlot>
        <ProfessionalWalletTopBar
          breadcrumbs={[
            { label: "Wallet", href: "/wallet" },
            { label: "Transaction History", href: "/wallet/transactions" },
            { label: "Detail" },
          ]}
        />
      </DashboardTopBarSlot>

      <ProWalletTransactionDetail
        transaction={transaction}
        copiedReference={copiedReference}
        onBackToHistory={handleBackToHistory}
        onCopyReference={handleCopyReference}
        onOpenRelatedProject={handleOpenRelatedProject}
        onMessageClient={handleMessageClient}
        onDownloadReceipt={handleDownloadReceipt}
        onContactSupport={handleContactSupport}
        onReportIssue={handleReportIssue}
      />

      <ReceiptModal
        isOpen={Boolean(receiptData)}
        receipt={receiptData}
        onClose={handleCloseReceipt}
      />
    </>
  );
}

export function WalletTransactionDetailView({
  transactionId,
}: WalletTransactionDetailViewProps) {
  const userRole = useAppSelector(selectUserRole);
  const activePerspective = useAppSelector(selectActivePerspective);
  const effectiveRole = userRole || activePerspective || "consumer";

  const isProTxId =
    DEFAULT_PRO_WALLET_TRANSACTIONS.some(
      (tx) => tx.id.toLowerCase() === transactionId.toLowerCase()
    ) || transactionId.toUpperCase().startsWith("TXN-");

  if (effectiveRole === "professional" || isProTxId) {
    return (
      <ProfessionalWalletTransactionDetailView transactionId={transactionId} />
    );
  }

  return <ConsumerWalletTransactionDetailView transactionId={transactionId} />;
}

