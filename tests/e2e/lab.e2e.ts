import { expect, test } from "@playwright/test";

test.describe("Project Lab index", () => {
  test("lists the three runnable demos with honesty labels", async ({ page }) => {
    await page.goto("/lab");
    await expect(
      page.getByRole("heading", { name: "Project Lab" }),
    ).toBeVisible();

    for (const title of ["NeuralCode", "my-fast-rlm", "Always On Agent"]) {
      await expect(page.getByRole("heading", { name: title })).toBeVisible();
    }
    await expect(page.getByText("Replay", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Simulation", { exact: true }).first()).toBeVisible();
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

  test("public replay works and the invite gate rejects/accepts codes", async ({
    page,
  }) => {
    await page.goto("/lab/neuralcode");

    const replay = page.locator(
      'div[role="region"][aria-label="NeuralCode session replay"]',
    );
    await expect(replay).toBeVisible();
    await expect(replay.getByText("Replay, not live")).toBeVisible();

    const stepLabel = replay.getByText(/^Step \d+ of \d+$/);
    const before = await stepLabel.textContent();
    await replay.getByRole("button", { name: "Step forward" }).click();
    await expect(stepLabel).not.toHaveText(before ?? "");

    // Wrong invite code shows an error.
    await page.getByPlaceholder("Enter invite code").fill("wrong-code");
    await page.getByRole("button", { name: "Unlock live sandbox" }).click();
    await expect(
      page.getByText("That invite code is not valid."),
    ).toBeVisible();

    // Correct invite code unlocks the start button; replay stays visible.
    await page.getByPlaceholder("Enter invite code").fill("test-invite");
    await page.getByRole("button", { name: "Unlock live sandbox" }).click();
    await expect(
      page.getByRole("button", { name: "Start BrowserPod sandbox" }),
    ).toBeVisible();
    await expect(replay).toBeVisible();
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

test.describe("my-fast-rlm playground", () => {
  test("trace replay, mock context, and Pyodide sandbox work", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await page.goto("/lab/my-fast-rlm");
    await expect(
      page.getByRole("heading", { name: "my-fast-rlm", exact: true }),
    ).toBeVisible();

    // Captured trace playback.
    await expect(
      page.getByRole("button", { name: "Recorded run" }),
    ).toHaveAttribute("aria-pressed", "true");
    const stepStatus = page.getByRole("status").filter({ hasText: /^Step / });
    const before = await stepStatus.textContent();
    await page.getByRole("button", { name: "Next step" }).click();
    await expect(stepStatus).not.toHaveText(before ?? "");

    // Switch to deterministic mock model and a different sample.
    await page.getByRole("button", { name: "Mock model" }).click();
    await expect(
      page.getByRole("button", { name: "Mock model" }),
    ).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Paste your own" }).click();
    await page
      .getByPlaceholder("Paste a long document, reviews, code, or notes…")
      .fill("alpha alpha beta gamma");
    await expect(page.getByText(/characters/)).toBeVisible();

    // Lazy-loaded Pyodide sandbox: loads only on click, then runs a cell.
    await page.getByRole("button", { name: "Reviews" }).click();
    await page.getByRole("button", { name: "Load Python sandbox" }).click();
    await expect(page.getByText("Ready", { exact: true })).toBeVisible({
      timeout: 60_000,
    });
    await page.getByRole("button", { name: "Run cell" }).click();
    await expect(page.getByLabel("Sandbox stdout")).toContainText("reviews", {
      timeout: 20_000,
    });
    await expect(page.getByLabel("Sandbox stderr")).toHaveCount(0);
  });
});

test.describe("Always On Agent control room", () => {
  test("scenario runs, approval resolves, tabs and reset work", async ({
    page,
  }) => {
    await page.goto("/lab/always-on-agent");
    await expect(
      page.getByRole("heading", { name: "Always On Agent", exact: true }),
    ).toBeVisible();
    await expect(page.getByText("Simulation only").first()).toBeVisible();

    await page
      .getByRole("button", { name: /Deploy with approval/ })
      .click();
    await page.getByText("Approval required").waitFor({ state: "visible" });
    await page
      .getByRole("button", { name: "Approve deploy" })
      .click();
    await expect(
      page.getByText(/Approved.*deploy pipeline started/i),
    ).toBeVisible();
    await expect(
      page.getByRole("complementary", { name: "Operations sidebar" }),
    ).toContainText("1 approved");

    // Memory, dream, and secrets panels.
    await page.getByRole("tab", { name: "Nightly dream" }).click();
    await expect(page.getByText(/Memory consolidation/)).toBeVisible();
    await page.getByRole("tab", { name: "Secrets (redacted)" }).click();
    await expect(
      page.getByText(/Simulated values only/i),
    ).toBeVisible();
    await page.getByRole("tab", { name: "Memory" }).click();
    await page.getByRole("button", { name: /PROJECTS\.md/ }).click();
    await expect(page.locator("pre").filter({ hasText: /Deploy/ })).toBeVisible();

    // Engine toggle + reset.
    await page.getByRole("button", { name: "OpenCode" }).click();
    await expect(page.getByRole("button", { name: "OpenCode" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.getByRole("button", { name: "Reset" }).click();
    await expect(page.getByText(/Pick a scenario above/)).toBeVisible();
  });

  test("keyboard-only scenario completion and reduced motion", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/lab/always-on-agent");

    const scenario = page.getByRole("button", { name: /Morning brief/ });
    await scenario.focus();
    await page.keyboard.press("Enter");
    await expect(
      page.getByText("Good morning — send me a morning brief."),
    ).toBeVisible();

    const playPause = page.getByRole("button", {
      name: "Pause simulated clock",
    });
    await playPause.focus();
    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("button", { name: "Start simulated clock" }),
    ).toBeVisible();
  });
});

test.describe("responsive layout", () => {
  test("no horizontal overflow at 390px on demo pages", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const path of [
      "/lab",
      "/lab/neuralcode",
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
