"use client";

import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Checkbox,
  Input,
  Label,
  Select,
  type SelectOption,
} from "@/components/ui/form-fields";
import { cn } from "@/lib/utils";
import type { QuotationFiltersState } from "./types";

export interface QuotationsFilterPanelProps {
  isOpen: boolean;
  filters: QuotationFiltersState;
  requestOptions: string[];
  activeCount: number;
  onChange: (nextFilters: QuotationFiltersState) => void;
  onReset: () => void;
  onClose?: () => void;
  className?: string;
}

const SORT_OPTIONS: SelectOption[] = [
  { value: "newest", label: "Newest Received" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "rating-desc", label: "Highest Rated" },
];

const RATING_OPTIONS = [
  { value: 0, label: "Any Rating" },
  { value: 4.0, label: "4.0+" },
  { value: 4.5, label: "4.5+" },
  { value: 4.8, label: "4.8+" },
];

export function QuotationsFilterPanel({
  isOpen,
  filters,
  requestOptions,
  activeCount,
  onChange,
  onReset,
  onClose,
  className,
}: QuotationsFilterPanelProps) {
  if (!isOpen) return null;

  const requestSelectOptions: SelectOption[] = [
    { value: "all", label: "All Requests" },
    ...requestOptions.map((title) => ({ value: title, label: title })),
  ];

  return (
    <section
      aria-label="Quotation filters"
      className={cn(
        "rounded-2xl border border-border bg-card p-5 shadow-2xs space-y-4 animate-in fade-in slide-in-from-top-2 duration-150",
        className
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border/70">
        <div className="flex items-center gap-2">
          <h2 className="text-xs sm:text-sm font-bold text-foreground">
            Filter Quotations
          </h2>
          {activeCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold">
              {activeCount} Active
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {activeCount > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onReset}
              leadingIcon={<RotateCcw className="size-3.5" />}
              className="h-8 px-3 text-xs font-semibold text-muted-foreground hover:text-foreground"
            >
              Reset Filters
            </Button>
          )}
          {onClose && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              className="h-8 px-3 rounded-lg text-xs font-semibold"
            >
              Done
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <Label htmlFor="quote-sort-by">Sort By</Label>
          <Select
            id="quote-sort-by"
            options={SORT_OPTIONS}
            value={filters.sortBy}
            onChange={(val) =>
              onChange({
                ...filters,
                sortBy: val as QuotationFiltersState["sortBy"],
              })
            }
            className="h-9.5 text-xs"
          />
        </div>

        <div>
          <Label htmlFor="quote-request-filter">Request Project</Label>
          <Select
            id="quote-request-filter"
            options={requestSelectOptions}
            value={filters.requestTitle}
            onChange={(val) =>
              onChange({
                ...filters,
                requestTitle: val,
              })
            }
            className="h-9.5 text-xs"
          />
        </div>

        <div>
          <Label htmlFor="quote-min-price">Min Price (₦)</Label>
          <Input
            id="quote-min-price"
            type="text"
            inputMode="numeric"
            placeholder="e.g. 1,000,000"
            value={filters.minPrice}
            onChange={(e) =>
              onChange({ ...filters, minPrice: e.target.value })
            }
            className="h-9.5 text-xs"
          />
        </div>

        <div>
          <Label htmlFor="quote-max-price">Max Price (₦)</Label>
          <Input
            id="quote-max-price"
            type="text"
            inputMode="numeric"
            placeholder="e.g. 5,000,000"
            value={filters.maxPrice}
            onChange={(e) =>
              onChange({ ...filters, maxPrice: e.target.value })
            }
            className="h-9.5 text-xs"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-muted-foreground mr-1">
            Minimum Rating:
          </span>
          {RATING_OPTIONS.map((opt) => {
            const isSelected = filters.minRating === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() =>
                  onChange({ ...filters, minRating: opt.value })
                }
                className={cn(
                  "px-3 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer",
                  isSelected
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-secondary/40 text-muted-foreground border-border hover:text-foreground"
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <Checkbox
          checked={filters.verifiedOnly}
          onCheckedChange={(checked) =>
            onChange({ ...filters, verifiedOnly: checked })
          }
          label="Verified Professionals Only"
        />
      </div>
    </section>
  );
}
