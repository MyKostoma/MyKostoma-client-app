"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  BadgeCheck,
  Check,
  MapPin,
  MessageSquarePlus,
  Star,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label, SearchInput, Textarea } from "@/components/ui/form-fields";
import { ConversationAvatar } from "@/components/messages/conversation-avatar";
import { MESSAGE_DIRECTORY_CONTACTS } from "@/features/messages/data";
import {
  getParticipantInitial,
  pickAvatarVariant,
} from "@/features/messages/services/messagesHelpers";
import { cn } from "@/lib/utils";
import type { DirectoryContact } from "@/features/messages/types";
import type { NewConversationModalProps } from "./types";

export type { NewConversationModalProps } from "./types";

type ContactFilterTab = "all" | "orders-quotes" | "verified-pros" | "support";

const FILTER_TABS: { id: ContactFilterTab; label: string }[] = [
  { id: "all", label: "All Contacts" },
  { id: "orders-quotes", label: "Orders & Quotes" },
  { id: "verified-pros", label: "Verified Pros" },
  { id: "support", label: "Support" },
];

export function NewConversationModal({
  isOpen,
  onClose,
  directoryContacts = MESSAGE_DIRECTORY_CONTACTS,
  existingConversations = [],
  onCreateConversation,
}: NewConversationModalProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<ContactFilterTab>("all");
  const [selectedContact, setSelectedContact] =
    useState<DirectoryContact | null>(null);
  const [initialMessage, setInitialMessage] = useState("");

  useEffect(() => {
    if (!isOpen) {
      setSearchQuery("");
      setActiveTab("all");
      setSelectedContact(null);
      setInitialMessage("");
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const filteredContacts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return directoryContacts.filter((contact) => {
      if (activeTab !== "all" && contact.category !== activeTab) return false;
      if (!q) return true;
      return (
        contact.name.toLowerCase().includes(q) ||
        contact.handle.toLowerCase().includes(q) ||
        contact.id.toLowerCase().includes(q) ||
        contact.specialty.toLowerCase().includes(q) ||
        contact.location.toLowerCase().includes(q) ||
        contact.contactRef.toLowerCase().includes(q) ||
        (contact.relationshipTag?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [activeTab, directoryContacts, searchQuery]);

  if (!isOpen) return null;

  const hasExistingChat = (contact: DirectoryContact) =>
    existingConversations.some(
      (conv) =>
        conv.participantId?.toLowerCase() === contact.id.toLowerCase() ||
        conv.participantName.toLowerCase() === contact.name.toLowerCase()
    );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedContact) return;

    onCreateConversation({
      participantId: selectedContact.id,
      participantHandle: selectedContact.handle,
      participantName: selectedContact.name,
      participantRole: selectedContact.role,
      participantLocation: selectedContact.location,
      participantVerified: selectedContact.verified,
      avatarUrl: selectedContact.avatarUrl,
      contextTag: selectedContact.relationshipTag,
      initialMessage: initialMessage.trim() || undefined,
    });

    setSelectedContact(null);
    setInitialMessage("");
  };

  const selectedHasExisting = selectedContact
    ? hasExistingChat(selectedContact)
    : false;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-conversation-dialog-title"
    >
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150"
        onClick={onClose}
        aria-hidden="true"
      />

      <form
        onSubmit={handleSubmit}
        className="relative z-10 w-full max-w-xl max-h-[90vh] flex flex-col rounded-2xl border border-border bg-card shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-6 py-5 border-b border-border shrink-0">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-full bg-accent text-primary flex items-center justify-center shrink-0">
              <MessageSquarePlus className="size-5" />
            </div>
            <div>
              <h2
                id="new-conversation-dialog-title"
                className="text-base sm:text-lg font-bold text-foreground tracking-tight"
              >
                New Conversation
              </h2>
              <p className="text-xs text-muted-foreground">
                Select a verified contact by unique @handle, ID, or order context.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Search & Filter Tabs */}
        <div className="px-6 pt-4 pb-3 border-b border-border/70 space-y-3 shrink-0 bg-secondary/20">
          <SearchInput
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, @handle, specialty, location, or ID..."
            className="h-9 text-xs bg-card"
          />

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {FILTER_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "shrink-0 px-3 py-1.5 rounded-full text-[11px] font-semibold transition-colors cursor-pointer",
                    isActive
                      ? "bg-primary text-primary-foreground shadow-2xs"
                      : "bg-card border border-border text-muted-foreground hover:text-foreground"
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Directory Contacts List */}
        <div className="flex-1 overflow-y-auto px-6 py-3 space-y-2 min-h-[220px] max-h-[320px]">
          {filteredContacts.length === 0 ? (
            <div className="py-10 text-center space-y-1.5">
              <p className="text-xs font-semibold text-foreground">
                No matching contacts found
              </p>
              <p className="text-[11px] text-muted-foreground">
                Try another name, @handle, specialty, or location.
              </p>
            </div>
          ) : (
            filteredContacts.map((contact) => {
              const isSelected = selectedContact?.id === contact.id;
              const existing = hasExistingChat(contact);

              return (
                <button
                  key={contact.id}
                  type="button"
                  onClick={() => setSelectedContact(contact)}
                  className={cn(
                    "w-full rounded-xl border p-3 text-left flex items-start justify-between gap-3 transition-all cursor-pointer",
                    isSelected
                      ? "border-primary bg-primary/5 shadow-2xs"
                      : "border-border bg-card hover:border-primary/40 hover:bg-secondary/30"
                  )}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <ConversationAvatar
                      name={contact.name}
                      initials={getParticipantInitial(contact.name)}
                      variant={pickAvatarVariant(contact.name)}
                      avatarUrl={contact.avatarUrl}
                      isOnline={contact.isOnline}
                      size="md"
                    />

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs sm:text-sm font-bold text-foreground truncate">
                          {contact.name}
                        </span>
                        {contact.verified && (
                          <BadgeCheck className="size-3.5 text-info shrink-0" />
                        )}
                        <span className="px-2 py-0.5 rounded-full bg-secondary text-[10px] font-bold text-foreground">
                          {contact.handle}
                        </span>
                        {existing && (
                          <span className="px-2 py-0.5 rounded-full bg-info-bg text-info text-[10px] font-bold">
                            Existing Chat
                          </span>
                        )}
                      </div>

                      <p className="text-[11px] font-medium text-muted-foreground truncate">
                        {contact.role} • {contact.specialty}
                      </p>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="size-3" />
                          {contact.location}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Star className="size-3 fill-warning text-warning" />
                          {contact.rating.toFixed(1)}
                        </span>
                        <span className="font-mono text-[10px] text-foreground/80">
                          {contact.contactRef}
                        </span>
                      </div>

                      {contact.relationshipTag && (
                        <span className="inline-block px-2 py-0.5 rounded-md bg-accent text-accent-foreground text-[10px] font-semibold">
                          {contact.relationshipTag}
                        </span>
                      )}
                    </div>
                  </div>

                  <span
                    className={cn(
                      "size-5 rounded-full border-2 flex items-center justify-center shrink-0 mt-1 transition-colors",
                      isSelected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border"
                    )}
                  >
                    {isSelected && <Check className="size-3 stroke-[3]" />}
                  </span>
                </button>
              );
            })
          )}
        </div>

        {/* Selected Contact Strip + Optional Message */}
        {selectedContact && (
          <div className="px-6 py-4 border-t border-border bg-secondary/20 space-y-3 shrink-0">
            <div className="flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <span className="text-muted-foreground">Messaging: </span>
                <span className="font-bold text-foreground">
                  {selectedContact.name}
                </span>{" "}
                <span className="text-muted-foreground">
                  ({selectedContact.handle})
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedContact(null)}
                className="text-[11px] font-semibold text-primary hover:underline cursor-pointer shrink-0"
              >
                Change
              </button>
            </div>

            <div>
              <Label htmlFor="initial-message">
                Opening Message (Optional)
              </Label>
              <Textarea
                id="initial-message"
                rows={2}
                placeholder={`Write a message to ${selectedContact.name}, or leave blank to open the chat...`}
                value={initialMessage}
                onChange={(e) => setInitialMessage(e.target.value)}
              />
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border bg-card shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            className="h-9 px-4 rounded-lg text-xs font-semibold"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="default"
            size="sm"
            disabled={!selectedContact}
            className="h-9 px-5 rounded-lg text-xs font-semibold shadow-xs"
          >
            {selectedHasExisting ? "Open Existing Chat" : "Start Conversation"}
          </Button>
        </div>
      </form>
    </div>
  );
}
