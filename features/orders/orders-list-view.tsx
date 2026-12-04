"use client";

import { Download, Filter, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/ui/form-fields";
import { OrderCard, OrderSupportCard } from "@/components/orders/order-card";
import { OrdersFilterTabs } from "@/components/orders/orders-filter-tabs";
import { OrdersFilterPanel } from "@/components/orders/orders-filter-panel";
import {
  ProOrdersFilterTabs,
  ProOrdersKpiRow,
  ProOrdersTable,
} from "@/components/orders/professional/pro-orders-table";
import { CancelOrderModal } from "@/components/modals/order-modals";
import { ReceiptModal } from "@/components/modals/receipt-modal";
import { DashboardTopBarSlot } from "@/providers/dashboard-top-bar-context";
import { OrdersListTopBar } from "@/components/layouts/top-bars/orders/orders-list-top-bar";
import { ProfessionalOrdersListTopBar } from "@/components/layouts/top-bars/orders/professional-orders-top-bar";
import { useAppSelector } from "@/store/hooks";
import { selectUserRole } from "@/store/slices/authSlice";
import { selectActivePerspective } from "@/store/slices/uiSlice";
import {
  useOrdersListService,
  useProfessionalOrdersListService,
} from "./services/ordersApi";
import type { OrdersListViewProps } from "./types";

export type { OrdersListViewProps } from "./types";

function ConsumerOrdersListView({
  initialOrders,
  totalCountLabel,
}: OrdersListViewProps) {
  const {
    ordersCount,
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    filters,
    setFilters,
    serviceAreaOptions,
    activeFiltersCount,
    isFilterOpen,
    setIsFilterOpen,
    handleResetFilters,
    filteredOrders,
    cancellingOrder,
    setCancellingOrder,
    receiptData,
    handleCloseReceipt,
    handleViewDetails,
    handleMessagePro,
    handleDepositFunds,
    handleConfirmMilestone,
    handleConfirmCancelOrder,
    handleDownloadReceipt,
    handleReorderService,
    handleToggleFilters,
    handleContactSupport,
  } = useOrdersListService(initialOrders);

  const resolvedTotalLabel = totalCountLabel ?? `${ordersCount} Total`;

  return (
    <>
      <DashboardTopBarSlot>
        <OrdersListTopBar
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
              placeholder="Search orders..."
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
              <span className="ml-1.5 px-1.5 rounded-full bg-primary-foreground/20 text-[10px] font-bold">
                {activeFiltersCount}
              </span>
            )}
          </Button>
        </div>

        <OrdersFilterTabs activeTab={activeTab} onTabChange={setActiveTab} />

        <OrdersFilterPanel
          isOpen={isFilterOpen}
          filters={filters}
          serviceAreas={serviceAreaOptions}
          activeCount={activeFiltersCount}
          onChange={setFilters}
          onReset={handleResetFilters}
          onClose={() => setIsFilterOpen(false)}
        />

        {filteredOrders.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-12 text-center text-xs sm:text-sm text-muted-foreground">
            No orders match your current filter.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOrders.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                onViewDetails={handleViewDetails}
                onMessagePro={handleMessagePro}
                onConfirmMilestone={handleConfirmMilestone}
                onDepositFunds={handleDepositFunds}
                onCancelOrder={setCancellingOrder}
                onDownloadReceipt={handleDownloadReceipt}
                onReorderService={handleReorderService}
              />
            ))}
          </div>
        )}

        <OrderSupportCard onContactSupport={handleContactSupport} />
      </div>

      <CancelOrderModal
        isOpen={Boolean(cancellingOrder)}
        orderCode={cancellingOrder?.code || ""}
        providerName={cancellingOrder?.providerName || ""}
        onClose={() => setCancellingOrder(null)}
        onConfirmCancel={handleConfirmCancelOrder}
      />

      <ReceiptModal
        isOpen={Boolean(receiptData)}
        receipt={receiptData}
        onClose={handleCloseReceipt}
      />
    </>
  );
}

export function ProfessionalOrdersListView() {
  const {
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    filters,
    setFilters,
    serviceCategoryOptions,
    activeFiltersCount,
    isFilterOpen,
    setIsFilterOpen,
    handleResetFilters,
    currentPage,
    setCurrentPage,
    totalCount,
    totalPages,
    pageSize,
    filteredOrders,
    kpis,
    receiptData,
    handleCloseReceipt,
    handleViewReceipt,
    handleMessageConsumer,
    handleViewOrder,
    handleRowPrimaryAction,
    handleToggleFilters,
    handleExportOrders,
  } = useProfessionalOrdersListService();

  return (
    <>
      <DashboardTopBarSlot>
        <ProfessionalOrdersListTopBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />
      </DashboardTopBarSlot>

      <div className=" mx-auto space-y-6">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
            Orders
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Manage your active services and customer transactions.
          </p>
        </div>

        <div className="sm:hidden">
          <SearchInput
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search orders, clients, or services..."
            className="h-9 text-xs bg-secondary/40"
          />
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <ProOrdersFilterTabs
            activeTab={activeTab}
            onTabChange={setActiveTab}
          />

          <div className="flex items-center gap-2.5 shrink-0">
            <Button
              type="button"
              variant={
                isFilterOpen || activeFiltersCount > 0 ? "default" : "outline"
              }
              size="sm"
              onClick={handleToggleFilters}
              leadingIcon={<Filter className="size-3.5" />}
              className="h-9 px-3.5 rounded-lg text-xs font-semibold"
            >
              <span>Filters</span>
              {activeFiltersCount > 0 && (
                <span className="ml-1.5 px-1.5 rounded-full bg-primary-foreground/20 text-[10px] font-bold">
                  {activeFiltersCount}
                </span>
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportOrders}
              leadingIcon={<Download className="size-3.5" />}
              className="h-9 px-3.5 rounded-lg text-xs font-semibold"
            >
              Export
            </Button>
          </div>
        </div>

        <OrdersFilterPanel
          isOpen={isFilterOpen}
          filters={filters}
          serviceAreas={serviceCategoryOptions}
          activeCount={activeFiltersCount}
          onChange={setFilters}
          onReset={handleResetFilters}
          onClose={() => setIsFilterOpen(false)}
        />

        <ProOrdersTable
          orders={filteredOrders}
          currentPage={currentPage}
          totalPages={totalPages}
          totalCount={totalCount}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onSelectOrder={handleViewOrder}
          onRowAction={handleRowPrimaryAction}
          onMessageConsumer={handleMessageConsumer}
          onViewReceipt={handleViewReceipt}
        />

        <ProOrdersKpiRow metrics={kpis} />
      </div>

      <ReceiptModal
        isOpen={Boolean(receiptData)}
        receipt={receiptData}
        onClose={handleCloseReceipt}
      />
    </>
  );
}

export function OrdersListView(props: OrdersListViewProps) {
  const userRole = useAppSelector(selectUserRole);
  const activePerspective = useAppSelector(selectActivePerspective);
  const effectiveRole = userRole || activePerspective || "consumer";

  if (effectiveRole === "professional") {
    return <ProfessionalOrdersListView />;
  }

  return <ConsumerOrdersListView {...props} />;
}

export default OrdersListView;
