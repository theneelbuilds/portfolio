import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ShieldCheck, Sparkles } from "lucide-react";
import { DemoStatusBadge } from "@/components/lab/demo-status-badge";
import { LabLink } from "@/components/lab/lab-link";
import { LAB_DEMOS } from "@/data/lab";

export const metadata: Metadata = {
  title: "Lab",
  description:
    "Try Neel Contractor's projects in the browser — no cloning, installing, or API keys required.",
};

export default function LabPage() {
  return (
    <main className="flex flex-col gap-10">
      <div className="flex flex-col gap-4">
        <Link
          href="/"
          className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" aria-hidden />
          Back to portfolio
        </Link>
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold tracking-tighter sm:text-4xl">
            Project Lab
          </h1>
          <p className="max-w-xl text-sm text-muted-foreground sm:text-base">
            Try the projects from my resume right here in the browser. No
            cloning, no local setup, no API keys.
          </p>
        </div>
      </div>

      <div className="flex gap-3 rounded-xl border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-foreground" aria-hidden />
        <p>
          Static replays and simulations run entirely in your browser. Any live
          demo is invite-only, ephemeral, and capped while everything runs on
          free tiers.
        </p>
      </div>

      <div className="flex flex-col gap-4">
        {LAB_DEMOS.map((demo) => (
          <LabLink
            key={demo.slug}
            href={demo.demoHref}
            className="group flex flex-col rounded-xl border border-border p-5 transition-all hover:ring-2 hover:ring-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold">{demo.title}</h2>
                  <DemoStatusBadge status={demo.status} />
                </div>
                <p className="text-sm text-muted-foreground">{demo.tagline}</p>
              </div>
              <ArrowRight
                className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
                aria-hidden
              />
            </div>

            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {demo.summary}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="size-3.5" aria-hidden />
                {demo.plannedFormat}
              </span>
              <span>{demo.runtime}</span>
            </div>

            <div className="mt-4">
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                What to try
              </p>
              <ul className="mt-1.5 grid gap-1 text-xs text-muted-foreground sm:grid-cols-3 sm:gap-3">
                {demo.whatToTry.map((item) => (
                  <li key={item} className="flex gap-1.5">
                    <span className="text-foreground" aria-hidden>
                      ›
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </LabLink>
        ))}
      </div>

      <div className="rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground">
        <p>
          Prefer to run things yourself? Every project card links to its GitHub
          source, and each demo page has copy-paste local commands.
        </p>
        <p className="mt-3 text-xs">
          Use the demos responsibly — see the{" "}
          <Link
            href="https://github.com/NeelContractor/portfolio/blob/main/docs/security/acceptable-use.md"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-foreground underline underline-offset-4"
          >
            acceptable-use notice
          </Link>
          . Found a problem?{" "}
          <Link
            href="https://github.com/NeelContractor/portfolio/security/advisories/new"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-foreground underline underline-offset-4"
          >
            Report abuse or a vulnerability
          </Link>{" "}
          (never include real keys or private data).
        </p>
      </div>
    </main>
  );
}
