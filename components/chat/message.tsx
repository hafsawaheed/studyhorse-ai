"use client";

import * as React from "react";
import {
  Bot,
  Check,
  Copy,
  FileText,
  Lightbulb,
  RefreshCw,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  UserRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { MarkdownRenderer } from "@/components/markdown/markdown-renderer";
import type { ChatMessage, Feedback } from "@/lib/types";
import { cn, copyTextToClipboard } from "@/lib/utils";

interface MessageProps {
  message: ChatMessage;
  isLastAssistant: boolean;
  streaming?: boolean;
  onFeedback: (feedback: Feedback) => void;
  onRegenerate: () => void;
  onFollowUp: (prompt: string) => void;
  showPracticeAction: boolean;
}

function extractFormulas(text: string) {
  const block = Array.from(text.matchAll(/\$\$([\s\S]*?)\$\$/g)).map((match) =>
    match[1].trim(),
  );
  const inline = Array.from(text.matchAll(/(?<!\$)\$([^\n$]+?)\$(?!\$)/g)).map(
    (match) => match[1].trim(),
  );
  return [...block, ...inline].filter(Boolean);
}

export function Message({
  message,
  isLastAssistant,
  streaming,
  onFeedback,
  onRegenerate,
  onFollowUp,
  showPracticeAction,
}: MessageProps) {
  const isUser = message.role === "user";
  const [copied, setCopied] = React.useState(false);
  const [formulasCopied, setFormulasCopied] = React.useState(false);
  const formulas = React.useMemo(
    () => extractFormulas(message.content),
    [message.content],
  );

  async function copyText(text: string, formula = false) {
    await copyTextToClipboard(text);
    if (formula) {
      setFormulasCopied(true);
      window.setTimeout(() => setFormulasCopied(false), 1400);
    } else {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    }
  }

  return (
    <article
      className={cn(
        "group flex gap-3",
        isUser ? "justify-end" : "justify-start",
      )}
      aria-label={isUser ? "Student message" : "StudyHorse response"}
    >
      {!isUser && (
        <div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
          <Bot className="h-5 w-5" />
        </div>
      )}

      <div
        className={cn(
          "min-w-0",
          isUser
            ? "max-w-[88%] sm:max-w-[78%]"
            : "max-w-[calc(100%-3rem)] flex-1",
        )}
      >
        <div
          className={cn(
            "rounded-2xl border px-4 py-3 shadow-sm",
            isUser
              ? "rounded-br-md border-primary/20 bg-primary text-primary-foreground"
              : "rounded-bl-md bg-card/90",
            message.error && "border-destructive/30 bg-destructive/5",
          )}
        >
          {isUser ? (
            <p className="whitespace-pre-wrap text-sm leading-6 sm:text-base">
              {message.content}
            </p>
          ) : (
            <MarkdownRenderer content={message.content} />
          )}

          {message.attachments?.length ? (
            <div
              className={cn(
                "mt-3 flex flex-wrap gap-2 border-t pt-3",
                isUser ? "border-primary-foreground/20" : "border-border",
              )}
            >
              {message.attachments.map((attachment) => (
                <span
                  key={attachment.id}
                  className={cn(
                    "inline-flex max-w-full items-center gap-1.5 rounded-lg px-2 py-1 text-xs",
                    isUser ? "bg-primary-foreground/10" : "bg-muted",
                  )}
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span className="max-w-44 truncate">{attachment.name}</span>
                </span>
              ))}
            </div>
          ) : null}
        </div>

        {!isUser && !streaming && (
          <div className="mt-2 flex flex-wrap items-center gap-1 text-muted-foreground">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => copyText(message.content)}
                  aria-label="Copy answer"
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-emerald-500" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {copied ? "Copied" : "Copy answer"}
              </TooltipContent>
            </Tooltip>

            {formulas.length > 0 && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 gap-1.5"
                    onClick={() => copyText(formulas.join("\n\n"), true)}
                  >
                    {formulasCopied ? (
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                    ) : (
                      <span className="font-serif text-base">∑</span>
                    )}
                    Formulas
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  {formulasCopied ? "Copied" : "Copy formulas"}
                </TooltipContent>
              </Tooltip>
            )}

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className={cn(
                    "h-8 w-8",
                    message.feedback === "helpful" &&
                      "bg-emerald-500/10 text-emerald-600",
                  )}
                  onClick={() =>
                    onFeedback(
                      message.feedback === "helpful" ? null : "helpful",
                    )
                  }
                  aria-label="Mark answer helpful"
                >
                  <ThumbsUp className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Helpful</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className={cn(
                    "h-8 w-8",
                    message.feedback === "unhelpful" &&
                      "bg-destructive/10 text-destructive",
                  )}
                  onClick={() =>
                    onFeedback(
                      message.feedback === "unhelpful" ? null : "unhelpful",
                    )
                  }
                  aria-label="Mark answer unhelpful"
                >
                  <ThumbsDown className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Not helpful</TooltipContent>
            </Tooltip>

            {isLastAssistant && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={onRegenerate}
                    aria-label="Regenerate answer"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Regenerate</TooltipContent>
              </Tooltip>
            )}

            <Button
              variant="ghost"
              size="sm"
              className="h-8 gap-1.5"
              onClick={() =>
                onFollowUp(
                  "Show another method for the previous problem. Explain how and why it differs from the first method.",
                )
              }
            >
              <Sparkles className="h-3.5 w-3.5" />
              Another method
            </Button>
            {showPracticeAction && (
              <Button
                variant="ghost"
                size="sm"
                className="h-8 gap-1.5"
                onClick={() =>
                  onFollowUp(
                    "Give me one similar practice problem at the same difficulty. Do not show the answer until I try it.",
                  )
                }
              >
                <Lightbulb className="h-3.5 w-3.5" />
                Similar problem
              </Button>
            )}
          </div>
        )}
      </div>

      {isUser && (
        <div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
          <UserRound className="h-5 w-5" />
        </div>
      )}
    </article>
  );
}
