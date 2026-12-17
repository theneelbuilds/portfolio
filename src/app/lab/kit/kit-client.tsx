"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { ApprovalPrompt } from "@/components/lab/approval-prompt";
import { Chat, type ChatMessage } from "@/components/lab/chat";
import { DemoErrorState, type DemoErrorKind } from "@/components/lab/demo-error-state";
import { DemoErrorBoundary } from "@/components/lab/error-boundary";
import { DemoFrame } from "@/components/lab/demo-frame";
import { SessionBanner } from "@/components/lab/session-banner";
import { Terminal, type TerminalLine } from "@/components/lab/terminal";
import { TraceViewer, type TraceStep } from "@/components/lab/trace-viewer";
import { Button } from "@/components/ui/button";

const REPLAY_LINES: TerminalLine[] = [
  { text: "\u001b[2m# Recorded NeuralCode replay (sample)\u001b[0m", kind: "system" },
  { text: "$ pytest -q", kind: "input" },
  {
    text: "\u001b[31mFAILED\u001b[0m tests/test_calc.py::test_add - assert 1 == 5",
    kind: "error",
  },
  { text: "✓ read tests/test_calc.py", kind: "success" },
  { text: "✓ read calculator.py", kind: "success" },
  { text: 'tool: str_replace("calculator.py", "a - b", "a + b")', kind: "output" },
  { text: "$ pytest -q", kind: "input" },
  { text: "\u001b[32m1 passed\u001b[0m in 0.12s", kind: "success" },
];

const SIM_COMMANDS: Record<string, TerminalLine[]> = {
  help: [
    { text: "Available commands: help, ls, cat README.md, pytest, clear", kind: "system" },
  ],
  ls: [{ text: "README.md  calculator.py  tests/", kind: "output" }],
  "cat readme.md": [
    { text: "# toy-calc", kind: "output" },
    { text: "A tiny calculator used for the demo.", kind: "output" },
  ],
  pytest: [
    { text: "FAILED tests/test_calc.py::test_add - assert 1 == 5", kind: "error" },
  ],
};

const INITIAL_SIM_LINES: TerminalLine[] = [
  { text: "Type a command below — try help or ls.", kind: "system" },
];

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: "m1",
    role: "user",
    content: "Explain what a REPL-based agent is in two sentences.",
    timestamp: "10:42",
  },
  {
    id: "m2",
    role: "assistant",
    model: "demo/mock-model",
    timestamp: "10:42",
    content:
      "A **REPL-based agent** writes code into a persistent runtime, reads the result, and decides what to do next.\n\n```python\ncounts = {}\nfor word in prompt.split():\n    counts[word] = counts.get(word, 0) + 1\nprint(counts)\n```\n\nThe loop keeps working memory in variables instead of stuffing everything into the context window.",
  },
  {
    id: "m3",
    role: "assistant",
    model: "demo/mock-model",
    timestamp: "10:43",
    content: "Streaming a longer answer",
    pending: true,
  },
  {
    id: "m4",
    role: "assistant",
    model: "demo/mock-model",
    timestamp: "10:44",
    content: "",
    error: "The demo model timed out after 30 seconds.",
  },
];

const TRACE_STEPS: TraceStep[] = [
  {
    id: "s1",
    kind: "thought",
    title: "Inspect the failing test",
    content:
      "The failure is in add(): it returns a - b instead of a + b.",
    tokens: 420,
    costUsd: 0.0004,
  },
  {
    id: "s2",
    kind: "tool",
    title: "Read tests/test_calc.py",
    toolName: "read_file",
    input: '{"path":"tests/test_calc.py"}',
    output: "assert add(2, 3) == 5",
    meta: "12ms",
    tokens: 180,
    costUsd: 0.0002,
    defaultOpen: true,
  },
  {
    id: "s3",
    kind: "repl",
    title: "Run a quick check",
    input: "add(2, 3)",
    output: "1",
    meta: "0.4s",
  },
  {
    id: "s4",
    kind: "subagent",
    title: "Explore related usages",
    content: "Spawned a subagent to search the repo for other add() call sites.",
    children: [
      {
        id: "s4a",
        kind: "tool",
        title: "Search for add( call sites",
        toolName: "grep",
        output: "src/calc.py:4\nsrc/app.py:19",
        tokens: 95,
        costUsd: 0.0001,
      },
      {
        id: "s4b",
        kind: "result",
        title: "2 call sites, both expect addition",
      },
    ],
  },
  {
    id: "s5",
    kind: "permission",
    title: "Run pytest",
    content: "Read-only command — allowed silently.",
    toolName: "bash",
    input: '{"command":"pytest -q"}',
    output: "1 passed",
  },
  {
    id: "s6",
    kind: "result",
    title: "Fixed add() and verified",
    content: "Changed a - b to a + b. Tests pass.",
    tokens: 610,
    costUsd: 0.0007,
  },
];

const ERROR_KINDS: DemoErrorKind[] = [
  "timeout",
  "budget",
  "disabled",
  "error",
  "expired",
];

function Boom(): never {
  throw new Error("Demo kit render error");
}

