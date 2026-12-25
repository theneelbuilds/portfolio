/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Check,
  Github,
  Globe,
} from "lucide-react";
import BlurFade from "@/components/magicui/blur-fade";
import BlurFadeText from "@/components/magicui/blur-fade-text";
import { DemoStatusBadge } from "@/components/lab/demo-status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getLabDemoForProject } from "@/data/lab";
import {
  getProjectBySlug,
  getProjectLinks,
  getProjects,
  projectSlug,
} from "@/lib/projects";

const BLUR_FADE_DELAY = 0.04;

export const dynamicParams = false;

export function generateStaticParams() {
  return getProjects().map((project) => ({
    slug: projectSlug(project.title),
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) return { title: "Project not found" };

  return {
    title: `${project.title} — Projects`,
    description: project.description,
  };
}

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) notFound();

  const demo = getLabDemoForProject(project.title);
  const { source, websites } = getProjectLinks(project);
  const projectPointers = demo?.projectPointers ?? [];
  const pointers = demo?.whatToTry ?? [];

  return (
    <main className="flex flex-col gap-8">
      <BlurFade delay={BLUR_FADE_DELAY}>
        <Link
          href="/projects"
          className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" aria-hidden />
          All projects
        </Link>
      </BlurFade>

      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-3xl font-bold tracking-tighter sm:text-4xl">
            <BlurFadeText
              delay={BLUR_FADE_DELAY}
              className="text-3xl font-bold tracking-tighter sm:text-4xl"
              yOffset={8}
              text={project.title}
            />
          </h1>
          {demo?.status === "live" && (
            <BlurFade delay={BLUR_FADE_DELAY * 2}>
              <DemoStatusBadge status={demo.status} />
            </BlurFade>
          )}
        </div>
        <BlurFade delay={BLUR_FADE_DELAY * 2}>
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Calendar className="size-3.5" aria-hidden />
            {project.dates}
          </p>
        </BlurFade>
      </header>

      {project.image && (
        <BlurFade delay={BLUR_FADE_DELAY * 3}>
          <div className="overflow-hidden rounded-xl border border-border bg-muted">
            <img
              src={project.image}
              alt={`${project.title} project preview`}
              className="w-full object-cover"
            />
          </div>
        </BlurFade>
      )}

      <BlurFade delay={BLUR_FADE_DELAY * 4}>
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            About
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            {project.description}
          </p>
        </section>
      </BlurFade>

      {projectPointers.length > 0 && (
        <section className="flex flex-col gap-2">
          <BlurFade delay={BLUR_FADE_DELAY * 5}>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Project pointers
            </h2>
          </BlurFade>
          <ul className="grid ">
            {projectPointers.map((feature, id) => (
              <li key={feature}>
                <BlurFade
                  delay={BLUR_FADE_DELAY * 6 + id * 0.05}
                  className="flex items-start gap-2 text-sm text-muted-foreground"
                >
                  <Check
                    className="mt-0.5 size-4 shrink-0 text-foreground"
                    aria-hidden
                  />
                  {feature}
                </BlurFade>
              </li>
            ))}
          </ul>
        </section>
      )}

      {(project.technologies.length > 0 || pointers.length > 0) && (
        <section className="flex flex-col gap-4">
          {/*<h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Project pointers
          </h2>*/}

          {pointers.length > 0 && (
            <div className="flex flex-col gap-2">
              <BlurFade delay={BLUR_FADE_DELAY * 7}>
                <h3 className="text-xs font-medium text-muted-foreground">
                  What to try
                </h3>
              </BlurFade>
              <ul className="grid gap-2">
                {pointers.map((item, id) => (
                  <li key={item}>
                    <BlurFade
                      delay={BLUR_FADE_DELAY * 8 + id * 0.05}
                      className="flex items-start gap-2 text-sm text-muted-foreground"
                    >
                      <Check
                        className="mt-0.5 size-4 shrink-0 text-foreground"
                        aria-hidden
                      />
                      {item}
                    </BlurFade>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {project.technologies.length > 0 && (
        <div className="flex flex-col gap-2">
          <BlurFade delay={BLUR_FADE_DELAY * 9}>
            <h3 className="text-xs font-medium text-muted-foreground">
              Technologies
            </h3>
          </BlurFade>
          <div className="flex flex-wrap gap-1.5">
            {project.technologies.map((technology, id) => (
              <BlurFade
                key={technology}
                delay={BLUR_FADE_DELAY * 10 + id * 0.05}
              >
                <Badge
                  variant="outline"
                  className="text-[11px] font-medium"
                >
                  {technology}
                </Badge>
              </BlurFade>
            ))}
          </div>
        </div>
      )}

      {(source || websites.length > 0 || demo?.status === "live") && (
        <BlurFade
          delay={BLUR_FADE_DELAY * 12}
          className="flex flex-wrap gap-2"
        >
          {source && (
            <Button asChild>
              <Link
                href={source.href}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Github className="size-4" aria-hidden />
                {source.isGithub ? "View on GitHub" : source.label}
                <ArrowUpRight className="size-3.5" aria-hidden />
              </Link>
            </Button>
          )}
          {websites.map((website) => (
            <Button key={website.href} variant="outline" asChild>
              <Link
                href={website.href}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Globe className="size-4" aria-hidden />
                {website.label}
                <ArrowUpRight className="size-3.5" aria-hidden />
              </Link>
            </Button>
          ))}
          {demo?.status === "live" && (
            <Button variant="outline" asChild>
              <Link href={demo.demoHref}>
                Open in Lab
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </Button>
          )}
        </BlurFade>
      )}
    </main>
  );
}
