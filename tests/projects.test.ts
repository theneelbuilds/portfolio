import { describe, expect, test } from "bun:test";
import {
  getProjectBySlug,
  getProjectLinks,
  getProjects,
  isGithubUrl,
  projectPath,
  projectSlug,
} from "../src/lib/projects";
import { DATA } from "../src/data/resume";

describe("project helpers", () => {
  test("slugifies project titles", () => {
    expect(projectSlug("neural-swarms")).toBe("neural-swarms");
    expect(projectSlug("NeuralCode")).toBe("neuralcode");
    expect(projectSlug("Always On Agent")).toBe("always-on-agent");
    expect(projectPath("RouterAI")).toBe("/projects/routerai");
  });

  test("finds every project by its generated slug", () => {
    const projects = getProjects();
    expect(projects.length).toBe(DATA.projects.length);
    for (const project of projects) {
      expect(getProjectBySlug(projectSlug(project.title))).toEqual(project);
    }
    expect(getProjectBySlug("missing-project")).toBeUndefined();
  });

  test("returns the GitHub source link", () => {
    const project = getProjectBySlug("neural-swarms");
    if (!project) throw new Error("neural-swarms missing");
    const links = getProjectLinks(project);
    expect(links.source).toEqual({
      label: "Source",
      href: "https://github.com/theneelbuilds/neural-swarms",
      isGithub: true,
    });
    expect(links.websites).toEqual([]);
  });

  test("separates website links from the source link", () => {
    const links = getProjectLinks({
      href: "https://github.com/example/project",
      links: [
        { type: "Source", href: "https://github.com/example/project" },
        { type: "Website", href: "https://project.example.com" },
      ],
    });
    expect(links.source?.href).toBe("https://github.com/example/project");
    expect(links.websites).toEqual([
      {
        label: "Website",
        href: "https://project.example.com",
        isGithub: false,
      },
    ]);
  });

  test("treats a non-GitHub project href as a website", () => {
    const links = getProjectLinks({
      href: "https://project.example.com",
      links: [],
    });
    expect(links.source).toBeNull();
    expect(links.websites).toEqual([
      {
        label: "Website",
        href: "https://project.example.com",
        isGithub: false,
      },
    ]);
    expect(isGithubUrl("https://github.com/example/project")).toBe(true);
    expect(isGithubUrl("https://project.example.com")).toBe(false);
  });
});
