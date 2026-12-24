"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Cpu,
  History,
  Pause,
  Play,
  RotateCcw,
} from "lucide-react";
import { PyodideSandbox } from "@/components/lab/rlm/pyodide-sandbox";
import { ReplCellViewer } from "@/components/lab/rlm/repl-cell-viewer";
import { RlmBudgetMeters } from "@/components/lab/rlm/budget-meters";
import { RlmTimeline } from "@/components/lab/rlm/timeline";
import {
  RLM_CUSTOM_CONTEXT_MAX_CHARS,
  SamplePicker,
} from "@/components/lab/rlm/sample-picker";
import { Button } from "@/components/ui/button";
import {
  buildMockRlmTrace,
  MOCK_MODEL_LABEL,
  type RlmContextKind,
} from "@/lib/lab/rlm/mock-model";
import {
  CUSTOM_QUERY,
  CUSTOM_STARTER_CODE,
  getRlmSample,
} from "@/lib/lab/rlm/samples";
import {
  computeCumulativeBudgets,
  parseRlmTrace,
  RECORDED_BUDGET_LIMITS,
  type RlmBudgetSnapshot,
} from "@/lib/lab/rlm/trace";
import { cn } from "@/lib/utils";

export interface RlmPlaygroundProps {
  /** Raw captured JSONL passed from the server page (public fixture). */
  capturedJsonl: string;
  className?: string;
}

type TraceSource = "captured" | "mock";

const PLAY_INTERVAL_MS = 1100;

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const EMPTY_SNAPSHOT: RlmBudgetSnapshot = {
  depth: 0,
  calls: 0,
  tokens: 0,
  promptTokens: 0,
  completionTokens: 0,
  costUsd: 0,
  cellIndex: -1,
  completed: false,
};

