"use client";

import * as React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeHighlight from "rehype-highlight";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn, copyTextToClipboard } from "@/lib/utils";

function nodeText(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) return nodeText(node.props.children);
  return "";
}

function CopyablePre({ children }: { children?: React.ReactNode }) {
  const [copied, setCopied] = React.useState(false);
  const text = nodeText(children).replace(/\n$/, "");

  async function copy() {
    await copyTextToClipboard(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="group relative my-4">
      <Button
        type="button"
        variant="secondary"
        size="sm"
        className="absolute right-2 top-2 z-10 h-8 gap-1.5 bg-slate-800/90 text-slate-100 opacity-0 shadow-sm hover:bg-slate-700 group-hover:opacity-100 focus:opacity-100"
        onClick={copy}
        aria-label="Copy code block"
      >
        {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
        {copied ? "Copied" : "Copy"}
      </Button>
      <pre>{children}</pre>
    </div>
  );
}

function MarkdownChunk({ children }: { children: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm, remarkMath]}
      rehypePlugins={[rehypeKatex, rehypeHighlight]}
      components={{
        pre: ({ children: preChildren }) => <CopyablePre>{preChildren}</CopyablePre>,
        a: ({ href, children: linkChildren, ...props }) => (
          <a href={href} target="_blank" rel="noreferrer noopener" {...props}>{linkChildren}</a>
        ),
        img: ({ alt }) => (
          <span className="my-3 block rounded-lg border border-dashed px-3 py-2 text-sm text-muted-foreground">
            External image omitted{alt ? `: ${alt}` : "."}
          </span>
        ),
      }}
    >
      {children}
    </ReactMarkdown>
  );
}

function splitDetails(markdown: string) {
  const result: Array<{ type: "markdown" | "details"; content: string; title?: string }> = [];
  const expression = /\[details(?::([^\]]+))?\]([\s\S]*?)\[\/details\]/gi;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = expression.exec(markdown))) {
    if (match.index > lastIndex) result.push({ type: "markdown", content: markdown.slice(lastIndex, match.index) });
    result.push({ type: "details", title: match[1]?.trim() || "Detailed explanation", content: match[2].trim() });
    lastIndex = expression.lastIndex;
  }

  if (lastIndex < markdown.length) result.push({ type: "markdown", content: markdown.slice(lastIndex) });
  return result.length ? result : [{ type: "markdown" as const, content: markdown }];
}

export function MarkdownRenderer({ content, className }: { content: string; className?: string }) {
  const parts = React.useMemo(() => splitDetails(content), [content]);

  return (
    <div className={cn("message-prose", className)}>
      {parts.map((part, index) =>
        part.type === "details" ? (
          <details key={`${part.type}-${index}`}>
            <summary>{part.title}</summary>
            <div className="pt-2"><MarkdownChunk>{part.content}</MarkdownChunk></div>
          </details>
        ) : (
          <MarkdownChunk key={`${part.type}-${index}`}>{part.content}</MarkdownChunk>
        ),
      )}
    </div>
  );
}
