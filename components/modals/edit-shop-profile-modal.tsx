"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Store, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormField, Input, Textarea } from "@/components/ui/form-fields";
import type { EditShopProfileModalProps } from "./types";

export type { EditShopProfileModalProps } from "./types";

export function EditShopProfileModal({
  isOpen,
  profile,
  onClose,
  onSaveProfile,
}: EditShopProfileModalProps) {
  const [shopName, setShopName] = useState(profile.shopName);
  const [location, setLocation] = useState(profile.location);
  const [responseTime, setResponseTime] = useState(profile.responseTime);
  const [aboutBio, setAboutBio] = useState(profile.aboutBio);
  const [error, setError] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!isOpen) return;
    setShopName(profile.shopName);
    setLocation(profile.location);
    setResponseTime(profile.responseTime);
    setAboutBio(profile.aboutBio);
    setError(undefined);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, profile, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!shopName.trim() || !location.trim()) {
      setError("Please provide both a shop name and location.");
      return;
    }
    onSaveProfile({
      shopName: shopName.trim(),
      location: location.trim(),
      responseTime: responseTime.trim() || "Under 1 hour",
      aboutBio: aboutBio.trim(),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-shop-modal-title"
    >
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150"
        onClick={onClose}
        aria-hidden="true"
      />

      <form
        onSubmit={handleSubmit}
        className="relative z-10 w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-xl space-y-4 animate-in zoom-in-95 duration-150"
      >
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-border/70">
          <div className="flex items-center gap-2.5">
            <div className="size-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Store className="size-4" />
            </div>
            <div>
              <h2
                id="edit-shop-modal-title"
                className="text-base font-extrabold text-foreground"
              >
                Edit Shop Details
              </h2>
              <p className="text-xs text-muted-foreground">
                Update your public storefront banner and bio.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        <FormField
          id="edit-shop-name"
          label="Shop Display Name"
          required
          state={error && !shopName.trim() ? "error" : "default"}
        >
          <Input
            id="edit-shop-name"
            value={shopName}
            onChange={(e) => {
              setShopName(e.target.value);
              setError(undefined);
            }}
          />
        </FormField>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <FormField id="edit-shop-location" label="Primary Location" required>
            <Input
              id="edit-shop-location"
              value={location}
              onChange={(e) => {
                setLocation(e.target.value);
                setError(undefined);
              }}
            />
          </FormField>

          <FormField id="edit-shop-response" label="Response Time">
            <Input
              id="edit-shop-response"
              value={responseTime}
              onChange={(e) => setResponseTime(e.target.value)}
              placeholder="e.g. Under 1 hour"
            />
          </FormField>
        </div>

        <FormField
          id="edit-shop-bio"
          label="About Storefront"
          state={error ? "error" : "default"}
          errorMessage={error}
        >
          <Textarea
            id="edit-shop-bio"
            value={aboutBio}
            onChange={(e) => setAboutBio(e.target.value)}
            className="min-h-24 resize-none"
          />
        </FormField>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            className="h-9 px-4 rounded-xl text-xs font-semibold"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="default"
            size="sm"
            className="h-9 px-5 rounded-xl text-xs font-bold shadow-xs"
          >
            Save Shop Details
          </Button>
        </div>
      </form>
    </div>
  );
}
