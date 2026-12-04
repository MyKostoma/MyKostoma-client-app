import { Suspense } from "react";
import type { Metadata } from "next";
import { PAGE_METADATA_GENERATORS } from "@/config/metadata";
import {
  DEFAULT_PRO_SHOP_SERVICES,
  DEFAULT_SHOP_SERVICES,
} from "@/features/shop/data";
import { ShopServiceDetailView } from "@/features/shop/shop-service-detail-view";
import { ShopServiceDetailPageSkeleton } from "@/skeletons/(internal-routes)/shop/service/[id]/page-skeleton";

interface ShopServiceDetailPageProps {
  params: Promise<{ id: string }>;
}

export function generateStaticParams() {
  return [...DEFAULT_SHOP_SERVICES, ...DEFAULT_PRO_SHOP_SERVICES].map((s) => ({
    id: s.id,
  }));
}

export async function generateMetadata({
  params,
}: ShopServiceDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  const decodedId = decodeURIComponent(id);
  const proMatch = DEFAULT_PRO_SHOP_SERVICES.find(
    (s) => s.id.toLowerCase() === decodedId.toLowerCase()
  );
  if (proMatch) {
    return PAGE_METADATA_GENERATORS.shopServiceDetail(
      proMatch.title,
      proMatch.category
    );
  }
  const consumerMatch = DEFAULT_SHOP_SERVICES.find(
    (s) => s.id.toLowerCase() === decodedId.toLowerCase()
  );
  return PAGE_METADATA_GENERATORS.shopServiceDetail(
    consumerMatch?.title,
    consumerMatch?.categoryId
  );
}

export default async function ShopServiceDetailPage({
  params,
}: ShopServiceDetailPageProps) {
  const { id } = await params;

  return (
    <Suspense fallback={<ShopServiceDetailPageSkeleton />}>
      <ShopServiceDetailView serviceId={decodeURIComponent(id)} />
    </Suspense>
  );
}
