"use client";

import { useState } from "react";
import { FileText, KeyRound, Moon, ShieldCheck } from "lucide-react";
import type { AlwaysOnState } from "@/lib/lab/always-on/machine";
import { cn } from "@/lib/utils";

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

type NotesTab = "memory" | "dream" | "secrets";

const TABS: ReadonlyArray<{
  id: NotesTab;
  label: string;
  icon: typeof FileText;
}> = [
  { id: "memory", label: "Memory", icon: FileText },
  { id: "dream", label: "Nightly dream", icon: Moon },
  { id: "secrets", label: "Secrets (redacted)", icon: KeyRound },
];

const REDACTED_SECRETS = [
  {
    name: "TELEGRAM_BOT_TOKEN",
    value: "123456:••••••••••••••••",
    note: "Injected into the bot process only; tools never read it.",
  },
  {
    name: "OPENROUTER_API_KEY",
    value: "sk-or-••••••••••••••••4f2a",
    note: "The agent gets a scoped handle; raw value stays in the runtime.",
  },
  {
    name: "GITHUB_APP_PRIVATE_KEY",
    value: "•••••••• (OS keychain)",
    note: "Mint short-lived tokens for approval-gated actions only.",
  },
] as const;

export interface AgentNotesPanelProps {
  state: AlwaysOnState;
  className?: string;
}

export function AgentNotesPanel({ state, className }: AgentNotesPanelProps) {
  const [activeTab, setActiveTab] = useState<NotesTab>("memory");
  const [selectedFileId, setSelectedFileId] = useState(
    state.memoryFiles[0]?.id ?? "identity",
  );

  const selectedFile =
    state.memoryFiles.find((file) => file.id === selectedFileId) ??
    state.memoryFiles[0] ??
    null;

  return (
    <section
      aria-label="Memory, dream, and secrets"
      className={cn(
        "flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-card p-3",
        className,
      )}
    >
      <div
        role="tablist"
        aria-label="Agent notes"
        className="flex flex-wrap gap-1.5"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`always-on-tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`always-on-panel-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors",
                FOCUS_RING,
                selected
                  ? "border-foreground/30 bg-accent text-accent-foreground"
                  : "border-border bg-background text-muted-foreground hover:bg-accent/60 hover:text-foreground",
              )}
            >
              <Icon className="size-3.5" aria-hidden />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === "memory" && (
        <div
          role="tabpanel"
          id="always-on-panel-memory"
          aria-labelledby="always-on-tab-memory"
          className="grid gap-3 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]"
        >
          <div className="flex flex-col gap-1.5">
            <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
              Memory files
            </p>
            <div className="flex flex-wrap gap-1.5 sm:flex-col">
              {state.memoryFiles.map((file) => (
                <button
                  key={file.id}
                  type="button"
                  aria-pressed={selectedFile?.id === file.id}
                  onClick={() => setSelectedFileId(file.id)}
                  className={cn(
                    "flex items-center justify-between gap-2 rounded-lg border px-2 py-1.5 text-left font-mono text-[11px] transition-colors",
                    FOCUS_RING,
                    selectedFile?.id === file.id
                      ? "border-foreground/30 bg-accent text-accent-foreground"
                      : "border-border bg-background text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                  )}
                >
                  <span className="truncate">{file.name}</span>
                  <span className="shrink-0 text-[10px] opacity-70">
                    {file.updatedAt}
                  </span>
                </button>
              ))}
            </div>
          </div>
          {selectedFile && (
            <div className="flex min-w-0 flex-col gap-1">
              <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                {selectedFile.name} · updated {selectedFile.updatedAt}
              </p>
              <pre className="max-h-56 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-border bg-background p-3 font-mono text-[11px] leading-relaxed text-foreground">
                {selectedFile.content}
              </pre>
            </div>
          )}
        </div>
      )}

      {activeTab === "dream" && (
        <div
          role="tabpanel"
          id="always-on-panel-dream"
          aria-labelledby="always-on-tab-dream"
          className="flex min-w-0 flex-col gap-2"
        >
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">
              {state.dream.date}
            </span>
            <span>{state.dream.summary}</span>
            <span className="rounded-full border border-border px-2 py-0.5 text-[10px] tabular-nums">
              +{state.dream.linesAdded} / -{state.dream.linesRemoved}
            </span>
          </div>
          <pre className="max-h-56 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-border bg-background p-3 font-mono text-[11px] leading-relaxed">
            {state.dream.diff.map((line, index) => (
              <span
                key={index}
                className={cn(
                  "block",
                  line.startsWith("+")
                    ? "text-emerald-700 dark:text-emerald-300"
                    : line.startsWith("-")
                      ? "text-red-700 dark:text-red-300"
                      : "text-muted-foreground",
                )}
              >
                {line}
              </span>
            ))}
          </pre>
          <p className="text-[10px] leading-relaxed text-muted-foreground">
            Simulated nightly consolidation: the agent compacts durable notes
            and discards stale scratch context.
          </p>
        </div>
      )}

      {activeTab === "secrets" && (
        <div
          role="tabpanel"
          id="always-on-panel-secrets"
          aria-labelledby="always-on-tab-secrets"
          className="flex min-w-0 flex-col gap-2"
        >
          <div className="flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-[11px] leading-relaxed text-emerald-900 dark:text-emerald-200">
            <ShieldCheck className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            <p>
              Simulated values only. The agent never sees raw secrets; tool
              calls receive scoped handles, and this page shows only redacted
              placeholders.
            </p>
          </div>
          <ul className="flex flex-col gap-1.5">
            {REDACTED_SECRETS.map((secret) => (
              <li
                key={secret.name}
                className="flex flex-col gap-1 rounded-lg border border-border bg-background p-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-medium text-foreground">
                    {secret.name}
                  </span>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {secret.value}
                  </span>
                </div>
                <p className="text-[10px] leading-relaxed text-muted-foreground">
                  {secret.note}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
