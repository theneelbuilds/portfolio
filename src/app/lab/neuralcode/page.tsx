import type { Metadata } from "next";
import { ArrowLeft, Github, ShieldCheck } from "lucide-react";
import Link from "next/link";
import BlurFade from "@/components/magicui/blur-fade";
import BlurFadeText from "@/components/magicui/blur-fade-text";
import { DemoFrame } from "@/components/lab/demo-frame";
import { LocalRun } from "@/components/lab/local-run";
import { LiveNeuralCodeSandbox } from "@/components/lab/neuralcode/live-sandbox";
import { SessionBanner } from "@/components/lab/session-banner";
import { Button } from "@/components/ui/button";
import { getLabDemo } from "@/data/lab";

const REPO_URL = "https://github.com/theneelbuilds/NeuralCode";
const BLUR_FADE_DELAY = 0.04;

export const metadata: Metadata = {
  title: "NeuralCode live sandbox — Lab",
  description:
    "Run the real NeuralCode CLI in an invite-only BrowserPod sandbox in your browser.",
  robots: { index: false, follow: false },
};

export default async function NeuralCodePage({
  searchParams,
}: {
  searchParams: Promise<{ live?: string | string[] }>;
}) {
  const demo = getLabDemo("neuralcode");
  const params = await searchParams;
  const liveOpen =
    process.env.DEMOS_ENABLED === "true" &&
    Boolean(process.env.LIVE_NEURALCODE_INVITE_CODE);
  const closedNotice = params.live === "closed";

  return (
    <main className="flex flex-col gap-6">
      <BlurFade delay={BLUR_FADE_DELAY}>
        <Link
          href="/lab"
          className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <ArrowLeft className="size-3.5" aria-hidden />
          All demos
        </Link>
      </BlurFade>

      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tighter sm:text-4xl">
          <BlurFadeText
            delay={BLUR_FADE_DELAY}
            className="text-3xl font-bold tracking-tighter sm:text-4xl"
            yOffset={8}
            text="NeuralCode"
          />
        </h1>
        <BlurFadeText
          delay={BLUR_FADE_DELAY}
          className="max-w-2xl text-sm text-muted-foreground sm:text-base"
          text="Start the invite-only live sandbox to drive the real CLI in a tiny toy repo. Closing the tab discards the sandbox."
        />
      </header>

      <BlurFade delay={BLUR_FADE_DELAY * 3}>
        <SessionBanner
          variant="browser-only"
          title="Real CLI in a browser sandbox"
        >
          The live panel boots a real NeuralCode CLI inside a BrowserPod WASM
          microVM in this tab — no shell or Python runs on this site&apos;s
          server. Use your own OpenRouter key typed hidden inside the terminal.
        </SessionBanner>
      </BlurFade>

      <BlurFade delay={BLUR_FADE_DELAY * 4}>
        <DemoFrame
          title="NeuralCode live sandbox"
          status="live"
          description="Invite-only · BrowserPod WASM microVM running in your browser"
          backHref="/lab"
          backLabel="All demos"
          githubUrl={REPO_URL}
        >
          <LiveNeuralCodeSandbox liveOpen={liveOpen} closedNotice={closedNotice} />
        </DemoFrame>
      </BlurFade>

      <section className="flex flex-col gap-3 rounded-xl border border-border p-4 text-sm text-muted-foreground">
        <BlurFade delay={BLUR_FADE_DELAY * 5}>
          <h2 className="text-sm font-semibold text-foreground">
            What runs inside the sandbox
          </h2>
        </BlurFade>
        <BlurFade delay={BLUR_FADE_DELAY * 6}>
          <p className="leading-relaxed">
            The sandbox receives the pinned NeuralCode CLI snapshot and toy repo
            from this site, downloads and SHA-256 verifies the pinned pure-Python
            packages, then launches the real{" "}
            <code className="font-mono text-xs text-foreground">neuralcode</code>{" "}
            CLI in{" "}
            <code className="font-mono text-xs text-foreground">
              /home/user/work/toy
            </code>
            . The terminal is a real shell, not a scripted animation.
          </p>
        </BlurFade>
        <BlurFade delay={BLUR_FADE_DELAY * 7}>
          <p className="text-xs leading-relaxed">
            Because BrowserPod&apos;s Python is a 3.12 preview without native
            extension modules, the browser build uses pinned pure-Python wheels
            (<code className="font-mono text-xs text-foreground">openai 1.30.0</code>,{" "}
            <code className="font-mono text-xs text-foreground">pydantic 1.10.24</code>,
            and pure-Python dependencies) instead of NeuralCode&apos;s local
            Python 3.14 environment. Outbound requests are limited to the pinned
            package downloads during setup and the fixed OpenRouter endpoint
            afterwards.
          </p>
        </BlurFade>
        <BlurFade
          delay={BLUR_FADE_DELAY * 8}
          className="flex flex-wrap gap-2 pt-1"
        >
          <Button asChild size="sm" variant="outline">
            <Link href={REPO_URL} target="_blank" rel="noopener noreferrer">
              <Github className="size-4" aria-hidden />
              NeuralCode source
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link href="/lab">
              <ArrowLeft className="size-4" aria-hidden />
              All demos
            </Link>
          </Button>
        </BlurFade>
      </section>

      <section className="flex flex-col gap-3">
        <BlurFade delay={BLUR_FADE_DELAY * 9}>
          <div className="flex flex-col gap-1">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Run it locally
            </h2>
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <ShieldCheck className="size-3.5" aria-hidden />
              {demo?.runtime ?? "Python 3.14+ · uv"}
            </p>
          </div>
        </BlurFade>
        <BlurFade delay={BLUR_FADE_DELAY * 10}>
          <LocalRun
            commands={
              demo?.localCommands ?? [
                "git clone https://github.com/theneelbuilds/NeuralCode.git",
                "cd NeuralCode",
                "uv sync",
                "# add BASE_URL, API_KEY and MODEL to .envrc",
                "uv run --env-file .envrc neuralcode",
              ]
            }
          />
        </BlurFade>
      </section>
    </main>
  );
}
