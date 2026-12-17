"use client";

import type { ReactNode } from "react";
import {
  AlertTriangle,
  Bot,
  Info,
  RotateCcw,
  UserRound,
} from "lucide-react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type ChatRole = "user" | "assistant" | "system";

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  model?: string;
  /** Shows a streaming cursor while true. */
  pending?: boolean;
  error?: string;
  timestamp?: string;
}

export interface ChatProps {
  messages: readonly ChatMessage[];
  onRetry?: (messageId: string) => void;
  emptyState?: ReactNode;
  ariaLabel?: string;
  className?: string;
}

const MARKDOWN_COMPONENTS = {
  p: ({ children }: { children?: ReactNode }) => (
    <p className="mb-2 last:mb-0">{children}</p>
  ),
  ul: ({ children }: { children?: ReactNode }) => (
    <ul className="mb-2 list-disc pl-5 last:mb-0">{children}</ul>
  ),
  ol: ({ children }: { children?: ReactNode }) => (
    <ol className="mb-2 list-decimal pl-5 last:mb-0">{children}</ol>
  ),
  a: ({ href, children }: { href?: string; children?: ReactNode }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="underline underline-offset-2"
    >
      {children}
    </a>
  ),
  pre: ({ children }: { children?: ReactNode }) => (
    <pre className="my-2 overflow-x-auto rounded-lg border border-border bg-background p-3 font-mono text-xs leading-relaxed last:mb-0">
      {children}
    </pre>
  ),
  code: ({
    className,
    children,
  }: {
    className?: string;
    children?: ReactNode;
  }) => {
    const isBlock = Boolean(className?.includes("language-"));
    return (
      <code
        className={cn(
          "font-mono text-xs",
          isBlock
            ? className
            : "rounded bg-background/80 px-1 py-0.5 text-[0.85em]",
        )}
      >
        {children}
      </code>
    );
  },
};

const ROLE_META: Record<
  ChatRole,
  { label: string; icon: typeof Bot }
> = {
  user: { label: "You", icon: UserRound },
  assistant: { label: "Assistant", icon: Bot },
  system: { label: "System", icon: Info },
};

export function Chat({
  messages,
  onRetry,
  emptyState,
  ariaLabel = "Chat transcript",
  className,
}: ChatProps) {
  return (
    <div
      role="log"
      aria-live="polite"
      aria-relevant="additions text"
      aria-label={ariaLabel}
      className={cn("flex flex-col gap-4", className)}
    >
      {messages.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
          {emptyState ?? "No messages yet."}
        </div>
      ) : (
        messages.map((message) => {
          const isUser = message.role === "user";
          const isSystem = message.role === "system";
          const meta = ROLE_META[message.role];
          const Icon = meta.icon;

          return (
            <div
              key={message.id}
              className={cn(
                "flex flex-col gap-1",
                isUser ? "items-end" : "items-start",
              )}
            >
              <div
                className={cn(
                  "flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground",
                  isUser && "flex-row-reverse",
                )}
              >
                <span className="inline-flex items-center gap-1 font-medium">
                  <Icon className="size-3.5" aria-hidden />
                  {meta.label}
                </span>
                {message.model && (
                  <span className="rounded-full border border-border px-1.5 py-0.5 font-mono text-[10px]">
                    {message.model}
                  </span>
                )}
                {message.timestamp && (
                  <span className="tabular-nums">{message.timestamp}</span>
                )}
              </div>

              <div
                className={cn(
                  "max-w-[92%] rounded-xl border px-3.5 py-2.5 text-sm leading-relaxed",
                  isUser
                    ? "border-primary/20 bg-primary text-primary-foreground"
                    : isSystem
                      ? "border-border bg-background text-muted-foreground"
                      : "border-border bg-muted/40 text-foreground",
                )}
              >
                {message.error ? (
                  <div className="flex flex-col gap-2.5">
                    <p className="flex items-start gap-2 text-xs leading-relaxed text-red-700 dark:text-red-300">
                      <AlertTriangle
                        className="mt-0.5 size-3.5 shrink-0"
                        aria-hidden
                      />
                      <span>{message.error}</span>
                    </p>
                    {onRetry && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => onRetry(message.id)}
                        className="h-7 w-fit gap-1.5 text-xs"
                        aria-label="Retry this response"
                      >
                        <RotateCcw className="size-3.5" aria-hidden />
                        Retry
                      </Button>
                    )}
                  </div>
                ) : isUser ? (
                  <p className="whitespace-pre-wrap break-words">
                    {message.content}
                  </p>
                ) : (
                  <div className="break-words">
                    <Markdown
                      remarkPlugins={[remarkGfm]}
                      components={MARKDOWN_COMPONENTS}
                    >
                      {message.content}
                    </Markdown>
                    {message.pending && (
                      <>
                        <span
                          className="ml-0.5 inline-block h-4 w-1.5 animate-pulse bg-current align-middle motion-reduce:animate-none"
                          aria-hidden
                        />
                        <span className="sr-only">Generating response…</span>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
