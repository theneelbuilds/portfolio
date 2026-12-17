"use client";

import { useId } from "react";
import { AlertTriangle, Check, ShieldAlert, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface ApprovalPromptProps {
  title?: string;
  /** The command or action being approved, e.g. "git push origin main". */
  action: string;
  /** One clear sentence about what will happen. */
  consequence: string;
  details?: string;
  approveLabel?: string;
  denyLabel?: string;
  onApprove: () => void;
  onDeny: () => void;
  disabled?: boolean;
  className?: string;
}

export function ApprovalPrompt({
  title = "Approval required",
  action,
  consequence,
  details,
  approveLabel = "Approve",
  denyLabel = "Deny",
  onApprove,
  onDeny,
  disabled = false,
  className,
}: ApprovalPromptProps) {
  const titleId = useId();
  const consequenceId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        "flex flex-col gap-3 rounded-xl border border-amber-500/40 bg-amber-500/5 p-4",
        className,
      )}
    >
      <div className="flex items-center gap-2">
        <ShieldAlert
          className="size-4 shrink-0 text-amber-700 dark:text-amber-300"
          aria-hidden
        />
        <h3 id={titleId} className="text-sm font-semibold text-foreground">
          {title}
        </h3>
      </div>

      <div className="rounded-lg border border-border bg-background px-3 py-2 font-mono text-xs text-foreground">
        <span className="select-none text-muted-foreground" aria-hidden>
          $&nbsp;
        </span>
        {action}
      </div>

      <p
        id={consequenceId}
        className="flex items-start gap-1.5 text-xs leading-relaxed text-amber-900 dark:text-amber-200"
      >
        <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        <span>{consequence}</span>
      </p>

      {details && (
        <pre className="overflow-x-auto rounded-md border border-border bg-muted/40 p-2.5 font-mono text-[11px] leading-relaxed text-muted-foreground">
          {details}
        </pre>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          onClick={onApprove}
          disabled={disabled}
          aria-describedby={consequenceId}
          className="h-8 gap-1.5 focus-visible:ring-2"
        >
          <Check className="size-3.5" aria-hidden />
          {approveLabel}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onDeny}
          disabled={disabled}
          className="h-8 gap-1.5 focus-visible:ring-2"
        >
          <X className="size-3.5" aria-hidden />
          {denyLabel}
        </Button>
      </div>
    </section>
  );
}
