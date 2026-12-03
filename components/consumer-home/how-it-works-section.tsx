"use client";

import {
  ClipboardList,
  Scale,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { HowItWorksSectionProps } from "./types";

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Post a Request or Browse Pros",
    description:
      "Describe what you need with photos, budget, and timeline — or browse vetted specialists near you.",
    icon: ClipboardList,
  },
  {
    step: "02",
    title: "Compare Verified Quotes",
    description:
      "Review itemized estimates, timelines, and verified ratings side-by-side before making a decision.",
    icon: Scale,
  },
  {
    step: "03",
    title: "Fund Safely via Escrow",
    description:
      "Your payment is held securely in MyKostoma Escrow and only released when agreed milestones are met.",
    icon: ShieldCheck,
  },
  {
    step: "04",
    title: "Approve & Rate",
    description:
      "Inspect completed work, release final milestone funds with one click, and leave verified feedback.",
    icon: CheckCircle2,
  },
];

export function HowItWorksSection({
  onPostRequest,
  onBrowsePros,
  className,
  ...props
}: HowItWorksSectionProps) {
  return (
    <section
      id="how-it-works"
      className={cn(
        "scroll-mt-24 rounded-3xl border border-border bg-card p-6 sm:p-10 shadow-2xs space-y-8",
        className
      )}
      {...props}
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-primary/10 text-primary text-[11px] font-bold uppercase tracking-wider">
            How MyKostoma Works
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            From request to completion, protected at every step
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            Hire trusted artisans and service companies across Nigeria with transparent quotes and built-in escrow protection.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {onBrowsePros && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onBrowsePros}
              leadingIcon={<Search className="size-3.5" />}
              className="h-9 px-4 rounded-xl text-xs font-semibold"
            >
              Browse Pros
            </Button>
          )}
          {onPostRequest && (
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={onPostRequest}
              trailingIcon={<ArrowRight className="size-3.5" />}
              className="h-9 px-4 rounded-xl text-xs font-bold shadow-xs"
            >
              Post a Request
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {HOW_IT_WORKS_STEPS.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.step}
              className="rounded-2xl border border-border bg-secondary/35 p-5 space-y-3.5 transition-colors hover:border-primary/40"
            >
              <div className="flex items-center justify-between">
                <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                  <Icon className="size-5" />
                </div>
                <span className="text-xs font-extrabold tracking-widest text-muted-foreground/70">
                  STEP {item.step}
                </span>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-sm font-bold text-foreground">
                  {item.title}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {item.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
