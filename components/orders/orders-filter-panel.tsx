"use client";

import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Input,
  Label,
  Select,
  type SelectOption,
} from "@/components/ui/form-fields";
import { cn } from "@/lib/utils";
import type { OrdersFiltersState } from "./types";

export interface OrdersFilterPanelProps {
  isOpen: boolean;
  filters: OrdersFiltersState;
  serviceAreas: string[];
  activeCount: number;
  onChange: (nextFilters: OrdersFiltersState) => void;
  onReset: () => void;
  onClose?: () => void;
  className?: string;
}

const SORT_OPTIONS: SelectOption[] = [
  { value: "newest", label: "Most Recent" },
  { value: "amount-asc", label: "Amount: Low to High" },
  { value: "amount-desc", label: "Amount: High to Low" },
];

export function OrdersFilterPanel({
  isOpen,
  filters,
  serviceAreas,
  activeCount,
  onChange,
  onReset,
  onClose,
  className,
}: OrdersFilterPanelProps) {
  if (!isOpen) return null;

  const areaOptions: SelectOption[] = [
    { value: "all", label: "All Service Categories" },
    ...serviceAreas.map((area) => ({ value: area, label: area })),
  ];

  return (
    <section
      aria-label="Order filters"
      className={cn(
        "rounded-2xl border border-border bg-card p-5 shadow-2xs space-y-4 animate-in fade-in slide-in-from-top-2 duration-150",
        className
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border/70">
        <div className="flex items-center gap-2">
          <h2 className="text-xs sm:text-sm font-bold text-foreground">
            Filter Orders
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
          <Label htmlFor="order-sort-by">Sort By</Label>
          <Select
            id="order-sort-by"
            options={SORT_OPTIONS}
            value={filters.sortBy}
            onChange={(val) =>
              onChange({
                ...filters,
                sortBy: val as OrdersFiltersState["sortBy"],
              })
            }
            className="h-9.5 text-xs"
          />
        </div>

        <div>
          <Label htmlFor="order-service-area">Service Category</Label>
          <Select
            id="order-service-area"
            options={areaOptions}
            value={filters.serviceArea}
            onChange={(val) =>
              onChange({ ...filters, serviceArea: val })
            }
            className="h-9.5 text-xs"
          />
        </div>

        <div>
          <Label htmlFor="order-min-amount">Min Amount (₦)</Label>
          <Input
            id="order-min-amount"
            type="text"
            inputMode="numeric"
            placeholder="e.g. 100,000"
            value={filters.minAmount}
            onChange={(e) =>
              onChange({ ...filters, minAmount: e.target.value })
            }
            className="h-9.5 text-xs"
          />
        </div>

        <div>
          <Label htmlFor="order-max-amount">Max Amount (₦)</Label>
          <Input
            id="order-max-amount"
            type="text"
            inputMode="numeric"
            placeholder="e.g. 2,000,000"
            value={filters.maxAmount}
            onChange={(e) =>
              onChange({ ...filters, maxAmount: e.target.value })
            }
            className="h-9.5 text-xs"
          />
        </div>
      </div>
    </section>
  );
}
