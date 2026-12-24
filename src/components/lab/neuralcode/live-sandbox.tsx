"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  Check,
  Circle,
  ExternalLink,
  KeyRound,
  Loader2,
  Lock,
  Play,
  RotateCcw,
  ShieldCheck,
  SquareTerminal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  LIVE_MODEL_LABEL,
  LIVE_MODELS_URL,
  LIVE_PROVIDER_LABEL,
  startBrowserPodSession,
  type LivePhase,
} from "@/lib/lab/neuralcode/browserpod-live";
import { cn } from "@/lib/utils";

const SETUP_STEPS: ReadonlyArray<{
  phase: LivePhase;
  label: string;
}> = [
  {
    phase: "loading-runtime",
    label: "Load the BrowserPod runtime from its CDN",
  },
  { phase: "booting", label: "Boot an isolated WASM sandbox in this tab" },
  {
    phase: "writing-files",
    label: "Copy the pinned NeuralCode snapshot and toy repo",
  },
  {
    phase: "installing-deps",
    label: "Install pinned pure-Python packages (SHA-256 verified)",
  },
  { phase: "starting-terminal", label: "Start NeuralCode in the toy repo" },
];

type RunStatus =
  | { kind: "idle" }
  | { kind: "setup"; phase: LivePhase; detail?: string }
  | { kind: "ended"; exitCode: number }
  | { kind: "error"; message: string };

const PHASE_ORDER: Record<LivePhase, number> = {
  "loading-runtime": 0,
  booting: 1,
  "writing-files": 2,
  "installing-deps": 3,
  "starting-terminal": 4,
  ready: 5,
};

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export interface LiveNeuralCodeSandboxProps {
  liveOpen: boolean;
  closedNotice?: boolean;
}

