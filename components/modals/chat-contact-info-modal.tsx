"use client";

import { useEffect } from "react";
import {
  AtSign,
  BadgeCheck,
  Bell,
  BellOff,
  Briefcase,
  MapPin,
  Phone,
  ShieldBan,
  Tag,
  UserCheck,
  UserCircle2,
  Video,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConversationAvatar } from "@/components/messages/conversation-avatar";
import { cn } from "@/lib/utils";
import type { ChatContactInfoModalProps } from "./types";

export type { ChatContactInfoModalProps } from "./types";

export function ChatContactInfoModal({
  isOpen,
  conversation,
  onClose,
  onViewProfile,
  onAudioCall,
  onVideoCall,
  onToggleMute,
  onToggleBlock,
}: ChatContactInfoModalProps) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !conversation) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="chat-contact-info-title"
    >
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-xs animate-in fade-in duration-150"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-md max-h-[90vh] flex flex-col rounded-2xl border border-border bg-card shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-border shrink-0">
          <h2
            id="chat-contact-info-title"
            className="text-sm sm:text-base font-bold text-foreground tracking-tight"
          >
            Contact Info
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close contact info"
            className="size-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {/* Avatar & Identity */}
          <div className="flex flex-col items-center text-center space-y-2.5">
            <ConversationAvatar
              name={conversation.participantName}
              initials={conversation.avatarInitials}
              variant={conversation.avatarVariant}
              avatarUrl={conversation.avatarUrl}
              isOnline={conversation.isOnline}
              size="lg"
              className="size-16 text-xl"
            />

            <div className="space-y-1">
              <div className="flex items-center justify-center gap-1.5">
                <h3 className="text-base sm:text-lg font-extrabold text-foreground tracking-tight">
                  {conversation.participantName}
                </h3>
                {conversation.participantVerified && (
                  <BadgeCheck className="size-4 text-info shrink-0" />
                )}
              </div>

              <div className="flex items-center justify-center gap-2 text-xs">
                {conversation.isOnline ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-success-bg text-success font-semibold">
                    <span className="size-1.5 rounded-full bg-success" />
                    Online
                  </span>
                ) : (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-secondary text-muted-foreground font-medium">
                    Offline
                  </span>
                )}

                {conversation.isMuted && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary text-muted-foreground font-medium">
                    <BellOff className="size-3" />
                    Muted
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-3 gap-2">
            {onAudioCall && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  onClose();
                  onAudioCall();
                }}
                leadingIcon={<Phone className="size-3.5" />}
                className="h-9 rounded-xl text-xs font-semibold"
              >
                Voice
              </Button>
            )}
            {onVideoCall && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  onClose();
                  onVideoCall();
                }}
                leadingIcon={<Video className="size-3.5" />}
                className="h-9 rounded-xl text-xs font-semibold"
              >
                Video
              </Button>
            )}
            {onViewProfile && (
              <Button
                type="button"
                variant="default"
                size="sm"
                onClick={() => {
                  onClose();
                  onViewProfile();
                }}
                leadingIcon={<UserCircle2 className="size-3.5" />}
                className="h-9 rounded-xl text-xs font-semibold"
              >
                Profile
              </Button>
            )}
          </div>

          {/* Details List */}
          <div className="rounded-xl border border-border bg-secondary/30 divide-y divide-border/70 text-xs">
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <span className="inline-flex items-center gap-2 text-muted-foreground">
                <Briefcase className="size-3.5 shrink-0" />
                <span>Role</span>
              </span>
              <span className="font-semibold text-foreground text-right">
                {conversation.participantRole}
              </span>
            </div>

            {conversation.participantHandle && (
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <span className="inline-flex items-center gap-2 text-muted-foreground">
                  <AtSign className="size-3.5 shrink-0" />
                  <span>Handle</span>
                </span>
                <span className="font-mono font-semibold text-foreground text-right">
                  {conversation.participantHandle}
                </span>
              </div>
            )}

            {conversation.participantLocation && (
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <span className="inline-flex items-center gap-2 text-muted-foreground">
                  <MapPin className="size-3.5 shrink-0" />
                  <span>Location</span>
                </span>
                <span className="font-semibold text-foreground text-right">
                  {conversation.participantLocation}
                </span>
              </div>
            )}

            {conversation.contextTag && (
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <span className="inline-flex items-center gap-2 text-muted-foreground">
                  <Tag className="size-3.5 shrink-0" />
                  <span>Linked Context</span>
                </span>
                <span className="px-2 py-0.5 rounded-md bg-accent text-accent-foreground font-semibold text-right">
                  {conversation.contextTag}
                </span>
              </div>
            )}
          </div>

          {/* Conversation Controls */}
          <div className="space-y-2 pt-1">
            {onToggleMute && (
              <button
                type="button"
                onClick={onToggleMute}
                className="w-full px-4 py-2.5 rounded-xl border border-border bg-card hover:bg-secondary/60 flex items-center justify-between text-xs font-semibold text-foreground transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-2.5">
                  {conversation.isMuted ? (
                    <Bell className="size-4 text-muted-foreground" />
                  ) : (
                    <BellOff className="size-4 text-muted-foreground" />
                  )}
                  <span>
                    {conversation.isMuted
                      ? "Unmute Notifications"
                      : "Mute Notifications"}
                  </span>
                </span>
              </button>
            )}

            {onToggleBlock && (
              <button
                type="button"
                onClick={onToggleBlock}
                className={cn(
                  "w-full px-4 py-2.5 rounded-xl border border-border bg-card hover:bg-secondary/60 flex items-center justify-between text-xs font-semibold transition-colors cursor-pointer",
                  conversation.isBlocked ? "text-foreground" : "text-destructive"
                )}
              >
                <span className="inline-flex items-center gap-2.5">
                  {conversation.isBlocked ? (
                    <UserCheck className="size-4" />
                  ) : (
                    <ShieldBan className="size-4" />
                  )}
                  <span>
                    {conversation.isBlocked
                      ? "Unblock Contact"
                      : "Block Contact"}
                  </span>
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
