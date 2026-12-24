import { browser } from "k6/browser";
import { check } from "k6";

const BASE_URL = __ENV.BASE_URL || "http://127.0.0.1:3100";
const INVITE_CODE = __ENV.INVITE_CODE || "test-invite";

export const options = {
  scenarios: {
    one_neuralcode_session: {
      executor: "shared-iterations",
      exec: "runSession",
      vus: 1,
      iterations: 1,
      options: { browser: { type: "chromium" } },
    },
  },
  thresholds: {
    checks: ["rate==1"],
  },
};

export async function runSession() {
  const page = await browser.newPage();
  try {
    const response = await page.goto(`${BASE_URL}/lab/neuralcode`, {
      waitUntil: "networkidle",
    });
    check(response, { "page loads": (r) => r && r.status() === 200 });

    await page.locator('input[placeholder="Enter invite code"]').fill(INVITE_CODE);
    await page
      .getByRole("button", { name: "Unlock live sandbox" })
      .click();
    await page
      .getByRole("button", { name: "Start BrowserPod sandbox" })
      .waitFor({ state: "visible", timeout: 15_000 });
    check(true, { "invite gate unlocked": () => true });

    await page
      .getByRole("button", { name: "Start BrowserPod sandbox" })
      .click();
    await page
      .getByText("Sandbox ready. Paste an OpenRouter key")
      .waitFor({ state: "visible", timeout: 120_000 });
    check(true, { "sandbox reached ready": () => true });
  } finally {
    await page.close();
  }
}
