"use client";

import {
  Clock,
  Cpu,
  Inbox,
  MessageSquare,
  Send,
  Settings,
  ShieldAlert,
} from "lucide-react";
import type { HopId } from "@/lib/lab/always-on/machine";
import { cn } from "@/lib/utils";

const FLOW: ReadonlyArray<{
  id: HopId;
  label: string;
  icon: typeof MessageSquare;
}> = [
  { id: "telegram", label: "Telegram", icon: MessageSquare },
  { id: "inbox", label: "Inbox", icon: Inbox },
  { id: "worker", label: "Worker", icon: Settings },
  { id: "runner", label: "Runner", icon: Cpu },
  { id: "outbox", label: "Outbox", icon: Send },
];

const HOP_LABELS: Record<HopId, string> = {
  telegram: "Telegram",
  inbox: "Inbox",
  worker: "Worker",
  runner: "Runner",
  outbox: "Outbox",
  scheduler: "Scheduler",
};

export interface ArchitectureDiagramProps {
  activeHop: HopId;
  hasPendingApproval: boolean;
  className?: string;
}

export function ArchitectureDiagram({
  activeHop,
  hasPendingApproval,
  className,
}: ArchitectureDiagramProps) {
  return (
    <section
      aria-label={`Agent architecture — active hop: ${HOP_LABELS[activeHop]}`}
      className={cn(
        "flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-card p-3",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-semibold text-foreground">
          Architecture
        </h3>
        <span
          role="status"
          aria-live="polite"
          className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-300"
        >
          <span className="size-1.5 rounded-full bg-current" aria-hidden />
          Active hop: {HOP_LABELS[activeHop]}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {FLOW.map((node, index) => {
          const Icon = node.icon;
          const isActive = node.id === activeHop;
          return (
            <div key={node.id} className="flex items-center gap-1.5">
              <div
                aria-current={isActive ? "step" : undefined}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors",
                  isActive
                    ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200"
                    : "border-border bg-background text-muted-foreground",
                )}
              >
                <Icon className="size-3.5" aria-hidden />
                {node.label}
              </div>
              {index < FLOW.length - 1 && (
                <span className="text-xs text-muted-foreground" aria-hidden>
                  →
                </span>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
          Side systems
        </span>
        <div
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-medium",
            activeHop === "scheduler"
              ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200"
              : "border-border bg-background text-muted-foreground",
          )}
        >
          <Clock className="size-3.5" aria-hidden />
          Scheduler / cron
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2 py-1 text-[11px] font-medium text-muted-foreground">
          <Inbox className="size-3.5" aria-hidden />
          Memory files
        </div>
        <div
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-medium",
            hasPendingApproval
              ? "border-amber-500/50 bg-amber-500/15 text-amber-800 dark:text-amber-200"
              : "border-border bg-background text-muted-foreground",
          )}
        >
          <ShieldAlert className="size-3.5" aria-hidden />
          Approvals {hasPendingApproval ? "· pending" : "· clear"}
        </div>
      </div>
    </section>
  );
}
