import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Github } from "lucide-react";
import { AlwaysOnControlRoom } from "@/components/lab/always-on/control-room";
import { DemoFrame } from "@/components/lab/demo-frame";
import { LocalRun } from "@/components/lab/local-run";
import { SessionBanner } from "@/components/lab/session-banner";
import { Button } from "@/components/ui/button";
import { getLabDemo } from "@/data/lab";

const REPO_URL = "https://github.com/theneelbuilds/always-on-agent";

export const metadata: Metadata = {
  title: "Always On Agent control room — Lab",
  description:
    "Explore the Always On Agent architecture in a browser-only control-room simulation: Telegram chat, inbox, worker, approvals, fake clock, memory, and nightly dream.",
  robots: { index: false, follow: false },
};

export default function AlwaysOnAgentPage() {
  const demo = getLabDemo("always-on-agent");

  return (
    <main className="flex flex-col gap-6">
      <Link
        href="/lab"
        className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <ArrowLeft className="size-3.5" aria-hidden />
        All demos
      </Link>

      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tighter sm:text-4xl">
          Always On Agent
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          See how a self-hosted personal agent moves work from Telegram to an
          inbox, a worker, a runner, and an outbox — with approvals, memory,
          timers, and a nightly dream consolidation.
        </p>
      </header>

      <SessionBanner variant="simulation" title="Simulation only">
        No real Telegram bot, Docker container, Tailscale network, MCP server,
        or credentials are running. Every action is local to this page.
      </SessionBanner>

      <DemoFrame
        title="Always On Agent control room"
        status="simulation"
        description="Scripted scenarios · fake clock · approvals · memory & dream"
        backHref="/lab"
        backLabel="All demos"
        githubUrl={REPO_URL}
      >
        <AlwaysOnControlRoom />
      </DemoFrame>

      <section className="flex flex-col gap-3 rounded-xl border border-border p-4 text-sm text-muted-foreground">
        <h2 className="text-sm font-semibold text-foreground">
          What is real vs simulated
        </h2>
        <ul className="flex list-disc flex-col gap-1.5 pl-4 text-xs leading-relaxed sm:text-sm">
          <li>
            <span className="font-medium text-foreground">State machine:</span>{" "}
            inbox → worker → runner → outbox, plus scheduler, approvals, and
            audit log, run for real in this tab as deterministic React state.
          </li>
          <li>
            <span className="font-medium text-foreground">Fake clock:</span>{" "}
            each tick adds the selected number of simulated minutes (1×, 60×,
            or 1440×) so scheduled timers visibly fire without waiting.
          </li>
          <li>
            <span className="font-medium text-foreground">Approvals:</span> a
            simulated <code className="font-mono text-xs">git push origin main</code>{" "}
            waits for Approve or Deny, then records the consequence and an audit
            line. Nothing is pushed.
          </li>
          <li>
            <span className="font-medium text-foreground">Memory, dream, secrets:</span>{" "}
            memory files and the nightly dream diff are editable state; secrets
            are redacted placeholders and the agent never sees raw values.
          </li>
          <li>
            <span className="font-medium text-foreground">Not running here:</span>{" "}
            the real Telegram bot, Docker Compose stack, SQLite inbox, Tailscale
            pages, MCP server, and Claude Code / OpenCode engines.
          </li>
        </ul>
        <div className="flex flex-wrap gap-2 pt-1">
          <Button asChild size="sm" variant="outline">
            <Link href={REPO_URL} target="_blank" rel="noopener noreferrer">
              <Github className="size-4" aria-hidden />
              always-on-agent source
              <ArrowUpRight className="size-3.5" aria-hidden />
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link href="/lab">
              <ArrowLeft className="size-4" aria-hidden />
              All demos
            </Link>
          </Button>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Run it locally
          </h2>
          <p className="text-xs text-muted-foreground">
            {demo?.runtime ??
              "Python · SQLite · Docker · Telegram · MCP"}
          </p>
        </div>
        <LocalRun
          commands={
            demo?.localCommands ?? [
              "git clone https://github.com/theneelbuilds/always-on-agent.git",
              "cd always-on-agent",
              "# follow ONBOARDING.md, then:",
              "./setup",
              "docker compose up -d",
            ]
          }
        />
      </section>
    </main>
  );
}
