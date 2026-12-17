"use client";

import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Flag,
  Github,
  RotateCcw,
  Timer,
} from "lucide-react";
import { DemoStatusBadge } from "@/components/lab/demo-status-badge";
import { Button } from "@/components/ui/button";
import type { DemoStatus } from "@/data/lab";
import { cn } from "@/lib/utils";

export interface DemoFrameProps {
  title: string;
  status?: DemoStatus;
  description?: string;
  backHref?: string;
  backLabel?: string;
  githubUrl?: string;
  reportUrl?: string;
  onReset?: () => void;
  resetLabel?: string;
  /** Epoch milliseconds. When set, a countdown is shown and onExpire fires once. */
  expiresAt?: number | null;
  onExpire?: () => void;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}

function formatRemaining(ms: number) {
  const totalSeconds = Math.ceil(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

const LINK_BUTTON_CLASSES =
  "inline-flex h-7 items-center gap-1.5 rounded-md border border-border px-2 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const FOCUS_RING_CLASSES =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export function DemoFrame({
  title,
  status,
  description,
  backHref,
  backLabel = "Back",
  githubUrl,
  reportUrl,
  onReset,
  resetLabel = "Reset",
  expiresAt,
  onExpire,
  actions,
  children,
  className,
  bodyClassName,
}: DemoFrameProps) {
  const [now, setNow] = useState<number | null>(null);
  const onExpireRef = useRef(onExpire);
  const firedForExpiryRef = useRef<number | null>(null);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    if (!expiresAt) return;

    const update = () => setNow(Date.now());
    const initial = window.setTimeout(update, 0);
    const id = window.setInterval(update, 1000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(id);
    };
  }, [expiresAt]);

  const remainingMs =
    expiresAt && now !== null ? Math.max(0, expiresAt - now) : null;

  useEffect(() => {
    if (
      expiresAt &&
      remainingMs === 0 &&
      firedForExpiryRef.current !== expiresAt
    ) {
      firedForExpiryRef.current = expiresAt;
      onExpireRef.current?.();
    }
  }, [expiresAt, remainingMs]);

  const timer =
    expiresAt && remainingMs !== null ? (
      <span
        className={cn(
          "inline-flex h-7 items-center gap-1.5 rounded-full border border-border px-2 text-[11px] tabular-nums text-muted-foreground",
          remainingMs <= 60_000 && "border-amber-500/40 text-amber-700 dark:text-amber-300",
        )}
        title="Time remaining in this session"
      >
        <Timer className="size-3" aria-hidden />
        {remainingMs > 0
          ? `Expires in ${formatRemaining(remainingMs)}`
          : "Expired"}
      </span>
    ) : null;

  return (
    <section
      aria-label={title}
      className={cn(
        "overflow-hidden rounded-xl border border-border bg-card",
        className,
      )}
    >
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border bg-muted/30 px-4 py-3">
        <div className="flex min-w-0 flex-col gap-1">
          {backHref && (
            <Link
              href={backHref}
              className={cn(
                "inline-flex w-fit items-center gap-1 text-[11px] text-muted-foreground transition-colors hover:text-foreground",
                FOCUS_RING_CLASSES,
              )}
            >
              <ArrowLeft className="size-3" aria-hidden />
              {backLabel}
            </Link>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-sm font-semibold">{title}</h2>
            {status && <DemoStatusBadge status={status} />}
          </div>
          {description && (
            <p className="text-xs text-muted-foreground">{description}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {timer}
          {actions}
          {githubUrl && (
            <a
              href={githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={LINK_BUTTON_CLASSES}
              aria-label={`View ${title} source on GitHub`}
            >
              <Github className="size-3.5" aria-hidden />
              <span className="sr-only sm:not-sr-only">Source</span>
            </a>
          )}
          {reportUrl && (
            <a
              href={reportUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={LINK_BUTTON_CLASSES}
              aria-label={`Report a problem with ${title}`}
            >
              <Flag className="size-3.5" aria-hidden />
              <span className="sr-only sm:not-sr-only">Report</span>
            </a>
          )}
          {onReset && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onReset}
              className="h-7 gap-1.5 text-xs"
            >
              <RotateCcw className="size-3.5" aria-hidden />
              {resetLabel}
            </Button>
          )}
        </div>
      </header>

      <div className={cn("p-4", bodyClassName)}>{children}</div>
    </section>
  );
}
