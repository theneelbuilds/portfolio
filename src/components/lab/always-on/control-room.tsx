"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import {
  Clock,
  MessageSquare,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Sun,
} from "lucide-react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { AgentNotesPanel } from "@/components/lab/always-on/agent-notes-panel";
import { ArchitectureDiagram } from "@/components/lab/always-on/architecture-diagram";
import { OpsSidebar } from "@/components/lab/always-on/ops-sidebar";
import { ApprovalPrompt } from "@/components/lab/approval-prompt";
import { Button } from "@/components/ui/button";
import {
  ALWAYS_ON_SCENARIOS,
  createInitialState,
  ENGINE_LABELS,
  formatClock,
  resetAlwaysOn,
  resolveApproval,
  setEngine,
  setRunning,
  setSpeed,
  startScenario,
  tickAlwaysOn,
  type AlwaysOnMessage,
  type AlwaysOnState,
  type EngineId,
  type ScenarioId,
} from "@/lib/lab/always-on/machine";
import { cn } from "@/lib/utils";

const TICK_MS = 900;

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const SPEEDS: ReadonlyArray<1 | 60 | 1440> = [1, 60, 1440];

const MESSAGE_STATUS_LABEL: Record<AlwaysOnMessage["status"], string> = {
  sent: "Sent",
  queued: "Queued",
  processing: "Processing",
  delivered: "Delivered",
};

const SCENARIO_ICONS: Record<ScenarioId, typeof Sun> = {
  "morning-brief": Sun,
  "schedule-reminder": Clock,
  "deploy-approval": ShieldAlert,
};

const MARKDOWN_COMPONENTS = {
  p: ({ children }: { children?: ReactNode }) => (
    <p className="mb-1 last:mb-0">{children}</p>
  ),
  ul: ({ children }: { children?: ReactNode }) => (
    <ul className="mb-1 list-disc pl-4 last:mb-0">{children}</ul>
  ),
  li: ({ children }: { children?: ReactNode }) => (
    <li className="mb-0.5 last:mb-0">{children}</li>
  ),
  strong: ({ children }: { children?: ReactNode }) => (
    <strong className="font-semibold">{children}</strong>
  ),
  code: ({ children }: { children?: ReactNode }) => (
    <code className="rounded bg-background/80 px-1 py-0.5 font-mono text-[11px] text-foreground">
      {children}
    </code>
  ),
};

export interface AlwaysOnControlRoomProps {
  className?: string;
}