export function KitClient() {
  const [resetKey, setResetKey] = useState(0);
  const [simResetKey, setSimResetKey] = useState(0);
  const [simLines, setSimLines] = useState<TerminalLine[]>(INITIAL_SIM_LINES);
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [activeStep, setActiveStep] = useState(0);
  const [decision, setDecision] = useState<"approved" | "denied" | null>(null);
  const [shouldThrow, setShouldThrow] = useState(false);
  const [expiresAt] = useState(() => Date.now() + 10 * 60 * 1000);

  function handleCommand(command: string) {
    const normalized = command.trim().toLowerCase();
    if (normalized === "clear") {
      setSimLines([]);
      return;
    }
    const output = SIM_COMMANDS[normalized] ?? [
      { text: `command not found: ${command}`, kind: "error" as const },
      { text: "Try: help, ls, cat README.md, pytest, clear", kind: "system" as const },
    ];
    setSimLines((previous) => [
      ...previous,
      { text: `$ ${command}`, kind: "input" },
      ...output,
    ]);
  }

  function handleRetry(messageId: string) {
    setMessages((previous) =>
      previous.map((message) =>
        message.id === messageId
          ? {
              ...message,
              error: undefined,
              pending: false,
              content: "Retry succeeded — this is the simulated response.",
            }
          : message,
      ),
    );
  }

  function resetAll() {
    setResetKey((key) => key + 1);
    setSimResetKey((key) => key + 1);
    setSimLines(INITIAL_SIM_LINES);
    setMessages(INITIAL_MESSAGES);
    setActiveStep(0);
    setDecision(null);
    setShouldThrow(false);
  }

  return (
    <main className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <Link
          href="/lab"
          className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" aria-hidden />
          All demos
        </Link>
        <div className="flex flex-col gap-1.5">
          <h1 className="text-3xl font-bold tracking-tighter sm:text-4xl">
            Demo UI Kit
          </h1>
          <p className="text-sm text-muted-foreground sm:text-base">
            Internal preview page. Every shared demo primitive renders here
            before it is used in a project demo.
          </p>
        </div>
      </div>

      <DemoFrame
        title="Demo UI kit showcase"
        status="simulation"
        description="Preview of the shared components for the project lab."
        githubUrl="https://github.com/theneelbuilds"
        reportUrl="https://github.com/theneelbuilds"
        onReset={resetAll}
        expiresAt={expiresAt}
      >
        <div className="flex flex-col gap-8">
          <SessionBanner variant="simulation" />

          <section className="flex flex-col gap-3">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Banner variants
            </h3>
            <div className="grid gap-2">
              <SessionBanner variant="ephemeral" />
              <SessionBanner variant="replay" />
              <SessionBanner variant="browser-only" />
            </div>
          </section>

          <section className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                Terminal — animated replay
              </h3>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setResetKey((key) => key + 1)}
                className="h-7 gap-1.5 text-xs"
              >
                <RotateCcw className="size-3.5" aria-hidden />
                Replay
              </Button>
            </div>
            <Terminal
              title="Replay terminal"
              lines={REPLAY_LINES}
              readOnly
              animate
              animationDelayMs={180}
              resetKey={resetKey}
            />
          </section>

          <section className="flex flex-col gap-3">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Terminal — simulated input
            </h3>
            <Terminal
              title="Simulated terminal"
              lines={simLines}
              onCommand={handleCommand}
              resetKey={simResetKey}
              prompt="~/toy-calc $ "
              placeholder="Try: help, ls, cat README.md, pytest, clear"
            />
          </section>

          <section className="flex flex-col gap-3">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Chat
            </h3>
            <Chat messages={messages} onRetry={handleRetry} />
          </section>

          <section className="flex flex-col gap-3">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Trace viewer
            </h3>
            <TraceViewer
              steps={TRACE_STEPS}
              stats={{ tokens: 12450, costUsd: 0.0042, calls: 6, depth: 2 }}
              activeIndex={activeStep}
              onActiveIndexChange={setActiveStep}
            />
          </section>

          <section className="flex flex-col gap-3">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Approval prompt
            </h3>
            <ApprovalPrompt
              action="git push origin main"
              consequence="This publishes the local commits to the remote repository."
              details={"On branch main\nYour branch is ahead of 'origin/main' by 2 commits."}
              disabled={decision !== null}
              onApprove={() => setDecision("approved")}
              onDeny={() => setDecision("denied")}
            />
            {decision && (
              <div
                role="status"
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground"
              >
                <span>
                  {decision === "approved"
                    ? "Approved — the simulated command would run now."
                    : "Denied — the simulated command was not run."}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setDecision(null)}
                  className="h-7 text-xs"
                >
                  Ask again
                </Button>
              </div>
            )}
          </section>

          <section className="flex flex-col gap-3">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Error states
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              {ERROR_KINDS.map((kind) => (
                <DemoErrorState
                  key={kind}
                  kind={kind}
                  onRetry={kind === "timeout" ? () => undefined : undefined}
                />
              ))}
            </div>
          </section>

          <section className="flex flex-col gap-3">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Error boundary
            </h3>
            <DemoErrorBoundary onReset={() => setShouldThrow(false)}>
              {shouldThrow ? (
                <Boom />
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/20 px-3 py-2.5 text-xs text-muted-foreground">
                  <span>No render error right now.</span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShouldThrow(true)}
                    className="h-7 text-xs"
                  >
                    Trigger error boundary
                  </Button>
                </div>
              )}
            </DemoErrorBoundary>
          </section>
        </div>
      </DemoFrame>
    </main>
  );
}
