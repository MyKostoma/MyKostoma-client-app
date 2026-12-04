export type MessagesFetchStatus = "idle" | "loading" | "succeeded" | "failed";

export type ConversationAvatarVariant =
  | "primary"
  | "info"
  | "warning"
  | "success"
  | "secondary";

export type ChatMessageStatus = "SENT" | "DELIVERED" | "READ";

export type ChatMessageSender = "me" | "participant";

export interface ChatAttachment {
  id: string;
  name: string;
  size: number;
  type: string;
  url: string;
  isImage: boolean;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  sender: ChatMessageSender;
  text: string;
  timestamp: string;
  dateGroup: string;
  status?: ChatMessageStatus;
  attachments?: ChatAttachment[];
}

export interface ConversationItem {
  id: string;
  participantId?: string;
  participantHandle?: string;
  participantName: string;
  participantRole: string;
  participantLocation?: string;
  participantVerified?: boolean;
  contextTag?: string;
  displayTitle: string;
  avatarUrl?: string;
  avatarInitials: string;
  avatarVariant: ConversationAvatarVariant;
  isOnline: boolean;
  isMuted?: boolean;
  isBlocked?: boolean;
  unreadCount: number;
  lastMessage: string;
  lastMessageTime: string;
  messages: ChatMessage[];
}

export interface GroupedChatMessages {
  dateGroup: string;
  messages: ChatMessage[];
}

export interface DirectoryContact {
  id: string;
  handle: string;
  name: string;
  role: string;
  specialty: string;
  location: string;
  contactRef: string;
  verified: boolean;
  rating: number;
  isOnline: boolean;
  avatarUrl?: string;
  relationshipTag?: string;
  category: "orders-quotes" | "verified-pros" | "support";
}

export interface NewConversationPayload {
  participantId?: string;
  participantHandle?: string;
  participantName: string;
  participantRole: string;
  participantLocation?: string;
  participantVerified?: boolean;
  avatarUrl?: string;
  contextTag?: string;
  initialMessage?: string;
}

export interface MessagesViewProps {
  initialConversations?: ConversationItem[];
  initialSelectedConversationId?: string | null;
}
