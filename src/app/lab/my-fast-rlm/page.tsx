import type { Metadata } from "next";
import Link from "next/link";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  ArrowLeft,
  ArrowUpRight,
  ExternalLink,
  Github,
  ShieldCheck,
} from "lucide-react";
import { DemoFrame } from "@/components/lab/demo-frame";
import { LocalRun } from "@/components/lab/local-run";
import { RlmPlayground } from "@/components/lab/rlm/rlm-playground";
import { SessionBanner } from "@/components/lab/session-banner";
import { Button } from "@/components/ui/button";
import { getLabDemo } from "@/data/lab";

export const dynamic = "force-static";

const REPO_URL = "https://github.com/theneelbuilds/my-fast-rlm";
const RAW_JSONL_URL = "/demos/rlm/reviews.jsonl";

export const metadata: Metadata = {
  title: "my-fast-rlm trace playground — Lab",
  description:
    "Step through a recursive language-model run, try a deterministic mock model on your own context, and run Python cells in a browser Pyodide sandbox.",
  robots: { index: false, follow: false },
};

export default function MyFastRlmPage() {
  const demo = getLabDemo("my-fast-rlm");
  const capturedJsonl = readFileSync(
    path.join(process.cwd(), "public", "demos", "rlm", "reviews.jsonl"),
    "utf8",
  );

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
          my-fast-rlm
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          Watch a recursive run split a document across subagents, see the
          REPL cells and budgets move, then try the same recursion with a
          deterministic mock model and run Python cells in your browser.
        </p>
      </header>

      <SessionBanner
        variant="browser-only"
        title="Simulation + browser Python"
      >
        The trace runs on a deterministic mock model (or the captured run) with
        no network calls. Python cells execute in a sandboxed Pyodide iframe in
        your tab — nothing you type or paste is uploaded or sent to this
        site&apos;s server.
      </SessionBanner>

      <DemoFrame
        title="my-fast-rlm trace playground"
        status="simulation"
        description="Captured trace replay · deterministic mock run · browser Python sandbox"
        backHref="/lab"
        backLabel="All demos"
        githubUrl={REPO_URL}
      >
        <RlmPlayground capturedJsonl={capturedJsonl} />
      </DemoFrame>

      <section className="flex flex-col gap-3 rounded-xl border border-border p-4 text-sm text-muted-foreground">
        <h2 className="text-sm font-semibold text-foreground">
          What is real vs simulated
        </h2>
        <ul className="flex list-disc flex-col gap-1.5 pl-4 text-xs leading-relaxed sm:text-sm">
          <li>
            <span className="font-medium text-foreground">Captured run:</span>{" "}
            the reviews trace comes from a real my-fast-rlm JSONL transcript
            (Pino events with subagents, REPL cells, schema validation, and a
            validated FINAL). Playback never executes that text.
          </li>
          <li>
            <span className="font-medium text-foreground">Mock model:</span>{" "}
            the other presets and any text you paste are analyzed by a
            deterministic in-browser model. It mirrors the recursion and
            delegation shape — no API key, no network, same input → same trace.
          </li>
          <li>
            <span className="font-medium text-foreground">Browser Python:</span>{" "}
            the sandbox is real CPython compiled to WebAssembly (Pyodide) inside
            a sandboxed iframe with an opaque origin, a dedicated worker, and
            network APIs disabled after load. Runaway cells time out after 6
            seconds.
          </li>
          <li>
            <span className="font-medium text-foreground">Not in the browser:</span>{" "}
            the full <code className="font-mono text-xs">fast-rlm</code> CLI and
            its Deno harness. Use the local commands below to run the real
            thing.
          </li>
        </ul>
        <div className="flex flex-wrap gap-2 pt-1">
          <Button asChild size="sm" variant="outline">
            <a href={RAW_JSONL_URL} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="size-4" aria-hidden />
              Open captured JSONL
            </a>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link href={REPO_URL} target="_blank" rel="noopener noreferrer">
              <Github className="size-4" aria-hidden />
              my-fast-rlm source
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
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <ShieldCheck className="size-3.5" aria-hidden />
            {demo?.runtime ?? "Python 3.11+ · Deno 2 · Pyodide"}
          </p>
        </div>
        <LocalRun
          commands={
            demo?.localCommands ?? [
              "git clone https://github.com/theneelbuilds/my-fast-rlm.git",
              "cd my-fast-rlm",
              "uv pip install -e .",
              "export RLM_MODEL_API_KEY=sk-or-...",
              'uv run fast-rlm "Generate 50 fruits and count number of r"',
            ]
          }
        />
      </section>
    </main>
  );
}
