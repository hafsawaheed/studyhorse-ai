"use client";

import { FileText, ImageIcon, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PendingAttachment } from "@/lib/types";

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function UploadPreview({ attachments, onRemove }: { attachments: PendingAttachment[]; onRemove: (id: string) => void }) {
  if (!attachments.length) return null;

  return (
    <div className="flex flex-wrap gap-2" aria-label="Selected attachments">
      {attachments.map((attachment) => (
        <div key={attachment.id} className="flex max-w-full items-center gap-2 rounded-xl border bg-muted/50 p-2 pr-1 text-sm">
          {attachment.previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={attachment.previewUrl} alt="" className="h-10 w-10 rounded-lg object-cover" />
          ) : attachment.file.type.startsWith("image/") ? (
            <ImageIcon className="h-5 w-5 text-muted-foreground" />
          ) : (
            <FileText className="h-5 w-5 text-muted-foreground" />
          )}
          <div className="min-w-0">
            <p className="max-w-48 truncate font-medium">{attachment.file.name}</p>
            <p className="text-xs text-muted-foreground">{formatBytes(attachment.file.size)}</p>
          </div>
          <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={() => onRemove(attachment.id)} aria-label={`Remove ${attachment.file.name}`}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      ))}
    </div>
  );
}
