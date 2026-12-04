"use client";

import { ShopBreadcrumb } from "@/components/shop/shop-breadcrumb";
import { ShopOrderPanel } from "@/components/shop/shop-order-panel";
import { ShopProfessionalAbout } from "@/components/shop/shop-professional-about";
import { ShopProviderStrip } from "@/components/shop/shop-provider-strip";
import { ShopServiceAbout } from "@/components/shop/shop-service-about";
import { ShopServiceGallery } from "@/components/shop/shop-service-gallery";
import { ShopTrustCards } from "@/components/shop/shop-trust-cards";
import { ProShopServiceManagementWorkspace } from "@/components/shop/professional/pro-shop-service-management";
import { DeleteServiceCardModal } from "@/components/modals/delete-service-card-modal";
import { ServiceAnalyticsModal } from "@/components/modals/service-analytics-modal";
import { Button } from "@/components/ui/button";
import { DashboardTopBarSlot } from "@/providers/dashboard-top-bar-context";
import { ProfessionalShopTopBar } from "@/components/layouts/top-bars/shop/professional-shop-top-bar";
import { useAppSelector } from "@/store/hooks";
import { selectUserRole } from "@/store/slices/authSlice";
import { selectActivePerspective } from "@/store/slices/uiSlice";
import { DEFAULT_PRO_SHOP_SERVICES, SHOP_TRUST_HIGHLIGHTS } from "./data";
import {
  useProShopServiceManagement,
  useShopServiceDetailService,
} from "./services/shopApi";
import { buildShopCategoryHref } from "./services/shopHelpers";
import type { ShopServiceDetailViewProps } from "./types";

function ConsumerShopServiceDetailView({
  serviceId,
}: ShopServiceDetailViewProps) {
  const {
    service,
    category,
    subCategory,
    activeImageIndex,
    setActiveImageIndex,
    handleNavigate,
    handleDirectOrder,
    handleViewProfile,
    handleContactProvider,
  } = useShopServiceDetailService(serviceId);

  return (
    <main className="flex-1 container px-3 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-6">
      <ShopBreadcrumb
        onNavigate={handleNavigate}
        items={[
          { label: "Home", href: "/home" },
          { label: "Shop", href: "/shop" },
          { label: category.name, href: buildShopCategoryHref(category.id) },
          { label: service.title },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
        <div className="lg:col-span-8 space-y-6 sm:space-y-8 min-w-0">
          <header className="space-y-3">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-secondary text-foreground text-[10px] font-bold uppercase tracking-wider">
              {category.name}
              {subCategory ? ` › ${subCategory.label}` : ""}
            </span>
            <h1 className="text-2xl sm:text-4xl font-bold text-foreground tracking-tight leading-tight">
              {service.title}
            </h1>
          </header>

          <ShopOrderPanel
            service={service}
            variant="inline"
            onDirectOrder={handleDirectOrder}
            className="lg:hidden"
          />

          <ShopServiceGallery
            images={service.gallery}
            title={service.title}
            activeIndex={activeImageIndex}
            onSelect={setActiveImageIndex}
          />

          <ShopProviderStrip
            provider={service.provider}
            onViewProfile={handleViewProfile}
          />

          <ShopServiceAbout
            paragraphs={service.summary}
            deliverables={service.deliverables}
          />

          <ShopTrustCards items={SHOP_TRUST_HIGHLIGHTS} />
        </div>

        <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-24">
          <ShopOrderPanel
            service={service}
            onDirectOrder={handleDirectOrder}
            className="hidden lg:block"
          />
          <ShopProfessionalAbout
            provider={service.provider}
            onContact={handleContactProvider}
          />
        </aside>
      </div>
    </main>
  );
}

export function ProfessionalShopServiceDetailView({
  serviceId,
}: ShopServiceDetailViewProps) {
  const {
    isMissing,
    service,
    activeImageIndex,
    setActiveImageIndex,
    deleteModalOpen,
    setDeleteModalOpen,
    analyticsModalOpen,
    setAnalyticsModalOpen,
    handleBackToShop,
    handleEditService,
    handleTogglePublish,
    handleConfirmDelete,
    handleViewAnalytics,
    handleCopyShareLink,
  } = useProShopServiceManagement(serviceId);

  const statusBadge =
    service.status === "active"
      ? "PUBLISHED"
      : service.status === "draft"
        ? "DRAFT"
        : "UNPUBLISHED";

  return (
    <>
      <DashboardTopBarSlot>
        <ProfessionalShopTopBar
          title={isMissing ? "Service Not Found" : service.title}
          subtitleBadge="SERVICE DETAIL"
          statusBadge={isMissing ? undefined : statusBadge}
          onBack={handleBackToShop}
        />
      </DashboardTopBarSlot>

      {isMissing ? (
        <div className="max-w-xl mx-auto rounded-2xl border border-border bg-card p-8 text-center space-y-4">
          <h2 className="text-lg font-extrabold text-foreground">
            Service Not Found
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            This service listing was deleted or does not exist in your shop.
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={handleBackToShop}
            className="rounded-xl text-xs font-semibold"
          >
            Back to My Shop
          </Button>
        </div>
      ) : (
        <ProShopServiceManagementWorkspace
          service={service}
          activeImageIndex={activeImageIndex}
          onSelectImage={setActiveImageIndex}
          onEditService={handleEditService}
          onTogglePublish={handleTogglePublish}
          onCopyShareLink={handleCopyShareLink}
          onRequestDelete={() => setDeleteModalOpen(true)}
          onViewAnalytics={handleViewAnalytics}
        />
      )}

      <DeleteServiceCardModal
        isOpen={deleteModalOpen}
        serviceTitle={service.title}
        onClose={() => setDeleteModalOpen(false)}
        onConfirmDelete={handleConfirmDelete}
      />

      <ServiceAnalyticsModal
        isOpen={analyticsModalOpen}
        service={service}
        onClose={() => setAnalyticsModalOpen(false)}
      />
    </>
  );
}

export function ShopServiceDetailView({
  serviceId,
}: ShopServiceDetailViewProps) {
  const userRole = useAppSelector(selectUserRole);
  const activePerspective = useAppSelector(selectActivePerspective);
  const storeProServices = useAppSelector((state) => state.shop.proServices);
  const effectiveRole = userRole || activePerspective || "consumer";

  const isProServiceId =
    storeProServices.some(
      (s) => s.id.toLowerCase() === serviceId.toLowerCase()
    ) ||
    DEFAULT_PRO_SHOP_SERVICES.some(
      (s) => s.id.toLowerCase() === serviceId.toLowerCase()
    );

  if (effectiveRole === "professional" || isProServiceId) {
    return <ProfessionalShopServiceDetailView serviceId={serviceId} />;
  }

  return <ConsumerShopServiceDetailView serviceId={serviceId} />;
}