export function LiveNeuralCodeSandbox({
  liveOpen,
  closedNotice = false,
}: LiveNeuralCodeSandboxProps) {
  const inviteInputId = useId();
  const inviteHelpId = useId();
  const [inviteCode, setInviteCode] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [checkingInvite, setCheckingInvite] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);

  const [run, setRun] = useState<RunStatus>({ kind: "idle" });
  const [consoleVisible, setConsoleVisible] = useState(false);
  const terminalRef = useRef<HTMLDivElement>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Honor the server-side kill switch during an active session. Because the
  // pod runs entirely in this tab, only a reload can tear it down; the proxy
  // blocks new unlocks and this poll reloads existing tabs when the flag flips.
  useEffect(() => {
    if (!unlocked || !liveOpen) return;
    let cancelled = false;
    const check = async () => {
      try {
        const response = await fetch("/api/lab/neuralcode/access", {
          method: "GET",
          cache: "no-store",
          credentials: "omit",
        });
        const payload = (await response.json().catch(() => null)) as
          | { live?: boolean }
          | null;
        if (!cancelled && payload?.live === false) {
          window.location.replace("/lab/neuralcode?live=closed");
        }
      } catch {
        // Transient network error: keep the session and retry on next poll.
      }
    };
    const interval = window.setInterval(() => void check(), 15_000);
    void check();
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [unlocked, liveOpen]);

  async function handleUnlock(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = inviteCode.trim();
    if (!code || checkingInvite) return;

    setCheckingInvite(true);
    setInviteError(null);
    try {
      const response = await fetch("/api/lab/neuralcode/access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
        credentials: "omit",
      });
      const payload = (await response.json().catch(() => null)) as
        | { ok?: boolean; message?: string }
        | null;
      if (response.ok && payload?.ok) {
        setUnlocked(true);
        setInviteCode("");
      } else {
        setInviteError(payload?.message ?? "That invite code is not valid.");
      }
    } catch {
      setInviteError("Could not check the invite code. Check your connection and try again.");
    } finally {
      setCheckingInvite(false);
    }
  }

  async function waitForTerminalElement(): Promise<HTMLDivElement> {
    for (let attempt = 0; attempt < 90; attempt += 1) {
      if (terminalRef.current) return terminalRef.current;
      await new Promise<void>((resolve) => {
        window.requestAnimationFrame(() => resolve());
      });
    }
    throw new Error("Could not create the terminal container.");
  }

  async function handleStart() {
    setRun({ kind: "setup", phase: "loading-runtime" });
    setConsoleVisible(true);

    try {
      const host = await waitForTerminalElement();
      const exitCode = await startBrowserPodSession(host, {
        onPhase: (phase, detail) => {
          if (mountedRef.current) setRun({ kind: "setup", phase, detail });
        },
      });
      if (!mountedRef.current) return;
      setRun({ kind: "ended", exitCode });
    } catch (error) {
      if (!mountedRef.current) return;
      setConsoleVisible(false);
      setRun({
        kind: "error",
        message:
          error instanceof Error
            ? error.message
            : "The browser sandbox could not start. Use the replay below.",
      });
    }
  }

  useEffect(() => {
    if (
      run.kind !== "setup" ||
      run.phase !== "ready" ||
      !window.matchMedia("(pointer: fine)").matches
    ) {
      return;
    }
    const id = window.setTimeout(() => {
      terminalRef.current
        ?.querySelector<HTMLTextAreaElement>("textarea")
        ?.focus();
    }, 100);
    return () => window.clearTimeout(id);
  }, [run]);

  const setupPhase =
    run.kind === "setup" && run.phase !== "ready" ? run.phase : null;
  const isRunning = run.kind === "setup" && run.phase === "ready";
  const isStarting = run.kind === "setup" && run.phase !== "ready";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
            <SquareTerminal className="size-3" aria-hidden />
            Invite-only preview
          </span>
          <span className="text-xs text-muted-foreground">
            Real NeuralCode CLI in a browser microVM
          </span>
        </div>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Boots a real{" "}
          <code className="font-mono text-xs text-foreground">
            neuralcode
          </code>{" "}
          CLI and the failing coupon toy repo inside a BrowserPod WASM microVM
          in this tab. No shell or Python runs on this site&apos;s server.
        </p>
        <ul className="grid gap-1 text-xs text-muted-foreground sm:grid-cols-2">
          <li className="flex gap-1.5">
            <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-foreground" aria-hidden />
            Runs locally in your browser — $0 server compute
          </li>
          <li className="flex gap-1.5">
            <KeyRound className="mt-0.5 size-3.5 shrink-0 text-foreground" aria-hidden />
            Use your own {LIVE_PROVIDER_LABEL} key, typed hidden inside the
            terminal
          </li>
          <li className="flex gap-1.5">
            <Lock className="mt-0.5 size-3.5 shrink-0 text-foreground" aria-hidden />
            Network allowlist: {LIVE_PROVIDER_LABEL} only after pinned package
            setup
          </li>
          <li className="flex gap-1.5">
            <RotateCcw className="mt-0.5 size-3.5 shrink-0 text-foreground" aria-hidden />
            Fresh ephemeral sandbox each visit; closing the tab discards it
          </li>
        </ul>
      </div>

      {closedNotice && (
        <div
          role="alert"
          className="flex flex-col gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-200"
        >
          <p className="font-medium">Live sandbox closed</p>
          <p className="leading-relaxed">
            The operator closed the live sandbox while you were using it, so
            this tab was reset and the in-browser pod was discarded. Use the
            public replay below, or try again later.
          </p>
        </div>
      )}

      {!liveOpen ? (
        <div className="flex flex-col gap-1.5 rounded-lg border border-border bg-muted/30 p-3 text-xs leading-relaxed text-muted-foreground">
          <p className="font-medium text-foreground">
            Live sandbox is closed right now
          </p>
          <p>
            The invite-only BrowserPod panel is disabled by the operator. The
            recorded replay below is always available.
          </p>
        </div>
      ) : !unlocked ? (
        <form
          onSubmit={handleUnlock}
          className="flex flex-col gap-2 rounded-lg border border-border bg-muted/30 p-3"
        >
          <label
            htmlFor={inviteInputId}
            className="text-xs font-semibold text-foreground"
          >
            Invite code
          </label>
          <p id={inviteHelpId} className="text-xs leading-relaxed text-muted-foreground">
            The live sandbox is invite-only during preview. Enter the code you
            were given, or scroll down to the public recorded replay.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id={inviteInputId}
              type="text"
              value={inviteCode}
              onChange={(event) => setInviteCode(event.target.value)}
              placeholder="Enter invite code"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={256}
              aria-describedby={inviteHelpId}
              className={cn(
                "h-8 w-full rounded-md border border-input bg-background px-2.5 text-xs text-foreground placeholder:text-muted-foreground shadow-sm sm:max-w-xs",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              )}
            />
            <Button
              type="submit"
              size="sm"
              disabled={checkingInvite || inviteCode.trim().length === 0}
              className="h-8 gap-1.5 text-xs"
            >
              {checkingInvite ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden />
              ) : (
                <Lock className="size-3.5" aria-hidden />
              )}
              {checkingInvite ? "Checking…" : "Unlock live sandbox"}
            </Button>
          </div>
          {inviteError && (
            <p role="alert" className="text-xs text-red-700 dark:text-red-300">
              {inviteError}
            </p>
          )}
        </form>
      ) : (
        <div className="flex flex-col gap-2 rounded-lg border border-border bg-muted/30 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={handleStart}
              disabled={run.kind !== "idle"}
              className="h-8 gap-1.5 text-xs"
            >
              {isStarting ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden />
              ) : (
                <Play className="size-3.5" aria-hidden />
              )}
              {run.kind === "idle"
                ? "Start BrowserPod sandbox"
                : isStarting
                  ? "Starting sandbox…"
                  : isRunning
                    ? "Sandbox running"
                    : "Sandbox ended"}
            </Button>
            <a
              href={LIVE_MODELS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                "inline-flex items-center gap-1 text-xs text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground",
                FOCUS_RING,
              )}
            >
              Get an {LIVE_PROVIDER_LABEL} key
              <ExternalLink className="size-3" aria-hidden />
            </a>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Startup takes about 30–40 seconds while pinned pure-Python packages
            download from <code className="font-mono">files.pythonhosted.org</code>.
            Use a throwaway {LIVE_PROVIDER_LABEL} key with a low spending cap
            and revoke it afterwards. The key is entered hidden inside the
            terminal and is sent only from your browser to{" "}
            <code className="font-mono">openrouter.ai</code>; it never goes to
            this portfolio&apos;s server or logs. Model:{" "}
            <span className="text-foreground">{LIVE_MODEL_LABEL}</span>.
          </p>
        </div>
      )}

      <div aria-live="polite" className="flex flex-col gap-2">
        {run.kind === "setup" && setupPhase && (
          <ol className="flex flex-col gap-1.5 rounded-lg border border-border p-3 text-xs">
            {SETUP_STEPS.map((step) => {
              const stepIndex = PHASE_ORDER[step.phase];
              const currentIndex = PHASE_ORDER[setupPhase];
              const done = currentIndex > stepIndex;
              const current = currentIndex === stepIndex;
              return (
                <li
                  key={step.phase}
                  className={cn(
                    "flex items-center gap-2",
                    done && "text-muted-foreground",
                    current && "font-medium text-foreground",
                    !done && !current && "text-muted-foreground/70",
                  )}
                >
                  {done ? (
                    <Check className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden />
                  ) : current ? (
                    <Loader2 className="size-3.5 shrink-0 animate-spin" aria-hidden />
                  ) : (
                    <Circle className="size-3.5 shrink-0" aria-hidden />
                  )}
                  <span>
                    {step.label}
                    {current && run.detail ? ` — ${run.detail}` : ""}
                  </span>
                </li>
              );
            })}
          </ol>
        )}

        {isRunning && (
          <p className="text-xs text-muted-foreground">
            Sandbox ready. Paste an {LIVE_PROVIDER_LABEL} key when prompted in
            the terminal, then try:{" "}
            <span className="font-medium text-foreground">
              fix the failing test in coupon.py
            </span>
          </p>
        )}

        {run.kind === "ended" && (
          <p className="text-xs text-muted-foreground">
            The NeuralCode process ended (exit code {run.exitCode}). Reload the
            page to boot a fresh sandbox, or use the replay below.
          </p>
        )}

        {run.kind === "error" && (
          <div
            role="alert"
            className="flex flex-col gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-800 dark:text-red-200"
          >
            <p className="font-medium">Live sandbox could not start</p>
            <p className="leading-relaxed">{run.message}</p>
            <p className="flex flex-wrap gap-x-3 gap-y-1">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className={cn(
                  "font-medium underline underline-offset-4",
                  FOCUS_RING,
                )}
              >
                Reload this page directly
              </button>
              <a
                href="#neuralcode-replay"
                className="font-medium underline underline-offset-4"
              >
                Use the recorded replay below
              </a>
            </p>
          </div>
        )}
      </div>

      {consoleVisible && (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-foreground">
              Live terminal
            </h3>
            <p className="text-[11px] text-muted-foreground">
              Powered by{" "}
              <a
                href="https://browserpod.io"
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  "font-medium text-foreground underline underline-offset-4",
                  FOCUS_RING,
                )}
              >
                BrowserPod
              </a>
            </p>
          </div>
          <div className="overflow-hidden rounded-lg border border-border bg-black p-1">
            <div
              ref={terminalRef}
              data-neuralcode-terminal=""
              aria-label="Live NeuralCode terminal"
              className="h-[30rem] w-full sm:h-[34rem]"
            />
          </div>
        </div>
      )}

      <p className="text-[11px] leading-relaxed text-muted-foreground">
        Powered by{" "}
        <a
          href="https://browserpod.io"
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            "font-medium text-foreground underline underline-offset-4",
            FOCUS_RING,
          )}
        >
          BrowserPod
        </a>{" "}
        (WASM microVM in your browser). Python 3.12 preview with pinned
        pure-Python wheels; no native extensions or server sandbox.
      </p>
    </div>
  );
}
