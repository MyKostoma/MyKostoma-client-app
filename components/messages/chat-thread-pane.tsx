"use client";

import dynamic from "next/dynamic";
import { createPortal } from "react-dom";
import { Theme as EmojiTheme, type EmojiClickData } from "emoji-picker-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from "react";
import {
  ArrowLeft,
  BadgeCheck,
  Bell,
  BellOff,
  Download,
  FileText,
  Info,
  MoreVertical,
  Paperclip,
  Phone,
  Search,
  Send,
  ShieldBan,
  Smile,
  Trash2,
  UserCheck,
  UserCircle2,
  Video,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { ConversationAvatar } from "./conversation-avatar";
import type {
  ChatAttachment,
  ChatComposerProps,
  ChatMessageBubbleProps,
  ChatThreadHeaderProps,
  ChatThreadPaneProps,
} from "./types";

const EmojiPicker = dynamic(() => import("emoji-picker-react"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full rounded-xl border border-border bg-card flex items-center justify-center text-xs text-muted-foreground shadow-lg">
      Loading emojis...
    </div>
  ),
});

function formatAttachmentSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ChatThreadHeader({
  conversation,
  onBackToList,
  onOpenContactInfo,
  onAudioCall,
  onVideoCall,
  onToggleSearch,
  onViewProfile,
  onToggleMute,
  onClearHistory,
  onToggleBlock,
}: ChatThreadHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  return (
    <header className="px-3 sm:px-6 py-3 sm:py-3.5 border-b border-border bg-card flex items-center justify-between gap-2 sm:gap-3 shrink-0">
      <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
        {onBackToList && (
          <button
            type="button"
            onClick={onBackToList}
            aria-label="Back to conversations"
            className="md:hidden p-1.5 -ml-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="size-4" />
          </button>
        )}

        <button
          type="button"
          onClick={onOpenContactInfo}
          disabled={!onOpenContactInfo}
          className={cn(
            "flex items-center gap-2.5 sm:gap-3 min-w-0 text-left",
            onOpenContactInfo ? "cursor-pointer" : "cursor-default"
          )}
        >
          <ConversationAvatar
            name={conversation.participantName}
            initials={conversation.avatarInitials}
            variant={conversation.avatarVariant}
            avatarUrl={conversation.avatarUrl}
            isOnline={conversation.isOnline}
            size="md"
          />

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-foreground truncate leading-tight">
                {conversation.participantName}
              </h2>
              {conversation.participantVerified && (
                <BadgeCheck className="hidden sm:inline-block size-3.5 text-info shrink-0" />
              )}
              {conversation.isMuted && (
                <BellOff
                  className="size-3.5 text-muted-foreground shrink-0"
                  aria-label="Notifications muted"
                />
              )}
            </div>
            <div className="hidden sm:flex flex-wrap items-center gap-1.5 text-xs mt-0.5">
              <span className="text-muted-foreground truncate">
                {conversation.participantRole}
              </span>
              {conversation.participantHandle && (
                <>
                  <span className="text-muted-foreground">•</span>
                  <span className="text-[11px] font-medium text-muted-foreground">
                    {conversation.participantHandle}
                  </span>
                </>
              )}
              <span className="text-muted-foreground">•</span>
              {conversation.isOnline ? (
                <span className="inline-flex items-center gap-1 font-semibold text-success">
                  <span className="size-1.5 rounded-full bg-success" />
                  Online
                </span>
              ) : (
                <span className="text-muted-foreground font-medium">Offline</span>
              )}
              {conversation.contextTag && (
                <span className="inline-flex px-2 py-0.5 rounded-full bg-secondary text-[10px] font-semibold text-foreground">
                  {conversation.contextTag}
                </span>
              )}
            </div>
          </div>
        </button>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          type="button"
          onClick={onAudioCall}
          aria-label="Audio call"
          className="size-8 sm:size-9 rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-secondary/70 flex items-center justify-center transition-colors cursor-pointer"
        >
          <Phone className="size-4" />
        </button>

        <button
          type="button"
          onClick={onVideoCall}
          aria-label="Video call"
          className="size-8 sm:size-9 rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-secondary/70 flex items-center justify-center transition-colors cursor-pointer"
        >
          <Video className="size-4" />
        </button>

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="Conversation options"
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            className="size-8 sm:size-9 rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-secondary/70 flex items-center justify-center transition-colors cursor-pointer"
          >
            <MoreVertical className="size-4" />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-52 rounded-xl border border-border bg-popover text-popover-foreground shadow-lg py-1.5 z-40 animate-in fade-in zoom-in-95 duration-100"
            >
              {onOpenContactInfo && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenContactInfo();
                  }}
                  className="w-full px-3.5 py-2 text-left text-xs font-medium flex items-center gap-2.5 hover:bg-secondary transition-colors cursor-pointer"
                >
                  <Info className="size-3.5 text-muted-foreground" />
                  <span>Contact Info</span>
                </button>
              )}

              {onViewProfile && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onViewProfile();
                  }}
                  className="w-full px-3.5 py-2 text-left text-xs font-medium flex items-center gap-2.5 hover:bg-secondary transition-colors cursor-pointer"
                >
                  <UserCircle2 className="size-3.5 text-muted-foreground" />
                  <span>View Profile</span>
                </button>
              )}

              {onToggleSearch && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onToggleSearch();
                  }}
                  className="w-full px-3.5 py-2 text-left text-xs font-medium flex items-center gap-2.5 hover:bg-secondary transition-colors cursor-pointer"
                >
                  <Search className="size-3.5 text-muted-foreground" />
                  <span>Search in Conversation</span>
                </button>
              )}

              {onToggleMute && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onToggleMute();
                  }}
                  className="w-full px-3.5 py-2 text-left text-xs font-medium flex items-center gap-2.5 hover:bg-secondary transition-colors cursor-pointer"
                >
                  {conversation.isMuted ? (
                    <Bell className="size-3.5 text-muted-foreground" />
                  ) : (
                    <BellOff className="size-3.5 text-muted-foreground" />
                  )}
                  <span>
                    {conversation.isMuted
                      ? "Unmute Notifications"
                      : "Mute Notifications"}
                  </span>
                </button>
              )}

              {onClearHistory && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onClearHistory();
                  }}
                  className="w-full px-3.5 py-2 text-left text-xs font-medium flex items-center gap-2.5 hover:bg-secondary transition-colors cursor-pointer"
                >
                  <Trash2 className="size-3.5 text-muted-foreground" />
                  <span>Clear Chat History</span>
                </button>
              )}

              {onToggleBlock && (
                <div className="my-1 border-t border-border/70 pt-1">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onToggleBlock();
                    }}
                    className={cn(
                      "w-full px-3.5 py-2 text-left text-xs font-semibold flex items-center gap-2.5 hover:bg-secondary transition-colors cursor-pointer",
                      conversation.isBlocked
                        ? "text-foreground"
                        : "text-destructive"
                    )}
                  >
                    {conversation.isBlocked ? (
                      <UserCheck className="size-3.5" />
                    ) : (
                      <ShieldBan className="size-3.5" />
                    )}
                    <span>
                      {conversation.isBlocked
                        ? "Unblock Contact"
                        : "Block Contact"}
                    </span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export function ChatMessageBubble({
  message,
  participantName,
  participantInitials,
  participantAvatarVariant,
  participantAvatarUrl,
  highlightQuery,
}: ChatMessageBubbleProps) {
  const isOutgoing = message.sender === "me";
  const hasAttachments = Boolean(
    message.attachments && message.attachments.length > 0
  );
  const isHighlighted = Boolean(
    highlightQuery &&
      highlightQuery.trim() &&
      message.text.toLowerCase().includes(highlightQuery.trim().toLowerCase())
  );

  const renderAttachments = () => {
    if (!message.attachments || message.attachments.length === 0) return null;
    return (
      <div className="space-y-2 mt-1.5">
        {message.attachments.map((file) =>
          file.isImage ? (
            <a
              key={file.id}
              href={file.url}
              target="_blank"
              rel="noopener noreferrer"
              download={file.name}
              className="block overflow-hidden rounded-xl border border-border/40 max-w-[240px]"
            >
              <img
                src={file.url}
                alt={file.name}
                className="w-full max-h-48 object-cover"
              />
            </a>
          ) : (
            <a
              key={file.id}
              href={file.url}
              download={file.name}
              className={cn(
                "flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-xs border transition-colors",
                isOutgoing
                  ? "bg-primary-foreground/15 border-primary-foreground/20 text-primary-foreground hover:bg-primary-foreground/20"
                  : "bg-secondary/60 border-border text-foreground hover:bg-secondary"
              )}
            >
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="size-4 shrink-0" />
                <div className="min-w-0">
                  <p className="font-semibold truncate">{file.name}</p>
                  <p className="text-[10px] opacity-80">
                    {formatAttachmentSize(file.size)}
                  </p>
                </div>
              </div>
              <Download className="size-3.5 shrink-0" />
            </a>
          )
        )}
      </div>
    );
  };

  if (isOutgoing) {
    return (
      <div className="flex flex-col items-end space-y-1.5 ml-auto max-w-[85%] sm:max-w-[70%]">
        <div
          className={cn(
            "rounded-2xl rounded-tr-xs bg-primary text-primary-foreground px-4 py-3 text-xs sm:text-sm leading-relaxed shadow-xs whitespace-pre-wrap",
            isHighlighted && "ring-2 ring-warning ring-offset-2"
          )}
        >
          {message.text && <p>{message.text}</p>}
          {hasAttachments && renderAttachments()}
        </div>
        <div className="flex items-center gap-1.5 text-[10px] px-1">
          <span className="text-muted-foreground font-medium">
            {message.timestamp}
          </span>
          {message.status && (
            <span
              className={cn(
                "font-bold uppercase tracking-wider",
                message.status === "READ"
                  ? "text-success"
                  : "text-foreground italic"
              )}
            >
              {message.status}
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3 max-w-[85%] sm:max-w-[70%]">
      <ConversationAvatar
        name={participantName}
        initials={participantInitials}
        variant={participantAvatarVariant}
        avatarUrl={participantAvatarUrl}
        size="sm"
        className="mt-0.5"
      />

      <div className="flex flex-col items-start space-y-1.5 min-w-0">
        <div
          className={cn(
            "rounded-2xl rounded-tl-xs border border-border bg-card text-foreground px-4 py-3 text-xs sm:text-sm leading-relaxed shadow-2xs whitespace-pre-wrap",
            isHighlighted && "ring-2 ring-warning"
          )}
        >
          {message.text && <p>{message.text}</p>}
          {hasAttachments && renderAttachments()}
        </div>
        <span className="text-[10px] font-medium text-muted-foreground px-1">
          {message.timestamp}
        </span>
      </div>
    </div>
  );
}

export function ChatComposer({
  draftText,
  onDraftChange,
  focusTrigger = 0,
  onSendMessage,
  onRequestQuote,
  onScheduleVisit,
  disabled = false,
  isBlocked = false,
  onUnblock,
}: ChatComposerProps) {
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [emojiLayout, setEmojiLayout] = useState<{
    left: number;
    bottom: number;
    width: number;
    height: number;
  }>({ left: 12, bottom: 80, width: 300, height: 350 });

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const emojiButtonRef = useRef<HTMLButtonElement>(null);
  const emojiPopoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    const sync = () => setIsDarkMode(root.classList.contains("dark"));
    sync();

    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  const updateEmojiLayout = useCallback(() => {
    if (typeof window === "undefined" || !emojiButtonRef.current) return;
    const edgePadding = 12;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const rect = emojiButtonRef.current.getBoundingClientRect();

    const width = Math.min(340, Math.max(240, vw - edgePadding * 2));
    const spaceAbove = rect.top - edgePadding - 8;
    const spaceBelow = vh - rect.bottom - edgePadding - 8;

    if (spaceAbove >= 240 || spaceAbove >= spaceBelow) {
      const height = Math.min(380, Math.max(220, spaceAbove));
      const idealLeft = rect.right - width;
      const left = Math.max(
        edgePadding,
        Math.min(idealLeft, vw - width - edgePadding)
      );
      const bottom = Math.max(edgePadding, vh - rect.top + 8);
      setEmojiLayout({ left, bottom, width, height });
    } else {
      const height = Math.min(380, Math.max(220, spaceBelow));
      const idealLeft = rect.right - width;
      const left = Math.max(
        edgePadding,
        Math.min(idealLeft, vw - width - edgePadding)
      );
      const bottom = Math.max(edgePadding, vh - (rect.bottom + 8 + height));
      setEmojiLayout({ left, bottom, width, height });
    }
  }, []);

  useEffect(() => {
    if (focusTrigger > 0) {
      textareaRef.current?.focus();
    }
  }, [focusTrigger]);

  useEffect(() => {
    if (!emojiOpen) return;

    updateEmojiLayout();

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      const insideButton = emojiButtonRef.current?.contains(target);
      const insidePopover = emojiPopoverRef.current?.contains(target);
      if (!insideButton && !insidePopover) {
        setEmojiOpen(false);
      }
    };
    const handleEsc = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") setEmojiOpen(false);
    };
    const handleReposition = () => updateEmojiLayout();

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleEsc);
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleEsc);
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
  }, [emojiOpen, updateEmojiLayout]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const remainingSlots = Math.max(0, 5 - attachments.length);
    if (remainingSlots === 0) {
      toast.error("You can attach up to 5 files per message.");
      e.target.value = "";
      return;
    }

    const selected = Array.from(fileList).slice(0, remainingSlots);
    selected.forEach((file) => {
      if (file.size > 10 * 1024 * 1024) {
        toast.error(`${file.name} exceeds the 10 MB limit.`);
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result !== "string") return;
        const nextAttachment: ChatAttachment = {
          id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: file.name,
          size: file.size,
          type: file.type,
          url: reader.result,
          isImage: file.type.startsWith("image/"),
        };
        setAttachments((prev) => [...prev, nextAttachment]);
      };
      reader.readAsDataURL(file);
    });

    e.target.value = "";
  };

  const handleRemoveAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((item) => item.id !== id));
  };

  const handleEmojiSelect = (emojiData: EmojiClickData) => {
    const emoji = emojiData.emoji;
    const el = textareaRef.current;
    if (el && typeof el.selectionStart === "number") {
      const start = el.selectionStart;
      const end = el.selectionEnd ?? start;
      const nextText =
        draftText.slice(0, start) + emoji + draftText.slice(end);
      onDraftChange(nextText);
      window.requestAnimationFrame(() => {
        el.focus();
        const pos = start + emoji.length;
        el.setSelectionRange(pos, pos);
      });
    } else {
      onDraftChange(`${draftText}${emoji}`);
      textareaRef.current?.focus();
    }
  };

  const canSend =
    !disabled && (draftText.trim().length > 0 || attachments.length > 0);

  const handleSend = () => {
    if (!canSend) return;
    onSendMessage(draftText.trim(), attachments);
    onDraftChange("");
    setAttachments([]);
    setEmojiOpen(false);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (isBlocked) {
    return (
      <footer className="px-4 sm:px-6 py-4 border-t border-border bg-card shrink-0 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          You have blocked this contact. Unblock them to resume messaging.
        </p>
        {onUnblock && (
          <button
            type="button"
            onClick={onUnblock}
            className="px-3.5 py-1.5 rounded-lg border border-border bg-secondary text-xs font-semibold text-foreground hover:bg-secondary-hover transition-colors cursor-pointer"
          >
            Unblock Contact
          </button>
        )}
      </footer>
    );
  }

  return (
    <footer className="px-4 sm:px-6 py-3.5 border-t border-border bg-card shrink-0 space-y-2.5 relative">
      {/* Pending Attachment Chips */}
      {attachments.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 pb-1">
          {attachments.map((file) => (
            <div
              key={file.id}
              className="relative group flex items-center gap-2 rounded-xl border border-border bg-secondary/50 p-1.5 pr-7 max-w-[200px]"
            >
              {file.isImage ? (
                <img
                  src={file.url}
                  alt={file.name}
                  className="size-9 rounded-lg object-cover shrink-0"
                />
              ) : (
                <div className="size-9 rounded-lg bg-card border border-border flex items-center justify-center text-muted-foreground shrink-0">
                  <FileText className="size-4" />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-foreground truncate">
                  {file.name}
                </p>
                <p className="text-[10px] text-muted-foreground">
                  {formatAttachmentSize(file.size)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleRemoveAttachment(file.id)}
                aria-label={`Remove ${file.name}`}
                className="absolute top-1.5 right-1.5 size-4 rounded-full bg-card border border-border text-muted-foreground hover:text-destructive flex items-center justify-center cursor-pointer"
              >
                <X className="size-2.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*,.pdf,.doc,.docx,.txt,.xlsx,.csv"
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="rounded-xl border border-border bg-secondary/40 px-3 py-1.5 flex items-center gap-2.5 focus-within:ring-2 focus-within:ring-ring/20 focus-within:border-ring transition-all relative">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          aria-label="Attach file"
          className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer shrink-0"
        >
          <Paperclip className="size-4" />
        </button>

        <textarea
          ref={textareaRef}
          rows={1}
          value={draftText}
          disabled={disabled}
          onChange={(e) => onDraftChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Write a message..."
          className="flex-1 bg-transparent text-xs sm:text-sm text-foreground placeholder:text-muted-foreground outline-none resize-none py-1.5 max-h-28"
        />

        <div className="relative shrink-0">
          <button
            ref={emojiButtonRef}
            type="button"
            onClick={() => setEmojiOpen((prev) => !prev)}
            aria-label="Insert emoji"
            aria-expanded={emojiOpen}
            className={cn(
              "p-1.5 rounded-lg transition-colors cursor-pointer",
              emojiOpen
                ? "bg-primary/15 text-primary"
                : "text-muted-foreground hover:text-foreground hover:bg-secondary"
            )}
          >
            <Smile className="size-4" />
          </button>

          {emojiOpen &&
            typeof document !== "undefined" &&
            createPortal(
              <div
                ref={emojiPopoverRef}
                style={{
                  position: "fixed",
                  left: `${emojiLayout.left}px`,
                  bottom: `${emojiLayout.bottom}px`,
                  width: `${emojiLayout.width}px`,
                  height: `${emojiLayout.height}px`,
                }}
                className="z-50 shadow-2xl rounded-xl overflow-hidden border border-border bg-card"
              >
                <EmojiPicker
                  onEmojiClick={handleEmojiSelect}
                  theme={isDarkMode ? EmojiTheme.DARK : EmojiTheme.LIGHT}
                  lazyLoadEmojis
                  width={emojiLayout.width}
                  height={emojiLayout.height}
                />
              </div>,
              document.body
            )}
        </div>

        <button
          type="button"
          onClick={handleSend}
          disabled={!canSend}
          aria-label="Send message"
          className="size-9 rounded-lg bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center shadow-xs transition-colors cursor-pointer shrink-0"
        >
          <Send className="size-4" />
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <span className="text-[11px] text-muted-foreground">
          Shift + Enter for new line
        </span>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onRequestQuote}
            className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground hover:text-primary transition-colors cursor-pointer"
          >
            REQUEST QUOTE
          </button>
          <button
            type="button"
            onClick={onScheduleVisit}
            className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground hover:text-primary transition-colors cursor-pointer"
          >
            SCHEDULE VISIT
          </button>
        </div>
      </div>
    </footer>
  );
}

export function ChatThreadPane({
  conversation,
  groupedMessages,
  draftText,
  onDraftChange,
  composerFocusTrigger = 0,
  onBackToList,
  onOpenContactInfo,
  onSendMessage,
  onRequestQuote,
  onScheduleVisit,
  onAudioCall,
  onVideoCall,
  onViewProfile,
  onToggleMute,
  onClearHistory,
  onToggleBlock,
  className,
}: ChatThreadPaneProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [inChatQuery, setInChatQuery] = useState("");

  useEffect(() => {
    setSearchOpen(false);
    setInChatQuery("");
  }, [conversation.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversation.id, conversation.messages.length]);

  const filteredGroups = useMemo(() => {
    const q = inChatQuery.trim().toLowerCase();
    if (!q) return groupedMessages;

    return groupedMessages
      .map((group) => ({
        ...group,
        messages: group.messages.filter((msg) =>
          msg.text.toLowerCase().includes(q)
        ),
      }))
      .filter((group) => group.messages.length > 0);
  }, [groupedMessages, inChatQuery]);

  const matchCount = useMemo(() => {
    const q = inChatQuery.trim().toLowerCase();
    if (!q) return 0;
    return conversation.messages.filter((msg) =>
      msg.text.toLowerCase().includes(q)
    ).length;
  }, [conversation.messages, inChatQuery]);

  return (
    <div
      className={cn(
        "flex flex-col h-full bg-background/40 overflow-hidden",
        className
      )}
    >
      <ChatThreadHeader
        conversation={conversation}
        onBackToList={onBackToList}
        onOpenContactInfo={onOpenContactInfo}
        onAudioCall={onAudioCall}
        onVideoCall={onVideoCall}
        onToggleSearch={() => setSearchOpen((prev) => !prev)}
        onViewProfile={onViewProfile}
        onToggleMute={onToggleMute}
        onClearHistory={onClearHistory}
        onToggleBlock={onToggleBlock}
      />

      {/* In-Conversation Search Bar */}
      {searchOpen && (
        <div className="px-4 sm:px-6 py-2.5 border-b border-border bg-card flex items-center gap-2.5 shrink-0">
          <Search className="size-4 text-muted-foreground shrink-0" />
          <input
            type="text"
            value={inChatQuery}
            onChange={(e) => setInChatQuery(e.target.value)}
            placeholder="Search messages in this chat..."
            autoFocus
            className="flex-1 bg-transparent text-xs sm:text-sm text-foreground placeholder:text-muted-foreground outline-none"
          />
          {inChatQuery.trim() && (
            <span className="text-[11px] font-semibold text-muted-foreground shrink-0">
              {matchCount} {matchCount === 1 ? "match" : "matches"}
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              setInChatQuery("");
              setSearchOpen(false);
            }}
            aria-label="Close in-chat search"
            className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer"
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-6">
        {conversation.messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4 py-12 space-y-2">
            <p className="text-sm font-bold text-foreground">
              Start chatting with {conversation.participantName}
            </p>
            <p className="text-xs text-muted-foreground max-w-sm">
              Use the composer below to write a message, attach photos or documents, or use one of the quick templates.
            </p>
          </div>
        ) : filteredGroups.length === 0 ? (
          <div className="py-12 text-center text-xs text-muted-foreground">
            No messages matched &ldquo;{inChatQuery}&rdquo;.
          </div>
        ) : (
          filteredGroups.map((group) => (
            <div key={group.dateGroup} className="space-y-4">
              <div className="flex justify-center">
                <span className="px-3 py-1 rounded-full bg-secondary text-[10px] font-bold uppercase tracking-wider text-muted-foreground select-none">
                  {group.dateGroup}
                </span>
              </div>

              <div className="space-y-4">
                {group.messages.map((message) => (
                  <ChatMessageBubble
                    key={message.id}
                    message={message}
                    participantName={conversation.participantName}
                    participantInitials={conversation.avatarInitials}
                    participantAvatarVariant={conversation.avatarVariant}
                    participantAvatarUrl={conversation.avatarUrl}
                    highlightQuery={inChatQuery}
                  />
                ))}
              </div>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      <ChatComposer
        draftText={draftText}
        onDraftChange={onDraftChange}
        focusTrigger={composerFocusTrigger}
        onSendMessage={onSendMessage}
        onRequestQuote={onRequestQuote}
        onScheduleVisit={onScheduleVisit}
        isBlocked={Boolean(conversation.isBlocked)}
        onUnblock={onToggleBlock}
      />
    </div>
  );
}
