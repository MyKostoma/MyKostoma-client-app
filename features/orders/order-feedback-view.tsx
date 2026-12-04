"use client";

import { MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { OrderFeedbackForm } from "@/components/orders/order-feedback-form";
import { ProOrderReviewForm } from "@/components/orders/professional/pro-order-review-form";
import {
  OrderPolicyInfoModal,
  RaiseDisputeModal,
} from "@/components/modals/order-modals";
import { DashboardTopBarSlot } from "@/providers/dashboard-top-bar-context";
import { OrderDetailTopBar } from "@/components/layouts/top-bars/orders/order-detail-top-bar";
import { ProfessionalOrderSubpageTopBar } from "@/components/layouts/top-bars/orders/professional-orders-top-bar";
import { useAppSelector } from "@/store/hooks";
import { selectUserRole } from "@/store/slices/authSlice";
import { selectAllProOrders } from "@/store/slices/ordersSlice";
import { selectActivePerspective } from "@/store/slices/uiSlice";
import { DEFAULT_PROFESSIONAL_ORDERS } from "./data";
import {
  useOrderFeedbackService,
  useProfessionalOrderReviewService,
} from "./services/ordersApi";
import type { OrderFeedbackViewProps } from "./types";

export type { OrderFeedbackViewProps } from "./types";

function ConsumerOrderFeedbackView({
  orderId = "ORD-8821",
}: OrderFeedbackViewProps) {
  const {
    order,
    formValues,
    setFormValues,
    disputeModalOpen,
    setDisputeModalOpen,
    handleBackToOrder,
    handleMessagePro,
    handleSubmitReview,
    handleConfirmDispute,
    handleLearnResolutionPolicy,
  } = useOrderFeedbackService(orderId);

  return (
    <>
      <DashboardTopBarSlot>
        <OrderDetailTopBar
          title="Project Feedback & Dispute"
          subtitle={`Order #${order.code} • ${order.title}`}
          status="awaiting-feedback"
          onBack={handleBackToOrder}
          messageLabel="Message Pro"
          onMessagePro={handleMessagePro}
        />
      </DashboardTopBarSlot>

      <div className="space-y-6">
        <div className="flex sm:hidden items-center justify-end gap-2 shrink-0 ml-auto">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleMessagePro}
            leadingIcon={<MessageSquare className="size-3.5" />}
            className="h-9 px-3.5 rounded-lg text-xs font-semibold"
          >
            Message Pro
          </Button>
        </div>

        <OrderFeedbackForm
          order={order}
          values={formValues}
          onChange={setFormValues}
          onSubmitReview={handleSubmitReview}
          onRaiseDispute={() => setDisputeModalOpen(true)}
          onLearnResolutionPolicy={handleLearnResolutionPolicy}
        />
      </div>

      <RaiseDisputeModal
        isOpen={disputeModalOpen}
        orderCode={order.code}
        providerName={order.providerName}
        escrowAmount={order.totalAmount}
        onClose={() => setDisputeModalOpen(false)}
        onSubmitDispute={handleConfirmDispute}
      />
    </>
  );
}

export function ProfessionalOrderReviewView({
  orderId = "ORD-2026-001",
}: OrderFeedbackViewProps) {
  const {
    order,
    values,
    setValues,
    guidelinesModalOpen,
    setGuidelinesModalOpen,
    handleBackToDetail,
    handleSubmitReview,
    handleMessageConsumer,
    handleContactSupport,
  } = useProfessionalOrderReviewService(orderId);

  return (
    <>
      <DashboardTopBarSlot>
        <ProfessionalOrderSubpageTopBar
          backLabel="Back to Order Details"
          onBack={handleBackToDetail}
        />
      </DashboardTopBarSlot>

      <ProOrderReviewForm
        order={order}
        values={values}
        onChange={setValues}
        onCancel={handleBackToDetail}
        onSubmit={handleSubmitReview}
        onMessageConsumer={handleMessageConsumer}
        onContactSupport={handleContactSupport}
        onOpenGuidelines={() => setGuidelinesModalOpen(true)}
      />

      <OrderPolicyInfoModal
        isOpen={guidelinesModalOpen}
        title="MyKostoma Review Guidelines"
        subtitle={`Order #${order.code}`}
        points={[
          "Keep feedback honest, specific, and focused on communication, requirement clarity, and professionalism.",
          "Avoid sharing phone numbers, private addresses, or external payment requests inside public reviews.",
          "Submitted client reviews appear in your Reviews -> Given tab and on client order history.",
        ]}
        onClose={() => setGuidelinesModalOpen(false)}
        onContactSupport={handleContactSupport}
      />
    </>
  );
}

export function OrderFeedbackView({
  orderId = "ORD-8821",
}: OrderFeedbackViewProps) {
  const userRole = useAppSelector(selectUserRole);
  const activePerspective = useAppSelector(selectActivePerspective);
  const storeProOrders = useAppSelector(selectAllProOrders);
  const effectiveRole = userRole || activePerspective || "consumer";

  const isProOrderId =
    storeProOrders.some(
      (o) =>
        o.id.toLowerCase() === orderId.toLowerCase() ||
        o.code.toLowerCase() === orderId.toLowerCase()
    ) ||
    DEFAULT_PROFESSIONAL_ORDERS.some(
      (o) =>
        o.id.toLowerCase() === orderId.toLowerCase() ||
        o.code.toLowerCase() === orderId.toLowerCase()
    );

  if (effectiveRole === "professional" || isProOrderId) {
    return <ProfessionalOrderReviewView orderId={orderId} />;
  }

  return <ConsumerOrderFeedbackView orderId={orderId} />;
}

export default OrderFeedbackView;
