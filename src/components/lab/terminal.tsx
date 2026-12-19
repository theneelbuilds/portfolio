"use client";

import type { ITheme, Terminal as XTermType } from "@xterm/xterm";
import type { FitAddon as FitAddonType } from "@xterm/addon-fit";
import "@xterm/xterm/css/xterm.css";
import { useEffect, useId, useRef, useState } from "react";
import { useTheme } from "next-themes";
import { Check, Copy, FileText, Monitor, SquareTerminal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface TerminalLine {
  id?: string;
  /** Text to print. ANSI escape codes are supported. */
  text: string;
  kind?: "input" | "output" | "system" | "error" | "success";
  /** Write without a trailing newline (useful for partial output). */
  partial?: boolean;
}

export interface TerminalProps {
  lines: readonly TerminalLine[];
  readOnly?: boolean;
  /** When provided (and not readOnly), a command input is shown below the terminal. */
  onCommand?: (command: string) => void;
  prompt?: string;
  animate?: boolean;
  animationDelayMs?: number;
  /** Change this value to clear the terminal and replay all lines from the start. */
  resetKey?: string | number;
  title?: string;
  ariaLabel?: string;
  height?: string;
  placeholder?: string;
  className?: string;
}

const LIGHT_THEME: ITheme = {
  background: "#ffffff",
  foreground: "#171717",
  cursor: "#171717",
  selectionBackground: "#d4d4d4",
};

const DARK_THEME: ITheme = {
  background: "#0a0a0a",
  foreground: "#e5e5e5",
  cursor: "#e5e5e5",
  selectionBackground: "#404040",
};

function stripAnsi(input: string) {
  // Remove CSI escape sequences so copied/plain text is readable.
  return input.replace(/\u001b\[[0-?]*[ -/]*[@-~]/g, "");
}

const KIND_CLASSES: Record<NonNullable<TerminalLine["kind"]>, string> = {
  input: "text-foreground",
  output: "text-muted-foreground",
  system: "text-sky-700 dark:text-sky-300",
  error: "text-red-700 dark:text-red-300",
  success: "text-emerald-700 dark:text-emerald-300",
};

export function Terminal({
  lines,
  readOnly = false,
  onCommand,
  prompt = "$ ",
  animate = false,
  animationDelayMs = 80,
  resetKey,
  title = "Terminal",
  ariaLabel,
  height = "18rem",
  placeholder = "Type a command…",
  className,
}: TerminalProps) {
  const { resolvedTheme } = useTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const termRef = useRef<XTermType | null>(null);
  const fitRef = useRef<FitAddonType | null>(null);
  const writtenCountRef = useRef(0);
  const lastResetKeyRef = useRef(resetKey);

  const [ready, setReady] = useState(false);
  const [plain, setPlain] = useState(false);
  const [copied, setCopied] = useState(false);
  const [command, setCommand] = useState("");
  const inputId = useId();
  const isInteractive = !readOnly && Boolean(onCommand);

  useEffect(() => {
    let disposed = false;
    let term: XTermType | null = null;
    let observer: ResizeObserver | null = null;
    let handleResize: (() => void) | null = null;

    async function setup() {
      const [{ Terminal: XTerm }, { FitAddon }] = await Promise.all([
        import("@xterm/xterm"),
        import("@xterm/addon-fit"),
      ]);
      if (disposed || !containerRef.current) return;

      term = new XTerm({
        convertEol: true,
        disableStdin: true,
        cursorBlink: false,
        cursorStyle: "bar",
        fontFamily:
          "var(--font-geist-mono), ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
        fontSize: 13,
        lineHeight: 1.35,
        scrollback: 1000,
        screenReaderMode: true,
        theme:
          document.documentElement.classList.contains("dark")
            ? DARK_THEME
            : LIGHT_THEME,
      });

      const fit = new FitAddon();
      term.loadAddon(fit);
      term.open(containerRef.current);

      const fitSafely = () => {
        try {
          fit.fit();
        } catch {
          // The container can be hidden or zero-sized during a layout change.
        }
      };
      fitSafely();

      if (typeof ResizeObserver !== "undefined") {
        observer = new ResizeObserver(fitSafely);
        observer.observe(containerRef.current);
      } else {
        handleResize = fitSafely;
        window.addEventListener("resize", handleResize);
      }

      termRef.current = term;
      fitRef.current = fit;
      setReady(true);
    }

    setup();

    return () => {
      disposed = true;
      observer?.disconnect();
      if (handleResize) window.removeEventListener("resize", handleResize);
      term?.dispose();
      termRef.current = null;
      fitRef.current = null;
    };
    // The terminal is created once; prop changes are handled by the effects below.
  }, []);

  useEffect(() => {
    const term = termRef.current;
    if (!term) return;
    term.options.theme = resolvedTheme === "dark" ? DARK_THEME : LIGHT_THEME;
  }, [resolvedTheme, ready]);

  useEffect(() => {
    if (plain) return;
    const fit = fitRef.current;
    if (!fit) return;
    const id = window.requestAnimationFrame(() => {
      try {
        fit.fit();
      } catch {
        // Ignore fit errors while the terminal is transitioning.
      }
    });
    return () => window.cancelAnimationFrame(id);
  }, [plain, ready]);

  useEffect(() => {
    const term = termRef.current;
    if (!term || !ready) return;

    const shouldReset =
      resetKey !== lastResetKeyRef.current ||
      lines.length < writtenCountRef.current;

    if (shouldReset) {
      lastResetKeyRef.current = resetKey;
      writtenCountRef.current = 0;
      term.reset();
      term.options.theme = resolvedTheme === "dark" ? DARK_THEME : LIGHT_THEME;
    }

    let index = writtenCountRef.current;
    if (index >= lines.length) return;

    const writeLine = (line: TerminalLine) => {
      if (line.partial) term.write(line.text);
      else term.writeln(line.text);
    };

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (!animate || reduceMotion) {
      for (; index < lines.length; index += 1) {
        writeLine(lines[index]);
      }
      writtenCountRef.current = lines.length;
      return;
    }

    let cancelled = false;
    const timers: number[] = [];
    const step = () => {
      if (cancelled) return;
      writeLine(lines[index]);
      index += 1;
      writtenCountRef.current = index;
      if (index < lines.length) {
        timers.push(window.setTimeout(step, animationDelayMs));
      }
    };
    timers.push(window.setTimeout(step, animationDelayMs));

    return () => {
      cancelled = true;
      for (const timer of timers) window.clearTimeout(timer);
    };
  }, [lines, ready, animate, animationDelayMs, resetKey, resolvedTheme]);

  async function handleCopy() {
    const text = lines.map((line) => stripAnsi(line.text)).join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be unavailable on insecure origins.
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = command.trim();
    if (!value || !onCommand) return;
    onCommand(value);
    setCommand("");
  }

  return (
    <div
      className={cn(
        "overflow-hidden rounded-lg border border-border bg-card",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/30 px-3 py-2">
        <div className="flex items-center gap-2 text-xs">
          <SquareTerminal
            className="size-3.5 text-muted-foreground"
            aria-hidden
          />
          <span className="font-medium text-foreground">{title}</span>
          {readOnly && (
            <span className="rounded-full border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground">
              Read-only
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 gap-1.5 text-xs"
            onClick={() => setPlain((value) => !value)}
            aria-pressed={plain}
          >
            {plain ? (
              <Monitor className="size-3.5" aria-hidden />
            ) : (
              <FileText className="size-3.5" aria-hidden />
            )}
            {plain ? "Terminal view" : "Plain text"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 gap-1.5 text-xs"
            onClick={handleCopy}
          >
            {copied ? (
              <Check className="size-3.5" aria-hidden />
            ) : (
              <Copy className="size-3.5" aria-hidden />
            )}
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>
      </div>

      <div
        ref={containerRef}
        role="region"
        aria-label={ariaLabel ?? `${title} output`}
        data-lab-terminal=""
        className={cn("w-full px-2 py-2", plain && "hidden")}
        style={
          {
            height,
            "--lab-terminal-fg":
              resolvedTheme === "dark" ? DARK_THEME.foreground : LIGHT_THEME.foreground,
            "--lab-terminal-bg":
              resolvedTheme === "dark" ? DARK_THEME.background : LIGHT_THEME.background,
          } as React.CSSProperties
        }
      />

      {plain && (
        <pre
          tabIndex={0}
          aria-label={ariaLabel ?? `${title} output`}
          className="overflow-auto px-3 py-2 font-mono text-xs leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          style={{ height }}
        >
          {lines.length === 0 ? (
            <span className="text-muted-foreground">No output yet.</span>
          ) : (
            lines.map((line, index) => (
              <div
                key={line.id ?? index}
                className={
                  KIND_CLASSES[line.kind ?? "output"] ?? KIND_CLASSES.output
                }
              >
                {stripAnsi(line.text) || "\u00a0"}
              </div>
            ))
          )}
        </pre>
      )}

      {isInteractive && (
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 border-t border-border bg-muted/20 px-3 py-2"
        >
          <label htmlFor={inputId} className="sr-only">
            {title} command
          </label>
          <span
            className="shrink-0 font-mono text-xs text-muted-foreground"
            aria-hidden
          >
            {prompt}
          </span>
          <input
            id={inputId}
            value={command}
            onChange={(event) => setCommand(event.target.value)}
            placeholder={placeholder}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            className="min-w-0 flex-1 bg-transparent font-mono text-xs text-foreground outline-none placeholder:text-muted-foreground/70"
          />
          <span className="sr-only">
            Press Enter to run the command.
          </span>
        </form>
      )}
    </div>
  );
}
