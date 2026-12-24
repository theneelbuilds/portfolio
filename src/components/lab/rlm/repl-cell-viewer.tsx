"use client";

import {
  AlertTriangle,
  CheckCircle2,
  SquareTerminal,
  Terminal,
} from "lucide-react";
import { PythonCodeBlock } from "@/components/lab/rlm/code-block";
import type { RlmCell, RlmRun } from "@/lib/lab/rlm/trace";
import {
  describeCell,
  formatTokenCount,
  formatUsd,
} from "@/lib/lab/rlm/trace";
import { cn } from "@/lib/utils";

export interface ReplCellViewerProps {
  cell: RlmCell | null;
  run?: RlmRun | null;
  className?: string;
}

function formatResult(result: unknown): string {
  if (typeof result === "string") {
    try {
      const parsed: unknown = JSON.parse(result);
      if (typeof parsed === "object" && parsed !== null) {
        return JSON.stringify(parsed, null, 2);
      }
    } catch {
      // Not JSON — show the raw string as captured.
    }
    return result;
  }
  try {
    const text = JSON.stringify(result, null, 2);
    return text ?? String(result);
  } catch {
    return String(result);
  }
}

export function ReplCellViewer({ cell, run, className }: ReplCellViewerProps) {
  if (!cell) {
    return (
      <section
        aria-label="REPL cell viewer"
        className={cn(
          "flex min-w-0 flex-col gap-2 rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground",
          className,
        )}
      >
        No cell selected yet. Start or step through the trace.
      </section>
    );
  }

  const badge = cell.hasFinalResult
    ? {
        label: "Final",
        icon: CheckCircle2,
        styles:
          "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
      }
    : cell.hasError
      ? {
          label: "Error",
          icon: AlertTriangle,
          styles: "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300",
        }
      : cell.isProbe
        ? {
            label: "Context probe",
            icon: Terminal,
            styles: "border-border bg-muted text-muted-foreground",
          }
        : {
            label: "REPL",
            icon: SquareTerminal,
            styles:
              "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
          };
  const BadgeIcon = badge.icon;
  const showStdout = Boolean(cell.stdout) || (!cell.stderr && !cell.hasFinalResult);

  return (
    <section
      aria-label="REPL cell viewer"
      className={cn(
        "flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-card p-3",
        className,
      )}
    >
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium",
                badge.styles,
              )}
            >
              <BadgeIcon className="size-3" aria-hidden />
              {badge.label}
            </span>
            <span className="text-[10px] text-muted-foreground">
              {run?.label ?? `depth ${cell.depth}`} · depth {cell.depth} · step{" "}
              {cell.step}
            </span>
          </div>
          <h3 className="mt-1 text-sm font-semibold text-foreground">
            {describeCell(cell)}
          </h3>
        </div>
        {(cell.usage.totalTokens > 0 || cell.usage.costUsd > 0) && (
          <span className="shrink-0 rounded-full border border-border bg-muted/40 px-2 py-0.5 text-[10px] tabular-nums text-muted-foreground">
            {formatTokenCount(cell.usage.totalTokens)} tokens ·{" "}
            {formatUsd(cell.usage.costUsd)}
          </span>
        )}
      </header>

      {cell.code && (
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
            Python cell
          </p>
          <PythonCodeBlock
            code={cell.code}
            ariaLabel={`Python cell for ${describeCell(cell)}`}
            className="max-h-72"
          />
        </div>
      )}

      {showStdout && (
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
            stdout
          </p>
          <pre
            tabIndex={0}
            aria-label="Cell stdout"
            className="max-h-48 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-border bg-muted/30 p-3 font-mono text-[11px] leading-relaxed text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            {cell.stdout || "(no stdout)"}
          </pre>
        </div>
      )}

      {cell.stderr && (
        <div className="flex min-w-0 flex-col gap-1">
          <p className="flex items-center gap-1 text-[10px] font-medium uppercase tracking-wide text-red-700 dark:text-red-300">
            <AlertTriangle className="size-3" aria-hidden />
            stderr
          </p>
          <pre
            tabIndex={0}
            aria-label="Cell stderr"
            className="max-h-56 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-red-500/30 bg-red-500/10 p-3 font-mono text-[11px] leading-relaxed text-red-800 dark:text-red-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            {cell.stderr}
          </pre>
        </div>
      )}

      {cell.hasFinalResult && (
        <div className="flex min-w-0 flex-col gap-1">
          <p className="flex items-center gap-1 text-[10px] font-medium uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="size-3" aria-hidden />
            FINAL result · schema validated
          </p>
          <pre
            tabIndex={0}
            aria-label="Schema-validated FINAL result"
            className="max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 font-mono text-[11px] leading-relaxed text-emerald-900 dark:text-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            {formatResult(cell.finalResult)}
          </pre>
        </div>
      )}
    </section>
  );
}
