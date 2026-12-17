import type { ReactNode } from "react";
import { FlaskConical, History, ShieldAlert, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export type SessionBannerVariant =
  | "ephemeral"
  | "simulation"
  | "replay"
  | "browser-only";

const VARIANTS: Record<
  SessionBannerVariant,
  {
    icon: typeof ShieldAlert;
    title: string;
    body: string;
    styles: string;
  }
> = {
  ephemeral: {
    icon: ShieldAlert,
    title: "Ephemeral demo",
    body: "Don't paste secrets or personal data — this session is temporary and may be reset.",
    styles:
      "border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-200",
  },
  simulation: {
    icon: FlaskConical,
    title: "Simulation",
    body: "No real containers, bots, or external services are running. Every action is local to this page.",
    styles: "border-sky-500/30 bg-sky-500/10 text-sky-900 dark:text-sky-200",
  },
  replay: {
    icon: History,
    title: "Recorded replay",
    body: "Playback only — no live model calls or code execution.",
    styles:
      "border-violet-500/30 bg-violet-500/10 text-violet-900 dark:text-violet-200",
  },
  "browser-only": {
    icon: ShieldCheck,
    title: "Runs in your browser",
    body: "Nothing you type is uploaded or sent to a server.",
    styles:
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200",
  },
};

export function SessionBanner({
  variant = "ephemeral",
  title,
  children,
  className,
}: {
  variant?: SessionBannerVariant;
  title?: string;
  children?: ReactNode;
  className?: string;
}) {
  const config = VARIANTS[variant];
  const Icon = config.icon;

  return (
    <div
      role="note"
      className={cn(
        "flex items-start gap-2.5 rounded-lg border px-3 py-2.5 text-xs leading-relaxed",
        config.styles,
        className,
      )}
    >
      <Icon className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      <p>
        <span className="font-semibold">{title ?? config.title}:</span>{" "}
        {children ?? config.body}
      </p>
    </div>
  );
}
