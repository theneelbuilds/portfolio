import { expect, test } from "@playwright/test";

test.describe("Project Lab index", () => {
  test("lists the live sandbox and coming-soon demo", async ({ page }) => {
    await page.goto("/lab");
    await expect(
      page.getByRole("heading", { name: "Project Lab" }),
    ).toBeVisible();

    await expect(
      page.getByRole("heading", { name: "NeuralCode" }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: "RouterAI" })).toBeVisible();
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

test.describe("removed demo routes", () => {
  test("old replay/playground/simulator routes are gone", async ({ page }) => {
    for (const path of [
      "/lab/my-fast-rlm",
      "/lab/always-on-agent",
      "/lab/rlm-sandbox",
    ]) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(404);
    }
  });
});

test.describe("responsive layout", () => {
  test("no horizontal overflow at 390px on demo pages", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const path of ["/lab", "/lab/neuralcode"]) {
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
