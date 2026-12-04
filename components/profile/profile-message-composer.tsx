"use client";

import { useRef } from "react";
import { ArrowRight, CloudUpload, FileText, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/form-fields";
import { cn } from "@/lib/utils";

export interface ProfileMessageAttachment {
  name: string;
  sizeLabel: string;
  url: string;
  mimeType: string;
}

export interface ProfileMessageComposerProps {
  recipientName: string;
  messageValue: string;
  onMessageChange: (value: string) => void;
  attachments?: ProfileMessageAttachment[];
  onAttachFiles?: (files: FileList) => void;
  onRemoveAttachment?: (index: number) => void;
  onCancel: () => void;
  onSendMessage: () => void;
  placeholder?: string;
  className?: string;
}

export function ProfileMessageComposer({
  recipientName,
  messageValue,
  onMessageChange,
  attachments = [],
  onAttachFiles,
  onRemoveAttachment,
  onCancel,
  onSendMessage,
  placeholder,
  className,
}: ProfileMessageComposerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const firstName = recipientName.split(" ")[0] || recipientName;
  const resolvedPlaceholder =
    placeholder ??
    `Hi ${firstName}, I'm interested in a consultation for my home in Lekki...`;

  return (
    <div
      className={cn(
        "relative mt-7 rounded-2xl border border-primary/20 bg-accent/35 p-4 sm:p-6 pt-6 sm:pt-7 transition-all animate-in fade-in slide-in-from-top-2 duration-200",
        className
      )}
    >
      {/* Floating Header Pill */}
      <span className="absolute -top-3 left-5 sm:left-6 inline-flex items-center px-3.5 py-1 rounded-full bg-primary text-primary-foreground text-[9px] sm:text-[10px] font-bold uppercase tracking-wider shadow-xs select-none">
        NEW MESSAGE FOR {firstName.toUpperCase()}
      </span>

      {/* Textarea Row */}
      <div className="flex flex-col gap-3">
        <Textarea
          value={messageValue}
          onChange={(e) => onMessageChange(e.target.value)}
          placeholder={resolvedPlaceholder}
          aria-label={`Message to ${recipientName}`}
          className="min-h-28 sm:min-h-32 rounded-xl border-border/80 bg-card p-3.5 sm:p-4 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground/60 resize-none shadow-2xs"
        />

        {attachments.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {attachments.map((att, idx) => (
              <span
                key={`${att.name}-${idx}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1 text-[11px] font-medium text-foreground"
              >
                <FileText className="size-3.5 text-primary shrink-0" />
                <span className="max-w-[160px] truncate">{att.name}</span>
                <span className="text-[10px] text-muted-foreground">
                  ({att.sizeLabel})
                </span>
                {onRemoveAttachment && (
                  <button
                    type="button"
                    onClick={() => onRemoveAttachment(idx)}
                    aria-label={`Remove ${att.name}`}
                    className="text-muted-foreground hover:text-destructive cursor-pointer"
                  >
                    <X className="size-3" />
                  </button>
                )}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Controls Row */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,.pdf,.doc,.docx"
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                onAttachFiles?.(e.target.files);
              }
              e.target.value = "";
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Attach files"
            title="Attach files"
            className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors cursor-pointer"
          >
            <CloudUpload className="size-4" />
            <span className="hidden sm:inline">Attach files</span>
          </button>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3 ml-auto">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onCancel}
            className="h-9 px-4 sm:px-5 rounded-lg text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground"
          >
            CANCEL
          </Button>

          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={onSendMessage}
            trailingIcon={<ArrowRight className="size-3.5" />}
            className="h-9 px-4 sm:px-5 rounded-lg text-[10px] sm:text-[11px] font-bold uppercase tracking-wider shadow-xs"
          >
            SEND MESSAGE
          </Button>
        </div>
      </div>
    </div>
  );
}
