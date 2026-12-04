import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { baseApi } from "@/store/api/baseApi";
import type { RootState } from "@/store";
import type {
  QuotationFiltersState,
  QuotationItem,
  QuotationRevisionFormValues,
  QuotationTabFilter,
  ProfessionalQuotationItem,
  ProfessionalQuotationStatus,
  ProfessionalQuotationTabFilter,
  ProfessionalUpdateQuoteFormValues,
} from "@/components/quotations/types";
import {
  DEFAULT_QUOTATIONS,
  DEFAULT_PROFESSIONAL_QUOTATIONS,
} from "@/features/quotations/data";
import { DEFAULT_QUOTATION_FILTERS } from "@/features/quotations/services/quotationsHelpers";

export interface QuotationsState {
  items: QuotationItem[];
  activeTab: QuotationTabFilter;
  searchQuery: string;
  filters: QuotationFiltersState;
  comparedIds: string[];
  proItems: ProfessionalQuotationItem[];
  proArchivedIds: string[];
  proActiveTab: ProfessionalQuotationTabFilter;
  proSearchQuery: string;
  proFilters: QuotationFiltersState;
  proCurrentPage: number;
}

const initialState: QuotationsState = {
  items: DEFAULT_QUOTATIONS,
  activeTab: "all",
  searchQuery: "",
  filters: DEFAULT_QUOTATION_FILTERS,
  comparedIds: ["QT-8821-B", "QT-8821-D"],
  proItems: DEFAULT_PROFESSIONAL_QUOTATIONS,
  proArchivedIds: [],
  proActiveTab: "all",
  proSearchQuery: "",
  proFilters: DEFAULT_QUOTATION_FILTERS,
  proCurrentPage: 1,
};

