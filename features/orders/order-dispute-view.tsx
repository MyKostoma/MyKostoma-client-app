"use client";

import { ProOrderDisputeForm } from "@/components/orders/professional/pro-order-dispute-form";
import { OrderPolicyInfoModal } from "@/components/modals/order-modals";
import { DashboardTopBarSlot } from "@/providers/dashboard-top-bar-context";
import { ProfessionalOrderSubpageTopBar } from "@/components/layouts/top-bars/orders/professional-orders-top-bar";
import { useProfessionalOrderDisputeService } from "./services/ordersApi";
import type { OrderDisputeViewProps } from "./types";

export type { OrderDisputeViewProps } from "./types";

export function OrderDisputeView({
  orderId = "ORD-2026-001",
}: OrderDisputeViewProps) {
  const {
    order,
    values,
    setValues,
    policyModalOpen,
    setPolicyModalOpen,
    handleBackToEscrow,
    handleAddEvidence,
    handleRemoveEvidence,
    handleSubmitDispute,
    handleMessageConsumer,
    handleContactSupport,
  } = useProfessionalOrderDisputeService(orderId);

  return (
    <>
      <DashboardTopBarSlot>
        <ProfessionalOrderSubpageTopBar
          backLabel="Back to Escrow Details"
          onBack={handleBackToEscrow}
        />
      </DashboardTopBarSlot>

      <ProOrderDisputeForm
        order={order}
        values={values}
        onChange={setValues}
        onAddEvidence={handleAddEvidence}
        onRemoveEvidence={handleRemoveEvidence}
        onCancel={handleBackToEscrow}
        onSubmit={handleSubmitDispute}
        onMessageConsumer={handleMessageConsumer}
        onContactSupport={handleContactSupport}
        onOpenPolicy={() => setPolicyModalOpen(true)}
      />

      <OrderPolicyInfoModal
        isOpen={policyModalOpen}
        title="MyKostoma Dispute & Arbitration Policy"
        subtitle={`Escrow Reference: ${order.escrowRef}`}
        points={[
          "Both parties have 48 hours to upload messages, project files, and milestone records.",
          "Escrow funds remain safely frozen until an impartial arbiter issues a binding decision.",
          "Standard arbitration turnaround is 5–7 business days.",
        ]}
        onClose={() => setPolicyModalOpen(false)}
        onContactSupport={handleContactSupport}
      />
    </>
  );
}

export default OrderDisputeView;
