"use client";

import { Bookmark, HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SearchInput, Select } from "@/components/ui/form-fields";
import { cn } from "@/lib/utils";
import {
  PRO_REQUEST_BUDGET_OPTIONS,
  PRO_REQUEST_CATEGORY_OPTIONS,
  PRO_REQUEST_LOCATION_OPTIONS,
} from "@/features/requests/data";
import type { ProfessionalRequestsFilterState } from "../types";

export interface ProRequestsFilterBarProps {
  filters: ProfessionalRequestsFilterState;
  savedCount?: number;
  onChange: (filters: ProfessionalRequestsFilterState) => void;
  onApply: () => void;
  onReset: () => void;
  onToggleSavedOnly?: () => void;
  onLearnMoreVerification: () => void;
}

export function ProRequestsFilterBar({
  filters,
  savedCount = 0,
  onChange,
  onApply,
  onReset,
  onToggleSavedOnly,
  onLearnMoreVerification,
}: ProRequestsFilterBarProps) {
  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
            Open Requests
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Review and respond to client requests matching your expertise.
          </p>
        </div>

        {onToggleSavedOnly && (
          <button
            type="button"
            onClick={onToggleSavedOnly}
            className={cn(
              "self-start sm:self-center inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer",
              filters.savedOnly
                ? "bg-primary text-primary-foreground border-primary shadow-2xs"
                : "bg-card text-foreground border-border hover:bg-secondary/60"
            )}
          >
            <Bookmark className="size-3.5 shrink-0" />
            <span>Saved Requests</span>
            <span
              className={cn(
                "px-1.5 py-0.5 rounded-full text-[10px] font-bold",
                filters.savedOnly
                  ? "bg-primary-foreground/20 text-primary-foreground"
                  : "bg-secondary text-muted-foreground"
              )}
            >
              {savedCount}
            </span>
          </button>
        )}
      </div>

      <div className="rounded-xl border border-border bg-card px-4 sm:px-5 py-3.5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="size-9 rounded-lg border border-border bg-secondary/40 flex items-center justify-center text-muted-foreground shrink-0">
            <HelpCircle className="size-4" />
          </div>
          <div className="space-y-0.5">
            <p className="text-xs font-bold text-foreground">
              Verification Active
            </p>
            <p className="text-[11px] sm:text-xs text-muted-foreground">
              Your profile is verified. You have full access to high-budget
              requests.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onLearnMoreVerification}
          className="text-xs font-semibold text-primary underline underline-offset-4 hover:opacity-80 transition-opacity cursor-pointer shrink-0 self-end sm:self-center"
        >
          Learn More
        </button>
      </div>

      <div className="space-y-3">
        <SearchInput
          value={filters.searchQuery ?? ""}
          onChange={(e) =>
            onChange({ ...filters, searchQuery: e.target.value })
          }
          placeholder="Search open requests by title, skill, location or ID..."
          className="bg-card"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-3 space-y-1.5">
            <label
              htmlFor="pro-req-category"
              className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground"
            >
              CATEGORY
            </label>
            <Select
              id="pro-req-category"
              value={filters.category}
              onChange={(val) => onChange({ ...filters, category: val })}
              options={[...PRO_REQUEST_CATEGORY_OPTIONS]}
              className="h-10 rounded-lg bg-card text-xs"
            />
          </div>

          <div className="lg:col-span-3 space-y-1.5">
            <label
              htmlFor="pro-req-budget"
              className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground"
            >
              BUDGET RANGE
            </label>
            <Select
              id="pro-req-budget"
              value={filters.budgetRange}
              onChange={(val) => onChange({ ...filters, budgetRange: val })}
              options={[...PRO_REQUEST_BUDGET_OPTIONS]}
              className="h-10 rounded-lg bg-card text-xs"
            />
          </div>

          <div className="lg:col-span-3 space-y-1.5">
            <label
              htmlFor="pro-req-location"
              className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground"
            >
              LOCATION
            </label>
            <Select
              id="pro-req-location"
              value={filters.location}
              onChange={(val) => onChange({ ...filters, location: val })}
              options={[...PRO_REQUEST_LOCATION_OPTIONS]}
              className="h-10 rounded-lg bg-card text-xs"
            />
          </div>

          <div className="lg:col-span-3 flex items-center gap-2">
            <Button
              type="button"
              variant="default"
              onClick={onApply}
              className="flex-1 h-10 rounded-lg text-xs font-semibold shadow-xs"
            >
              Apply Filters
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onReset}
              className="h-10 px-4 rounded-lg text-xs font-medium shrink-0"
            >
              Reset
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