export function RlmPlayground({ capturedJsonl, className }: RlmPlaygroundProps) {
  const [sampleId, setSampleId] = useState<RlmContextKind>("reviews");
  const [customContext, setCustomContext] = useState("");
  const [source, setSource] = useState<TraceSource>("captured");
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const capturedTrace = useMemo(
    () => parseRlmTrace(capturedJsonl),
    [capturedJsonl],
  );

  const sample = sampleId === "custom" ? null : getRlmSample(sampleId);
  const fullContext = sample ? sample.context : customContext;
  const mockContext = sample
    ? sample.context
    : customContext.slice(0, RLM_CUSTOM_CONTEXT_MAX_CHARS);
  const query = sample ? sample.query : CUSTOM_QUERY;
  const starterCode = sample ? sample.starterCode : CUSTOM_STARTER_CODE;

  const mockTrace = useMemo(
    () => buildMockRlmTrace({ kind: sampleId, context: mockContext, query }),
    [sampleId, mockContext, query],
  );
  const trace = source === "captured" ? capturedTrace : mockTrace;
  const budgets = useMemo(() => computeCumulativeBudgets(trace), [trace]);

  const maxIndex = Math.max(0, trace.sequence.length - 1);
  const currentIndex = Math.min(activeIndex, maxIndex);
  const activeCell = trace.sequence[currentIndex] ?? null;
  const activeRun = activeCell
    ? trace.runs.find((run) => run.runId === activeCell.runId) ?? null
    : null;
  const snapshot = budgets[currentIndex] ?? EMPTY_SNAPSHOT;

  useEffect(() => {
    if (!isPlaying || trace.sequence.length <= 1) return;
    const timer = window.setTimeout(() => {
      if (currentIndex >= maxIndex) {
        setIsPlaying(false);
        return;
      }
      const next = Math.min(currentIndex + 1, maxIndex);
      setActiveIndex(next);
      if (next >= maxIndex) setIsPlaying(false);
    }, PLAY_INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [isPlaying, currentIndex, maxIndex, trace.sequence.length]);

  function resetPlayback() {
    setIsPlaying(false);
    setActiveIndex(0);
  }

  function handleSelectSample(kind: RlmContextKind) {
    setSampleId(kind);
    if (kind !== "reviews") setSource("mock");
    resetPlayback();
  }

  function handleCustomContextChange(value: string) {
    setCustomContext(value);
    setSampleId("custom");
    setSource("mock");
    resetPlayback();
  }

  function handleSelectSource(next: TraceSource) {
    setSource(next);
    if (next === "captured") setSampleId("reviews");
    resetPlayback();
  }

  function handleTogglePlay() {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (trace.sequence.length <= 1) return;
    if (currentIndex >= maxIndex) setActiveIndex(0);
    setIsPlaying(true);
  }

  function handleStep(delta: number) {
    setIsPlaying(false);
    setActiveIndex(Math.min(maxIndex, Math.max(0, currentIndex + delta)));
  }

  function handleScrub(index: number) {
    setIsPlaying(false);
    setActiveIndex(Math.min(maxIndex, Math.max(0, index)));
  }

  const sourceIsCaptured = source === "captured";

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <div className="flex flex-col gap-2 rounded-xl border border-border bg-muted/20 p-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
            Trace source
          </span>
          <div
            role="group"
            aria-label="Trace source"
            className="inline-flex rounded-lg border border-border bg-background p-0.5"
          >
            <button
              type="button"
              aria-pressed={sourceIsCaptured}
              onClick={() => handleSelectSource("captured")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium transition-colors",
                FOCUS_RING,
                sourceIsCaptured
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <History className="size-3.5" aria-hidden />
              Recorded run
            </button>
            <button
              type="button"
              aria-pressed={!sourceIsCaptured}
              onClick={() => handleSelectSource("mock")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium transition-colors",
                FOCUS_RING,
                !sourceIsCaptured
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Cpu className="size-3.5" aria-hidden />
              Mock model
            </button>
          </div>
          <span className="text-[11px] leading-relaxed text-muted-foreground">
            {sourceIsCaptured
              ? "Captured my-fast-rlm run (reviews.jsonl) — real subagents and REPL cells, playback only."
              : `${MOCK_MODEL_LABEL} — runs in this tab with no network; the same context always gives the same trace.`}
          </span>
        </div>
      </div>

      <SamplePicker
        selected={sampleId}
        onSelect={handleSelectSample}
        customContext={customContext}
        onCustomContextChange={handleCustomContextChange}
      />

      <div className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={resetPlayback}
            aria-label="Restart trace"
            className={cn("h-8 gap-1.5 text-xs", FOCUS_RING)}
          >
            <RotateCcw className="size-3.5" aria-hidden />
            <span className="hidden sm:inline">Restart</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleStep(-1)}
            disabled={currentIndex <= 0}
            aria-label="Previous step"
            className={cn("size-8 p-0", FOCUS_RING)}
          >
            <ChevronLeft className="size-4" aria-hidden />
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleTogglePlay}
            disabled={trace.sequence.length <= 1}
            className={cn("h-8 gap-1.5 text-xs", FOCUS_RING)}
          >
            {isPlaying ? (
              <Pause className="size-3.5" aria-hidden />
            ) : (
              <Play className="size-3.5" aria-hidden />
            )}
            {isPlaying
              ? "Pause"
              : currentIndex >= maxIndex && trace.sequence.length > 1
                ? "Replay"
                : "Play"}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleStep(1)}
            disabled={currentIndex >= maxIndex}
            aria-label="Next step"
            className={cn("size-8 p-0", FOCUS_RING)}
          >
            <ChevronRight className="size-4" aria-hidden />
          </Button>
          <span
            role="status"
            aria-live="polite"
            className="ml-auto text-[11px] tabular-nums text-muted-foreground"
          >
            Step {trace.sequence.length === 0 ? 0 : currentIndex + 1} /{" "}
            {trace.sequence.length}
          </span>
        </div>

        <label className="flex flex-col gap-1">
          <span className="sr-only">Scrub through trace steps</span>
          <input
            type="range"
            min={0}
            max={maxIndex}
            step={1}
            value={currentIndex}
            onChange={(event) => handleScrub(Number(event.target.value))}
            disabled={trace.sequence.length <= 1}
            aria-label="Scrub through trace steps"
            className={cn(
              "w-full accent-foreground",
              FOCUS_RING,
            )}
          />
        </label>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-muted-foreground">
          <span>{trace.runs.length} agent{trace.runs.length === 1 ? "" : "s"}</span>
          <span>
            {trace.sequence.length} step{trace.sequence.length === 1 ? "" : "s"}
          </span>
          <span>
            {trace.lineCount} line{trace.lineCount === 1 ? "" : "s"}
            {sourceIsCaptured && trace.skippedLines > 0
              ? ` · ${trace.skippedLines} skipped`
              : ""}
          </span>
          {sourceIsCaptured && trace.durationMs > 0 && (
            <span>{(trace.durationMs / 1000).toFixed(1)}s captured</span>
          )}
        </div>
      </div>

      <RlmBudgetMeters
        snapshot={snapshot}
        limits={RECORDED_BUDGET_LIMITS}
      />

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <RlmTimeline
          trace={trace}
          activeIndex={currentIndex}
          onSelectIndex={handleScrub}
        />
        <ReplCellViewer cell={activeCell} run={activeRun} />
      </div>

      <PyodideSandbox
        context={fullContext}
        contextLabel={sample ? sample.label : "Pasted text"}
        starterCode={starterCode}
      />
    </div>
  );
}
