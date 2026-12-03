"use client";

import { useRef, useState, type DragEvent } from "react";
import {
  CheckCircle2,
  MessageSquare,
  Plus,
  RotateCcw,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FallbackImage } from "@/components/ui/fallback-image";
import {
  Input,
  Label,
  Select,
  Textarea,
  type SelectOption,
} from "@/components/ui/form-fields";
import { cn } from "@/lib/utils";
import type { RequestFormValues } from "./types";

export const REQUEST_CATEGORY_OPTIONS: SelectOption[] = [
  { value: "Plumbing & Roofing", label: "Plumbing & Roofing" },
  {
    value: "Interior Design & Furniture",
    label: "Interior Design & Furniture",
  },
  { value: "Electrical & Tech", label: "Electrical & Tech" },
  { value: "Carpentry", label: "Carpentry" },
  { value: "HVAC & Cooling", label: "HVAC & Cooling" },
  { value: "Painting & Finishes", label: "Painting & Finishes" },
  { value: "Cleaning Services", label: "Cleaning Services" },
  { value: "Others", label: "Others" },
];

export const REQUEST_TIMELINE_OPTIONS: SelectOption[] = [
  { value: "Within 24 hours", label: "Within 24 hours" },
  { value: "Within 3 days", label: "Within 3 days" },
  { value: "Within 1 week", label: "Within 1 week" },
  { value: "Within 2 weeks", label: "Within 2 weeks" },
  { value: "Within 1 month", label: "Within 1 month" },
  { value: "Within 3 months", label: "Within 3 months" },
  { value: "Flexible", label: "Flexible" },
];

export interface RequestFormProps {
  mode: "create" | "edit";
  values: RequestFormValues;
  reorderBannerText?: string;
  onChange: (nextValues: RequestFormValues) => void;
  onCancel: () => void;
  onSubmit: () => void;
  className?: string;
}

