"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Play,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  RLM_SANDBOX_SRCDOC,
  RLM_SANDBOX_TIMEOUT_MS,
} from "@/lib/lab/rlm/sandbox-doc";
import { cn } from "@/lib/utils";

type SandboxPhase = "idle" | "booting" | "ready" | "failed" | "stopped";

interface SandboxRunResult {
  ok: boolean;
  stdout: string;
  stderr: string;
  durationMs: number;
}

interface SandboxMessage {
  source?: unknown;
  type?: unknown;
  status?: unknown;
  message?: unknown;
  id?: unknown;
  ok?: unknown;
  stdout?: unknown;
  stderr?: unknown;
  durationMs?: unknown;
  timedOut?: unknown;
}

export interface PyodideSandboxProps {
  context: string;
  contextLabel?: string;
  starterCode: string;
  className?: string;
}

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export function PyodideSandbox({
  context,
  contextLabel,
  starterCode,
  className,
}: PyodideSandboxProps) {
  const [launched, setLaunched] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);
  const [phase, setPhase] = useState<SandboxPhase>("idle");
  const [code, setCode] = useState(starterCode);
  const [previousStarterCode, setPreviousStarterCode] = useState(starterCode);
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<SandboxRunResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const pendingRunRef = useRef<{ id: number; fallback: number } | null>(null);
  const runCounterRef = useRef(0);
  const editorId = useId();
  const hintId = useId();

  // Reset the editor when the selected sample changes, without an effect.
  if (starterCode !== previousStarterCode) {
    setPreviousStarterCode(starterCode);
    setCode(starterCode);
  }

  const finishPendingRun = useCallback(() => {
    if (pendingRunRef.current) {
      window.clearTimeout(pendingRunRef.current.fallback);
      pendingRunRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => finishPendingRun();
  }, [finishPendingRun]);

  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      const iframe = iframeRef.current;
      if (!iframe || event.source !== iframe.contentWindow) return;
      const data = event.data as SandboxMessage | null;
      if (!data || typeof data !== "object" || data.source !== "rlm-sandbox") {
        return;
      }

      if (data.type === "sandbox_status") {
        if (data.status === "booting") {
          setPhase("booting");
          return;
        }
        if (data.status === "ready") {
          setPhase("ready");
          setErrorMessage(null);
          return;
        }
        if (data.status === "failed") {
          finishPendingRun();
          setIsRunning(false);
          setPhase("failed");
          setErrorMessage(
            typeof data.message === "string" && data.message
              ? data.message
              : "The Python sandbox failed to start.",
          );
        }
        return;
      }

      if (data.type === "run_result") {
        if (!pendingRunRef.current || data.id !== pendingRunRef.current.id) {
          return;
        }
        finishPendingRun();
        const timedOut = data.timedOut === true;
        setIsRunning(false);
        setPhase(timedOut ? "stopped" : "ready");
        setResult({
          ok: data.ok === true,
          stdout: typeof data.stdout === "string" ? data.stdout : "",
          stderr:
            typeof data.stderr === "string"
              ? data.stderr
              : timedOut
                ? "Execution timed out and the sandbox worker was stopped."
                : "",
          durationMs:
            typeof data.durationMs === "number" ? data.durationMs : 0,
        });
      }
    }

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [finishPendingRun]);

  function startSandbox() {
    finishPendingRun();
    setIsRunning(false);
    setResult(null);
    setErrorMessage(null);
    setPhase("booting");
    setLaunched(true);
    setIframeKey((key) => key + 1);
  }

  function handleRun() {
    const iframe = iframeRef.current;
    if (
      !iframe ||
      !iframe.contentWindow ||
      phase !== "ready" ||
      isRunning ||
      !code.trim()
    ) {
      return;
    }
    finishPendingRun();
    const id = runCounterRef.current + 1;
    runCounterRef.current = id;
    setResult(null);
    setErrorMessage(null);
    setIsRunning(true);
    const fallback = window.setTimeout(
      () => {
        if (!pendingRunRef.current || pendingRunRef.current.id !== id) return;
        pendingRunRef.current = null;
        setIsRunning(false);
        setPhase("stopped");
        setErrorMessage(
          "The sandbox did not answer in time. Restart it to continue.",
        );
      },
      RLM_SANDBOX_TIMEOUT_MS + 4000,
    );
    pendingRunRef.current = { id, fallback };
    iframe.contentWindow.postMessage(
      {
        source: "rlm-parent",
        type: "run",
        id,
        code,
        context,
      },
      "*",
    );
  }

  const statusLabel =
    phase === "booting"
      ? "Starting Pyodide…"
      : phase === "ready"
        ? isRunning
          ? "Running cell…"
          : "Ready"
        : phase === "failed"
          ? "Load failed"
          : phase === "stopped"
            ? "Stopped — restart needed"
            : "Not loaded";

  return (
    <section
      aria-label="Browser Python sandbox"
      className={cn(
        "flex flex-col gap-3 rounded-xl border border-border bg-card p-3",
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-col gap-1">
          <h3 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
            <ShieldCheck className="size-4 text-emerald-600 dark:text-emerald-400" aria-hidden />
            Browser Python sandbox
          </h3>
          <p className="text-xs text-muted-foreground">
            Runs in your browser with Pyodide (CPython in WebAssembly). Loaded
            lazily only when you ask.
          </p>
        </div>
        <span
          role="status"
          aria-live="polite"
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-medium",
            phase === "ready"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : phase === "failed" || phase === "stopped"
                ? "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300"
                : "border-border bg-muted/40 text-muted-foreground",
          )}
        >
          {phase === "booting" || isRunning ? (
            <Loader2 className="size-3 animate-spin" aria-hidden />
          ) : (
            <span className="size-1.5 rounded-full bg-current" aria-hidden />
          )}
          {statusLabel}
        </span>
      </div>

      <div className="relative">
        {launched && (
          <iframe
            key={iframeKey}
            ref={iframeRef}
            title="Isolated Python sandbox runner"
            sandbox="allow-scripts"
            srcDoc={RLM_SANDBOX_SRCDOC}
            referrerPolicy="no-referrer"
            tabIndex={-1}
            aria-hidden="true"
            className="pointer-events-none absolute h-px w-px border-0 opacity-0"
          />
        )}
      </div>

      {!launched ? (
        <div className="flex flex-col gap-3 rounded-lg border border-dashed border-border bg-muted/20 p-4">
          <div className="flex flex-col gap-1 text-xs leading-relaxed text-muted-foreground">
            <p className="font-medium text-foreground">
              Lazy-loaded sandbox — nothing downloads until you click.
            </p>
            <p>
              Pyodide is fetched from jsDelivr into a sandboxed iframe, then
              network APIs and Python import escape hatches are disabled.
              Nothing you type or paste is sent to this site&apos;s server.
            </p>
          </div>
          <div>
            <Button
              type="button"
              size="sm"
              onClick={startSandbox}
              className={cn("h-8 gap-1.5 text-xs", FOCUS_RING)}
            >
              <Play className="size-3.5" aria-hidden />
              Load Python sandbox
            </Button>
          </div>
        </div>
      ) : (
        <>
          {phase === "booting" && (
            <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Downloading Pyodide WASM and starting Python in your browser…
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-800 dark:text-red-200"
            >
              <span className="flex min-w-0 items-start gap-2">
                <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                <span className="break-words">{errorMessage}</span>
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={startSandbox}
                className={cn("h-7 gap-1.5 text-xs", FOCUS_RING)}
              >
                <RotateCcw className="size-3.5" aria-hidden />
                Restart sandbox
              </Button>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor={editorId}
                className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground"
              >
                Python cell
              </label>
              <span className="text-[10px] text-muted-foreground">
                {contextLabel ? `${contextLabel} · ` : ""}
                <code className="font-mono">context</code> ={" "}
                {context.length.toLocaleString("en-US")} chars
              </span>
            </div>
            <textarea
              id={editorId}
              value={code}
              onChange={(event) => setCode(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                  event.preventDefault();
                  handleRun();
                }
              }}
              aria-describedby={hintId}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              rows={8}
              className={cn(
                "w-full resize-y rounded-lg border border-border bg-background p-3 font-mono text-xs leading-relaxed text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              )}
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p id={hintId} className="text-[10px] text-muted-foreground">
                Press <kbd className="rounded border border-border px-1 font-mono">⌘/Ctrl + Enter</kbd>{" "}
                to run. Top-level <code className="font-mono">await</code> works;
                use <code className="font-mono">print()</code> to see values.
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    finishPendingRun();
                    setIsRunning(false);
                    setResult(null);
                    setErrorMessage(null);
                    setPhase("booting");
                    setIframeKey((key) => key + 1);
                  }}
                  disabled={isRunning}
                  className={cn("h-8 gap-1.5 text-xs", FOCUS_RING)}
                >
                  <RotateCcw className="size-3.5" aria-hidden />
                  Restart
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleRun}
                  disabled={phase !== "ready" || isRunning || !code.trim()}
                  className={cn("h-8 gap-1.5 text-xs", FOCUS_RING)}
                >
                  {isRunning ? (
                    <Loader2 className="size-3.5 animate-spin" aria-hidden />
                  ) : (
                    <Play className="size-3.5" aria-hidden />
                  )}
                  {isRunning ? "Running…" : "Run cell"}
                </Button>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2 rounded-lg border border-border bg-muted/20 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                Output
              </span>
              {result && (
                <span
                  className={cn(
                    "inline-flex items-center gap-1 text-[10px]",
                    result.ok
                      ? "text-emerald-700 dark:text-emerald-300"
                      : "text-red-700 dark:text-red-300",
                  )}
                >
                  {result.ok ? (
                    <CheckCircle2 className="size-3" aria-hidden />
                  ) : (
                    <AlertTriangle className="size-3" aria-hidden />
                  )}
                  {result.ok ? "Completed" : "Failed"} in {result.durationMs} ms
                </span>
              )}
            </div>

            {isRunning && (
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin" aria-hidden />
                Running cell in the isolated worker…
              </p>
            )}

            {!isRunning && !result && (
              <p className="text-xs text-muted-foreground">
                No output yet. Run a cell to see stdout and stderr here.
              </p>
            )}

            {result && (
              <>
                <div>
                  <p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                    stdout
                  </p>
                  <pre
                    tabIndex={0}
                    aria-label="Sandbox stdout"
                    className="max-h-52 overflow-auto whitespace-pre-wrap break-words rounded-md border border-border bg-background p-2 font-mono text-[11px] leading-relaxed text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                  >
                    {result.stdout || "(no stdout)"}
                  </pre>
                </div>
                {result.stderr && (
                  <div>
                    <p className="mb-1 flex items-center gap-1 text-[10px] font-medium uppercase tracking-wide text-red-700 dark:text-red-300">
                      <AlertTriangle className="size-3" aria-hidden />
                      stderr
                    </p>
                    <pre
                      tabIndex={0}
                      aria-label="Sandbox stderr"
                      className="max-h-52 overflow-auto whitespace-pre-wrap break-words rounded-md border border-red-500/30 bg-red-500/10 p-2 font-mono text-[11px] leading-relaxed text-red-800 dark:text-red-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                    >
                      {result.stderr}
                    </pre>
                  </div>
                )}
              </>
            )}
          </div>
        </>
      )}

      <ul className="flex list-disc flex-col gap-1 pl-4 text-[11px] leading-relaxed text-muted-foreground">
        <li>
          Runs inside a sandboxed iframe with an opaque origin and a dedicated
          Web Worker; a 6-second timeout stops runaway cells.
        </li>
        <li>
          After Pyodide loads, <code className="font-mono">fetch</code>, XHR,
          WebSockets, and <code className="font-mono">importScripts</code> are
          replaced with blocked stubs, and Python imports of{" "}
          <code className="font-mono">socket</code>,{" "}
          <code className="font-mono">urllib</code>,{" "}
          <code className="font-mono">http</code>,{" "}
          <code className="font-mono">requests</code>,{" "}
          <code className="font-mono">js</code>,{" "}
          <code className="font-mono">micropip</code>, and{" "}
          <code className="font-mono">pyodide</code> are blocked.
        </li>
        <li>
          Your code, selected context, and pasted text stay in this browser
          tab and are never uploaded to the portfolio server.
        </li>
      </ul>
    </section>
  );
}
