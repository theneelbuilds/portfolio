"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Circle,
  CircleCheck,
  FileDiff,
  History,
  ListChecks,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  SkipBack,
  SkipForward,
} from "lucide-react";
import { Terminal, type TerminalLine } from "@/components/lab/terminal";
import { Button } from "@/components/ui/button";
import type {
  NeuralCodeStep,
  NeuralCodeStepDiff,
  NeuralCodeTodo,
  ParsedNeuralCodeSession,
} from "@/lib/lab/neuralcode/parse-session";
import {
  describeToolCall,
  getStepDiff,
  sanitizeReplayText,
} from "@/lib/lab/neuralcode/parse-session";
import { cn } from "@/lib/utils";

const RESET = "\u001b[0m";
const BOLD = "\u001b[1m";
const DIM = "\u001b[2m";
const RED = "\u001b[31m";
const GREEN = "\u001b[32m";
const YELLOW = "\u001b[33m";
const BLUE = "\u001b[34m";
const CYAN = "\u001b[36m";

const SPEEDS = [1, 2, 4] as const;
type PlaybackSpeed = (typeof SPEEDS)[number];
const BASE_STEP_MS = 2400;

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

function truncateInline(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trimEnd()}…`;
}

function truncateToolOutput(text: string, maxLines: number): string[] {
  const lines = text.split("\n");
  if (lines.length <= maxLines) return lines;
  const head = lines.slice(0, 9);
  const tail = lines.slice(-4);
  const hidden = lines.length - head.length - tail.length;
  return [...head, `… ${hidden} more lines`, ...tail];
}

function buildTerminalLines(
  steps: readonly NeuralCodeStep[],
  visibleCount: number,
): TerminalLine[] {
  const lines: TerminalLine[] = [];
  let nextId = 0;

  function push(
    text: string,
    kind?: TerminalLine["kind"],
  ) {
    lines.push({ id: `replay-line-${nextId}`, text, kind });
    nextId += 1;
  }

  for (const step of steps.slice(0, visibleCount)) {
    if (step.kind === "user") {
      const content = sanitizeReplayText(step.content).split("\n");
      content.forEach((line, index) => {
        push(
          index === 0
            ? `${GREEN}${BOLD}> ${line}${RESET}`
            : `  ${line}${RESET}`,
          "input",
        );
      });
    } else if (step.kind === "model") {
      push(`${BLUE}${BOLD}agent${RESET}`, "output");
      sanitizeReplayText(step.content)
        .split("\n")
        .forEach((line) => push(`  ${line}`, "output"));
    } else if (step.kind === "tool_call") {
      const target = truncateInline(
        sanitizeReplayText(describeToolCall(step.tool, step.args)),
        160,
      );
      push(
        target
          ? `  ${YELLOW}${BOLD}[${step.tool}]${RESET} ${target}`
          : `  ${YELLOW}${BOLD}[${step.tool}]${RESET}`,
        "output",
      );
      const diff = getStepDiff(step);
      if (diff) {
        push(`  ${DIM}diff: ${sanitizeReplayText(diff.path)}${RESET}`, "system");
      }
    } else if (step.kind === "tool_result") {
      const text = sanitizeReplayText(step.content).trim() || "(no output)";
      const output = truncateToolOutput(text, 14);
      const color = step.ok ? DIM : RED;
      output.forEach((line) => {
        push(`  ${color}${line}${RESET}`, step.ok ? "output" : "error");
      });
    } else if (step.kind === "permission") {
      const target = truncateInline(
        sanitizeReplayText(describeToolCall(step.tool, step.args)),
        160,
      );
      push(
        `  ${RED}${BOLD}[permission ${step.decision}]${RESET} ${step.tool}${target ? ` ${target}` : ""}`,
        "error",
      );
      push(`  ${DIM}${sanitizeReplayText(step.content)}${RESET}`, "output");
    } else if (step.kind === "todo") {
      push(`  ${CYAN}${BOLD}plan${RESET}`, "system");
      if (step.todos.length === 0) {
        push(`  ${DIM}(empty list)${RESET}`, "output");
      } else {
        step.todos.forEach((todo) => {
          const mark =
            todo.status === "done"
              ? "[x]"
              : todo.status === "in_progress"
                ? "[~]"
                : "[ ]";
          const color =
            todo.status === "done"
              ? GREEN
              : todo.status === "in_progress"
                ? YELLOW
                : DIM;
          push(
            `  ${color}${mark} ${sanitizeReplayText(todo.content)}${RESET}`,
            "output",
          );
        });
      }
    }
  }

  return lines;
}

function summarizeStep(step: NeuralCodeStep): string {
  if (step.kind === "user") {
    return `You - ${truncateInline(sanitizeReplayText(step.content), 44)}`;
  }
  if (step.kind === "model") {
    return `Agent - ${truncateInline(sanitizeReplayText(step.content), 40)}`;
  }
  if (step.kind === "tool_call") {
    const target = truncateInline(
      sanitizeReplayText(describeToolCall(step.tool, step.args)),
      38,
    );
    return target ? `${step.tool} - ${target}` : step.tool;
  }
  if (step.kind === "permission") {
    return `Permission ${step.decision} - ${step.tool}`;
  }
  if (step.kind === "todo") {
    const done = step.todos.filter((todo) => todo.status === "done").length;
    return `Plan - ${done}/${step.todos.length} done`;
  }
  return "Tool result";
}

function getJumpTarget(steps: readonly NeuralCodeStep[], index: number): number {
  const step = steps[index];
  if (step?.kind === "tool_call") {
    const next = steps[index + 1];
    if (next?.kind === "tool_result" && next.callId === step.callId) {
      return index + 2;
    }
  }
  return index + 1;
}

const KIND_DOT: Record<NeuralCodeStep["kind"], string> = {
  user: "bg-emerald-500",
  model: "bg-blue-500",
  tool_call: "bg-amber-500",
  tool_result: "bg-muted-foreground",
  permission: "bg-red-500",
  todo: "bg-sky-500",
};

function TodoPanel({ todos }: { todos: NeuralCodeTodo[] | null }) {
  return (
    <section
      aria-label="Plan"
      className="rounded-xl border border-border bg-card p-3"
    >
      <h3 className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
        <ListChecks className="size-3.5 text-muted-foreground" aria-hidden />
        Todo plan
      </h3>
      {!todos ? (
        <p className="mt-2 text-xs text-muted-foreground">
          No plan written yet. Play or step forward to watch the agent plan.
        </p>
      ) : (
        <ul className="mt-2 flex flex-col gap-1.5">
          {todos.map((todo, index) => (
            <li
              key={`${index}-${todo.content}`}
              className="flex items-start gap-2 text-xs leading-relaxed"
            >
              {todo.status === "done" ? (
                <CircleCheck
                  className="mt-0.5 size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                  aria-hidden
                />
              ) : (
                <Circle
                  className={cn(
                    "mt-0.5 size-3.5 shrink-0",
                    todo.status === "in_progress"
                      ? "text-sky-600 dark:text-sky-400"
                      : "text-muted-foreground",
                  )}
                  aria-hidden
                />
              )}
              <span
                className={cn(
                  todo.status === "done" &&
                    "text-muted-foreground line-through decoration-muted-foreground/60",
                  todo.status === "in_progress" && "font-medium text-foreground",
                  todo.status === "pending" && "text-muted-foreground",
                )}
              >
                {sanitizeReplayText(todo.content)}
                {todo.status === "in_progress" && (
                  <span className="sr-only"> (in progress)</span>
                )}
                {todo.status === "done" && (
                  <span className="sr-only"> (done)</span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function DiffPanel({ diff }: { diff: NeuralCodeStepDiff | null }) {
  const beforeLines = diff?.before ? diff.before.split("\n") : [];
  const afterLines = diff?.after ? diff.after.split("\n") : [];

  return (
    <section
      aria-label="Diff view"
      className="rounded-xl border border-border bg-card p-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
          <FileDiff className="size-3.5 text-muted-foreground" aria-hidden />
          Diff view
        </h3>
        {diff && (
          <span className="max-w-full truncate font-mono text-[10px] text-muted-foreground">
            {sanitizeReplayText(diff.path)}
          </span>
        )}
      </div>
      {!diff ? (
        <p className="mt-2 text-xs text-muted-foreground">
          No file edit yet. Step through the replay to see the change.
        </p>
      ) : (
        <div className="mt-2 overflow-x-auto rounded-lg border border-border bg-muted/30 font-mono text-[11px] leading-relaxed">
          {beforeLines.map((line, index) => (
            <div
              key={`before-${index}`}
              className="whitespace-pre-wrap break-words bg-red-500/10 px-2 py-0.5 text-red-800 dark:text-red-300"
            >
              <span aria-hidden>- </span>
              <span className="sr-only">Removed: </span>
              {line || " "}
            </div>
          ))}
          {afterLines.map((line, index) => (
            <div
              key={`after-${index}`}
              className="whitespace-pre-wrap break-words bg-emerald-500/10 px-2 py-0.5 text-emerald-800 dark:text-emerald-300"
            >
              <span aria-hidden>+ </span>
              <span className="sr-only">Added: </span>
              {line || " "}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export function NeuralCodeReplay({
  session,
}: {
  session: ParsedNeuralCodeSession;
}) {
  const { steps } = session;
  const total = steps.length;
  const [visibleCount, setVisibleCount] = useState(() =>
    total > 0 ? 1 : 0,
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);

  const atEnd = visibleCount >= total;
  const playing = isPlaying && !atEnd;

  useEffect(() => {
    if (!playing) return;
    const timeout = window.setTimeout(() => {
      setVisibleCount((count) => Math.min(total, count + 1));
    }, BASE_STEP_MS / speed);
    return () => window.clearTimeout(timeout);
  }, [playing, speed, total, visibleCount]);

  const terminalLines = useMemo(
    () => buildTerminalLines(steps, visibleCount),
    [steps, visibleCount],
  );

  const navEntries = useMemo(
    () =>
      steps.flatMap((step, index) =>
        step.kind === "tool_result" ? [] : [{ step, index }],
      ),
    [steps],
  );

  let activeNavIndex = -1;
  for (let index = 0; index < navEntries.length; index += 1) {
    if (navEntries[index].index < visibleCount) activeNavIndex = index;
  }

  const visibleSteps = steps.slice(0, visibleCount);
  let activeDiff: NeuralCodeStepDiff | null = null;
  let activeTodos: NeuralCodeTodo[] | null = null;
  for (let index = visibleSteps.length - 1; index >= 0; index -= 1) {
    const step = visibleSteps[index];
    if (!activeDiff) {
      const diff = getStepDiff(step);
      if (diff) activeDiff = diff;
    }
    if (!activeTodos && step.kind === "todo" && step.todos.length > 0) {
      activeTodos = step.todos;
    }
    if (activeDiff && activeTodos) break;
  }

  const currentStep = steps[Math.max(0, visibleCount - 1)];
  const currentLabel = currentStep ? summarizeStep(currentStep) : "No steps";
  const progress = total > 0 ? (visibleCount / total) * 100 : 0;

  function pauseAndSet(count: number) {
    setIsPlaying(false);
    setVisibleCount(Math.min(Math.max(count, 1), Math.max(total, 1)));
  }

  function handlePlayToggle() {
    if (total === 0) return;
    if (playing) {
      setIsPlaying(false);
      return;
    }
    if (atEnd) setVisibleCount(1);
    setIsPlaying(true);
  }

  function handleRestart() {
    setIsPlaying(false);
    setVisibleCount(total > 0 ? 1 : 0);
  }

  function handleJump(index: number) {
    pauseAndSet(getJumpTarget(steps, index));
  }

  if (total === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
        This replay has no steps yet.
      </div>
    );
  }

  return (
    <div
      role="region"
      aria-label="NeuralCode session replay"
      className="flex flex-col gap-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/30 bg-violet-500/10 px-2.5 py-1 text-[11px] font-medium text-violet-800 dark:text-violet-200">
          <History className="size-3.5" aria-hidden />
          Replay, not live
        </span>
        <p className="text-xs text-muted-foreground">
          {steps.length} steps · {session.meta.toolCalls} tool calls ·{" "}
          {session.meta.permissions} permission check
          {session.meta.permissions === 1 ? "" : "s"}
        </p>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 gap-1.5 text-xs"
            onClick={handleRestart}
          >
            <RotateCcw className="size-3.5" aria-hidden />
            Restart
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 gap-1.5 text-xs"
            onClick={() => pauseAndSet(visibleCount - 1)}
            disabled={visibleCount <= 1}
          >
            <SkipBack className="size-3.5" aria-hidden />
            Step back
          </Button>
          <Button
            type="button"
            size="sm"
            className="h-8 gap-1.5 text-xs"
            onClick={handlePlayToggle}
            aria-label={playing ? "Pause replay" : "Play replay"}
          >
            {playing ? (
              <Pause className="size-3.5" aria-hidden />
            ) : (
              <Play className="size-3.5" aria-hidden />
            )}
            {playing ? "Pause" : atEnd ? "Replay" : "Play"}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 gap-1.5 text-xs"
            onClick={() => pauseAndSet(visibleCount + 1)}
            disabled={atEnd}
          >
            Step forward
            <SkipForward className="size-3.5" aria-hidden />
          </Button>

          <div
            role="group"
            aria-label="Playback speed"
            className="ml-auto flex items-center gap-1"
          >
            {SPEEDS.map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setSpeed(value)}
                aria-pressed={speed === value}
                className={cn(
                  "h-8 rounded-md border px-2 text-xs font-medium transition-colors",
                  FOCUS_RING,
                  speed === value
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                )}
              >
                {value}×
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
            <label
              htmlFor="neuralcode-replay-position"
              className="font-medium"
            >
              Position
            </label>
            <span className="tabular-nums">
              Step {visibleCount} of {total}
            </span>
          </div>
          <input
            id="neuralcode-replay-position"
            type="range"
            min={1}
            max={total}
            value={visibleCount}
            onChange={(event) => {
              setIsPlaying(false);
              setVisibleCount(Number(event.target.value));
            }}
            aria-valuetext={`Step ${visibleCount} of ${total}`}
            className={cn("h-2 w-full cursor-pointer accent-primary", FOCUS_RING)}
          />
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-300 motion-reduce:transition-none"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
        <p className="truncate text-xs text-muted-foreground" title={currentLabel}>
          Current: <span className="text-foreground">{currentLabel}</span>
        </p>
        <p className="sr-only" aria-live="polite">
          Step {visibleCount} of {total}: {currentLabel}
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="min-w-0">
          <Terminal
            lines={terminalLines}
            readOnly
            title="neuralcode · replay"
            ariaLabel="NeuralCode replay transcript"
            height="clamp(18rem, 52vh, 30rem)"
          />
        </div>

        <aside className="flex min-w-0 flex-col gap-3">
          <TodoPanel todos={activeTodos} />
          <DiffPanel diff={activeDiff} />
          <nav
            aria-label="Replay steps"
            className="rounded-xl border border-border bg-card p-3"
          >
            <h3 className="text-xs font-semibold text-foreground">
              Jump to step
            </h3>
            <ol className="mt-2 flex max-h-72 flex-col gap-0.5 overflow-y-auto pr-1">
              {navEntries.map(({ step, index }, navIndex) => {
                const active = navIndex === activeNavIndex;
                const reached = index < visibleCount;
                return (
                  <li key={step.id}>
                    <button
                      type="button"
                      onClick={() => handleJump(index)}
                      aria-current={active ? "step" : undefined}
                      className={cn(
                        "flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left text-[11px] leading-snug transition-colors",
                        FOCUS_RING,
                        active
                          ? "bg-accent text-accent-foreground"
                          : reached
                            ? "text-foreground hover:bg-accent/60"
                            : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                      )}
                    >
                      <span
                        className={cn(
                          "mt-1 size-1.5 shrink-0 rounded-full",
                          KIND_DOT[step.kind],
                        )}
                        aria-hidden
                      />
                      <span className="min-w-0 break-words">
                        {summarizeStep(step)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>
        </aside>
      </div>

      <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/30 p-3 text-xs leading-relaxed text-muted-foreground">
        <ShieldAlert className="mt-0.5 size-3.5 shrink-0 text-foreground" aria-hidden />
        <p>
          This is a recorded session from the real NeuralCode harness, played
          back as text. Nothing runs and no model is called. The last step shows
          a denied <code className="font-mono">git commit</code> permission.
        </p>
      </div>
    </div>
  );
}
