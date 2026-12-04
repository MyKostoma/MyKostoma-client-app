"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, History, MessageSquare, MoreVertical, SquarePen } from "lucide-react";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { cn } from "@/lib/utils";
import type { ProfessionalQuotationItem } from "../types";
import { ProQuotationStatusPill } from "./pro-quotation-status-pill";

export interface ProQuotationsTableProps {
  quotations: ProfessionalQuotationItem[];
  currentPage: number;
  totalPages: number;
  totalCount: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
  onSelectQuote: (quote: ProfessionalQuotationItem) => void;
  onMessageClient?: (quote: ProfessionalQuotationItem) => void;
  className?: string;
}

export function ProQuotationsTable({
  quotations,
  currentPage,
  totalPages,
  totalCount,
  pageSize = 5,
  onPageChange,
  onSelectQuote,
  onMessageClient,
  className,
}: ProQuotationsTableProps) {
  const router = useRouter();
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const startItem =
    totalCount === 0 || quotations.length === 0
      ? 0
      : (currentPage - 1) * pageSize + 1;
  const endItem =
    totalCount === 0 || quotations.length === 0
      ? 0
      : Math.min(startItem + quotations.length - 1, totalCount);

  return (
    <div className={cn("space-y-4", className)}>
      {/* Desktop Table */}
      <div className="hidden md:block rounded-xl border border-border bg-card shadow-2xs overflow-visible">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-secondary/40">
                <th className="py-3.5 px-5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground w-[42%]">
                  QUOTE CONTEXT
                </th>
                <th className="py-3.5 px-4 text-[10px] font-bold uppercase tracking-wider text-muted-foreground text-center">
                  STATUS
                </th>
                <th className="py-3.5 px-4 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  DATE SUBMITTED
                </th>
                <th className="py-3.5 px-4 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  DURATION
                </th>
                <th className="py-3.5 px-4 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  PRICE
                </th>
                <th className="py-3.5 px-5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground text-right">
                  ACTIONS
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {quotations.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-12 px-5 text-center text-xs sm:text-sm text-muted-foreground"
                  >
                    No quotations match your current filter.
                  </td>
                </tr>
              ) : (
                quotations.map((quote) => {
                  const isMenuOpen = openMenuId === quote.id;
                  return (
                    <tr
                      key={quote.id}
                      onClick={() => onSelectQuote(quote)}
                      className="group hover:bg-secondary/35 transition-colors cursor-pointer"
                    >
                      <td className="py-4 px-5">
                        <p className="text-xs sm:text-sm font-bold text-foreground group-hover:text-primary transition-colors">
                          {quote.title}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                          {quote.description}
                        </p>
                      </td>
                      <td className="py-4 px-4 text-center">
                        <ProQuotationStatusPill
                          status={quote.status}
                          variant="table"
                        />
                      </td>
                      <td className="py-4 px-4 text-xs font-medium text-muted-foreground whitespace-nowrap">
                        {quote.dateSubmitted}
                      </td>
                      <td className="py-4 px-4 text-xs font-medium text-muted-foreground">
                        {quote.duration}
                      </td>
                      <td className="py-4 px-4 text-xs sm:text-sm font-bold text-foreground whitespace-nowrap">
                        {quote.price}
                      </td>
                      <td className="py-4 px-5 text-right relative">
                        <button
                          type="button"
                          aria-label={`Actions for quotation ${quote.code}`}
                          aria-expanded={isMenuOpen}
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenMenuId(isMenuOpen ? null : quote.id);
                          }}
                          className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
                        >
                          <MoreVertical className="size-4" />
                        </button>

                        {isMenuOpen && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="absolute right-5 top-12 z-30 w-44 rounded-xl border border-border bg-card shadow-lg py-1.5 text-left"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                onSelectQuote(quote);
                              }}
                              className="w-full px-3.5 py-2 text-xs font-medium text-foreground hover:bg-secondary/70 flex items-center gap-2 cursor-pointer"
                            >
                              <Eye className="size-3.5 text-muted-foreground" />
                              <span>View Details</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                router.push(
                                  `/quotations/${encodeURIComponent(quote.id)}/history`
                                );
                              }}
                              className="w-full px-3.5 py-2 text-xs font-medium text-foreground hover:bg-secondary/70 flex items-center gap-2 cursor-pointer"
                            >
                              <History className="size-3.5 text-muted-foreground" />
                              <span>View History</span>
                            </button>
                            {quote.status === "pending" && (
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  router.push(
                                    `/quotations/${encodeURIComponent(quote.id)}/revision`
                                  );
                                }}
                                className="w-full px-3.5 py-2 text-xs font-medium text-foreground hover:bg-secondary/70 flex items-center gap-2 cursor-pointer"
                              >
                                <SquarePen className="size-3.5 text-muted-foreground" />
                                <span>Update Quote</span>
                              </button>
                            )}
                            {onMessageClient && (
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  onMessageClient(quote);
                                }}
                                className="w-full px-3.5 py-2 text-xs font-medium text-foreground hover:bg-secondary/70 flex items-center gap-2 cursor-pointer"
                              >
                                <MessageSquare className="size-3.5 text-muted-foreground" />
                                <span>Message Client</span>
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="grid grid-cols-1 gap-3 md:hidden">
        {quotations.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-8 text-center text-xs text-muted-foreground">
            No quotations match your current filter.
          </div>
        ) : (
          quotations.map((quote) => (
            <div
              key={quote.id}
              onClick={() => onSelectQuote(quote)}
              className="rounded-xl border border-border bg-card p-4 space-y-3 shadow-2xs cursor-pointer"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-0.5">
                  <p className="text-sm font-bold text-foreground truncate">
                    {quote.title}
                  </p>
                  <p className="text-xs text-muted-foreground line-clamp-2">
                    {quote.description}
                  </p>
                </div>
                <ProQuotationStatusPill
                  status={quote.status}
                  variant="table"
                  className="shrink-0"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/60 text-xs">
                <div className="text-muted-foreground">
                  <span>{quote.dateSubmitted}</span>
                  <span className="mx-1.5">•</span>
                  <span>{quote.duration}</span>
                </div>
                <span className="text-sm font-extrabold text-foreground">
                  {quote.price}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-1">
        <p className="text-xs text-muted-foreground">
          Showing {startItem} to {endItem} of {totalCount} quotations
        </p>

        {totalPages > 1 && (
          <Pagination className="w-auto mx-0 justify-end">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  disabled={currentPage <= 1}
                  onClick={() => onPageChange(Math.max(1, currentPage - 1))}
                />
              </PaginationItem>
              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
                (page) => (
                  <PaginationItem key={page}>
                    <PaginationLink
                      isActive={currentPage === page}
                      onClick={() => onPageChange(page)}
                    >
                      {page}
                    </PaginationLink>
                  </PaginationItem>
                )
              )}
              <PaginationItem>
                <PaginationNext
                  disabled={currentPage >= totalPages}
                  onClick={() =>
                    onPageChange(Math.min(totalPages, currentPage + 1))
                  }
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        )}
      </div>
    </div>
  );
}
