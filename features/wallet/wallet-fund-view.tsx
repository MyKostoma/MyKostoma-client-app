"use client";

import { useSearchParams } from "next/navigation";
import { WalletFundAmountForm } from "@/components/wallet/wallet-fund-amount-form";
import { WalletBankTransferCard } from "@/components/wallet/wallet-bank-transfer-card";
import { WalletCardPaymentCard } from "@/components/wallet/wallet-card-payment-card";
import { WalletTopBar } from "@/components/layouts/top-bars/wallet/wallet-top-bar";
import { DashboardTopBarSlot } from "@/providers/dashboard-top-bar-context";
import { useWalletFundService } from "./services/walletApi";
import type { WalletFundViewProps } from "./types";

export function WalletFundView({
  initialStep: propInitialStep,
  initialAmount: propInitialAmount,
}: WalletFundViewProps = {}) {
  const searchParams = useSearchParams();
  const stepParam = searchParams.get("step");
  const amountParam = searchParams.get("amount");

  const initialStep =
    propInitialStep ??
    (stepParam === "transfer" || stepParam === "transfer-instructions"
      ? "transfer-instructions"
      : "amount-method");
  const initialAmount =
    propInitialAmount ??
    (amountParam && Number.isFinite(Number(amountParam))
      ? Number(amountParam)
      : undefined);

  const {
    step,
    amountInput,
    parsedAmount,
    reference,
    quickAmounts,
    selectedMethod,
    setSelectedMethod,
    savedCards,
    canContinue,
    isConfirming,
    isCardProcessing,
    bankDetails,
    copiedField,
    handleAmountInputChange,
    handleSelectQuickAmount,
    handleContinue,
    handleCompleteCardPayment,
    handleCopyField,
    handleConfirmTransfer,
    handleCancelTransfer,
    handleTopBarBack,
  } = useWalletFundService(initialStep, initialAmount);

  const topBarSubtitle =
    step === "amount-method"
      ? "Step 1: Choose amount and method"
      : step === "card-checkout"
        ? "Step 2: Authorize card payment"
        : "Step 2: Complete the bank transfer";

  return (
    <>
      <DashboardTopBarSlot>
        <WalletTopBar
          title="Fund Your Wallet"
          subtitle={topBarSubtitle}
          onBack={handleTopBarBack}
        />
      </DashboardTopBarSlot>

      <div className="space-y-8 py-2 sm:py-4">
        {step === "amount-method" ? (
          <WalletFundAmountForm
            amountInput={amountInput}
            quickAmounts={quickAmounts}
            selectedMethod={selectedMethod}
            canContinue={canContinue}
            onAmountInputChange={handleAmountInputChange}
            onSelectQuickAmount={handleSelectQuickAmount}
            onSelectMethod={setSelectedMethod}
            onContinue={handleContinue}
          />
        ) : step === "card-checkout" ? (
          <WalletCardPaymentCard
            amount={parsedAmount}
            reference={reference}
            savedCards={savedCards}
            isProcessing={isCardProcessing}
            onCompleteCardPayment={handleCompleteCardPayment}
            onCancel={handleCancelTransfer}
          />
        ) : (
          <WalletBankTransferCard
            amount={parsedAmount}
            bankDetails={bankDetails}
            copiedField={copiedField}
            isConfirming={isConfirming}
            onCopyField={handleCopyField}
            onConfirmTransfer={handleConfirmTransfer}
            onCancel={handleCancelTransfer}
          />
        )}
      </div>
    </>
  );
}

