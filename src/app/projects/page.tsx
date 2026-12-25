import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import BlurFade from "@/components/magicui/blur-fade";
import { getProjects, projectPath } from "@/lib/projects";

const BLUR_FADE_DELAY = 0.04;

export const metadata: Metadata = {
  title: "Projects",
  description: "All projects built by Neel Contractor.",
};

export default function ProjectsPage() {
  const projects = getProjects();

  return (
    <main className="flex flex-col gap-8">
      <BlurFade delay={BLUR_FADE_DELAY * 6}>
        <div className="flex flex-col gap-4">
          <Link
            href="/"
            className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" aria-hidden />
            Back to portfolio
          </Link>
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-3xl font-bold tracking-tighter sm:text-4xl">
                Projects
              </h1>
              <span className="rounded-md border border-border bg-card px-2 py-0.5 text-xs text-muted-foreground">
                {projects.length} projects
              </span>
            </div>
            <p className="text-sm text-muted-foreground sm:text-base">
              Things I&apos;ve built, from AI agents to developer tools. Open a
              project for details, pointers, source code, and links.
            </p>
          </div>
        </div>
      </BlurFade>

      <div className="flex flex-col gap-3">
        {projects.map((project, id) => (
          <BlurFade
            key={project.title}
            delay={BLUR_FADE_DELAY * 12 + id * 0.05}
          >
            <Link
              href={projectPath(project.title)}
              className="group flex flex-col gap-2 rounded-xl border border-border p-5 transition-all hover:ring-2 hover:ring-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold group-hover:underline group-hover:underline-offset-4">
                      {project.title}
                    </h2>
                    <span className="text-xs text-muted-foreground">
                      {project.dates}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {project.description}
                  </p>
                </div>
                <ArrowRight
                  className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
                  aria-hidden
                />
              </div>
              {project.technologies.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {project.technologies.map((technology) => (
                    <Badge
                      key={technology}
                      variant="outline"
                      className="text-[11px] font-medium"
                    >
                      {technology}
                    </Badge>
                  ))}
                </div>
              )}
            </Link>
          </BlurFade>
        ))}
      </div>
    </main>
  );
}
