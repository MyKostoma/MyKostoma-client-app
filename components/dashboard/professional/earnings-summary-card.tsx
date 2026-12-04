"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, ArrowUpRight, Wallet } from "lucide-react";
import { AreaLineChart } from "@/components/ui/chart";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  formatEarningsAxisTick,
  formatNaira,
  mapWeeklyEarningsToChartData,
} from "@/features/professional-dashboard/services/professionalDashboardHelpers";
import type { EarningsPeriod } from "@/features/professional-dashboard/types";
import type { EarningsSummaryCardProps } from "./types";

const PERIOD_OPTIONS: { label: string; value: EarningsPeriod }[] = [
  { label: "7D", value: "week" },
  { label: "30D", value: "month" },
  { label: "90D", value: "quarter" },
];

export function EarningsSummaryCard({
  currentBalance,
  weeklyEarnings,
  transactions,
  onWithdrawFunds,
  period = "week",
  onPeriodChange,
}: EarningsSummaryCardProps) {
  const chartData = useMemo(
    () => mapWeeklyEarningsToChartData(weeklyEarnings),
    [weeklyEarnings]
  );

  const seriesLabel =
    period === "month"
      ? "Monthly Earnings"
      : period === "quarter"
      ? "Quarterly Earnings"
      : "Weekly Earnings";

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="w-1 h-5 rounded-full bg-primary shrink-0" />
          <h3 className="text-base sm:text-lg font-bold tracking-tight text-foreground">
            Earnings Summary
          </h3>
        </div>

        <Link
          href="/wallet"
          className="text-xs font-bold uppercase tracking-wider text-primary hover:text-primary-hover transition-colors"
        >
          View All
        </Link>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 space-y-5 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border/60">
          <div className="space-y-1 min-w-0">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Wallet className="size-3.5 text-primary" />
              Available Balance
            </span>
            <p className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground truncate">
              {formatNaira(currentBalance)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onPeriodChange && (
              <div
                role="group"
                aria-label="Earnings period"
                className="inline-flex items-center rounded-xl bg-secondary/60 p-1 border border-border/60"
              >
                {PERIOD_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onPeriodChange(opt.value)}
                    className={cn(
                      "px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer",
                      period === opt.value
                        ? "bg-card text-foreground shadow-2xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            <Button
              type="button"
              size="sm"
              onClick={onWithdrawFunds}
              className="gap-1.5 rounded-xl font-semibold"
            >
              <span>Withdraw Funds</span>
              <ArrowUpRight className="size-3.5" />
            </Button>
          </div>
        </div>

        <AreaLineChart
          data={chartData}
          seriesLabel={seriesLabel}
          formatValue={formatNaira}
          formatYAxis={formatEarningsAxisTick}
          yTickCount={4}
        />

        <div className="divide-y divide-border/60 border-t border-border/60 pt-2">
          {transactions.length === 0 ? (
            <p className="py-4 text-xs text-muted-foreground text-center">
              No recent transactions yet.
            </p>
          ) : (
            transactions.map((tx) => {
              const isCredit = tx.type === "credit";
              return (
                <Link
                  key={tx.id}
                  href={tx.href ?? `/wallet/transactions/${encodeURIComponent(tx.id)}`}
                  className="py-3.5 first:pt-2 last:pb-0 flex items-center justify-between gap-3 group hover:bg-secondary/30 -mx-2 px-2 rounded-xl transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={cn(
                        "size-9 rounded-full flex items-center justify-center shrink-0",
                        isCredit
                          ? "bg-success-bg text-success"
                          : "bg-error-bg text-error"
                      )}
                    >
                      {isCredit ? (
                        <ArrowDown className="size-4" />
                      ) : (
                        <ArrowUp className="size-4" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-foreground truncate group-hover:text-primary transition-colors">
                        {tx.title}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {tx.date}
                      </p>
                    </div>
                  </div>

                  <span
                    className={cn(
                      "text-xs sm:text-sm font-bold shrink-0",
                      isCredit ? "text-success" : "text-foreground"
                    )}
                  >
                    {isCredit ? "+" : "-"}
                    {formatNaira(tx.amount)}
                  </span>
                </Link>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
