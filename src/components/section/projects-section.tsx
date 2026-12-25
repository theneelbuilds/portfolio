import Link from "next/link";
import { ArrowRight } from "lucide-react";
import BlurFade from "@/components/magicui/blur-fade";
import { ProjectCard } from "@/components/project-card";
import { Button } from "@/components/ui/button";
import { getLabDemoForProject } from "@/data/lab";
import { DATA } from "@/data/resume";
import { projectPath } from "@/lib/projects";

const BLUR_FADE_DELAY = 0.04;
const FEATURED_PROJECT_COUNT = 4;

export default function ProjectsSection() {
    return (
        <section id="projects">
            <div className="flex min-h-0 flex-col gap-y-8">
                <div className="flex flex-col gap-y-4 items-center justify-center">
                    <div className="flex items-center w-full">
                        <div
                            className="flex-1 h-px bg-linear-to-r from-transparent from-5% via-border via-95% to-transparent"

                        />
                        <div className="border bg-primary z-10 rounded-xl px-4 py-1">
                            <span className="text-background text-sm font-medium">My Projects</span>
                        </div>
                        <div
                            className="flex-1 h-px bg-linear-to-l from-transparent from-5% via-border via-95% to-transparent"

                        />
                    </div>
                    <div className="flex flex-col gap-y-3 items-center justify-center">
                        <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl">Check out my latest work</h2>
                        <p className="text-muted-foreground md:text-lg/relaxed lg:text-base/relaxed xl:text-lg/relaxed text-balance text-center">
                            I&apos;ve worked on a variety of projects, from simple
                            websites to complex web applications. Here are a few of my
                            favorites.
                        </p>
                    </div>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 max-w-[800px] mx-auto auto-rows-fr">
                    {DATA.projects.slice(0, FEATURED_PROJECT_COUNT).map((project, id) => {
                        const demo = getLabDemoForProject(project.title);
                        return (
                            <BlurFade
                                key={project.title}
                                delay={BLUR_FADE_DELAY * 12 + id * 0.05}
                                className="h-full"
                            >
                                <ProjectCard
                                    detailHref={projectPath(project.title)}
                                    title={project.title}
                                    description={project.description}
                                    dates={project.dates}
                                    tags={project.technologies}
                                    image={project.image}
                                    video={project.video}
                                    links={project.links}
                                    demo={
                                        demo
                                            ? { href: demo.demoHref, status: demo.status }
                                            : undefined
                                    }
                                />
                            </BlurFade>
                        );
                    })}
                </div>
                <div className="flex justify-center">
                    <Button variant="outline" asChild>
                        <Link href="/projects">
                            See more projects
                            <ArrowRight className="size-3.5" aria-hidden />
                        </Link>
                    </Button>
                </div>
            </div>
        </section>
    );
}

