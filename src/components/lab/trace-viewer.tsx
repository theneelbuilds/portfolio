"use client";

import { useId, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  AlertTriangle,
  Brain,
  CheckCircle2,
  ChevronDown,
  GitBranch,
  ListTodo,
  ShieldAlert,
  SquareTerminal,
  Wrench,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type TraceStepKind =
  | "thought"
  | "tool"
  | "repl"
  | "subagent"
  | "result"
  | "error"
  | "permission"
  | "todo";

export interface TraceStep {
  id: string;
  kind: TraceStepKind;
  title: string;
  content?: string;
  toolName?: string;
  input?: string;
  output?: string;
  meta?: string;
  tokens?: number;
  costUsd?: number;
  children?: readonly TraceStep[];
  defaultOpen?: boolean;
}

export interface TraceStats {
  tokens?: number;
  costUsd?: number;
  calls?: number;
  depth?: number;
}

export interface TraceViewerProps {
  steps: readonly TraceStep[];
  stats?: TraceStats;
  activeIndex?: number;
  onActiveIndexChange?: (index: number) => void;
  className?: string;
}

const KIND_META: Record<
  TraceStepKind,
  { label: string; icon: LucideIcon; accent: string }
> = {
  thought: {
    label: "Thought",
    icon: Brain,
    accent:
      "border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300",
  },
  tool: {
    label: "Tool call",
    icon: Wrench,
    accent: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  },
  repl: {
    label: "REPL",
    icon: SquareTerminal,
    accent:
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  },
  subagent: {
    label: "Subagent",
    icon: GitBranch,
    accent:
      "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  },
  result: {
    label: "Result",
    icon: CheckCircle2,
    accent:
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  },
  error: {
    label: "Error",
    icon: AlertTriangle,
    accent: "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300",
  },
  permission: {
    label: "Permission",
    icon: ShieldAlert,
    accent:
      "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  },
  todo: {
    label: "Todo",
    icon: ListTodo,
    accent: "border-border bg-muted text-muted-foreground",
  },
};

function formatTokens(tokens: number) {
  if (tokens >= 1_000_000) return `${(tokens / 1_000_000).toFixed(2)}M`;
  if (tokens >= 1_000) return `${(tokens / 1_000).toFixed(1)}k`;
  return tokens.toString();
}

function formatCost(costUsd: number) {
  if (costUsd === 0) return "$0.00";
  if (costUsd < 0.01) return `$${costUsd.toFixed(4)}`;
  return `$${costUsd.toFixed(2)}`;
}

function TraceStepItem({
  step,
  isActive,
  onSelect,
  depth = 0,
}: {
  step: TraceStep;
  isActive: boolean;
  onSelect: () => void;
  depth?: number;
}) {
  const [open, setOpen] = useState<boolean | null>(
    step.defaultOpen ? true : null,
  );
  const contentId = useId();
  const isOpen = open ?? isActive;
  const meta = KIND_META[step.kind];
  const Icon = meta.icon;

  return (
    <li>
      <div
        className={cn(
          "rounded-lg border bg-card transition-colors",
          isActive ? "border-foreground/30 ring-1 ring-foreground/10" : "border-border",
          step.kind === "tool" && "bg-muted/20",
        )}
      >
        <button
          type="button"
          onClick={() => {
            setOpen(!isOpen);
            onSelect();
          }}
          aria-expanded={isOpen}
          aria-controls={contentId}
          className="flex w-full items-start gap-2.5 rounded-lg p-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          <span
            className={cn(
              "mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-md border",
              meta.accent,
            )}
            aria-hidden
          >
            <Icon className="size-3.5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                {meta.label}
              </span>
              {step.toolName && (
                <span className="rounded border border-border px-1.5 py-0.5 font-mono text-[10px] text-foreground">
                  {step.toolName}
                </span>
              )}
              {step.meta && (
                <span className="text-[10px] text-muted-foreground">
                  {step.meta}
                </span>
              )}
              {depth > 0 && (
                <span className="text-[10px] text-muted-foreground">
                  depth {depth}
                </span>
              )}
            </span>
            <span className="mt-0.5 block text-sm font-medium text-foreground">
              {step.title}
            </span>
            {(step.tokens != null || step.costUsd != null) && (
              <span className="mt-1 block text-[11px] tabular-nums text-muted-foreground">
                {step.tokens != null && `${step.tokens.toLocaleString()} tokens`}
                {step.tokens != null && step.costUsd != null && " · "}
                {step.costUsd != null && formatCost(step.costUsd)}
              </span>
            )}
          </span>
          <ChevronDown
            className={cn(
              "mt-1 size-4 shrink-0 text-muted-foreground transition-transform",
              isOpen && "rotate-180",
            )}
            aria-hidden
          />
        </button>

        {isOpen && (
          <div
            id={contentId}
            className="flex flex-col gap-3 border-t border-border px-3 py-3 text-xs"
          >
            {step.content && (
              <p className="whitespace-pre-wrap leading-relaxed text-muted-foreground">
                {step.content}
              </p>
            )}
            {step.input && (
              <div>
                <p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                  Input
                </p>
                <pre className="overflow-x-auto rounded-md border border-border bg-muted/40 p-2 font-mono text-[11px] leading-relaxed text-foreground">
                  {step.input}
                </pre>
              </div>
            )}
            {step.output && (
              <div>
                <p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                  Output
                </p>
                <pre className="overflow-x-auto rounded-md border border-border bg-muted/40 p-2 font-mono text-[11px] leading-relaxed text-foreground">
                  {step.output}
                </pre>
              </div>
            )}
            {step.children && step.children.length > 0 && (
              <ol className="flex flex-col gap-2 border-l-2 border-border pl-2">
                {step.children.map((child) => (
                  <TraceStepItem
                    key={child.id}
                    step={child}
                    isActive={false}
                    onSelect={onSelect}
                    depth={depth + 1}
                  />
                ))}
              </ol>
            )}
          </div>
        )}
      </div>
    </li>
  );
}

export function TraceViewer({
  steps,
  stats,
  activeIndex,
  onActiveIndexChange,
  className,
}: TraceViewerProps) {
  const [internalIndex, setInternalIndex] = useState(0);
  const scrubberId = useId();
  const isControlled = activeIndex !== undefined;
  const currentIndex = isControlled ? activeIndex : internalIndex;
  const safeIndex =
    steps.length === 0
      ? 0
      : Math.min(Math.max(currentIndex, 0), steps.length - 1);

  function selectIndex(index: number) {
    if (!isControlled) setInternalIndex(index);
    onActiveIndexChange?.(index);
  }

  const statChips: string[] = [];
  if (stats?.tokens != null) statChips.push(`${formatTokens(stats.tokens)} tokens`);
  if (stats?.costUsd != null) statChips.push(formatCost(stats.costUsd));
  if (stats?.calls != null) statChips.push(`${stats.calls} calls`);
  if (stats?.depth != null) statChips.push(`depth ${stats.depth}`);

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      {statChips.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Trace budget counters">
          {statChips.map((chip) => (
            <li
              key={chip}
              className="rounded-full border border-border bg-muted/40 px-2.5 py-1 text-[11px] tabular-nums text-muted-foreground"
            >
              {chip}
            </li>
          ))}
        </ul>
      )}

      {steps.length > 1 && (
        <div className="flex flex-col gap-1.5 rounded-lg border border-border bg-muted/20 px-3 py-2.5">
          <div className="flex items-center gap-3">
            <label
              htmlFor={scrubberId}
              className="shrink-0 text-[11px] font-medium text-muted-foreground"
            >
              Timeline
            </label>
            <input
              id={scrubberId}
              type="range"
              min={0}
              max={steps.length - 1}
              step={1}
              value={safeIndex}
              onChange={(event) => selectIndex(Number(event.target.value))}
              aria-label="Timeline position"
              aria-valuetext={`Step ${safeIndex + 1} of ${steps.length}: ${steps[safeIndex]?.title ?? ""}`}
              className="h-1.5 w-full cursor-pointer accent-foreground"
            />
            <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
              {safeIndex + 1}/{steps.length}
            </span>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Active: <span className="text-foreground">{steps[safeIndex]?.title}</span>
          </p>
        </div>
      )}

      {steps.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
          No trace steps yet.
        </div>
      ) : (
        <ol className="flex flex-col gap-2">
          {steps.map((step, index) => (
            <TraceStepItem
              key={step.id}
              step={step}
              isActive={index === safeIndex}
              onSelect={() => selectIndex(index)}
            />
          ))}
        </ol>
      )}
    </div>
  );
}
