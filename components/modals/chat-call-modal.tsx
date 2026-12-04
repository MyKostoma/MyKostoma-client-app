"use client";

import { useEffect, useState } from "react";
import {
  Mic,
  MicOff,
  PhoneOff,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
} from "lucide-react";
import { ConversationAvatar } from "@/components/messages/conversation-avatar";
import { cn } from "@/lib/utils";
import type { ChatCallModalProps } from "./types";

export type { ChatCallModalProps } from "./types";

export function ChatCallModal({
  isOpen,
  mode,
  participantName,
  participantRole,
  avatarUrl,
  avatarInitials,
  onClose,
}: ChatCallModalProps) {
  const [seconds, setSeconds] = useState(0);
  const [isConnected, setIsConnected] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaker, setIsSpeaker] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setSeconds(0);
      setIsConnected(false);
      setIsMuted(false);
      setIsSpeaker(false);
      setIsCameraOff(false);
      return;
    }

    const connectTimer = window.setTimeout(() => {
      setIsConnected(true);
    }, 1800);

    return () => window.clearTimeout(connectTimer);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !isConnected) return;
    const interval = window.setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isOpen, isConnected]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");
  const initials =
    avatarInitials || participantName.trim().charAt(0).toUpperCase() || "U";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="chat-call-modal-title"
    >
      <div
        className="fixed inset-0 bg-black/65 backdrop-blur-sm animate-in fade-in duration-150"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-sm rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-2xl text-center space-y-6 animate-in zoom-in-95 duration-150">
        <div className="space-y-1">
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold uppercase tracking-wider">
            {mode === "video" ? "MyKostoma Video Call" : "MyKostoma Voice Call"}
          </span>
          <h2
            id="chat-call-modal-title"
            className="text-lg font-extrabold text-foreground pt-2"
          >
            {participantName}
          </h2>
          {participantRole && (
            <p className="text-xs text-muted-foreground">{participantRole}</p>
          )}
        </div>

        <div className="flex flex-col items-center justify-center py-4 space-y-4">
          <div className="relative">
            <div
              className={cn(
                "rounded-full p-1.5 border-2 transition-colors ",
                isConnected
                  ? "border-success/60"
                  : "border-primary/50 animate-pulse"
              )}
            >
              <ConversationAvatar
                name={participantName}
                initials={initials}
                variant="primary"
                avatarUrl={avatarUrl}
                size="lg"
                className="size-20 text-2xl"
              />
            </div>
          </div>

          <p className="text-xs font-semibold text-muted-foreground tabular-nums">
            {isConnected ? `Connected • ${mins}:${secs}` : "Ringing..."}
          </p>
        </div>

        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setIsMuted((prev) => !prev)}
            aria-label={isMuted ? "Unmute microphone" : "Mute microphone"}
            className={cn(
              "size-12 rounded-full border flex items-center justify-center transition-colors cursor-pointer",
              isMuted
                ? "border-destructive bg-destructive text-destructive-foreground"
                : "border-border bg-secondary text-foreground hover:bg-secondary-hover"
            )}
          >
            {isMuted ? <MicOff className="size-5" /> : <Mic className="size-5" />}
          </button>

          {mode === "video" && (
            <button
              type="button"
              onClick={() => setIsCameraOff((prev) => !prev)}
              aria-label={isCameraOff ? "Turn camera on" : "Turn camera off"}
              className={cn(
                "size-12 rounded-full border flex items-center justify-center transition-colors cursor-pointer",
                isCameraOff
                  ? "border-destructive bg-destructive text-destructive-foreground"
                  : "border-border bg-secondary text-foreground hover:bg-secondary-hover"
              )}
            >
              {isCameraOff ? (
                <VideoOff className="size-5" />
              ) : (
                <Video className="size-5" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsSpeaker((prev) => !prev)}
            aria-label={isSpeaker ? "Disable speaker" : "Enable speaker"}
            className={cn(
              "size-12 rounded-full border flex items-center justify-center transition-colors cursor-pointer",
              isSpeaker
                ? "border-primary bg-primary/15 text-primary"
                : "border-border bg-secondary text-foreground hover:bg-secondary-hover"
            )}
          >
            {isSpeaker ? (
              <Volume2 className="size-5" />
            ) : (
              <VolumeX className="size-5" />
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="End call"
            className="size-12 rounded-full bg-destructive hover:bg-destructive-hover text-destructive-foreground flex items-center justify-center shadow-md transition-colors cursor-pointer"
          >
            <PhoneOff className="size-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
