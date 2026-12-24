"use client";

import {
  Activity,
  Clock,
  Cpu,
  Database,
  Moon,
  ShieldCheck,
} from "lucide-react";
import {
  ENGINE_LABELS,
  formatClock,
  formatUptime,
  type AlwaysOnState,
  type AuditEntry,
  type EngineId,
} from "@/lib/lab/always-on/machine";
import { cn } from "@/lib/utils";

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const AUDIT_TONE_CLASSES: Record<AuditEntry["tone"], string> = {
  info: "border-border bg-background text-muted-foreground",
  approval: "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-200",
  success: "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200",
  denied: "border-red-500/30 bg-red-500/10 text-red-800 dark:text-red-200",
};

export interface OpsSidebarProps {
  state: AlwaysOnState;
  onEngineChange: (engine: EngineId) => void;
  className?: string;
}

export function OpsSidebar({
  state,
  onEngineChange,
  className,
}: OpsSidebarProps) {
  const queueDepth = state.inbox.filter((item) => item.state !== "done").length;
  const pendingApprovals = state.approvals.filter(
    (approval) => approval.status === "pending",
  ).length;
  const approvedCount = state.approvals.filter(
    (approval) => approval.status === "approved",
  ).length;
  const deniedCount = state.approvals.filter(
    (approval) => approval.status === "denied",
  ).length;
  const recentAudit = [...state.audit].reverse().slice(0, 8);
  const engines: readonly EngineId[] = ["claude-code", "opencode"];

  return (
    <aside
      aria-label="Operations sidebar"
      className={cn(
        "flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-card p-3",
        className,
      )}
    >
      <div className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold text-foreground">Engine</h3>
        <div
          role="group"
          aria-label="Agent engine"
          className="inline-flex w-fit rounded-lg border border-border bg-background p-0.5"
        >
          {engines.map((engine) => (
            <button
              key={engine}
              type="button"
              aria-pressed={state.engine === engine}
              onClick={() => onEngineChange(engine)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium transition-colors",
                FOCUS_RING,
                state.engine === engine
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Cpu className="size-3.5" aria-hidden />
              {ENGINE_LABELS[engine]}
            </button>
          ))}
        </div>
        <p className="text-[10px] leading-relaxed text-muted-foreground">
          Both brains are simulated; no model call happens in this demo.
        </p>
      </div>

      <dl className="grid grid-cols-2 gap-2">
        <div className="rounded-lg border border-border bg-background p-2.5">
          <dt className="flex items-center gap-1 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
            <Database className="size-3" aria-hidden />
            Queue depth
          </dt>
          <dd className="mt-1 text-lg font-semibold tabular-nums text-foreground">
            {queueDepth}
          </dd>
        </div>
        <div className="rounded-lg border border-border bg-background p-2.5">
          <dt className="flex items-center gap-1 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
            <Clock className="size-3" aria-hidden />
            Next timer
          </dt>
          <dd className="mt-1 text-xs leading-snug text-foreground">
            {state.nextTimerMinute !== null
              ? `${formatClock(state.nextTimerMinute)} · ${state.nextTimerLabel ?? "Reminder"}`
              : "None scheduled"}
          </dd>
        </div>
        <div className="rounded-lg border border-border bg-background p-2.5">
          <dt className="flex items-center gap-1 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
            <Moon className="size-3" aria-hidden />
            Last dream
          </dt>
          <dd className="mt-1 text-xs leading-snug text-foreground">
            {state.dream.date}
          </dd>
        </div>
        <div className="rounded-lg border border-border bg-background p-2.5">
          <dt className="flex items-center gap-1 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
            <Activity className="size-3" aria-hidden />
            Uptime
          </dt>
          <dd className="mt-1 text-xs leading-snug tabular-nums text-foreground">
            {formatUptime(state.clockMinute)}
          </dd>
        </div>
      </dl>

      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-background p-2.5 text-[11px]">
        <span className="inline-flex items-center gap-1 font-medium text-amber-700 dark:text-amber-300">
          <ShieldCheck className="size-3.5" aria-hidden />
          Approvals
        </span>
        <span className="text-muted-foreground">
          {pendingApprovals} pending · {approvedCount} approved · {deniedCount}{" "}
          denied
        </span>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold text-foreground">Audit log</h3>
          <span className="text-[10px] text-muted-foreground">newest first</span>
        </div>
        {recentAudit.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-2.5 text-[11px] text-muted-foreground">
            No actions yet. Run a scenario to populate the log.
          </p>
        ) : (
          <ol className="flex max-h-44 flex-col gap-1 overflow-y-auto pr-1">
            {recentAudit.map((entry) => (
              <li
                key={entry.id}
                className={cn(
                  "flex items-start gap-2 rounded-md border px-2 py-1 text-[11px] leading-snug",
                  AUDIT_TONE_CLASSES[entry.tone],
                )}
              >
                <span className="shrink-0 tabular-nums opacity-70">
                  {formatClock(entry.atMinute)}
                </span>
                <span className="min-w-0 break-words">{entry.message}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </aside>
  );
}