export const quotationsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getQuotations: builder.query<
      QuotationItem[],
      { tab?: QuotationTabFilter; search?: string } | void
    >({
      query: (params) => ({
        url: "/quotations",
        method: "GET",
        params: params ?? undefined,
      }),
      providesTags: ["Quotations"],
    }),
    getQuotationById: builder.query<QuotationItem, string>({
      query: (id) => ({
        url: `/quotations/${id}`,
        method: "GET",
      }),
      providesTags: (_result, _error, id) => [{ type: "Quotations", id }],
    }),
    acceptQuotation: builder.mutation<
      { id: string; status: "accepted"; orderCode: string },
      { id: string }
    >({
      query: ({ id }) => ({
        url: `/quotations/${id}/accept`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, { id }) => [
        "Quotations",
        { type: "Quotations", id },
      ],
    }),
    rejectQuotation: builder.mutation<
      { id: string; status: "rejected" },
      { id: string; reason?: string }
    >({
      query: ({ id, reason }) => ({
        url: `/quotations/${id}/reject`,
        method: "POST",
        body: { reason },
      }),
      invalidatesTags: (_result, _error, { id }) => [
        "Quotations",
        { type: "Quotations", id },
      ],
    }),
    restoreQuotation: builder.mutation<
      { id: string; status: "pending" },
      { id: string }
    >({
      query: ({ id }) => ({
        url: `/quotations/${id}/restore`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, { id }) => [
        "Quotations",
        { type: "Quotations", id },
      ],
    }),
    requestQuotationRevision: builder.mutation<
      { success: boolean },
      { id: string; values: QuotationRevisionFormValues }
    >({
      query: ({ id, values }) => ({
        url: `/quotations/${id}/revisions`,
        method: "POST",
        body: values,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        "Quotations",
        { type: "Quotations", id },
      ],
    }),
    getProfessionalQuotations: builder.query<
      ProfessionalQuotationItem[],
      { tab?: ProfessionalQuotationTabFilter; search?: string } | void
    >({
      query: (params) => ({
        url: "/professional/quotations",
        method: "GET",
        params: params ?? undefined,
      }),
      providesTags: ["Quotations"],
    }),
    getProfessionalQuotationById: builder.query<
      ProfessionalQuotationItem,
      string
    >({
      query: (id) => ({
        url: `/professional/quotations/${id}`,
        method: "GET",
      }),
      providesTags: (_result, _error, id) => [{ type: "Quotations", id }],
    }),
    updateProfessionalQuotation: builder.mutation<
      { success: boolean },
      { id: string; values: ProfessionalUpdateQuoteFormValues }
    >({
      query: ({ id, values }) => ({
        url: `/professional/quotations/${id}/update`,
        method: "PUT",
        body: values,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        "Quotations",
        { type: "Quotations", id },
      ],
    }),
    cancelProfessionalQuotation: builder.mutation<
      { success: boolean },
      { id: string }
    >({
      query: ({ id }) => ({
        url: `/professional/quotations/${id}/cancel`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, { id }) => [
        "Quotations",
        { type: "Quotations", id },
      ],
    }),
    archiveProfessionalQuotation: builder.mutation<
      { success: boolean },
      { id: string }
    >({
      query: ({ id }) => ({
        url: `/professional/quotations/${id}/archive`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, { id }) => [
        "Quotations",
        { type: "Quotations", id },
      ],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetQuotationsQuery,
  useGetQuotationByIdQuery,
  useAcceptQuotationMutation,
  useRejectQuotationMutation,
  useRestoreQuotationMutation,
  useRequestQuotationRevisionMutation,
  useGetProfessionalQuotationsQuery,
  useGetProfessionalQuotationByIdQuery,
  useUpdateProfessionalQuotationMutation,
  useCancelProfessionalQuotationMutation,
  useArchiveProfessionalQuotationMutation,
} = quotationsApi;

const quotationsSlice = createSlice({
  name: "quotations",
  initialState,
  reducers: {
    setQuotationsActiveTab: (
      state,
      action: PayloadAction<QuotationTabFilter>
    ) => {
      state.activeTab = action.payload;
    },
    setQuotationsSearchQuery: (state, action: PayloadAction<string>) => {
      state.searchQuery = action.payload;
    },
    setQuotationFilters: (
      state,
      action: PayloadAction<QuotationFiltersState>
    ) => {
      state.filters = action.payload;
    },
    resetQuotationFilters: (state) => {
      state.filters = DEFAULT_QUOTATION_FILTERS;
    },
    toggleComparedQuotationId: (state, action: PayloadAction<string>) => {
      const id = action.payload;
      const index = state.comparedIds.indexOf(id);
      if (index >= 0) {
        state.comparedIds.splice(index, 1);
      } else if (state.comparedIds.length < 3) {
        state.comparedIds.push(id);
      }
    },
    clearComparedQuotations: (state) => {
      state.comparedIds = [];
    },
    acceptQuotationItem: (
      state,
      action: PayloadAction<{ id: string; orderCode?: string }>
    ) => {
      const item = state.items.find(
        (q) => q.id === action.payload.id || q.code === action.payload.id
      );
      if (item) {
        item.status = "accepted";
        item.orderCode = action.payload.orderCode ?? "ORD-NG88293";
      }
    },
    rejectQuotationItem: (
      state,
      action: PayloadAction<string | { id: string; reason?: string }>
    ) => {
      const targetId =
        typeof action.payload === "string" ? action.payload : action.payload.id;
      const reason =
        typeof action.payload === "string" ? undefined : action.payload.reason;
      const item = state.items.find(
        (q) => q.id === targetId || q.code === targetId
      );
      if (item) {
        item.status = "rejected";
        item.rejectedAt = "Just now";
        if (reason) item.rejectionReason = reason;
      }
    },
    requestQuotationRevisionLocal: (
      state,
      action: PayloadAction<{ id: string; changesDescription: string }>
    ) => {
      const item = state.items.find(
        (q) => q.id === action.payload.id || q.code === action.payload.id
      );
      if (item) {
        item.revisionRequestedNote = action.payload.changesDescription;
        item.updatedAgo = "Revision requested just now";
        const currentRevs = item.revisions ?? [];
        const nextNum = currentRevs.length + 1;
        const newRevId = `rev-${Date.now()}`;
        item.revisions = [
          {
            id: newRevId,
            versionLabel: `Revision Request (v${nextNum}.0 Pending)`,
            versionBadge: `v${nextNum}.0`,
            dateLabel: "Requested Just now",
            amount: item.totalAmount,
            note: action.payload.changesDescription,
            isLatest: false,
            breakdown: item.breakdown,
          },
          ...currentRevs,
        ];
      }
    },
    restoreQuotationItem: (state, action: PayloadAction<string>) => {
      const item = state.items.find(
        (q) => q.id === action.payload || q.code === action.payload
      );
      if (item) {
        item.status = "pending";
        item.rejectedAt = undefined;
      }
    },
    setProQuotationsActiveTab: (
      state,
      action: PayloadAction<ProfessionalQuotationTabFilter>
    ) => {
      state.proActiveTab = action.payload;
      state.proCurrentPage = 1;
    },
    setProQuotationsSearchQuery: (state, action: PayloadAction<string>) => {
      state.proSearchQuery = action.payload;
      state.proCurrentPage = 1;
    },
    setProQuotationsPage: (state, action: PayloadAction<number>) => {
      state.proCurrentPage = action.payload;
    },
    setProQuotationFilters: (
      state,
      action: PayloadAction<QuotationFiltersState>
    ) => {
      state.proFilters = action.payload;
      state.proCurrentPage = 1;
    },
    resetProQuotationFilters: (state) => {
      state.proFilters = DEFAULT_QUOTATION_FILTERS;
      state.proCurrentPage = 1;
    },
    addProQuotationLocal: (
      state,
      action: PayloadAction<ProfessionalQuotationItem>
    ) => {
      const incoming = action.payload;
      const existingIdx = state.proItems.findIndex(
        (q) =>
          (incoming.requestId &&
            q.requestId?.toLowerCase() === incoming.requestId.toLowerCase()) ||
          q.id.toLowerCase() === incoming.id.toLowerCase() ||
          q.code.toLowerCase() === incoming.code.toLowerCase()
      );
      if (existingIdx >= 0) {
        state.proItems[existingIdx] = incoming;
      } else {
        state.proItems.unshift(incoming);
      }
      state.proArchivedIds = state.proArchivedIds.filter(
        (id) =>
          id.toLowerCase() !== incoming.id.toLowerCase() &&
          id.toLowerCase() !== incoming.code.toLowerCase()
      );
    },
    withdrawProQuotationByRequestIdLocal: (
      state,
      action: PayloadAction<string>
    ) => {
      const normalized = action.payload.toLowerCase();
      state.proItems = state.proItems.filter(
        (q) =>
          q.requestId?.toLowerCase() !== normalized &&
          q.id.toLowerCase() !== `qt-${normalized}`
      );
    },
    setProQuotationStatusLocal: (
      state,
      action: PayloadAction<{
        id: string;
        status: ProfessionalQuotationStatus;
        cancelledByPro?: boolean;
      }>
    ) => {
      const item = state.proItems.find(
        (q) =>
          q.id.toLowerCase() === action.payload.id.toLowerCase() ||
          q.code.toLowerCase() === action.payload.id.toLowerCase()
      );
      if (item) {
        item.status = action.payload.status;
        item.cancelledByPro = action.payload.cancelledByPro;
        if (action.payload.cancelledByPro) {
          item.rejectedDateLabel = new Date().toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          });
          item.rejectionReason = "Withdrawn / Cancelled by you";
          item.consumerRejectionNote =
            "You cancelled this quotation before the client accepted it.";
        }
      }
    },
    updateProQuotationLocal: (
      state,
      action: PayloadAction<{
        id: string;
        values: ProfessionalUpdateQuoteFormValues;
      }>
    ) => {
      const item = state.proItems.find(
        (q) =>
          q.id.toLowerCase() === action.payload.id.toLowerCase() ||
          q.code.toLowerCase() === action.payload.id.toLowerCase()
      );
      if (!item) return;

      const parseNum = (v: string) =>
        Number(String(v).replace(/[^0-9.]/g, "")) || 0;
      const sFee = parseNum(action.payload.values.serviceFee);
      const mCost = parseNum(action.payload.values.materialsCost);
      const lCost = parseNum(action.payload.values.logisticsCost);
      const total = sFee + mCost + lCost;

      const parsedDate = action.payload.values.validityPeriod
        ? new Date(action.payload.values.validityPeriod)
        : null;
      const validUntilFormatted =
        parsedDate && !Number.isNaN(parsedDate.getTime())
          ? parsedDate.toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })
          : item.validUntilLabel;

      item.previousMaterialsCost = item.materialsCost;
      item.serviceFee = sFee;
      item.materialsCost = mCost;
      item.logisticsCost = lCost;
      item.duration = action.payload.values.estimatedDuration;
      item.serviceFeeLabel = `Service Fee (Est. ${action.payload.values.estimatedDuration})`;
      item.validityDateInput = action.payload.values.validityPeriod;
      item.validUntilLabel = validUntilFormatted;
      item.professionalNote = action.payload.values.updatedNote;
      item.price = `₦${total.toLocaleString("en-NG")}`;
      item.totalAmountFormatted = `₦${total.toLocaleString("en-NG", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;

      const nextVerIndex = item.versions.length + 1;
      item.versions = item.versions.map((v) => ({
        ...v,
        isCurrent: false,
        versionTitle: v.versionTitle.replace("(Current)", "(Archived)"),
        badgeLabel: v.badgeLabel === "ACTIVE" ? "REVISED" : v.badgeLabel,
      }));
      item.versions.unshift({
        id: `ver-${Date.now()}`,
        versionNumber: `v${nextVerIndex}`,
        versionTitle: `v${nextVerIndex} (Current)`,
        badgeLabel: "ACTIVE",
        timestampLabel: "Updated just now",
        changeSummaryTitle: `Updated pricing breakdown and terms.`,
        totalLabel: `New Total: ${item.totalAmountFormatted}`,
        professionalNote: action.payload.values.updatedNote,
        isCurrent: true,
      });
    },
    archiveProQuotationLocal: (state, action: PayloadAction<string>) => {
      const target = action.payload.toLowerCase();
      state.proItems = state.proItems.filter(
        (q) =>
          q.id.toLowerCase() !== target && q.code.toLowerCase() !== target
      );
      if (!state.proArchivedIds.some((id) => id.toLowerCase() === target)) {
        state.proArchivedIds.push(action.payload);
      }
    },
  },
});

export const {
  setQuotationsActiveTab,
  setQuotationsSearchQuery,
  setQuotationFilters,
  resetQuotationFilters,
  toggleComparedQuotationId,
  clearComparedQuotations,
  acceptQuotationItem,
  rejectQuotationItem,
  requestQuotationRevisionLocal,
  restoreQuotationItem,
  setProQuotationsActiveTab,
  setProQuotationsSearchQuery,
  setProQuotationsPage,
  setProQuotationFilters,
  resetProQuotationFilters,
  addProQuotationLocal,
  withdrawProQuotationByRequestIdLocal,
  setProQuotationStatusLocal,
  updateProQuotationLocal,
  archiveProQuotationLocal,
} = quotationsSlice.actions;

export const selectAllQuotations = (state: RootState) => state.quotations.items;
export const selectQuotationsActiveTab = (state: RootState) =>
  state.quotations.activeTab;
export const selectQuotationsSearchQuery = (state: RootState) =>
  state.quotations.searchQuery;
export const selectQuotationFilters = (state: RootState) =>
  state.quotations.filters;
export const selectComparedQuotationIds = (state: RootState) =>
  state.quotations.comparedIds;
export const selectAllProQuotations = (state: RootState) =>
  state.quotations.proItems;
export const selectProArchivedQuotationIds = (state: RootState) =>
  state.quotations.proArchivedIds;
export const selectProQuotationsActiveTab = (state: RootState) =>
  state.quotations.proActiveTab;
export const selectProQuotationsSearchQuery = (state: RootState) =>
  state.quotations.proSearchQuery;
export const selectProQuotationFilters = (state: RootState) =>
  state.quotations.proFilters;
export const selectProQuotationsPage = (state: RootState) =>
  state.quotations.proCurrentPage;

export default quotationsSlice.reducer;
