"use client";

import { ClipboardPaste, Code2, FileText, MessageSquare } from "lucide-react";
import type { RlmContextKind } from "@/lib/lab/rlm/mock-model";
import { RLM_SAMPLES } from "@/lib/lab/rlm/samples";
import { cn } from "@/lib/utils";

export const RLM_CUSTOM_CONTEXT_MAX_CHARS = 20_000;

const SAMPLE_ICONS: Record<RlmContextKind, typeof MessageSquare> = {
  reviews: MessageSquare,
  document: FileText,
  code: Code2,
  custom: ClipboardPaste,
};

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export interface SamplePickerProps {
  selected: RlmContextKind;
  onSelect: (kind: RlmContextKind) => void;
  customContext: string;
  onCustomContextChange: (value: string) => void;
  className?: string;
}

export function SamplePicker({
  selected,
  onSelect,
  customContext,
  onCustomContextChange,
  className,
}: SamplePickerProps) {
  const activeSample =
    selected === "custom"
      ? null
      : RLM_SAMPLES.find((sample) => sample.id === selected) ?? null;
  const customLength = customContext.length;
  const customIsOverLimit = customLength > RLM_CUSTOM_CONTEXT_MAX_CHARS;

  return (
    <section
      aria-label="Sample context"
      className={cn(
        "flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-card p-3",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-semibold text-foreground">
          Sample context
        </h3>
        <span className="text-[10px] text-muted-foreground">
          Choose what the mock model reads, or paste your own
        </span>
      </div>

      <div
        role="group"
        aria-label="Context presets"
        className="flex flex-wrap gap-1.5"
      >
        {RLM_SAMPLES.map((sample) => {
          const Icon = SAMPLE_ICONS[sample.id];
          const isActive = selected === sample.id;
          return (
            <button
              key={sample.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => onSelect(sample.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors",
                FOCUS_RING,
                isActive
                  ? "border-foreground/30 bg-accent text-accent-foreground"
                  : "border-border bg-background text-muted-foreground hover:bg-accent/60 hover:text-foreground",
              )}
            >
              <Icon className="size-3.5" aria-hidden />
              {sample.label}
            </button>
          );
        })}
        <button
          type="button"
          aria-pressed={selected === "custom"}
          onClick={() => onSelect("custom")}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors",
            FOCUS_RING,
            selected === "custom"
              ? "border-foreground/30 bg-accent text-accent-foreground"
              : "border-border bg-background text-muted-foreground hover:bg-accent/60 hover:text-foreground",
          )}
        >
          <ClipboardPaste className="size-3.5" aria-hidden />
          Paste your own
        </button>
      </div>

      {activeSample && (
        <p className="text-xs leading-relaxed text-muted-foreground">
          {activeSample.description}{" "}
          <span className="tabular-nums text-foreground">
            {activeSample.context.length.toLocaleString("en-US")} chars
          </span>
        </p>
      )}

      {selected === "custom" && (
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="rlm-custom-context"
            className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground"
          >
            Paste text (stays in this tab)
          </label>
          <textarea
            id="rlm-custom-context"
            value={customContext}
            onChange={(event) => onCustomContextChange(event.target.value)}
            placeholder="Paste a long document, reviews, code, or notes…"
            spellCheck={false}
            rows={7}
            className={cn(
              "w-full resize-y rounded-lg border border-border bg-background p-3 font-mono text-xs leading-relaxed text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              customIsOverLimit && "border-red-500/50",
            )}
            aria-describedby="rlm-custom-context-help"
          />
          <div
            id="rlm-custom-context-help"
            className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-muted-foreground"
          >
            <span>
              Never uploaded. The mock run is capped at the first{" "}
              {RLM_CUSTOM_CONTEXT_MAX_CHARS.toLocaleString("en-US")} characters
              for the trace; your sandbox gets the full text.
            </span>
            <span
              className={cn(
                "tabular-nums",
                customIsOverLimit && "text-red-700 dark:text-red-300",
              )}
            >
              {customLength.toLocaleString("en-US")} /{" "}
              {RLM_CUSTOM_CONTEXT_MAX_CHARS.toLocaleString("en-US")} chars
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
