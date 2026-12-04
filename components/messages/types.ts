import type {
  ChatAttachment,
  ChatMessage,
  ConversationAvatarVariant,
  ConversationItem,
  GroupedChatMessages,
} from "@/features/messages/types";

export type {
  ChatAttachment,
  ChatMessage,
  ConversationAvatarVariant,
  ConversationItem,
  GroupedChatMessages,
} from "@/features/messages/types";

export interface ConversationAvatarProps {
  name: string;
  initials: string;
  variant?: ConversationAvatarVariant;
  avatarUrl?: string;
  isOnline?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export interface ConversationListItemProps {
  conversation: ConversationItem;
  isActive: boolean;
  onSelect: (id: string) => void;
}

export interface ConversationsSidebarProps {
  conversations: ConversationItem[];
  selectedConversationId: string | null;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSelectConversation: (id: string) => void;
  className?: string;
}

export interface MessagesNoSelectionProps {
  className?: string;
}

export interface ChatThreadHeaderProps {
  conversation: ConversationItem;
  onBackToList?: () => void;
  onOpenContactInfo?: () => void;
  onAudioCall?: () => void;
  onVideoCall?: () => void;
  onToggleSearch?: () => void;
  onViewProfile?: () => void;
  onToggleMute?: () => void;
  onClearHistory?: () => void;
  onToggleBlock?: () => void;
}

export interface ChatMessageBubbleProps {
  message: ChatMessage;
  participantName: string;
  participantInitials: string;
  participantAvatarVariant: ConversationAvatarVariant;
  participantAvatarUrl?: string;
  highlightQuery?: string;
}

export interface ChatComposerProps {
  draftText: string;
  onDraftChange: (text: string) => void;
  focusTrigger?: number;
  onSendMessage: (text: string, attachments?: ChatAttachment[]) => void;
  onRequestQuote: () => void;
  onScheduleVisit: () => void;
  disabled?: boolean;
  isBlocked?: boolean;
  onUnblock?: () => void;
}

export interface ChatThreadPaneProps {
  conversation: ConversationItem;
  groupedMessages: GroupedChatMessages[];
  draftText: string;
  onDraftChange: (text: string) => void;
  composerFocusTrigger?: number;
  onBackToList?: () => void;
  onOpenContactInfo?: () => void;
  onSendMessage: (text: string, attachments?: ChatAttachment[]) => void;
  onRequestQuote: () => void;
  onScheduleVisit: () => void;
  onAudioCall?: () => void;
  onVideoCall?: () => void;
  onViewProfile?: () => void;
  onToggleMute?: () => void;
  onClearHistory?: () => void;
  onToggleBlock?: () => void;
  className?: string;
}

export interface MessagesEmptyStateProps {
  onFindService: () => void;
  onBrowseProfessionals: () => void;
  className?: string;
}

export interface MessagesErrorStateProps {
  title?: string;
  description?: string;
  onRetry: () => void;
  onContactSupport?: () => void;
  className?: string;
}
