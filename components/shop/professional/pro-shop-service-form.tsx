"use client";

import { useRef } from "react";
import { CloudUpload, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FallbackImage } from "@/components/ui/fallback-image";
import { Select } from "@/components/ui/form-fields";
import { PRO_SHOP_CATEGORY_OPTIONS } from "@/features/shop/data";
import type { ProShopServiceFormValues } from "../types";

export interface ProShopServiceFormProps {
  values: ProShopServiceFormValues;
  isEditing?: boolean;
  onChange: (values: ProShopServiceFormValues) => void;
  onCancel: () => void;
  onSaveDraft: () => void;
  onPublish: () => void;
}

const DELIVERY_UNITS: ProShopServiceFormValues["deliveryUnit"][] = [
  "Days",
  "Weeks",
  "Hours",
];

function readImageFileAsDataUrl(
  file: File,
  onSuccess: (dataUrl: string) => void
) {
  if (!file.type.startsWith("image/")) {
    toast.error("Please select a valid image file (PNG, JPG, WEBP).");
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    toast.error("Image must be 5MB or smaller.");
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    const result = typeof reader.result === "string" ? reader.result : "";
    if (result) {
      onSuccess(result);
    }
  };
  reader.readAsDataURL(file);
}

export function ProShopServiceForm({
  values,
  isEditing = false,
  onChange,
  onCancel,
  onSaveDraft,
  onPublish,
}: ProShopServiceFormProps) {
  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const handleCoverPick = (file?: File) => {
    if (!file) return;
    readImageFileAsDataUrl(file, (dataUrl) => {
      onChange({ ...values, coverImageUrl: dataUrl });
    });
  };

  const handleGalleryPick = (file?: File) => {
    if (!file) return;
    readImageFileAsDataUrl(file, (dataUrl) => {
      onChange({
        ...values,
        galleryImages: [...values.galleryImages, dataUrl],
      });
    });
  };

  const handleRemoveGalleryImage = (idx: number) => {
    onChange({
      ...values,
      galleryImages: values.galleryImages.filter((_, i) => i !== idx),
    });
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-2xs space-y-6">
      <div className="space-y-1.5">
        <label
          htmlFor="pro-service-title"
          className="block text-xs font-bold text-foreground"
        >
          Service Title
        </label>
        <input
          id="pro-service-title"
          type="text"
          placeholder="e.g. Modern Minimalist Living Room Design"
          value={values.title}
          onChange={(e) => onChange({ ...values, title: e.target.value })}
          className="w-full h-11 px-4 rounded-xl border border-border bg-card text-xs sm:text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
        />
        <p className="text-[11px] text-muted-foreground">
          Catchy titles perform better in search results.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="space-y-2">
          <label
            htmlFor="pro-service-category"
            className="block text-xs font-bold text-foreground"
          >
            Category
          </label>
          <Select
            id="pro-service-category"
            value={values.category}
            placeholder="Select a category"
            onChange={(val) => onChange({ ...values, category: val })}
            options={PRO_SHOP_CATEGORY_OPTIONS.map((cat) => ({
              label: cat,
              value: cat,
            }))}
            className="h-11 rounded-xl bg-card"
          />

          {values.category === "Others" && (
            <input
              type="text"
              placeholder="Enter custom service category"
              value={values.customCategory ?? ""}
              onChange={(e) =>
                onChange({ ...values, customCategory: e.target.value })
              }
              className="w-full h-10 px-4 rounded-xl border border-border bg-card text-xs sm:text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
            />
          )}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="pro-service-delivery-val"
            className="block text-xs font-bold text-foreground"
          >
            Delivery Time
          </label>
          <div className="grid grid-cols-12 gap-2.5">
            <input
              id="pro-service-delivery-val"
              type="text"
              inputMode="numeric"
              placeholder="e.g. 5"
              value={values.deliveryValue}
              onChange={(e) =>
                onChange({
                  ...values,
                  deliveryValue: e.target.value.replace(/[^0-9]/g, ""),
                })
              }
              className="col-span-6 h-11 px-4 rounded-xl border border-border bg-card text-xs sm:text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
            />

            <div className="col-span-6">
              <Select
                aria-label="Delivery time unit"
                value={values.deliveryUnit}
                onChange={(val) =>
                  onChange({
                    ...values,
                    deliveryUnit:
                      val as ProShopServiceFormValues["deliveryUnit"],
                  })
                }
                options={DELIVERY_UNITS.map((unit) => ({
                  label: unit,
                  value: unit,
                }))}
                className="h-11 rounded-xl bg-card"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="space-y-1.5">
          <label
            htmlFor="pro-service-price"
            className="block text-xs font-bold text-foreground"
          >
            Service Price (₦)
          </label>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground">
              ₦
            </span>
            <input
              id="pro-service-price"
              type="text"
              inputMode="numeric"
              placeholder="e.g. 150000"
              value={values.price}
              onChange={(e) =>
                onChange({
                  ...values,
                  price: e.target.value.replace(/[^0-9.]/g, ""),
                })
              }
              className="w-full h-11 pl-8 pr-4 rounded-xl border border-border bg-card text-xs sm:text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="pro-service-package"
            className="block text-xs font-bold text-foreground"
          >
            Package Tier Label
          </label>
          <input
            id="pro-service-package"
            type="text"
            placeholder="e.g. Standard Package"
            value={values.packageLabel ?? ""}
            onChange={(e) =>
              onChange({ ...values, packageLabel: e.target.value })
            }
            className="w-full h-11 px-4 rounded-xl border border-border bg-card text-xs sm:text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="pro-service-revisions"
            className="block text-xs font-bold text-foreground"
          >
            Revisions Policy
          </label>
          <input
            id="pro-service-revisions"
            type="text"
            placeholder="e.g. 3 Rounds Included"
            value={values.revisionsLabel ?? ""}
            onChange={(e) =>
              onChange({ ...values, revisionsLabel: e.target.value })
            }
            className="w-full h-11 px-4 rounded-xl border border-border bg-card text-xs sm:text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="pro-service-description"
          className="block text-xs font-bold text-foreground"
        >
          Description
        </label>
        <textarea
          id="pro-service-description"
          rows={5}
          value={values.description}
          onChange={(e) => onChange({ ...values, description: e.target.value })}
          placeholder="Describe what is included in this service, your process, and what the client can expect..."
          className="w-full p-4 rounded-xl border border-border bg-card text-xs sm:text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all resize-none leading-relaxed"
        />
      </div>

      <div className="space-y-2">
        <label className="block text-xs font-bold text-foreground">
          Service Images
        </label>

        <input
          ref={coverInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            handleCoverPick(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            handleGalleryPick(e.target.files?.[0]);
            e.target.value = "";
          }}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="relative rounded-2xl border-2 border-dashed border-border bg-secondary/20 overflow-hidden min-h-[200px] flex items-center justify-center">
            {values.coverImageUrl ? (
              <>
                <FallbackImage
                  src={values.coverImageUrl}
                  alt="Service cover preview"
                  className="w-full h-full object-cover absolute inset-0"
                />
                <button
                  type="button"
                  aria-label="Remove cover image"
                  onClick={() => onChange({ ...values, coverImageUrl: "" })}
                  className="absolute top-3 right-3 size-8 rounded-full bg-card/90 border border-border flex items-center justify-center text-foreground hover:text-error cursor-pointer z-10"
                >
                  <X className="size-4" />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => coverInputRef.current?.click()}
                className="w-full h-full py-10 px-4 flex flex-col items-center justify-center text-center gap-2 hover:bg-secondary/40 transition-colors cursor-pointer"
              >
                <div className="size-10 rounded-full bg-card border border-border flex items-center justify-center text-muted-foreground">
                  <CloudUpload className="size-4" />
                </div>
                <p className="text-xs font-bold text-foreground">
                  Click to upload cover image
                </p>
                <p className="text-[11px] text-muted-foreground">
                  PNG, JPG, WEBP up to 5MB
                </p>
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            {values.galleryImages.map((imgUrl, idx) => (
              <div
                key={`${idx}-${imgUrl.slice(0, 24)}`}
                className="relative rounded-2xl border border-border bg-secondary/20 min-h-[94px] overflow-hidden"
              >
                <FallbackImage
                  src={imgUrl}
                  alt={`Gallery image ${idx + 1}`}
                  className="w-full h-full object-cover absolute inset-0"
                />
                <button
                  type="button"
                  aria-label={`Remove gallery image ${idx + 1}`}
                  onClick={() => handleRemoveGalleryImage(idx)}
                  className="absolute top-2 right-2 size-6 rounded-full bg-card/90 border border-border flex items-center justify-center text-foreground hover:text-error cursor-pointer"
                >
                  <X className="size-3" />
                </button>
              </div>
            ))}

            {values.galleryImages.length < 4 && (
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                className="rounded-2xl border-2 border-dashed border-border bg-secondary/20 hover:bg-secondary/40 transition-colors min-h-[94px] flex flex-col items-center justify-center gap-1 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <Plus className="size-4" />
                <span className="text-[10px] font-bold uppercase tracking-wider">
                  Add Photo
                </span>
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="pt-5 border-t border-border/70 flex flex-col-reverse sm:flex-row items-center justify-between gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="text-xs font-bold text-muted-foreground hover:text-foreground transition-colors cursor-pointer py-2 px-3"
        >
          Cancel
        </button>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <Button
            type="button"
            variant="outline"
            onClick={onSaveDraft}
            className="flex-1 sm:flex-none h-10 px-5 rounded-xl text-xs font-bold"
          >
            Save as Draft
          </Button>

          <Button
            type="button"
            variant="default"
            onClick={onPublish}
            className="flex-1 sm:flex-none h-10 px-6 rounded-xl text-xs font-bold shadow-xs"
          >
            {isEditing ? "Save Changes" : "Publish Service"}
          </Button>
        </div>
      </div>
    </div>
  );
}
