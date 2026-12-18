import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Github } from "lucide-react";
import { DemoFrame } from "@/components/lab/demo-frame";
import { NeuralCodeReplay } from "@/components/lab/neuralcode/replay-player";
import { SessionBanner } from "@/components/lab/session-banner";
import { Button } from "@/components/ui/button";
import { NEURALCODE_SESSION_JSONL } from "@/data/neuralcode-session";
import { parseNeuralCodeSession } from "@/lib/lab/neuralcode/parse-session";

const REPO_URL = "https://github.com/theneelbuilds/NeuralCode";

export const metadata: Metadata = {
  title: "NeuralCode replay — Lab",
  description:
    "Step through a recorded NeuralCode session: plan with todos, a failing pytest run, a targeted edit, and a denied permission prompt.",
  robots: { index: false, follow: false },
};

export default function NeuralCodeReplayPage() {
  const session = parseNeuralCodeSession(NEURALCODE_SESSION_JSONL);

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
          NeuralCode
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          A terminal-first coding agent. Step through a recorded session that
          fixes a failing test in a toy checkout repo.
        </p>
      </header>

      <SessionBanner variant="replay">
        Playback only — no live model calls, API keys, or code execution.
      </SessionBanner>

      <DemoFrame
        title="NeuralCode session replay"
        status="replay"
        description="Toy repo: fix a failing coupon test"
        backHref="/lab"
        backLabel="All demos"
        githubUrl={REPO_URL}
      >
        <NeuralCodeReplay session={session} />
      </DemoFrame>

      <section className="flex flex-col gap-3 rounded-xl border border-border p-4 text-sm text-muted-foreground">
        <h2 className="text-sm font-semibold text-foreground">
          What you are watching
        </h2>
        <p className="leading-relaxed">
          The agent writes a todo plan, runs{" "}
          <code className="font-mono text-xs text-foreground">pytest -q</code>,
          reads the failing source, replaces one line, reruns the suite until it
          passes, and asks to commit. The commit is denied, so nothing leaves
          the workspace.
        </p>
        <p className="text-xs leading-relaxed">
          Captured with the real NeuralCode harness against a local toy repo. A
          scripted local model endpoint kept the fixture deterministic and free;
          paths were made repo-relative and no keys are included.
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          <Button asChild size="sm" variant="outline">
            <Link
              href={REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Github className="size-4" aria-hidden />
              NeuralCode source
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
    </main>
  );
}
