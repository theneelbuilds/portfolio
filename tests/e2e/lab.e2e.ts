import { expect, test } from "@playwright/test";

test.describe("Project Lab index", () => {
  test("lists the live sandbox and local-only projects", async ({ page }) => {
    await page.goto("/lab");
    await expect(
      page.getByRole("heading", { name: "Project Lab" }),
    ).toBeVisible();

    for (const title of [
      "neural-swarms",
      "NeuralCode",
      "my-fast-rlm",
      "Always On Agent",
      "RouterAI",
    ]) {
      await expect(page.getByRole("heading", { name: title })).toBeVisible();
    }
    await expect(page.getByText("Live", { exact: true }).first()).toBeVisible();
    await expect(
      page.getByText("Coming soon", { exact: true }).first(),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Report abuse or a vulnerability/i }),
    ).toBeVisible();
  });
});

test.describe("NeuralCode demo", () => {
  test("navigating from /lab loads the isolated live sandbox document", async ({
    page,
  }) => {
    await page.goto("/lab");
    await page.getByRole("link", { name: /NeuralCode/ }).first().click();
    await page.waitForURL("**/lab/neuralcode");
    await expect
      .poll(() => page.evaluate(() => window.crossOriginIsolated))
      .toBe(true);
  });

  test("invite gate rejects/accepts codes and no fake replay is rendered", async ({
    page,
  }) => {
    await page.goto("/lab/neuralcode");

    await expect(
      page.locator('div[role="region"][aria-label*="replay" i]'),
    ).toHaveCount(0);

    // Wrong invite code shows an error.
    await page.getByPlaceholder("Enter invite code").fill("wrong-code");
    await page.getByRole("button", { name: "Unlock live sandbox" }).click();
    await expect(
      page.getByText("That invite code is not valid."),
    ).toBeVisible();

    // Correct invite code unlocks the start button.
    await page.getByPlaceholder("Enter invite code").fill("test-invite");
    await page.getByRole("button", { name: "Unlock live sandbox" }).click();
    await expect(
      page.getByRole("button", { name: "Start BrowserPod sandbox" }),
    ).toBeVisible();
    await expect(page.getByText("Powered by BrowserPod").first()).toBeVisible();
  });

  test("live BrowserPod boot (opt-in; needs network and ~40s)", async ({
    page,
  }) => {
    test.skip(
      process.env.E2E_LIVE_BROWSER_POD !== "1",
      "Set E2E_LIVE_BROWSER_POD=1 to boot the real BrowserPod sandbox.",
    );
    test.setTimeout(150_000);
    await page.goto("/lab/neuralcode");
    await page.getByPlaceholder("Enter invite code").fill("test-invite");
    await page.getByRole("button", { name: "Unlock live sandbox" }).click();
    await page
      .getByRole("button", { name: "Start BrowserPod sandbox" })
      .click();
    await expect(
      page.getByText("Sandbox ready. Paste an OpenRouter key"),
    ).toBeVisible({ timeout: 120_000 });
    await expect(
      page.locator('[data-neuralcode-terminal]'),
    ).toBeVisible();
  });
});

test.describe("projects without a browser sandbox", () => {
  test("local-only project pages show overview and local commands", async ({
    page,
  }) => {
    const expectations = [
      {
        path: "/lab/neural-swarms",
        title: "neural-swarms",
        command: "neural-swarm init",
      },
      {
        path: "/lab/my-fast-rlm",
        title: "my-fast-rlm",
        command: "uv run fast-rlm",
      },
      {
        path: "/lab/always-on-agent",
        title: "Always On Agent",
        command: "docker compose up -d",
      },
    ];

    for (const item of expectations) {
      const response = await page.goto(item.path);
      expect(response?.status(), item.path).toBe(200);
      await expect(
        page.getByRole("heading", { name: item.title, exact: true }),
      ).toBeVisible();
      await expect(
        page.getByText("No browser sandbox yet", { exact: true }),
      ).toBeVisible();
      await expect(page.getByText("What to try")).toBeVisible();
      await expect(
        page.getByRole("heading", { name: "Run it locally" }),
      ).toBeVisible();
      await expect(page.locator("body")).toContainText(item.command);
    }
  });

  test("removed rlm sandbox route is gone", async ({ page }) => {
    const response = await page.goto("/lab/rlm-sandbox");
    expect(response?.status()).toBe(404);
  });
});

test.describe("responsive layout", () => {
  test("no horizontal overflow at 390px on demo pages", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const path of [
      "/lab",
      "/lab/neuralcode",
      "/lab/neural-swarms",
      "/lab/my-fast-rlm",
      "/lab/always-on-agent",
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

test.describe("RouterAI guest demo (external deployment)", () => {
  test("guest chat flow", async ({ page }) => {
    const url = process.env.ROUTERAI_DEMO_URL;
    test.skip(
      !url,
      "Set ROUTERAI_DEMO_URL to run the RouterAI guest demo e2e test.",
    );
    await page.goto(url as string);
    await expect(page.getByText(/Guest demo/i).first()).toBeVisible();
    const input = page.getByRole("textbox").first();
    await input.fill("Say hello in one short sentence.");
    await page.keyboard.press("Enter");
    await expect(page.getByText(/Guest demo/i).first()).toBeVisible({
      timeout: 45_000,
    });
  });
});
