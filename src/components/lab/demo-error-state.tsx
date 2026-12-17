import type { ReactNode } from "react";
import {
  AlertTriangle,
  Clock,
  Coins,
  PowerOff,
  RotateCcw,
  TimerOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type DemoErrorKind =
  | "timeout"
  | "budget"
  | "disabled"
  | "error"
  | "expired";

const ERROR_META: Record<
  DemoErrorKind,
  { icon: typeof AlertTriangle; title: string; description: string }
> = {
  timeout: {
    icon: Clock,
    title: "This demo timed out",
    description:
      "The session took too long to respond. Try again or switch to the replay.",
  },
  budget: {
    icon: Coins,
    title: "Demo paused for today",
    description:
      "The free daily demo budget has been reached. Please come back tomorrow.",
  },
  disabled: {
    icon: PowerOff,
    title: "Demos are temporarily disabled",
    description:
      "The kill switch is on while I make changes. Check back soon.",
  },
  error: {
    icon: AlertTriangle,
    title: "Something went wrong",
    description:
      "The demo hit an unexpected error. Resetting usually fixes it.",
  },
  expired: {
    icon: TimerOff,
    title: "Session expired",
    description:
      "Live sessions are short by design. Start a fresh one to continue.",
  },
};

export interface DemoErrorStateProps {
  kind?: DemoErrorKind;
  title?: string;
  description?: string;
  onRetry?: () => void;
  retryLabel?: string;
  action?: ReactNode;
  className?: string;
}

export function DemoErrorState({
  kind = "error",
  title,
  description,
  onRetry,
  retryLabel = "Try again",
  action,
  className,
}: DemoErrorStateProps) {
  const meta = ERROR_META[kind];
  const Icon = meta.icon;

  return (
    <div
      role={kind === "error" ? "alert" : "status"}
      className={cn(
        "flex flex-col items-center gap-3 rounded-xl border border-border bg-muted/20 px-4 py-6 text-center",
        className,
      )}
    >
      <span
        className="inline-flex size-9 items-center justify-center rounded-full border border-border bg-background text-muted-foreground"
        aria-hidden
      >
        <Icon className="size-4" />
      </span>
      <div className="flex flex-col gap-1">
        <p className="text-sm font-semibold text-foreground">
          {title ?? meta.title}
        </p>
        <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
          {description ?? meta.description}
        </p>
      </div>
      {onRetry ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRetry}
          className="h-8 gap-1.5 text-xs focus-visible:ring-2"
        >
          <RotateCcw className="size-3.5" aria-hidden />
          {retryLabel}
        </Button>
      ) : (
        action
      )}
    </div>
  );
}
