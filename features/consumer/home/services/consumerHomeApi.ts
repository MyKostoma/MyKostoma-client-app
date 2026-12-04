"use client";

import { useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  selectFeaturedProfessionals,
  selectFollowedProIds,
  selectSpotlightProviders,
  toggleFollowedProfessional,
  useGetDiscoverHomeDataQuery,
} from "@/store/slices/discoverSlice";
import type {
  ConsumerCategoryItem,
  FeaturedProItem,
  SpotlightProviderItem,
} from "@/components/consumer-home/types";
import { DEFAULT_CONSUMER_CATEGORIES } from "../data";
import {
  buildBookProfessionalHref,
  buildCategorySearchHref,
  mapFeaturedProfessionalsWithHandlers,
  mapHomeCategoriesWithHandlers,
} from "./consumerHomeHelpers";

export function useConsumerHomeService(options?: {
  categories?: ConsumerCategoryItem[];
  featuredProfessionals?: FeaturedProItem[];
  spotlightProviders?: SpotlightProviderItem[];
}) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const storeFeatured = useAppSelector(selectFeaturedProfessionals);
  const storeSpotlight = useAppSelector(selectSpotlightProviders);
  const followedProIds = useAppSelector(selectFollowedProIds);

  const { data: apiData, isLoading } = useGetDiscoverHomeDataQuery(undefined, {
    skip: true,
  });

  const categories =
    options?.categories ?? apiData?.categories ?? DEFAULT_CONSUMER_CATEGORIES;
  const featuredProfessionals =
    options?.featuredProfessionals ??
    apiData?.featuredProfessionals ??
    storeFeatured;
  const spotlightProviders =
    options?.spotlightProviders ??
    apiData?.spotlightProviders ??
    storeSpotlight;

  const handleBrowsePros = useCallback(() => {
    router.push("/search");
  }, [router]);

  const handlePostRequest = useCallback(() => {
    router.push("/requests/new");
  }, [router]);

  const handleHowItWorks = useCallback(() => {
    const section = document.getElementById("how-it-works");
    if (section) {
      section.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    router.push("/#how-it-works");
  }, [router]);

  const handleCategorySelect = useCallback(
    (categoryId: string) => {
      router.push(buildCategorySearchHref(categoryId));
    },
    [router]
  );

  const handleBookPro = useCallback(
    (proId: string) => {
      router.push(buildBookProfessionalHref(proId));
    },
    [router]
  );

  const handleQuickSavePro = useCallback(
    (proId: string) => {
      const wasFollowed = followedProIds.includes(proId);
      const pro = featuredProfessionals.find((p) => p.id === proId);
      dispatch(toggleFollowedProfessional(proId));
      toast.success(
        wasFollowed
          ? `Removed ${pro?.name ?? "professional"} from saved pros.`
          : `Saved ${pro?.name ?? "professional"} to your favorites.`
      );
    },
    [dispatch, featuredProfessionals, followedProIds]
  );

  const mappedCategories = useMemo(
    () => mapHomeCategoriesWithHandlers(categories, handleCategorySelect, 6),
    [categories, handleCategorySelect]
  );

  const mappedProfessionals = useMemo(
    () =>
      mapFeaturedProfessionalsWithHandlers(
        featuredProfessionals,
        handleBookPro,
        handleQuickSavePro,
        12
      ),
    [featuredProfessionals, handleBookPro, handleQuickSavePro]
  );

  const mappedSpotlightProviders = useMemo(
    () =>
      spotlightProviders.map((provider) => ({
        ...provider,
        onClick:
          provider.onClick ??
          (() => {
            router.push(`/search?q=${encodeURIComponent(provider.name)}`);
          }),
      })),
    [router, spotlightProviders]
  );

  return {
    categories,
    mappedCategories,
    mappedProfessionals,
    spotlightProviders: mappedSpotlightProviders,
    isLoading,
    handleBrowsePros,
    handlePostRequest,
    handleHowItWorks,
    handleCategorySelect,
    handleBookPro,
  };
}

