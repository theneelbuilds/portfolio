import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Github } from "lucide-react";
import { DemoFrame } from "@/components/lab/demo-frame";
import { LiveNeuralCodeSandbox } from "@/components/lab/neuralcode/live-sandbox";
import { NeuralCodeReplay } from "@/components/lab/neuralcode/replay-player";
import { SessionBanner } from "@/components/lab/session-banner";
import { Button } from "@/components/ui/button";
import { NEURALCODE_SESSION_JSONL } from "@/data/neuralcode-session";
import { parseNeuralCodeSession } from "@/lib/lab/neuralcode/parse-session";

const REPO_URL = "https://github.com/theneelbuilds/NeuralCode";

export const metadata: Metadata = {
  title: "NeuralCode live sandbox & replay — Lab",
  description:
    "Run the real NeuralCode CLI in an invite-only BrowserPod sandbox in your browser, or step through a public recorded session.",
  robots: { index: false, follow: false },
};

export default async function NeuralCodeReplayPage({
  searchParams,
}: {
  searchParams: Promise<{ live?: string | string[] }>;
}) {
  const session = parseNeuralCodeSession(NEURALCODE_SESSION_JSONL);
  const params = await searchParams;
  const liveOpen =
    process.env.DEMOS_ENABLED === "true" &&
    Boolean(process.env.LIVE_NEURALCODE_INVITE_CODE);
  const closedNotice = params.live === "closed";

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
          A terminal-first coding agent. Start the invite-only live sandbox to
          drive the real CLI in a tiny toy repo, or step through a recorded
          session below — no setup required.
        </p>
      </header>

      <SessionBanner variant="replay" title="Replay is public; live sandbox is invite-only">
        The recorded replay below is playback only. The live sandbox runs a
        real NeuralCode CLI inside a BrowserPod microVM in your tab, using your
        own OpenRouter key typed hidden inside the terminal.
      </SessionBanner>

      <DemoFrame
        title="Live NeuralCode sandbox"
        status="live"
        description="Invite-only · BrowserPod WASM microVM running in your browser"
        backHref="/lab"
        backLabel="All demos"
        githubUrl={REPO_URL}
      >
        <LiveNeuralCodeSandbox
          liveOpen={liveOpen}
          closedNotice={closedNotice}
        />
      </DemoFrame>

      <div id="neuralcode-replay" className="scroll-mt-6">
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
      </div>

      <section className="flex flex-col gap-3 rounded-xl border border-border p-4 text-sm text-muted-foreground">
        <h2 className="text-sm font-semibold text-foreground">
          What you are watching
        </h2>
        <p className="leading-relaxed">
          In the replay, the agent writes a todo plan, runs{" "}
          <code className="font-mono text-xs text-foreground">pytest -q</code>,
          reads the failing source, replaces one line, reruns the suite until it
          passes, and asks to commit. The commit is denied, so nothing leaves
          the workspace.
        </p>
        <p className="text-xs leading-relaxed">
          The replay was captured with the real NeuralCode harness against a
          local toy repo. A scripted local model endpoint kept the fixture
          deterministic and free; paths were made repo-relative and no keys are
          included.
        </p>
        <p className="text-xs leading-relaxed">
          The live sandbox loads BrowserPod&apos;s runtime from its CDN and
          runs a pinned NeuralCode snapshot in the visitor&apos;s tab. Because
          BrowserPod&apos;s Python is a 3.12 preview without native extension
          modules, the browser build uses pinned pure-Python wheels
          (<code className="font-mono text-xs text-foreground">openai 1.30.0</code>,{" "}
          <code className="font-mono text-xs text-foreground">pydantic 1.10.24</code>,
          and pure-Python dependencies) instead of NeuralCode&apos;s local
          Python 3.14 environment.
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
