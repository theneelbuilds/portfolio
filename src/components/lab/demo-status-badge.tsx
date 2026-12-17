import type { DemoStatus } from "@/data/lab";
import { cn } from "@/lib/utils";

const STATUS_LABELS: Record<DemoStatus, string> = {
  live: "Live",
  simulation: "Simulation",
  replay: "Replay",
  "coming soon": "Coming soon",
};

const STATUS_STYLES: Record<DemoStatus, string> = {
  live: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  simulation: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  replay: "border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300",
  "coming soon": "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
};

export function DemoStatusBadge({
  status,
  className,
}: {
  status: DemoStatus;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-none",
        STATUS_STYLES[status],
        className,
      )}
    >
      <span
        className={cn(
          "size-1.5 rounded-full bg-current",
          status === "live" && "animate-pulse",
        )}
        aria-hidden
      />
      {STATUS_LABELS[status]}
    </span>
  );
}
