import { DATA } from "@/data/resume";

export type Project = (typeof DATA.projects)[number];

export interface ProjectLinkInfo {
  label: string;
  href: string;
  isGithub: boolean;
}

export interface ProjectLinks {
  source: ProjectLinkInfo | null;
  websites: ProjectLinkInfo[];
}

type ProjectLinkInput = {
  href: string;
  links: readonly {
    type: string;
    href: string;
  }[];
};

export function projectSlug(title: string): string {
  return title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function getProjects(): readonly Project[] {
  return DATA.projects;
}

export function getProjectBySlug(slug: string): Project | undefined {
  return DATA.projects.find((project) => projectSlug(project.title) === slug);
}

export function projectPath(title: string): string {
  return `/projects/${projectSlug(title)}`;
}

export function isGithubUrl(href: string): boolean {
  try {
    const hostname = new URL(href).hostname.toLowerCase();
    return hostname === "github.com" || hostname === "www.github.com";
  } catch {
    return false;
  }
}

function isSourceLabel(label: string): boolean {
  const normalized = label.trim().toLowerCase();
  return (
    normalized === "source" ||
    normalized === "github" ||
    normalized === "code"
  );
}

export function getProjectLinks(project: ProjectLinkInput): ProjectLinks {
  const entries = project.links.map((link) => ({
    label: link.type,
    href: link.href,
  }));

  if (
    project.href &&
    !entries.some((entry) => entry.href === project.href)
  ) {
    entries.push({
      label: isGithubUrl(project.href) ? "Source" : "Website",
      href: project.href,
    });
  }

  let source: ProjectLinkInfo | null = null;
  const websites: ProjectLinkInfo[] = [];

  for (const entry of entries) {
    const github = isGithubUrl(entry.href);
    if (!source && (github || isSourceLabel(entry.label))) {
      source = {
        label: entry.label || "Source",
        href: entry.href,
        isGithub: github,
      };
      continue;
    }

    if (!github && !isSourceLabel(entry.label)) {
      websites.push({
        label: entry.label || "Website",
        href: entry.href,
        isGithub: false,
      });
    }
  }

  return { source, websites };
}
