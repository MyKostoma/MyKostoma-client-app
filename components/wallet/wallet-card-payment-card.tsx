"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  Check,
  CreditCard,
  Loader2,
  Lock,
  Plus,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox, Input, Label, OtpInput } from "@/components/ui/form-fields";
import { cn } from "@/lib/utils";
import { formatWalletNaira } from "@/features/wallet/services/walletHelpers";
import type { SavedPaymentCard, WalletCardPaymentCardProps } from "./types";

function detectCardBrand(digits: string): "Visa" | "Mastercard" | "Verve" {
  if (digits.startsWith("4")) return "Visa";
  if (digits.startsWith("506") || digits.startsWith("650")) return "Verve";
  return "Mastercard";
}

function formatCardNumberDisplay(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
}

function formatExpiryInput(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export function WalletCardPaymentCard({
  amount,
  reference,
  savedCards,
  isProcessing = false,
  onCompleteCardPayment,
  onCancel,
  className,
}: WalletCardPaymentCardProps) {
  const [useNewCard, setUseNewCard] = useState(savedCards.length === 0);
  const [selectedCardId, setSelectedCardId] = useState(
    savedCards[0]?.id ?? ""
  );
  const [savedCardCvv, setSavedCardCvv] = useState("");

  const [holderName, setHolderName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [saveCard, setSaveCard] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  // 3D-Secure OTP Step
  const [stage, setStage] = useState<"entry" | "otp" | "authorizing">("entry");
  const [otpCode, setOtpCode] = useState("");
  const [otpError, setOtpError] = useState<string | null>(null);
  const [resendTimer, setResendTimer] = useState(30);

  useEffect(() => {
    if (stage !== "otp" || resendTimer <= 0) return;
    const t = window.setInterval(() => {
      setResendTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [stage, resendTimer]);

  const rawDigits = cardNumber.replace(/\D/g, "");
  const detectedBrand = detectCardBrand(rawDigits);
  const selectedSavedCard: SavedPaymentCard | undefined = savedCards.find(
    (c) => c.id === selectedCardId
  );

  const handleProceedToOtp = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!useNewCard) {
      if (!selectedSavedCard) {
        setFormError("Please select a card or enter a new card.");
        return;
      }
      if (!/^\d{3,4}$/.test(savedCardCvv.trim())) {
        setFormError("Enter the 3-digit CVV for your selected card.");
        return;
      }
    } else {
      if (holderName.trim().length < 3) {
        setFormError("Enter the cardholder's full name.");
        return;
      }
      if (rawDigits.length !== 16) {
        setFormError("Enter a valid 16-digit card number.");
        return;
      }
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry.trim())) {
        setFormError("Enter a valid expiry date in MM/YY format.");
        return;
      }
      const [, yy] = expiry.split("/");
      const expYear = 2000 + Number(yy);
      const expMonth = Number(expiry.split("/")[0]);
      const now = new Date();
      if (
        expYear < now.getFullYear() ||
        (expYear === now.getFullYear() && expMonth < now.getMonth() + 1)
      ) {
        setFormError("This card appears to be expired.");
        return;
      }
      if (!/^\d{3,4}$/.test(cvv.trim())) {
        setFormError("Enter a valid 3-digit CVV.");
        return;
      }
    }

    setOtpCode("");
    setOtpError(null);
    setResendTimer(30);
    setStage("otp");
  };

  const handleVerifyOtp = () => {
    if (otpCode.trim().length < 6) {
      setOtpError("Please enter the 6-digit OTP code.");
      return;
    }

    setOtpError(null);
    setStage("authorizing");

    window.setTimeout(() => {
      if (!useNewCard && selectedSavedCard) {
        onCompleteCardPayment({
          brand: selectedSavedCard.brand,
          last4: selectedSavedCard.last4,
          expiry: selectedSavedCard.expiry,
          holderName: selectedSavedCard.holderName,
          saveCard: false,
          isNewCard: false,
        });
      } else {
        onCompleteCardPayment({
          brand: detectedBrand,
          last4: rawDigits.slice(-4),
          expiry,
          holderName: holderName.trim().toUpperCase(),
          saveCard,
          isNewCard: true,
        });
      }
    }, 1100);
  };

  if (stage === "authorizing" || isProcessing) {
    return (
      <div
        className={cn(
          "mx-auto max-w-lg rounded-3xl border border-border bg-card p-8 sm:p-10 shadow-xs text-center space-y-5",
          className
        )}
      >
        <div className="size-16 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto">
          <Loader2 className="size-8 animate-spin" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-lg sm:text-xl font-extrabold text-foreground">
            Authorizing Card Payment
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Confirming {formatWalletNaira(amount)} with your card issuer (Ref: {reference})...
          </p>
        </div>
        <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground flex items-center justify-center gap-1.5">
          <Lock className="size-3" />
          <span>Do not refresh or close this window</span>
        </p>
      </div>
    );
  }

  if (stage === "otp") {
    const activeBrand = useNewCard
      ? detectedBrand
      : selectedSavedCard?.brand ?? "Card";
    const activeLast4 = useNewCard
      ? rawDigits.slice(-4)
      : selectedSavedCard?.last4 ?? "0000";

    return (
      <div
        className={cn(
          "mx-auto max-w-lg rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-xs space-y-6",
          className
        )}
      >
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-border/70">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <ShieldCheck className="size-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-foreground">
                3D-Secure Bank Verification
              </h2>
              <p className="text-[11px] text-muted-foreground">
                {activeBrand} •••• {activeLast4} • {formatWalletNaira(amount)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setStage("entry")}
            className="text-xs font-semibold text-muted-foreground hover:text-foreground inline-flex items-center gap-1 cursor-pointer"
          >
            <ArrowLeft className="size-3.5" />
            <span>Back</span>
          </button>
        </div>

        <div className="rounded-2xl bg-secondary/40 border border-border/70 p-4 text-xs text-muted-foreground leading-relaxed text-center">
          Enter the 6-digit One-Time Password (OTP) sent to your bank-registered phone number{" "}
          <span className="font-bold text-foreground">+234 803 ••• 4821</span>.
        </div>

        <div className="flex flex-col items-center space-y-3">
          <OtpInput
            length={6}
            value={otpCode}
            onChange={(val) => {
              setOtpCode(val);
              setOtpError(null);
            }}
          />

          <p className="text-[11px] text-muted-foreground">
            Demo OTP: <span className="font-mono font-bold text-foreground">123456</span> (any 6 digits accepted)
          </p>

          {otpError && (
            <p className="text-xs font-semibold text-error">{otpError}</p>
          )}
        </div>

        <div className="space-y-3">
          <Button
            type="button"
            variant="default"
            size="lg"
            disabled={otpCode.length < 6}
            onClick={handleVerifyOtp}
            className="w-full h-12 rounded-xl text-xs sm:text-sm font-bold shadow-xs"
          >
            Authorize {formatWalletNaira(amount)}
          </Button>

          <div className="flex items-center justify-between text-xs pt-1">
            <button
              type="button"
              disabled={resendTimer > 0}
              onClick={() => setResendTimer(30)}
              className="font-semibold text-primary disabled:text-muted-foreground disabled:cursor-not-allowed cursor-pointer"
            >
              {resendTimer > 0
                ? `Resend OTP in ${resendTimer}s`
                : "Resend OTP"}
            </button>

            <button
              type="button"
              onClick={onCancel}
              className="font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
            >
              Cancel Payment
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleProceedToOtp}
      className={cn(
        "mx-auto max-w-lg rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-xs space-y-6",
        className
      )}
    >
      {/* Top Amount Summary */}
      <div className="rounded-2xl bg-secondary/45 border border-border/70 p-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
            CARD CHECKOUT AMOUNT
          </p>
          <p className="text-xl sm:text-2xl font-extrabold text-foreground mt-0.5">
            {formatWalletNaira(amount)}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
            REFERENCE
          </p>
          <p className="text-xs font-bold text-foreground mt-0.5">{reference}</p>
        </div>
      </div>

      {/* Mode Switch: Saved Cards vs New Card */}
      {savedCards.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
              {useNewCard ? "NEW CARD DETAILS" : "SAVED PAYMENT CARDS"}
            </p>
            <button
              type="button"
              onClick={() => {
                setUseNewCard((prev) => !prev);
                setFormError(null);
              }}
              className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              {useNewCard ? (
                <span>Use a saved card</span>
              ) : (
                <>
                  <Plus className="size-3.5" />
                  <span>Use new card</span>
                </>
              )}
            </button>
          </div>

          {!useNewCard && (
            <div className="space-y-2.5">
              {savedCards.map((card) => {
                const isSelected = selectedCardId === card.id;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => {
                      setSelectedCardId(card.id);
                      setFormError(null);
                    }}
                    className={cn(
                      "w-full rounded-2xl border p-3.5 flex items-center justify-between gap-3 text-left transition-all cursor-pointer",
                      isSelected
                        ? "border-primary bg-primary/5 shadow-2xs"
                        : "border-border bg-card hover:border-primary/40"
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="size-10 rounded-xl bg-secondary flex items-center justify-center text-foreground shrink-0">
                        <CreditCard className="size-4.5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-foreground">
                          {card.brand} •••• {card.last4}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {card.holderName} • Exp {card.expiry}
                        </p>
                      </div>
                    </div>

                    <span
                      className={cn(
                        "size-5 rounded-full border-2 flex items-center justify-center shrink-0",
                        isSelected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border"
                      )}
                    >
                      {isSelected && <Check className="size-3 stroke-[3]" />}
                    </span>
                  </button>
                );
              })}

              <div className="pt-1">
                <Label htmlFor="saved-card-cvv" required>
                  Confirm Security Code (CVV)
                </Label>
                <Input
                  id="saved-card-cvv"
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="3-digit CVV"
                  value={savedCardCvv}
                  onChange={(e) => {
                    setSavedCardCvv(e.target.value.replace(/\D/g, "").slice(0, 4));
                    setFormError(null);
                  }}
                  className="h-10.5 text-xs sm:text-sm max-w-[160px]"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* New Card Entry Form */}
      {useNewCard && (
        <div className="space-y-4">
          <div>
            <Label htmlFor="card-holder-name" required>
              Cardholder Name
            </Label>
            <Input
              id="card-holder-name"
              value={holderName}
              onChange={(e) => {
                setHolderName(e.target.value);
                setFormError(null);
              }}
              placeholder="e.g. Alex Morgan"
              className="h-10.5 text-xs sm:text-sm"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <Label htmlFor="card-number" required>
                Card Number
              </Label>
              {rawDigits.length > 0 && (
                <span className="px-2 py-0.5 rounded bg-secondary text-[10px] font-bold text-foreground">
                  {detectedBrand}
                </span>
              )}
            </div>
            <Input
              id="card-number"
              inputMode="numeric"
              value={cardNumber}
              onChange={(e) => {
                setCardNumber(formatCardNumberDisplay(e.target.value));
                setFormError(null);
              }}
              placeholder="0000 0000 0000 0000"
              leadingIcon={<CreditCard className="size-4 text-muted-foreground" />}
              className="h-10.5 text-xs sm:text-sm font-mono"
            />
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <Label htmlFor="card-expiry" required>
                Expiry Date
              </Label>
              <Input
                id="card-expiry"
                inputMode="numeric"
                maxLength={5}
                value={expiry}
                onChange={(e) => {
                  setExpiry(formatExpiryInput(e.target.value));
                  setFormError(null);
                }}
                placeholder="MM/YY"
                className="h-10.5 text-xs sm:text-sm font-mono"
              />
            </div>

            <div>
              <Label htmlFor="card-cvv" required>
                CVV
              </Label>
              <Input
                id="card-cvv"
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={cvv}
                onChange={(e) => {
                  setCvv(e.target.value.replace(/\D/g, "").slice(0, 4));
                  setFormError(null);
                }}
                placeholder="123"
                className="h-10.5 text-xs sm:text-sm font-mono"
              />
            </div>
          </div>

          <Checkbox
            checked={saveCard}
            onCheckedChange={(checked) => setSaveCard(checked)}
            label="Save this card securely for future wallet top-ups"
          />
        </div>
      )}

      {formError && (
        <div className="rounded-xl border border-error/25 bg-error-bg px-3.5 py-2.5 text-xs font-semibold text-error">
          {formError}
        </div>
      )}

      <div className="space-y-3 pt-1">
        <Button
          type="submit"
          variant="default"
          size="lg"
          className="w-full h-12 rounded-xl text-xs sm:text-sm font-bold shadow-xs"
        >
          Pay {formatWalletNaira(amount)}
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onCancel}
          className="w-full h-10 rounded-xl text-xs font-semibold"
        >
          Change Amount or Method
        </Button>

        <p className="flex items-center justify-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-muted-foreground pt-1">
          <Lock className="size-3.5" />
          <span>PCI-DSS COMPLIANT • 256-BIT SSL</span>
        </p>
      </div>
    </form>
  );
}
