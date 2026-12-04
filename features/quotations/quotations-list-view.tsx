"use client";

import { Plus, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/ui/form-fields";
import {
  QuotationCard,
  QuotationPromoteCard,
} from "@/components/quotations/quotation-card";
import {
  QuotationsFilterTabs,
  type QuotationTabOption,
} from "@/components/quotations/quotations-filter-tabs";
import { QuotationsFilterPanel } from "@/components/quotations/quotations-filter-panel";
import { ProQuotationsTable } from "@/components/quotations/professional/pro-quotations-table";
import { ProQuotationsKpiStrip } from "@/components/quotations/professional/pro-quotations-kpi-strip";
import {
  AcceptQuotationModal,
  RejectQuotationModal,
} from "@/components/modals/quotation-modals";
import { DashboardTopBarSlot } from "@/providers/dashboard-top-bar-context";
import { QuotationsListTopBar } from "@/components/layouts/top-bars/quotations/quotations-list-top-bar";
import { ProfessionalQuotationsListTopBar } from "@/components/layouts/top-bars/quotations/professional-quotations-top-bar";
import { useAppSelector } from "@/store/hooks";
import { selectUserRole } from "@/store/slices/authSlice";
import { selectActivePerspective } from "@/store/slices/uiSlice";
import {
  useProfessionalQuotationsListService,
  useQuotationsListService,
} from "./services/quotationsApi";
import type {
  ProfessionalQuotationTabFilter,
  QuotationsListViewProps,
} from "./types";

export type { QuotationsListViewProps } from "./types";

const PROFESSIONAL_QUOTATION_TABS: QuotationTabOption<ProfessionalQuotationTabFilter>[] =
  [
    { id: "all", label: "All Quotes" },
    { id: "pending", label: "Pending" },
    { id: "approved", label: "Approved" },
    { id: "rejected", label: "Rejected" },
    { id: "completed", label: "Completed" },
  ];

function ConsumerQuotationsListView({
  initialQuotations,
  totalCountLabel,
}: QuotationsListViewProps) {
  const {
    quotationsCount,
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    filters,
    requestTitleOptions,
    activeFiltersCount,
    isFilterOpen,
    setIsFilterOpen,
    handleUpdateFilters,
    handleResetFilters,
    comparedIds,
    filteredQuotations,
    acceptingQuote,
    setAcceptingQuote,
    rejectingQuote,
    setRejectingQuote,
    handleToggleCompare,
    handleClearCompare,
    handleViewDetail,
    handleConfirmAccept,
    handleConfirmReject,
    handleRestoreQuote,
    handleCompareNow,
    handleToggleFilters,
    handlePromoteRequest,
  } = useQuotationsListService(initialQuotations);

  const resolvedTotalLabel = totalCountLabel ?? `${quotationsCount} TOTAL`;

  return (
    <>
      <DashboardTopBarSlot>
        <QuotationsListTopBar
          totalCountLabel={resolvedTotalLabel}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onToggleFilters={handleToggleFilters}
          isFilterOpen={isFilterOpen}
          activeFiltersCount={activeFiltersCount}
        />
      </DashboardTopBarSlot>

      <div className="space-y-6">
        <div className="flex md:hidden items-center gap-2.5 sm:gap-3 shrink-0 ml-auto">
          <div className="w-full">
            <SearchInput
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search quotes..."
              className="h-9 text-xs bg-secondary/40"
            />
          </div>

          <Button
            type="button"
            variant={isFilterOpen || activeFiltersCount > 0 ? "default" : "outline"}
            size="sm"
            onClick={handleToggleFilters}
            leadingIcon={<SlidersHorizontal className="size-3.5" />}
            className="h-9 px-3.5 rounded-lg text-xs font-semibold shrink-0"
          >
            <span>Filters</span>
            {activeFiltersCount > 0 && (
              <span className="ml-1.5 px-1.5 py-0.2 rounded-full bg-primary-foreground/20 text-[10px] font-bold">
                {activeFiltersCount}
              </span>
            )}
          </Button>
        </div>

        <QuotationsFilterTabs
          activeTab={activeTab}
          onTabChange={setActiveTab}
          comparisonCount={comparedIds.length}
        />

        <QuotationsFilterPanel
          isOpen={isFilterOpen}
          filters={filters}
          requestOptions={requestTitleOptions}
          activeCount={activeFiltersCount}
          onChange={handleUpdateFilters}
          onReset={handleResetFilters}
          onClose={() => setIsFilterOpen(false)}
        />

        {filteredQuotations.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-12 text-center text-xs sm:text-sm text-muted-foreground">
            No quotations match your current filter.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredQuotations.map((quote) => (
              <QuotationCard
                key={quote.id}
                quotation={quote}
                isComparing={comparedIds.includes(quote.id)}
                onToggleCompare={handleToggleCompare}
                onViewDetail={handleViewDetail}
                onAcceptQuote={setAcceptingQuote}
                onRejectQuote={setRejectingQuote}
                onRestoreQuote={handleRestoreQuote}
              />
            ))}
          </div>
        )}

        <QuotationPromoteCard
          selectedCount={comparedIds.length}
          onCompareNow={handleCompareNow}
          onClearCompare={handleClearCompare}
          onPromoteRequest={handlePromoteRequest}
        />
      </div>

      <AcceptQuotationModal
        isOpen={Boolean(acceptingQuote)}
        quoteCode={acceptingQuote?.code || ""}
        requestTitle={acceptingQuote?.requestTitle || ""}
        providerName={acceptingQuote?.providerName || ""}
        estimatedDuration={acceptingQuote?.estimatedDuration || ""}
        totalAmount={acceptingQuote?.totalAmount || ""}
        onClose={() => setAcceptingQuote(null)}
        onConfirmAccept={handleConfirmAccept}
      />

      <RejectQuotationModal
        isOpen={Boolean(rejectingQuote)}
        providerName={rejectingQuote?.providerName || ""}
        onClose={() => setRejectingQuote(null)}
        onConfirmReject={handleConfirmReject}
      />
    </>
  );
}

