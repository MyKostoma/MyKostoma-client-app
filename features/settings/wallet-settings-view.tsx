"use client";

import { DashboardTopBarSlot } from "@/providers/dashboard-top-bar-context";
import { SettingsTopBar } from "@/components/layouts/top-bars/settings/settings-top-bar";
import { DeleteBankAccountModal } from "@/components/modals/delete-bank-account-modal";
import { OrderPolicyInfoModal } from "@/components/modals/order-modals";
import { EditPayoutScheduleModal } from "@/components/modals/settings-modals";
import { SettingsProOnlyGate } from "@/components/settings/settings-pro-only-gate";
import { SettingsShell } from "@/components/settings/settings-shell";
import { WalletPayoutSettingsPanel } from "@/components/settings/wallet-payout-settings-panel";
import { useWalletSettingsService } from "@/features/settings/services/settingsApi";

export function WalletSettingsView() {
  const {
    isProfessional,
    availableBalanceFormatted,
    pendingBalanceFormatted,
    bankAccounts,
    schedule,
    nextPayoutDateLabel,
    minTransferFormatted,
    processingTimeLabel,
    recentTransactions,
    scheduleModalOpen,
    setScheduleModalOpen,
    pendingDeleteAccount,
    setPendingDeleteAccountId,
    infoModal,
    setInfoModal,
    handleBackToSettings,
    handleOpenConsumerWallet,
    handleWithdrawFunds,
    handleAddMethod,
    handleSetPrimaryMethod,
    handleDeleteMethod,
    handleConfirmDeleteMethod,
    handleSaveSchedule,
    handleViewAllTransactions,
    handleLearnSecurity,
    handleOpenSupportResource,
    handleContactSupport,
    handleExportCsv,
  } = useWalletSettingsService();

  return (
    <>
      <DashboardTopBarSlot>
        <SettingsTopBar title="Wallet & Payouts" />
      </DashboardTopBarSlot>

      <SettingsShell activeSection="wallet" isProfessional={isProfessional}>
        {!isProfessional ? (
          <SettingsProOnlyGate
            featureTitle="Payout Settings for Professionals"
            description="Payout schedules and bank withdrawal methods belong to Professional accounts. Customers can fund and manage escrow payments in My Wallet."
            secondaryLabel="Open My Wallet"
            onBackToSettings={handleBackToSettings}
            onSecondaryAction={handleOpenConsumerWallet}
          />
        ) : (
          <WalletPayoutSettingsPanel
            availableBalanceFormatted={availableBalanceFormatted}
            pendingBalanceFormatted={pendingBalanceFormatted}
            bankAccounts={bankAccounts}
            schedule={schedule}
            nextPayoutDateLabel={nextPayoutDateLabel}
            minTransferFormatted={minTransferFormatted}
            processingTimeLabel={processingTimeLabel}
            recentTransactions={recentTransactions}
            onWithdrawFunds={handleWithdrawFunds}
            onAddMethod={handleAddMethod}
            onSetPrimaryMethod={handleSetPrimaryMethod}
            onDeleteMethod={handleDeleteMethod}
            onViewAllTransactions={handleViewAllTransactions}
            onEditSchedule={() => setScheduleModalOpen(true)}
            onLearnSecurity={handleLearnSecurity}
            onOpenSupportResource={handleOpenSupportResource}
            onExportCsv={handleExportCsv}
          />
        )}
      </SettingsShell>

      {isProfessional && (
        <>
          <EditPayoutScheduleModal
            isOpen={scheduleModalOpen}
            currentSchedule={schedule}
            onClose={() => setScheduleModalOpen(false)}
            onSaveSchedule={handleSaveSchedule}
          />

          <DeleteBankAccountModal
            isOpen={Boolean(pendingDeleteAccount)}
            bankName={pendingDeleteAccount?.bankName ?? ""}
            maskedAccountNumber={`•••• ${pendingDeleteAccount?.last4 ?? ""}`}
            onClose={() => setPendingDeleteAccountId(null)}
            onConfirmDelete={handleConfirmDeleteMethod}
          />

          <OrderPolicyInfoModal
            isOpen={Boolean(infoModal)}
            title={infoModal?.title ?? ""}
            subtitle={infoModal?.subtitle}
            points={infoModal?.points ?? []}
            onClose={() => setInfoModal(null)}
            onContactSupport={handleContactSupport}
          />
        </>
      )}
    </>
  );
}