export function AlwaysOnControlRoom({ className }: AlwaysOnControlRoomProps) {
  const [state, setState] = useState<AlwaysOnState>(() => createInitialState());

  useEffect(() => {
    if (!state.running) return;
    const timer = window.setInterval(() => {
      setState((current) => tickAlwaysOn(current));
    }, TICK_MS);
    return () => window.clearInterval(timer);
  }, [state.running]);

  const day = Math.floor(state.clockMinute / 1440) + 1;
  const pendingApprovals = state.approvals.filter(
    (approval) => approval.status === "pending",
  );
  const hasPendingQueue = state.inbox.some((item) => item.state !== "done");
  const isTyping = hasPendingQueue && pendingApprovals.length === 0;

  return (
    <div className={cn("flex min-w-0 flex-col gap-4", className)}>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3">
        <div className="flex items-center gap-2.5">
          <Clock className="size-5 text-muted-foreground" aria-hidden />
          <div>
            <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
              Simulated clock
            </p>
            <p className="font-mono text-lg font-semibold tabular-nums leading-tight text-foreground">
              {formatClock(state.clockMinute)}{" "}
              <span className="text-xs font-normal text-muted-foreground">
                Day {day}
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div
            role="group"
            aria-label="Clock speed"
            className="inline-flex rounded-lg border border-border bg-background p-0.5"
          >
            {SPEEDS.map((speed) => (
              <button
                key={speed}
                type="button"
                aria-pressed={state.speed === speed}
                onClick={() => setState((s) => setSpeed(s, speed))}
                title={`${speed}× (${speed} simulated minute${speed === 1 ? "" : "s"} per tick)`}
                className={cn(
                  "rounded-md px-2 py-1 text-[11px] font-medium tabular-nums transition-colors",
                  FOCUS_RING,
                  state.speed === speed
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {speed}×
              </button>
            ))}
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setState((s) => setRunning(s, !s.running))}
            className={cn("h-8 gap-1.5 text-xs", FOCUS_RING)}
            aria-label={state.running ? "Pause simulated clock" : "Start simulated clock"}
          >
            {state.running ? (
              <Pause className="size-3.5" aria-hidden />
            ) : (
              <Play className="size-3.5" aria-hidden />
            )}
            {state.running ? "Pause" : "Resume"}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setState((s) => resetAlwaysOn(s))}
            className={cn("h-8 gap-1.5 text-xs", FOCUS_RING)}
          >
            <RotateCcw className="size-3.5" aria-hidden />
            Reset
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-semibold text-foreground">
            Try a scenario
          </h3>
          <span className="text-[10px] text-muted-foreground">
            Scripted and deterministic — no real bot or container
          </span>
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          {ALWAYS_ON_SCENARIOS.map((scenario) => {
            const Icon = SCENARIO_ICONS[scenario.id];
            const selected = state.scenario === scenario.id;
            return (
              <button
                key={scenario.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setState((s) => startScenario(s, scenario.id))}
                className={cn(
                  "flex flex-col gap-1 rounded-lg border p-2.5 text-left transition-colors",
                  FOCUS_RING,
                  selected
                    ? "border-foreground/30 bg-accent text-accent-foreground"
                    : "border-border bg-background hover:bg-accent/60",
                )}
              >
                <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  <Icon className="size-3.5" aria-hidden />
                  {scenario.title}
                </span>
                <span className="text-[11px] font-medium text-foreground">
                  {scenario.prompt}
                </span>
                <span className="text-[10px] leading-relaxed text-muted-foreground">
                  {scenario.description}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <ArchitectureDiagram
        activeHop={state.activeHop}
        hasPendingApproval={pendingApprovals.length > 0}
      />

      <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]">
        <section
          aria-label="Simulated Telegram chat"
          className="flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-card p-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <MessageSquare className="size-3.5" aria-hidden />
              Telegram · simulated
            </h3>
            <span className="rounded-full border border-border bg-background px-2 py-0.5 text-[10px] text-muted-foreground">
              {ENGINE_LABELS[state.engine]}
            </span>
          </div>

          <div
            role="log"
            aria-live="polite"
            aria-relevant="additions text"
            aria-label="Simulated Telegram messages"
            className="flex max-h-[24rem] min-h-44 flex-col gap-2.5 overflow-y-auto pr-1"
          >
            {state.messages.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground">
                Pick a scenario above to start a scripted conversation with the
                agent.
              </p>
            ) : (
              state.messages.map((message) => {
                const isUser = message.from === "user";
                return (
                  <div
                    key={message.id}
                    className={cn(
                      "flex flex-col gap-1",
                      isUser ? "items-end" : "items-start",
                    )}
                  >
                    <div
                      className={cn(
                        "flex flex-wrap items-center gap-1.5 text-[10px] text-muted-foreground",
                        isUser && "flex-row-reverse",
                      )}
                    >
                      <span className="font-medium">
                        {isUser ? "You" : "Agent"}
                      </span>
                      <span className="tabular-nums">
                        {formatClock(message.atMinute)}
                      </span>
                      <span className="rounded-full border border-border px-1.5 py-0.5">
                        {MESSAGE_STATUS_LABEL[message.status]}
                      </span>
                    </div>
                    <div
                      className={cn(
                        "max-w-[92%] break-words rounded-xl border px-3 py-2 text-xs leading-relaxed",
                        isUser
                          ? "border-primary/20 bg-primary text-primary-foreground"
                          : "border-border bg-muted/40 text-foreground",
                      )}
                    >
                      {isUser ? (
                        <p className="whitespace-pre-wrap break-words">
                          {message.text}
                        </p>
                      ) : (
                        <Markdown
                          remarkPlugins={[remarkGfm]}
                          components={MARKDOWN_COMPONENTS}
                        >
                          {message.text}
                        </Markdown>
                      )}
                    </div>
                  </div>
                );
              })
            )}

            {isTyping && (
              <div
                role="status"
                aria-live="polite"
                className="flex w-fit items-center gap-1.5 rounded-xl border border-border bg-muted/40 px-3 py-2 text-[11px] text-muted-foreground"
              >
                <span className="flex items-center gap-1" aria-hidden>
                  <span className="size-1.5 animate-bounce rounded-full bg-current motion-reduce:animate-none" />
                  <span
                    className="size-1.5 animate-bounce rounded-full bg-current motion-reduce:animate-none"
                    style={{ animationDelay: "120ms" }}
                  />
                  <span
                    className="size-1.5 animate-bounce rounded-full bg-current motion-reduce:animate-none"
                    style={{ animationDelay: "240ms" }}
                  />
                </span>
                Agent is typing…
              </div>
            )}
          </div>

          {pendingApprovals.length > 0 && (
            <div className="flex flex-col gap-2">
              {pendingApprovals.map((approval) => (
                <ApprovalPrompt
                  key={approval.id}
                  action={approval.action}
                  consequence={approval.consequence}
                  details={approval.details}
                  approveLabel="Approve deploy"
                  denyLabel="Deny"
                  onApprove={() =>
                    setState((s) =>
                      resolveApproval(s, approval.id, "approved"),
                    )
                  }
                  onDeny={() =>
                    setState((s) => resolveApproval(s, approval.id, "denied"))
                  }
                />
              ))}
            </div>
          )}
        </section>

        <OpsSidebar
          state={state}
          onEngineChange={(engine: EngineId) =>
            setState((s) => setEngine(s, engine))
          }
        />
      </div>

      <AgentNotesPanel state={state} />
    </div>
  );
}
