"use client";

import * as React from "react";
import { FileUp, Send, Square, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { UploadPreview } from "@/components/chat/upload-preview";
import {
  MAX_FILE_BYTES,
  MAX_FILES,
  MAX_QUESTION_CHARS,
  MAX_TOTAL_FILE_BYTES,
  resolveSupportedFileType,
} from "@/lib/constants";
import type { PendingAttachment, TutorMode } from "@/lib/types";
import { createId } from "@/lib/utils";

interface ComposerProps {
  value: string;
  onChange: (value: string) => void;
  attachments: PendingAttachment[];
  onAttachmentsChange: (attachments: PendingAttachment[]) => void;
  onSubmit: () => void;
  onStop: () => void;
  tutorMode: TutorMode;
  streaming: boolean;
  disabled?: boolean;
}

export function Composer({
  value,
  onChange,
  attachments,
  onAttachmentsChange,
  onSubmit,
  onStop,
  tutorMode,
  streaming,
  disabled,
}: ComposerProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const [error, setError] = React.useState<string | null>(null);

  function addFiles(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    const next = [...attachments];
    let totalBytes = next.reduce(
      (sum, attachment) => sum + attachment.file.size,
      0,
    );

    for (const file of Array.from(files)) {
      if (next.length >= MAX_FILES) {
        setError(`You can attach up to ${MAX_FILES} files.`);
        break;
      }
      const resolvedType = resolveSupportedFileType(file);
      if (!resolvedType) {
        setError(`${file.name} is not a supported image, PDF, or text file.`);
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        setError(
          `${file.name} is too large. Each file must be 3 MB or smaller.`,
        );
        continue;
      }
      if (totalBytes + file.size > MAX_TOTAL_FILE_BYTES) {
        setError("The combined attachment size must be 4 MB or smaller.");
        continue;
      }
      const previewUrl = resolvedType.startsWith("image/")
        ? URL.createObjectURL(file)
        : undefined;
      next.push({ id: createId("upload"), file, previewUrl });
      totalBytes += file.size;
    }

    onAttachmentsChange(next);
    if (inputRef.current) inputRef.current.value = "";
  }

  function removeAttachment(id: string) {
    const attachment = attachments.find((item) => item.id === id);
    if (attachment?.previewUrl) URL.revokeObjectURL(attachment.previewUrl);
    onAttachmentsChange(attachments.filter((item) => item.id !== id));
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      if (!streaming && !disabled) onSubmit();
    }
  }

  const canSubmit =
    Boolean(value.trim() || attachments.length) && !disabled && !streaming;

  return (
    <section
      className="glass-panel rounded-2xl p-3 shadow-soft"
      aria-label="Ask StudyHorse"
    >
      <div className="mb-2 flex items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>Selected mode</span>
          <Badge variant="secondary">{tutorMode}</Badge>
        </div>
        <span className="hidden text-xs text-muted-foreground sm:inline">
          Enter to send · Shift+Enter for a new line
        </span>
      </div>

      <UploadPreview attachments={attachments} onRemove={removeAttachment} />

      {error && (
        <div
          className="mt-2 flex items-start gap-2 rounded-xl border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          role="alert"
        >
          <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      <Textarea
        ref={textareaRef}
        value={value}
        onChange={(event) => {
          setError(null);
          onChange(event.target.value.slice(0, MAX_QUESTION_CHARS));
        }}
        onKeyDown={handleKeyDown}
        placeholder="Ask a homework question, paste your attempt, or add a file…"
        aria-label="Homework question"
        className="mt-2 min-h-[96px] max-h-[260px] resize-y border-0 bg-transparent px-2 py-2 text-base shadow-none focus-visible:ring-0"
        disabled={disabled}
      />

      <div className="flex items-center justify-between gap-2 border-t pt-3">
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,application/pdf,text/plain,text/markdown,text/csv,.md,.txt,.csv,.pdf"
            className="sr-only"
            onChange={(event) => addFiles(event.target.files)}
            aria-label="Upload homework file"
          />
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="gap-2"
                onClick={() => inputRef.current?.click()}
                disabled={
                  disabled || streaming || attachments.length >= MAX_FILES
                }
              >
                <FileUp className="h-4 w-4" />
                Add file
              </Button>
            </TooltipTrigger>
            <TooltipContent>Images, PDF, TXT, Markdown, or CSV</TooltipContent>
          </Tooltip>
          <span className="hidden text-xs text-muted-foreground sm:inline">
            {value.length.toLocaleString("en-US")}/
            {MAX_QUESTION_CHARS.toLocaleString("en-US")}
          </span>
        </div>

        {streaming ? (
          <Button
            type="button"
            variant="destructive"
            className="gap-2"
            onClick={onStop}
          >
            <Square className="h-4 w-4 fill-current" />
            Stop
          </Button>
        ) : (
          <Button
            type="button"
            className="gap-2"
            onClick={onSubmit}
            disabled={!canSubmit}
          >
            <Send className="h-4 w-4" />
            Ask StudyHorse
          </Button>
        )}
      </div>
    </section>
  );
}
