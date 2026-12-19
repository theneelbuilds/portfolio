"use client";

import { Fragment } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  GitBranch,
  Search,
  SquareTerminal,
  Waypoints,
} from "lucide-react";
import type { RlmCell, RlmRun, RlmTrace } from "@/lib/lab/rlm/trace";
import {
  describeCell,
  formatCompactTokens,
  formatUsd,
} from "@/lib/lab/rlm/trace";
import { cn } from "@/lib/utils";

export interface RlmTimelineProps {
  trace: RlmTrace;
  /** Index into trace.sequence that is currently active. */
  activeIndex: number;
  onSelectIndex: (index: number) => void;
  className?: string;
}

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

function cellKind(cell: RlmCell): "probe" | "repl" | "final" | "error" {
  if (cell.hasFinalResult) return "final";
  if (cell.hasError) return "error";
  if (cell.isProbe) return "probe";
  return "repl";
}

const CELL_META = {
  probe: {
    label: "Probe",
    icon: Search,
    accent: "border-border bg-muted text-muted-foreground",
  },
  repl: {
    label: "REPL",
    icon: SquareTerminal,
    accent:
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  },
  final: {
    label: "Final",
    icon: CheckCircle2,
    accent:
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  },
  error: {
    label: "Error",
    icon: AlertTriangle,
    accent: "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300",
  },
} as const;

function RunGroup({
  run,
  indexById,
  activeIndex,
  onSelectIndex,
  level,
}: {
  run: RlmRun;
  indexById: Map<string, number>;
  activeIndex: number;
  onSelectIndex: (index: number) => void;
  level: number;
}) {
  const sequencePositions = run.cells.map((cell) => indexById.get(cell.id) ?? -1);
  let insertChildrenAfter = run.cells.length - 1;
  if (run.children.length > 0) {
    const delegateIndex = run.cells.findIndex((cell) =>
      /\b(?:batch_)?llm_query\s*\(/.test(cell.code),
    );
    insertChildrenAfter =
      delegateIndex >= 0
        ? delegateIndex
        : run.cells.length > 0
          ? run.cells.length - 1
          : -1;
  }

  const RunIcon = run.depth === 0 ? Waypoints : GitBranch;

  function renderCellButton(cell: RlmCell, index: number) {
    const sequenceIndex = sequencePositions[index];
    const kind = cellKind(cell);
    const meta = CELL_META[kind];
    const Icon = meta.icon;
    const isActive = sequenceIndex === activeIndex;
    const isRevealed = sequenceIndex >= 0 && sequenceIndex <= activeIndex;
    const title = describeCell(cell);
    const tokenLabel =
      cell.usage.totalTokens > 0
        ? `${formatCompactTokens(cell.usage.totalTokens)} tok`
        : null;
    const costLabel = cell.usage.costUsd > 0 ? formatUsd(cell.usage.costUsd) : null;

    return (
      <button
        type="button"
        onClick={() => {
          if (sequenceIndex >= 0) onSelectIndex(sequenceIndex);
        }}
        aria-current={isActive ? "step" : undefined}
        className={cn(
          "flex w-full items-start gap-2 rounded-lg border px-2 py-1.5 text-left transition-colors",
          FOCUS_RING,
          isActive
            ? "border-foreground/30 bg-accent text-accent-foreground ring-1 ring-foreground/10"
            : "border-transparent hover:bg-accent/60",
          !isRevealed && "opacity-55",
        )}
      >
        <span
          className={cn(
            "mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded border",
            meta.accent,
          )}
          aria-hidden
        >
          <Icon className="size-3" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
              {meta.label}
            </span>
            <span className="text-[10px] tabular-nums text-muted-foreground">
              step {cell.step}
            </span>
            {isActive && (
              <span className="rounded-full border border-foreground/20 px-1.5 text-[9px] font-medium uppercase tracking-wide text-foreground">
                now
              </span>
            )}
          </span>
          <span className="mt-0.5 block text-xs leading-snug text-foreground">
            {title}
          </span>
          {(tokenLabel || costLabel) && (
            <span className="mt-0.5 block text-[10px] tabular-nums text-muted-foreground">
              {[tokenLabel, costLabel].filter(Boolean).join(" · ")}
            </span>
          )}
        </span>
      </button>
    );
  }

  return (
    <div
      className={cn(
        "flex flex-col gap-1.5",
        level > 0 && "ml-2 border-l-2 border-border pl-2.5",
      )}
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 px-2 py-1">
        <RunIcon
          className={cn(
            "size-3.5 shrink-0",
            run.depth === 0
              ? "text-violet-600 dark:text-violet-300"
              : "text-amber-600 dark:text-amber-300",
          )}
          aria-hidden
        />
        <span className="text-xs font-semibold text-foreground">{run.label}</span>
        <span className="rounded border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground">
          depth {run.depth}
        </span>
        <span className="text-[10px] text-muted-foreground">
          {run.cells.length} cell{run.cells.length === 1 ? "" : "s"}
          {run.children.length > 0 &&
            ` · ${run.children.length} subagent${run.children.length === 1 ? "" : "s"}`}
        </span>
      </div>

      <ol className="flex flex-col gap-1">
        {run.cells.map((cell, index) => (
          <Fragment key={cell.id}>
            <li>{renderCellButton(cell, index)}</li>
            {index === insertChildrenAfter && run.children.length > 0 && (
              <li>
                <ol className="flex flex-col gap-1.5">
                  {run.children.map((child) => (
                    <li key={child.runId}>
                      <RunGroup
                        run={child}
                        indexById={indexById}
                        activeIndex={activeIndex}
                        onSelectIndex={onSelectIndex}
                        level={level + 1}
                      />
                    </li>
                  ))}
                </ol>
              </li>
            )}
          </Fragment>
        ))}
        {run.cells.length === 0 && run.children.length > 0 && (
          <li>
            <ol className="flex flex-col gap-1.5">
              {run.children.map((child) => (
                <li key={child.runId}>
                  <RunGroup
                    run={child}
                    indexById={indexById}
                    activeIndex={activeIndex}
                    onSelectIndex={onSelectIndex}
                    level={level + 1}
                  />
                </li>
              ))}
            </ol>
          </li>
        )}
      </ol>
    </div>
  );
}

export function RlmTimeline({
  trace,
  activeIndex,
  onSelectIndex,
  className,
}: RlmTimelineProps) {
  const indexById = new Map<string, number>();
  trace.sequence.forEach((cell, index) => indexById.set(cell.id, index));

  return (
    <section
      aria-label="Recursive trace timeline"
      className={cn(
        "flex min-w-0 flex-col gap-2 rounded-xl border border-border bg-card p-3",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-semibold text-foreground">Trace timeline</h3>
        <span className="text-[10px] tabular-nums text-muted-foreground">
          {trace.runs.length} agent{trace.runs.length === 1 ? "" : "s"} ·{" "}
          {trace.sequence.length} step{trace.sequence.length === 1 ? "" : "s"}
        </span>
      </div>

      {trace.roots.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground">
          No trace steps yet.
        </p>
      ) : (
        <div className="flex max-h-[30rem] flex-col gap-2 overflow-y-auto pr-1">
          {trace.roots.map((root) => (
            <RunGroup
              key={root.runId}
              run={root}
              indexById={indexById}
              activeIndex={activeIndex}
              onSelectIndex={onSelectIndex}
              level={0}
            />
          ))}
        </div>
      )}
    </section>
  );
}