export function RequestForm({
  mode,
  values,
  reorderBannerText,
  onChange,
  onCancel,
  onSubmit,
  className,
}: RequestFormProps) {
  const isCreate = mode === "create";
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const updateField = <K extends keyof RequestFormValues>(
    field: K,
    val: RequestFormValues[K]
  ) => {
    onChange({
      ...values,
      [field]: val,
    });
  };

  const handleFilesSelected = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList);
    const remainingSlots = Math.max(0, 6 - values.photos.length);
    if (remainingSlots === 0) {
      toast.error("You can attach up to 6 photos per request.");
      return;
    }

    const accepted = files.slice(0, remainingSlots).filter((file) => {
      if (!file.type.startsWith("image/")) {
        toast.error(`${file.name} is not an image file.`);
        return false;
      }
      if (file.size > 10 * 1024 * 1024) {
        toast.error(`${file.name} exceeds the 10 MB size limit.`);
        return false;
      }
      return true;
    });

    if (accepted.length === 0) return;

    Promise.all(
      accepted.map(
        (file) =>
          new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => {
              resolve(typeof reader.result === "string" ? reader.result : "");
            };
            reader.onerror = () => resolve("");
            reader.readAsDataURL(file);
          })
      )
    ).then((urls) => {
      const validUrls = urls.filter(Boolean);
      if (validUrls.length > 0) {
        updateField("photos", [...values.photos, ...validUrls]);
      }
    });
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    handleFilesSelected(e.dataTransfer.files);
  };

  const handleRemovePhoto = (index: number) => {
    updateField(
      "photos",
      values.photos.filter((_, idx) => idx !== index)
    );
  };

  return (
    <div className={cn("w-full max-w-3xl mx-auto space-y-5", className)}>
      {reorderBannerText && (
        <div className="rounded-2xl border border-primary/25 bg-primary/5 p-4 flex items-center gap-3 text-xs">
          <div className="size-8 rounded-full bg-primary/15 text-primary flex items-center justify-center shrink-0">
            <RotateCcw className="size-4" />
          </div>
          <p className="text-foreground font-medium leading-relaxed">
            {reorderBannerText}
          </p>
        </div>
      )}

      {/* Main Form Card */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
        className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-2xs space-y-5"
      >
        {isCreate && (
          <div className="pb-5 border-b border-border/70">
            <h2 className="text-base sm:text-lg font-bold text-foreground tracking-tight">
              Request Details
            </h2>
            <p className="text-xs text-muted-foreground mt-1">
              Fill in the details below to post your service request.
            </p>
          </div>
        )}

        {/* 1. Request Title */}
        <div>
          <Label htmlFor="request-title" required={isCreate}>
            Request Title
          </Label>
          <Input
            id="request-title"
            value={values.title}
            onChange={(e) => updateField("title", e.target.value)}
            placeholder="e.g. Repair leaking roof in living room"
            className="h-10.5 text-xs sm:text-sm"
          />
          {isCreate && (
            <p className="text-[11px] text-muted-foreground mt-1.5">
              Be specific to help professionals understand your needs.
            </p>
          )}
        </div>

        {/* 2. Category (+ Custom Category if "Others") */}
        <div className="space-y-3">
          <div>
            <Label htmlFor="request-category" required={isCreate}>
              Category
            </Label>
            <Select
              id="request-category"
              options={REQUEST_CATEGORY_OPTIONS}
              value={values.category}
              onChange={(val) =>
                onChange({
                  ...values,
                  category: val,
                  customCategory: val === "Others" ? values.customCategory ?? "" : "",
                })
              }
              placeholder="Select a category"
              className="h-10.5 text-xs sm:text-sm"
            />
          </div>

          {values.category === "Others" && (
            <div>
              <Label htmlFor="request-custom-category" required>
                Specify Category
              </Label>
              <Input
                id="request-custom-category"
                value={values.customCategory ?? ""}
                onChange={(e) => updateField("customCategory", e.target.value)}
                placeholder="Enter your custom service category (e.g. Solar Installation)"
                className="h-10.5 text-xs sm:text-sm"
              />
            </div>
          )}
        </div>

        {/* 3. Description */}
        <div>
          <Label htmlFor="request-description" required={isCreate}>
            Description
          </Label>
          <Textarea
            id="request-description"
            value={values.description}
            onChange={(e) => updateField("description", e.target.value)}
            placeholder="Describe the work required in detail.."
            className="min-h-28 text-xs sm:text-sm leading-relaxed"
          />
        </div>

        {/* 4. Budget Range & Timeline */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="request-budget-min">Budget Range (₦)</Label>
            <div className="flex items-center gap-2.5">
              <Input
                id="request-budget-min"
                value={values.budgetMin}
                onChange={(e) => updateField("budgetMin", e.target.value)}
                placeholder="Min"
                leadingIcon={
                  <span className="text-xs font-medium text-muted-foreground">
                    ₦
                  </span>
                }
                className="h-10.5 text-xs sm:text-sm"
              />
              <span className="text-muted-foreground select-none shrink-0">
                —
              </span>
              <Input
                id="request-budget-max"
                aria-label="Maximum budget"
                value={values.budgetMax}
                onChange={(e) => updateField("budgetMax", e.target.value)}
                placeholder="Max"
                leadingIcon={
                  <span className="text-xs font-medium text-muted-foreground">
                    ₦
                  </span>
                }
                className="h-10.5 text-xs sm:text-sm"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="request-timeline">Timeline</Label>
            <Select
              id="request-timeline"
              options={REQUEST_TIMELINE_OPTIONS}
              value={values.timeline}
              onChange={(val) => updateField("timeline", val)}
              placeholder="When do you need it?"
              className="h-10.5 text-xs sm:text-sm"
            />
          </div>
        </div>

        {/* 5. Location */}
        <div>
          <Label htmlFor="request-location">Location</Label>
          <Input
            id="request-location"
            value={values.location}
            onChange={(e) => updateField("location", e.target.value)}
            placeholder="Enter service address"
            leadingIcon={
              <CheckCircle2 className="size-3.5 text-muted-foreground/80" />
            }
            className="h-10.5 text-xs sm:text-sm"
          />
        </div>

        {/* 6. Photos (Real Image Previews in Create & Edit Mode) */}
        <div className="space-y-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              handleFilesSelected(e.target.files);
              e.target.value = "";
            }}
          />

          <Label>
            {isCreate ? "Attach Photos" : "Current Photos"}{" "}
            <span className="text-muted-foreground font-normal ml-0.5">
              ({values.photos.length}/6)
            </span>
          </Label>

          {isCreate ? (
            <>
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={cn(
                  "rounded-xl border-2 border-dashed p-8 flex flex-col items-center justify-center text-center transition-all cursor-pointer select-none",
                  isDragging
                    ? "border-primary bg-primary/5"
                    : "border-border bg-secondary/30 hover:bg-secondary/55 hover:border-primary/40"
                )}
              >
                <div className="size-10 rounded-full bg-card border border-border text-muted-foreground flex items-center justify-center mb-3 shadow-2xs">
                  <Plus className="size-5" />
                </div>
                <p className="text-xs font-bold text-foreground tracking-tight">
                  Click to upload or drag and drop
                </p>
                <p className="text-[11px] text-muted-foreground mt-1">
                  PNG, JPG, WEBP up to 10MB
                </p>
              </div>

              {values.photos.length > 0 && (
                <div className="flex flex-wrap items-center gap-3.5 pt-1">
                  {values.photos.map((photo, idx) => (
                    <div
                      key={`${photo.slice(0, 32)}-${idx}`}
                      className="relative size-20 sm:size-22 rounded-xl overflow-hidden border border-border bg-secondary/50 shadow-2xs"
                    >
                      <FallbackImage
                        src={photo}
                        alt={`Attached photo ${idx + 1}`}
                        fallbackType="general"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemovePhoto(idx)}
                        aria-label={`Remove photo ${idx + 1}`}
                        className="absolute top-1 right-1 size-5 rounded-full bg-error text-error-foreground flex items-center justify-center shadow-xs hover:bg-destructive-hover transition-colors cursor-pointer"
                      >
                        <X className="size-3 stroke-[2.5]" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className="flex flex-wrap items-center gap-3.5 pt-1"
            >
              {values.photos.map((photo, idx) => (
                <div
                  key={`${photo.slice(0, 32)}-${idx}`}
                  className="relative size-20 sm:size-22 rounded-xl overflow-hidden bg-secondary/70 border border-border shadow-2xs"
                >
                  <FallbackImage
                    src={photo}
                    alt={`Request photo ${idx + 1}`}
                    fallbackType="general"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemovePhoto(idx)}
                    aria-label={`Remove photo ${idx + 1}`}
                    className="absolute top-1 right-1 size-5 rounded-full bg-error text-error-foreground flex items-center justify-center shadow-xs hover:bg-destructive-hover transition-colors cursor-pointer"
                  >
                    <X className="size-3 stroke-[2.5]" />
                  </button>
                </div>
              ))}

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Add photo"
                className={cn(
                  "size-20 sm:size-22 rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-1 text-muted-foreground transition-colors cursor-pointer",
                  isDragging
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/50 bg-card hover:bg-secondary/40"
                )}
              >
                <Plus className="size-5" />
                <span className="text-[10px] font-semibold">Add Photo</span>
              </button>
            </div>
          )}
        </div>

        {/* Bottom Form Buttons */}
        <div className="pt-5 border-t border-border/70 flex items-center justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onCancel}
            className="h-10 px-6 rounded-lg text-xs font-semibold"
          >
            Cancel
          </Button>

          <Button
            type="submit"
            variant="default"
            size="sm"
            className="h-10 px-6 rounded-lg text-xs font-semibold shadow-xs"
          >
            {isCreate ? "Submit Request" : "Save Changes"}
          </Button>
        </div>
      </form>

      {/* Contextual Bottom Banner */}
      {isCreate ? (
        <div className="rounded-2xl border border-border bg-card p-5 flex items-start gap-3.5 shadow-2xs">
          <div className="size-9 rounded-full bg-accent text-primary flex items-center justify-center shrink-0">
            <MessageSquare className="size-4 fill-current" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-foreground">
              What happens next?
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed mt-1">
              After submission, your request will be reviewed and sent to
              verified professionals. You&apos;ll receive quotes within 2–4
              hours. You can compare reviews and portfolios before making a
              choice.
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-warning/25 bg-warning-bg p-5 flex items-start gap-3.5">
          <div className="size-9 rounded-full bg-warning/15 text-warning flex items-center justify-center shrink-0">
            <MessageSquare className="size-4 fill-current" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-warning">
              Modifying your request
            </h3>
            <p className="text-xs text-warning/90 leading-relaxed mt-1">
              Changing major details like the location or category may affect
              existing quotes you have received. Professionals already in
              contact with you will be notified of these updates.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
