"use client";

import { Cpu, DollarSign, Hash, Layers } from "lucide-react";
import type { RlmBudgetSnapshot } from "@/lib/lab/rlm/trace";
import {
  formatCompactTokens,
  formatTokenCount,
  formatUsd,
} from "@/lib/lab/rlm/trace";
import { cn } from "@/lib/utils";

export interface RlmBudgetLimits {
  maxDepth: number;
  maxCalls: number;
  /** Visual reference limit for the cumulative token meter. */
  maxTokens: number;
  maxCostUsd: number;
}

/** Caps from the captured my-fast-rlm run (tokens use a 50k reference). */
export const RECORDED_BUDGET_LIMITS: RlmBudgetLimits = {
  maxDepth: 1,
  maxCalls: 10,
  maxTokens: 50_000,
  maxCostUsd: 0.25,
};

interface MeterConfig {
  key: "depth" | "calls" | "tokens" | "cost";
  label: string;
  icon: typeof Layers;
  value: number;
  limit: number;
  display: string;
  capDisplay: string;
  barClass: string;
  srDescription: string;
}

function clampRatio(value: number, limit: number): number {
  if (!Number.isFinite(value) || !Number.isFinite(limit) || limit <= 0) {
    return 0;
  }
  return Math.min(1, Math.max(0, value / limit));
}

export function RlmBudgetMeters({
  snapshot,
  limits,
  className,
}: {
  snapshot: RlmBudgetSnapshot;
  limits: RlmBudgetLimits;
  className?: string;
}) {
  const meters: MeterConfig[] = [
    {
      key: "depth",
      label: "Depth",
      icon: Layers,
      value: snapshot.depth,
      limit: limits.maxDepth,
      display: snapshot.depth.toLocaleString("en-US"),
      capDisplay: limits.maxDepth.toLocaleString("en-US"),
      barClass: "bg-violet-500",
      srDescription: `Recursion depth ${snapshot.depth} of ${limits.maxDepth}`,
    },
    {
      key: "calls",
      label: "Calls",
      icon: Cpu,
      value: snapshot.calls,
      limit: limits.maxCalls,
      display: snapshot.calls.toLocaleString("en-US"),
      capDisplay: limits.maxCalls.toLocaleString("en-US"),
      barClass: "bg-sky-500",
      srDescription: `LLM calls ${snapshot.calls} of ${limits.maxCalls}`,
    },
    {
      key: "tokens",
      label: "Tokens",
      icon: Hash,
      value: snapshot.tokens,
      limit: limits.maxTokens,
      display: formatTokenCount(snapshot.tokens),
      capDisplay: formatCompactTokens(limits.maxTokens),
      barClass: "bg-emerald-500",
      srDescription: `${snapshot.tokens} tokens of a ${limits.maxTokens} reference`,
    },
    {
      key: "cost",
      label: "Spend",
      icon: DollarSign,
      value: snapshot.costUsd,
      limit: limits.maxCostUsd,
      display: formatUsd(snapshot.costUsd),
      capDisplay: formatUsd(limits.maxCostUsd),
      barClass: "bg-amber-500",
      srDescription: `Spend ${formatUsd(snapshot.costUsd)} of ${formatUsd(limits.maxCostUsd)}`,
    },
  ];

  return (
    <section
      aria-label="Budget meters"
      className={cn("grid grid-cols-2 gap-2 lg:grid-cols-4", className)}
    >
      {meters.map((meter) => {
        const ratio = clampRatio(meter.value, meter.limit);
        const Icon = meter.icon;
        return (
          <div
            key={meter.key}
            data-budget-meter={meter.key}
            className="flex min-w-0 flex-col gap-2 rounded-xl border border-border bg-card p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                <Icon className="size-3.5" aria-hidden />
                {meter.label}
              </span>
              <span className="text-[10px] tabular-nums text-muted-foreground">
                / {meter.capDisplay}
              </span>
            </div>
            <p className="text-lg font-semibold tabular-nums tracking-tight text-foreground">
              {meter.display}
            </p>
            <div
              role="progressbar"
              aria-label={meter.label}
              aria-valuemin={0}
              aria-valuemax={meter.limit}
              aria-valuenow={Math.round(meter.value * 100) / 100}
              aria-valuetext={meter.srDescription}
              className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
            >
              <div
                className={cn(
                  "h-full rounded-full transition-[width] duration-500 ease-out motion-reduce:transition-none",
                  meter.barClass,
                )}
                style={{ width: `${ratio * 100}%` }}
              />
            </div>
          </div>
        );
      })}
    </section>
  );
}
