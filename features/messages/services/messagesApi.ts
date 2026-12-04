"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  selectAllConversations,
  selectSelectedConversationId,
  selectMessagesSearchQuery,
  selectMessagesStatus,
  selectMessagesError,
  selectConversationLocal,
  setMessagesSearchQuery,
  sendMessageLocal,
  openOrCreateConversationLocal,
  markConversationReadLocal,
  toggleMuteConversationLocal,
  clearConversationMessagesLocal,
  toggleBlockConversationLocal,
  setMessagesStatus,
  restoreMockConversations,
  useGetConversationsQuery,
  useSendMessageEndpointMutation,
  useCreateConversationEndpointMutation,
  useMarkConversationReadEndpointMutation,
} from "@/store/slices/messagesSlice";
import {
  filterConversations,
  groupMessagesByDate,
  formatMessageTimestamp,
} from "./messagesHelpers";
import { DEFAULT_CONVERSATIONS } from "../data";
import type {
  ChatAttachment,
  ConversationItem,
  NewConversationPayload,
} from "../types";

export function useMessagesService(
  initialConversations?: ConversationItem[],
  initialSelectedConversationId?: string | null
) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const searchParams = useSearchParams();

  const storeConversations = useAppSelector(selectAllConversations);
  const selectedConversationId = useAppSelector(selectSelectedConversationId);
  const searchQuery = useAppSelector(selectMessagesSearchQuery);
  const status = useAppSelector(selectMessagesStatus);
  const error = useAppSelector(selectMessagesError);

  const [isNewConversationModalOpen, setIsNewConversationModalOpen] =
    useState(false);
  const [draftMessage, setDraftMessage] = useState("");
  const [composerFocusTrigger, setComposerFocusTrigger] = useState(0);
  const [callState, setCallState] = useState<{
    isOpen: boolean;
    mode: "audio" | "video";
  }>({ isOpen: false, mode: "audio" });

  useEffect(() => {
    if (initialSelectedConversationId !== undefined) {
      dispatch(selectConversationLocal(initialSelectedConversationId));
    }
  }, [initialSelectedConversationId, dispatch]);

  // Support deep-linking via URL query params: /messages?contact=...&name=...&role=...
  useEffect(() => {
    const contactName = searchParams.get("name");
    const contactId = searchParams.get("contact") || undefined;
    const contactRole = searchParams.get("role") || "Professional";
    const contactAvatar = searchParams.get("avatar") || undefined;
    const contactContext = searchParams.get("context") || undefined;

    if (contactName || contactId) {
      dispatch(
        openOrCreateConversationLocal({
          participantId: contactId,
          participantName: contactName || contactId || "Professional",
          participantRole: contactRole,
          avatarUrl: contactAvatar,
          contextTag: contactContext,
        })
      );
      router.replace("/messages", { scroll: false });
    }
  }, [dispatch, router, searchParams]);

  // Reset draft when switching conversations
  useEffect(() => {
    setDraftMessage("");
  }, [selectedConversationId]);

  const {
    data: apiConversations,
    isLoading: isQueryLoading,
    isError: isQueryError,
    refetch,
  } = useGetConversationsQuery(
    { search: searchQuery || undefined },
    { skip: false }
  );

  const [sendMessageMutation] = useSendMessageEndpointMutation();
  const [createConversationMutation] = useCreateConversationEndpointMutation();
  const [markReadMutation] = useMarkConversationReadEndpointMutation();

  const rawConversations = useMemo(() => {
    if (initialConversations !== undefined) {
      return initialConversations;
    }
    return (
      apiConversations ??
      (storeConversations && storeConversations.length > 0
        ? storeConversations
        : DEFAULT_CONVERSATIONS)
    );
  }, [initialConversations, apiConversations, storeConversations]);

  const filteredConversations = useMemo(() => {
    return filterConversations(rawConversations, searchQuery);
  }, [rawConversations, searchQuery]);

  const selectedConversation = useMemo(() => {
    if (!selectedConversationId) return null;
    return (
      rawConversations.find((conv) => conv.id === selectedConversationId) ??
      null
    );
  }, [rawConversations, selectedConversationId]);

  const groupedMessages = useMemo(() => {
    if (!selectedConversation) return [];
    return groupMessagesByDate(selectedConversation.messages);
  }, [selectedConversation]);

  const handleSelectConversation = useCallback(
    async (id: string | null) => {
      dispatch(selectConversationLocal(id));
      if (id) {
        dispatch(markConversationReadLocal(id));
        try {
          await markReadMutation({ id }).unwrap();
        } catch {
          // Optimistic state updated locally
        }
      }
    },
    [dispatch, markReadMutation]
  );

  const handleSearchChange = useCallback(
    (value: string) => {
      dispatch(setMessagesSearchQuery(value));
    },
    [dispatch]
  );

  const handleSendMessage = useCallback(
    async (text: string, attachments?: ChatAttachment[]) => {
      const trimmed = text.trim();
      const hasFiles = Boolean(attachments && attachments.length > 0);
      if ((!trimmed && !hasFiles) || !selectedConversationId) return;

      const timestamp = formatMessageTimestamp();
      dispatch(
        sendMessageLocal({
          conversationId: selectedConversationId,
          text: trimmed,
          timestamp,
          attachments,
        })
      );

      try {
        await sendMessageMutation({
          conversationId: selectedConversationId,
          text: trimmed || `Sent ${attachments?.length ?? 0} attachment(s)`,
        }).unwrap();
      } catch {
        // Optimistic message appended locally
      }
    },
    [dispatch, selectedConversationId, sendMessageMutation]
  );

  const handleCreateConversation = useCallback(
    async (payload: NewConversationPayload) => {
      const name = payload.participantName.trim();
      if (!name) return;

      dispatch(
        openOrCreateConversationLocal({
          participantId: payload.participantId,
          participantHandle: payload.participantHandle,
          participantName: name,
          participantRole: payload.participantRole || "Professional",
          participantLocation: payload.participantLocation,
          participantVerified: payload.participantVerified,
          avatarUrl: payload.avatarUrl,
          contextTag: payload.contextTag,
          initialMessage: payload.initialMessage,
        })
      );

      setIsNewConversationModalOpen(false);
      toast.success(`Opened conversation with ${name}`);

      try {
        await createConversationMutation(payload).unwrap();
      } catch {
        // Optimistic conversation handled locally
      }
    },
    [dispatch, createConversationMutation]
  );

  // Place template in composer text bar without sending automatically
  const handleRequestQuote = useCallback(() => {
    if (!selectedConversation) return;
    const firstName = selectedConversation.participantName.split(" ")[0];
    setDraftMessage(
      `Hi ${firstName}, could you please share an itemized quote for this job?`
    );
    setComposerFocusTrigger((prev) => prev + 1);
  }, [selectedConversation]);

  const handleScheduleVisit = useCallback(() => {
    if (!selectedConversation) return;
    const firstName = selectedConversation.participantName.split(" ")[0];
    setDraftMessage(
      `Hi ${firstName}, I'd like to schedule an on-site visit. What times work best for you?`
    );
    setComposerFocusTrigger((prev) => prev + 1);
  }, [selectedConversation]);

  const handleAudioCall = useCallback(() => {
    if (!selectedConversation) return;
    setCallState({ isOpen: true, mode: "audio" });
  }, [selectedConversation]);

  const handleVideoCall = useCallback(() => {
    if (!selectedConversation) return;
    setCallState({ isOpen: true, mode: "video" });
  }, [selectedConversation]);

  const handleCloseCall = useCallback(() => {
    setCallState((prev) => ({ ...prev, isOpen: false }));
  }, []);

  const handleViewProfile = useCallback(() => {
    if (!selectedConversation) return;
    if (selectedConversation.participantId) {
      router.push(
        `/profile/${encodeURIComponent(selectedConversation.participantId)}`
      );
      return;
    }
    toast.info(
      `${selectedConversation.participantName} • ${selectedConversation.participantRole}`
    );
  }, [router, selectedConversation]);

  const handleToggleMute = useCallback(() => {
    if (!selectedConversation) return;
    const nextMuted = !selectedConversation.isMuted;
    dispatch(toggleMuteConversationLocal(selectedConversation.id));
    toast.success(
      nextMuted
        ? `Muted notifications from ${selectedConversation.participantName}`
        : `Unmuted notifications from ${selectedConversation.participantName}`
    );
  }, [dispatch, selectedConversation]);

  const handleClearHistory = useCallback(() => {
    if (!selectedConversation) return;
    dispatch(clearConversationMessagesLocal(selectedConversation.id));
    toast.success("Chat history cleared.");
  }, [dispatch, selectedConversation]);

  const handleToggleBlock = useCallback(() => {
    if (!selectedConversation) return;
    const nextBlocked = !selectedConversation.isBlocked;
    dispatch(toggleBlockConversationLocal(selectedConversation.id));
    toast.info(
      nextBlocked
        ? `Blocked ${selectedConversation.participantName}`
        : `Unblocked ${selectedConversation.participantName}`
    );
  }, [dispatch, selectedConversation]);

  const handleRetry = useCallback(() => {
    dispatch(setMessagesStatus({ status: "idle", error: null }));
    dispatch(restoreMockConversations());
    try {
      refetch();
    } catch {}
  }, [dispatch, refetch]);

  const handleContactSupport = useCallback(() => {
    dispatch(setMessagesStatus({ status: "idle", error: null }));
    dispatch(
      openOrCreateConversationLocal({
        participantId: "mykostoma-support",
        participantHandle: "@mykostoma_support",
        participantName: "MyKostoma Support",
        participantRole: "Escrow & Customer Care",
        participantVerified: true,
        contextTag: "Official Support Desk",
      })
    );
  }, [dispatch]);

  const handleFindService = useCallback(() => {
    router.push("/shop");
  }, [router]);

  const handleBrowseProfessionals = useCallback(() => {
    router.push("/search");
  }, [router]);

  const openNewConversationModal = useCallback(() => {
    setIsNewConversationModalOpen(true);
  }, []);

  const closeNewConversationModal = useCallback(() => {
    setIsNewConversationModalOpen(false);
  }, []);

  const hasFallbackData = Boolean(
    (initialConversations && initialConversations.length > 0) ||
      (storeConversations && storeConversations.length > 0) ||
      DEFAULT_CONVERSATIONS.length > 0
  );

  const isFailed = status === "failed" || (isQueryError && !hasFallbackData);
  const isLoading = status === "loading" || (isQueryLoading && !hasFallbackData);

  return {
    conversations: filteredConversations,
    rawConversations,
    selectedConversation,
    selectedConversationId,
    groupedMessages,
    searchQuery,
    draftMessage,
    setDraftMessage,
    composerFocusTrigger,
    callState,
    closeCall: handleCloseCall,
    status,
    error,
    isLoading,
    isFailed,
    isNewConversationModalOpen,
    openNewConversationModal,
    closeNewConversationModal,
    selectConversation: handleSelectConversation,
    setSearchQuery: handleSearchChange,
    sendMessage: handleSendMessage,
    createConversation: handleCreateConversation,
    requestQuote: handleRequestQuote,
    scheduleVisit: handleScheduleVisit,
    audioCall: handleAudioCall,
    videoCall: handleVideoCall,
    viewProfile: handleViewProfile,
    toggleMute: handleToggleMute,
    clearHistory: handleClearHistory,
    toggleBlock: handleToggleBlock,
    retry: handleRetry,
    contactSupport: handleContactSupport,
    findService: handleFindService,
    browseProfessionals: handleBrowseProfessionals,
  };
}
