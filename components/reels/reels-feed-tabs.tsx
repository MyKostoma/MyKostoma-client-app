"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import type { ReelsFeedTabId, ReelsFeedTabsProps } from "./types";

const FEED_TABS: { id: ReelsFeedTabId; label: string }[] = [
  { id: "discover", label: "Discover" },
  { id: "following", label: "Following" },
];

export function ReelsFeedTabs({
  activeTab,
  onTabChange,
  className,
}: ReelsFeedTabsProps) {
  const navRef = useRef<HTMLElement>(null);
  const tabRefs = useRef<Partial<Record<ReelsFeedTabId, HTMLButtonElement | null>>>(
    {}
  );

  useEffect(() => {
    const navEl = navRef.current;
    const activeEl = tabRefs.current[activeTab];
    if (navEl && activeEl && navEl.scrollWidth > navEl.clientWidth) {
      activeEl.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
    }
  }, [activeTab]);

  return (
    <div
      className={cn(
        "absolute top-1.5 inset-x-0 z-30 flex justify-center pointer-events-none",
        className
      )}
    >
      <nav
        ref={navRef}
        aria-label="Reels feed tabs"
        className="pointer-events-auto inline-flex items-center gap-6 sm:gap-8 overflow-x-auto no-scrollbar bg-transparent px-3 py-1"
      >
        {FEED_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              ref={(node) => {
                tabRefs.current[tab.id] = node;
              }}
              type="button"
              onClick={() => {
                const navEl = navRef.current;
                const el = tabRefs.current[tab.id];
                if (navEl && el && navEl.scrollWidth > navEl.clientWidth) {
                  el.scrollIntoView({
                    behavior: "smooth",
                    inline: "center",
                    block: "nearest",
                  });
                }
                onTabChange(tab.id);
              }}
              className={cn(
                "relative shrink-0 px-1.5 py-1.5 bg-transparent text-xs sm:text-sm font-bold whitespace-nowrap transition-colors cursor-pointer outline-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.28)]",
                isActive
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <span>{tab.label}</span>

              {isActive && (
                <span
                  aria-hidden="true"
                  className="block absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full"
                />
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
