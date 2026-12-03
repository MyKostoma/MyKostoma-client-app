import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { baseApi } from "@/store/api/baseApi";
import type { RootState } from "@/store";
import type {
  ChatAttachment,
  ConversationItem,
  MessagesFetchStatus,
  NewConversationPayload,
} from "@/features/messages/types";
import { DEFAULT_CONVERSATIONS } from "@/features/messages/data";
import {
  formatMessageTimestamp,
  getParticipantInitial,
  pickAvatarVariant,
} from "@/features/messages/services/messagesHelpers";

export interface MessagesState {
  conversations: ConversationItem[];
  selectedConversationId: string | null;
  searchQuery: string;
  status: MessagesFetchStatus;
  error: string | null;
}

const initialState: MessagesState = {
  conversations: DEFAULT_CONVERSATIONS,
  selectedConversationId: null,
  searchQuery: "",
  status: "idle",
  error: null,
};

export const messagesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getConversations: builder.query<
      ConversationItem[],
      { search?: string } | void
    >({
      query: (params) => ({
        url: "/messages/conversations",
        method: "GET",
        params: params ?? undefined,
      }),
      providesTags: ["Message"],
    }),
    sendMessageEndpoint: builder.mutation<
      { id: string; success: boolean },
      { conversationId: string; text: string }
    >({
      query: ({ conversationId, text }) => ({
        url: `/messages/conversations/${conversationId}/messages`,
        method: "POST",
        body: { text },
      }),
      invalidatesTags: ["Message"],
    }),
    createConversationEndpoint: builder.mutation<
      ConversationItem,
      NewConversationPayload
    >({
      query: (body) => ({
        url: "/messages/conversations",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Message"],
    }),
    markConversationReadEndpoint: builder.mutation<
      { id: string; success: boolean },
      { id: string }
    >({
      query: ({ id }) => ({
        url: `/messages/conversations/${id}/read`,
        method: "PATCH",
      }),
      invalidatesTags: ["Message"],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetConversationsQuery,
  useSendMessageEndpointMutation,
  useCreateConversationEndpointMutation,
  useMarkConversationReadEndpointMutation,
} = messagesApi;

export const messagesSlice = createSlice({
  name: "messages",
  initialState,
  reducers: {
    selectConversationLocal: (
      state,
      action: PayloadAction<string | null>
    ) => {
      state.selectedConversationId = action.payload;
      if (action.payload) {
        const conv = state.conversations.find((c) => c.id === action.payload);
        if (conv) {
          conv.unreadCount = 0;
        }
      }
    },
    setMessagesSearchQuery: (state, action: PayloadAction<string>) => {
      state.searchQuery = action.payload;
    },
    sendMessageLocal: (
      state,
      action: PayloadAction<{
        conversationId: string;
        text: string;
        timestamp: string;
        attachments?: ChatAttachment[];
      }>
    ) => {
      const { conversationId, text, timestamp, attachments } = action.payload;
      const convIndex = state.conversations.findIndex(
        (c) => c.id === conversationId
      );
      if (convIndex >= 0) {
        const conv = state.conversations[convIndex];
        conv.messages.push({
          id: `msg-${Date.now()}`,
          conversationId,
          sender: "me",
          text,
          timestamp,
          dateGroup: "TODAY",
          status: "DELIVERED",
          attachments:
            attachments && attachments.length > 0 ? attachments : undefined,
        });
        const preview =
          text.trim() ||
          (attachments && attachments.length > 0
            ? `Sent ${attachments.length} attachment${attachments.length > 1 ? "s" : ""}`
            : "");
        conv.lastMessage = preview;
        conv.lastMessageTime = "Just now";
        conv.unreadCount = 0;

        if (convIndex > 0) {
          state.conversations.splice(convIndex, 1);
          state.conversations.unshift(conv);
        }
      }
    },
    createConversationLocal: (
      state,
      action: PayloadAction<ConversationItem>
    ) => {
      state.conversations.unshift(action.payload);
      state.selectedConversationId = action.payload.id;
    },
    openOrCreateConversationLocal: (
      state,
      action: PayloadAction<{
        participantId?: string;
        participantHandle?: string;
        participantName: string;
        participantRole?: string;
        participantLocation?: string;
        participantVerified?: boolean;
        avatarUrl?: string;
        contextTag?: string;
        initialMessage?: string;
      }>
    ) => {
      const {
        participantId,
        participantHandle,
        participantName,
        participantRole = "Professional",
        participantLocation,
        participantVerified,
        avatarUrl,
        contextTag,
        initialMessage,
      } = action.payload;

      const normalizedId = participantId?.trim().toLowerCase();
      const normalizedName = participantName.trim().toLowerCase();

      const existingIdx = state.conversations.findIndex((c) => {
        if (
          normalizedId &&
          c.participantId &&
          c.participantId.toLowerCase() === normalizedId
        ) {
          return true;
        }
        return c.participantName.trim().toLowerCase() === normalizedName;
      });

      const trimmedMsg = initialMessage?.trim() ?? "";

      if (existingIdx >= 0) {
        const existing = state.conversations[existingIdx];
        existing.unreadCount = 0;
        if (contextTag) existing.contextTag = contextTag;
        if (avatarUrl && !existing.avatarUrl) existing.avatarUrl = avatarUrl;
        if (trimmedMsg) {
          existing.messages.push({
            id: `msg-${Date.now()}`,
            conversationId: existing.id,
            sender: "me",
            text: trimmedMsg,
            timestamp: formatMessageTimestamp(),
            dateGroup: "TODAY",
            status: "DELIVERED",
          });
          existing.lastMessage = trimmedMsg;
          existing.lastMessageTime = "Just now";
        }
        if (existingIdx > 0) {
          state.conversations.splice(existingIdx, 1);
          state.conversations.unshift(existing);
        }
        state.selectedConversationId = existing.id;
        return;
      }

      const convId = `conv-${(participantId || participantName)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")}-${Date.now()}`;
      const cleanName = participantName.trim();
      const cleanRole = participantRole.trim() || "Professional";
      const timestamp = formatMessageTimestamp();

      const newConversation: ConversationItem = {
        id: convId,
        participantId,
        participantHandle:
          participantHandle ||
          `@${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 18)}`,
        participantName: cleanName,
        participantRole: cleanRole,
        participantLocation,
        participantVerified,
        contextTag,
        displayTitle: `${cleanName} - ${cleanRole}`,
        avatarUrl,
        avatarInitials: getParticipantInitial(cleanName),
        avatarVariant: pickAvatarVariant(cleanName),
        isOnline: true,
        unreadCount: 0,
        lastMessage: trimmedMsg || "Conversation started — write a message",
        lastMessageTime: "Now",
        messages: trimmedMsg
          ? [
              {
                id: `msg-${Date.now()}`,
                conversationId: convId,
                sender: "me",
                text: trimmedMsg,
                timestamp,
                dateGroup: "TODAY",
                status: "DELIVERED",
              },
            ]
          : [],
      };

      state.conversations.unshift(newConversation);
      state.selectedConversationId = newConversation.id;
    },
    markConversationReadLocal: (state, action: PayloadAction<string>) => {
      const conv = state.conversations.find((c) => c.id === action.payload);
      if (conv) {
        conv.unreadCount = 0;
      }
    },
    toggleMuteConversationLocal: (state, action: PayloadAction<string>) => {
      const conv = state.conversations.find((c) => c.id === action.payload);
      if (conv) {
        conv.isMuted = !conv.isMuted;
      }
    },
    clearConversationMessagesLocal: (state, action: PayloadAction<string>) => {
      const conv = state.conversations.find((c) => c.id === action.payload);
      if (conv) {
        conv.messages = [];
        conv.lastMessage = "Chat history cleared";
        conv.lastMessageTime = "Just now";
      }
    },
    toggleBlockConversationLocal: (state, action: PayloadAction<string>) => {
      const conv = state.conversations.find((c) => c.id === action.payload);
      if (conv) {
        conv.isBlocked = !conv.isBlocked;
      }
    },
    setMessagesStatus: (
      state,
      action: PayloadAction<{
        status: MessagesFetchStatus;
        error?: string | null;
      }>
    ) => {
      state.status = action.payload.status;
      state.error = action.payload.error ?? null;
    },
    restoreMockConversations: (state) => {
      state.conversations = DEFAULT_CONVERSATIONS;
      state.status = "idle";
      state.error = null;
    },
  },
});

export const {
  selectConversationLocal,
  setMessagesSearchQuery,
  sendMessageLocal,
  createConversationLocal,
  openOrCreateConversationLocal,
  markConversationReadLocal,
  toggleMuteConversationLocal,
  clearConversationMessagesLocal,
  toggleBlockConversationLocal,
  setMessagesStatus,
  restoreMockConversations,
} = messagesSlice.actions;

export const selectAllConversations = (state: RootState) =>
  state.messages.conversations;

export const selectSelectedConversationId = (state: RootState) =>
  state.messages.selectedConversationId;

export const selectMessagesSearchQuery = (state: RootState) =>
  state.messages.searchQuery;

export const selectMessagesStatus = (state: RootState) =>
  state.messages.status;

export const selectMessagesError = (state: RootState) =>
  state.messages.error;

export const selectTotalUnreadMessagesCount = (state: RootState) =>
  state.messages.conversations.reduce((sum, c) => sum + c.unreadCount, 0);

export default messagesSlice.reducer;