export function ProfessionalQuotationsListView() {
  const {
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    filters,
    serviceOptions,
    activeFiltersCount,
    isFilterOpen,
    setIsFilterOpen,
    handleUpdateFilters,
    handleResetFilters,
    currentPage,
    setCurrentPage,
    totalCount,
    totalPages,
    filteredQuotations,
    kpis,
    handleViewQuote,
    handleMessageClient,
    handleCreateNewQuote,
    handleToggleFilters,
  } = useProfessionalQuotationsListService();

  return (
    <>
      <DashboardTopBarSlot>
        <ProfessionalQuotationsListTopBar
          onCreateNewQuote={handleCreateNewQuote}
        />
      </DashboardTopBarSlot>

      <div className="space-y-5">
        <div className="flex sm:hidden items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            Manage and track your professional service estimates.
          </p>
          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={handleCreateNewQuote}
            leadingIcon={<Plus className="size-3.5" />}
            className="h-9 px-3.5 rounded-lg text-xs font-semibold shrink-0"
          >
            New Quote
          </Button>
        </div>

        <QuotationsFilterTabs
          activeTab={activeTab}
          onTabChange={setActiveTab}
          tabs={PROFESSIONAL_QUOTATION_TABS}
        />

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="w-full sm:max-w-xs">
            <SearchInput
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search quotes by code, client, service..."
              className="h-9 text-xs bg-card"
            />
          </div>

          <Button
            type="button"
            variant={isFilterOpen || activeFiltersCount > 0 ? "default" : "outline"}
            size="sm"
            onClick={handleToggleFilters}
            leadingIcon={<SlidersHorizontal className="size-3.5" />}
            className="h-9 px-3.5 rounded-lg text-xs font-semibold shrink-0 self-end sm:self-auto"
          >
            Filters{activeFiltersCount > 0 ? ` (${activeFiltersCount})` : ""}
          </Button>
        </div>

        <QuotationsFilterPanel
          isOpen={isFilterOpen}
          filters={filters}
          requestOptions={serviceOptions}
          activeCount={activeFiltersCount}
          onChange={handleUpdateFilters}
          onReset={handleResetFilters}
          onClose={() => setIsFilterOpen(false)}
        />

        <ProQuotationsTable
          quotations={filteredQuotations}
          currentPage={currentPage}
          totalPages={totalPages}
          totalCount={totalCount}
          onPageChange={setCurrentPage}
          onSelectQuote={handleViewQuote}
          onMessageClient={handleMessageClient}
        />

        <ProQuotationsKpiStrip metrics={kpis} />
      </div>
    </>
  );
}

export function QuotationsListView(props: QuotationsListViewProps) {
  const userRole = useAppSelector(selectUserRole);
  const activePerspective = useAppSelector(selectActivePerspective);
  const effectiveRole = userRole || activePerspective || "consumer";

  if (effectiveRole === "professional") {
    return <ProfessionalQuotationsListView />;
  }

  return <ConsumerQuotationsListView {...props} />;
}

export default QuotationsListView;
