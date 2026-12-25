import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Clock,
  Github,
  ShieldCheck,
} from "lucide-react";
import BlurFade from "@/components/magicui/blur-fade";
import BlurFadeText from "@/components/magicui/blur-fade-text";
import { LocalRun } from "@/components/lab/local-run";
import { DemoStatusBadge } from "@/components/lab/demo-status-badge";
import { Button } from "@/components/ui/button";
import { getLabDemo, LAB_DEMOS } from "@/data/lab";

const BLUR_FADE_DELAY = 0.04;

export const dynamicParams = false;

export function generateStaticParams() {
  return LAB_DEMOS.filter((demo) => demo.slug !== "neuralcode").map(
    (demo) => ({ slug: demo.slug }),
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const demo = getLabDemo(slug);
  if (!demo) return { title: "Demo not found" };

  return {
    title: `${demo.title} — Lab`,
    description: demo.tagline,
    robots: { index: false, follow: false },
  };
}

export default async function LabDemoPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const demo = getLabDemo(slug);
  if (!demo) notFound();

  return (
    <main className="flex flex-col gap-8">
      <BlurFade delay={BLUR_FADE_DELAY}>
        <Link
          href="/lab"
          className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" aria-hidden />
          All demos
        </Link>
      </BlurFade>

      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-3xl font-bold tracking-tighter sm:text-4xl">
            <BlurFadeText
              delay={BLUR_FADE_DELAY}
              className="text-3xl font-bold tracking-tighter sm:text-4xl"
              yOffset={8}
              text={demo.title}
            />
          </h1>
          <BlurFade delay={BLUR_FADE_DELAY * 2}>
            <DemoStatusBadge status={demo.status} />
          </BlurFade>
        </div>
        <BlurFadeText
          delay={BLUR_FADE_DELAY}
          className="text-sm text-muted-foreground sm:text-base"
          text={demo.tagline}
        />
      </header>

      {demo.status === "coming soon" && (
        <BlurFade delay={BLUR_FADE_DELAY * 3}>
          <div className="flex gap-3 rounded-xl border border-border bg-muted/40 p-4">
            <Clock className="mt-0.5 size-4 shrink-0 text-foreground" aria-hidden />
            <div className="flex flex-col gap-1 text-sm">
              <p className="font-medium text-foreground">
                No browser sandbox yet
              </p>
              <p className="text-muted-foreground">
                This project does not have an in-browser demo. Run the real
                project locally with the commands below.
              </p>
              <p className="text-xs text-muted-foreground">
                {demo.plannedFormat}
              </p>
            </div>
          </div>
        </BlurFade>
      )}

      <section className="flex flex-col gap-2">
        <BlurFade delay={BLUR_FADE_DELAY * 4}>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Overview
          </h2>
        </BlurFade>
        <BlurFade delay={BLUR_FADE_DELAY * 5}>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {demo.summary}
          </p>
        </BlurFade>
      </section>

      <section className="flex flex-col gap-3">
        <BlurFade delay={BLUR_FADE_DELAY * 6}>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            What to try
          </h2>
        </BlurFade>
        <ul className="grid gap-2">
          {demo.whatToTry.map((item, id) => (
            <li key={item}>
              <BlurFade
                delay={BLUR_FADE_DELAY * 7 + id * 0.05}
                className="flex items-start gap-2 text-sm text-muted-foreground"
              >
                <Check className="mt-0.5 size-4 shrink-0 text-foreground" aria-hidden />
                {item}
              </BlurFade>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-3">
        <BlurFade delay={BLUR_FADE_DELAY * 8}>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            How it stays safe
          </h2>
        </BlurFade>
        <BlurFade delay={BLUR_FADE_DELAY * 9}>
          <div className="flex gap-3 rounded-xl border border-border p-4 text-sm text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-foreground" aria-hidden />
            <p>{demo.safetyNote}</p>
          </div>
        </BlurFade>
      </section>

      <section className="flex flex-col gap-3">
        <BlurFade delay={BLUR_FADE_DELAY * 10}>
          <div className="flex flex-col gap-1">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Run it locally
            </h2>
            <p className="text-xs text-muted-foreground">{demo.runtime}</p>
          </div>
        </BlurFade>
        <BlurFade delay={BLUR_FADE_DELAY * 11}>
          <LocalRun commands={demo.localCommands} />
        </BlurFade>
        {demo.plannedUrl && (
          <BlurFade delay={BLUR_FADE_DELAY * 12}>
            <p className="text-xs text-muted-foreground">
              Planned hosted demo:{" "}
              <span className="font-mono text-foreground">{demo.plannedUrl}</span>{" "}
              (not live yet)
            </p>
          </BlurFade>
        )}
      </section>

      <BlurFade
        delay={BLUR_FADE_DELAY * 13}
        className="flex flex-wrap gap-2"
      >
        <Button asChild>
          <Link
            href={demo.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Github className="size-4" aria-hidden />
            View source
            <ArrowUpRight className="size-3.5" aria-hidden />
          </Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/lab">
            <ArrowLeft className="size-4" aria-hidden />
            All demos
          </Link>
        </Button>
      </BlurFade>
    </main>
  );
}
