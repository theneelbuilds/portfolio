import { expect, test } from "@playwright/test";

const PROJECTS = [
  {
    slug: "neural-swarms",
    title: "neural-swarms",
    description:
      "A minimal harness that gives birth to swarms of coding agents.",
    image: "/neural_swarms.png",
  },
  {
    slug: "my-fast-rlm",
    title: "my-fast-rlm",
    description:
      "A lightweight, feature-rich Recursive Language Model framework",
    image: "/my-fast-rlm.png",
  },
  {
    slug: "neuralcode",
    title: "NeuralCode",
    description: "A minimal, terminal-first coding agent harness",
    image: "/NeuralCode.png",
  },
  {
    slug: "routerai",
    title: "RouterAI",
    description: "An open-source, full-stack AI chat platform",
    image: "/RouterAI.png",
  },
  {
    slug: "always-on-agent",
    title: "Always On Agent",
    description: "A self-hosted, always-on personal AI agent",
    image: "/always-on-agent.png",
  },
];

test.describe("Projects index", () => {
  test("lists every project with a short description", async ({ page }) => {
    const response = await page.goto("/projects");
    expect(response?.status()).toBe(200);
    await expect(
      page.getByRole("heading", { name: "Projects", level: 1 }),
    ).toBeVisible();
    await expect(page.getByText("5 projects")).toBeVisible();

    for (const project of PROJECTS) {
      const link = page.locator(`a[href="/projects/${project.slug}"]`);
      await expect(link).toBeVisible();
      await expect(link).toContainText(project.title);
      await expect(link).toContainText(project.description);
    }

    await expect(
      page.getByRole("heading", { name: "Key features" }),
    ).toHaveCount(PROJECTS.length);
    await expect(
      page.getByText("Terminal-first AI coding agent built from scratch."),
    ).toBeVisible();
  });

  test("clicking a project opens its detail page", async ({ page }) => {
    await page.goto("/projects");
    await page.locator('a[href="/projects/neural-swarms"]').click();
    await page.waitForURL("**/projects/neural-swarms");

    await expect(
      page.getByRole("heading", { name: "neural-swarms", level: 1 }),
    ).toBeVisible();
    await expect(
      page.getByRole("img", { name: "neural-swarms project preview" }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: "About" })).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Project pointers" }),
    ).toBeVisible();
    await expect(
      page.getByText(
        "Ask a coding agent to design a swarm for a problem and validate the YAML",
      ),
    ).toBeVisible();
    await expect(page.getByText("Technologies")).toBeVisible();
    await expect(page.getByRole("link", { name: /Open in Lab/i })).toBeVisible();

    const github = page.getByRole("link", { name: /View on GitHub/i });
    await expect(github).toBeVisible();
    await expect(github).toHaveAttribute(
      "href",
      "https://github.com/theneelbuilds/neural-swarms",
    );
  });
});

test.describe("Project detail pages", () => {
  test("every project renders its image, description, pointers, and GitHub link", async ({
    page,
  }) => {
    for (const project of PROJECTS) {
      const response = await page.goto(`/projects/${project.slug}`);
      expect(response?.status(), project.slug).toBe(200);
      await expect(
        page.getByRole("heading", { name: project.title, level: 1 }),
      ).toBeVisible();
      await expect(page.locator("body")).toContainText(project.description);
      await expect(
        page.getByRole("img", { name: `${project.title} project preview` }),
      ).toBeVisible();
      await expect(
        page.getByRole("heading", { name: "Project pointers" }),
      ).toBeVisible();
      await expect(
        page.getByRole("link", { name: /View on GitHub/i }),
      ).toBeVisible();
    }
  });

  test("unknown project routes return 404", async ({ page }) => {
    const response = await page.goto("/projects/does-not-exist");
    expect(response?.status()).toBe(404);
  });
});

test.describe("Projects responsive layout", () => {
  test("no horizontal overflow at 390px", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const path of [
      "/projects",
      "/projects/neural-swarms",
      "/projects/always-on-agent",
    ]) {
      await page.goto(path);
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(overflow, `${path} horizontal overflow`).toBeLessThanOrEqual(1);
    }
  });
});
