import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { chromium } from "playwright";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { GIFEncoder, quantize, applyPalette } = require("gifenc");
const { PNG } = require("pngjs");

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:3100";
const OUT = resolve("docs/demos/lab-tour.gif");
const FRAME_DELAY_MS = 160;

const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_CHANNEL || "chrome",
  headless: true,
});
const context = await browser.newContext({
  viewport: { width: 720, height: 560 },
  deviceScaleFactor: 1,
  reducedMotion: "reduce",
});
const page = await context.newPage();

const frames = [];

async function captureWhile(action, minDurationMs = 0) {
  const started = Date.now();
  let stop = false;
  let pending = Promise.resolve();
  const loop = (async () => {
    while (!stop) {
      const shot = await page.screenshot({ type: "png" });
      frames.push(shot);
      await new Promise((r) => setTimeout(r, FRAME_DELAY_MS));
    }
    await pending;
  })();
  await action();
  const elapsed = Date.now() - started;
  if (elapsed < minDurationMs) {
    await new Promise((r) => setTimeout(r, minDurationMs - elapsed));
  }
  stop = true;
  await loop;
}

async function pause(ms) {
  await captureWhile(async () => undefined, ms);
}

// Scene 1: Lab index
await page.goto(`${BASE_URL}/lab`, { waitUntil: "networkidle" });
await page.waitForTimeout(600);
await captureWhile(async () => {
  await page.mouse.wheel(0, 180);
  await page.waitForTimeout(600);
  await page.mouse.wheel(0, -180);
}, 2500);

// Scene 2: NeuralCode replay
await page.goto(`${BASE_URL}/lab/neuralcode`, { waitUntil: "networkidle" });
await page.waitForTimeout(500);
await captureWhile(async () => {
  await page.locator("#neuralcode-replay").scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await page.getByRole("button", { name: "Step forward" }).click();
  await page.waitForTimeout(700);
  await page.getByRole("button", { name: "Step forward" }).click();
  await page.waitForTimeout(900);
}, 3200);

// Scene 3: my-fast-rlm trace playground
await page.goto(`${BASE_URL}/lab/my-fast-rlm`, { waitUntil: "networkidle" });
await page.waitForTimeout(500);
await captureWhile(async () => {
  await page.getByRole("button", { name: "Mock model" }).click();
  await page.waitForTimeout(400);
  await page.getByRole("button", { name: "Next step" }).click();
  await page.waitForTimeout(400);
  await page.getByRole("button", { name: "Next step" }).click();
  await page.waitForTimeout(500);
  await page.mouse.wheel(0, 260);
  await page.waitForTimeout(1000);
}, 3600);

// Scene 4: Always On Agent control room
await page.goto(`${BASE_URL}/lab/always-on-agent`, {
  waitUntil: "networkidle",
});
await page.waitForTimeout(500);
await captureWhile(async () => {
  await page.getByRole("button", { name: /Deploy with approval/ }).click();
  await page.getByText("Approval required").waitFor();
  await page.waitForTimeout(700);
  await page.getByRole("button", { name: "Approve deploy" }).click();
  await page.waitForTimeout(800);
  await page.getByRole("tab", { name: "Nightly dream" }).click();
  await page.waitForTimeout(900);
}, 4200);

await browser.close();

console.log(`Captured ${frames.length} frames`);

const gif = GIFEncoder();
for (let index = 0; index < frames.length; index += 1) {
  const png = PNG.sync.read(frames[index]);
  const rgba = new Uint8Array(png.data.buffer, png.data.byteOffset, png.data.byteLength);
  const palette = quantize(rgba, 128);
  const indexed = applyPalette(rgba, palette);
  gif.writeFrame(indexed, png.width, png.height, {
    palette,
    delay: FRAME_DELAY_MS,
  });
}
gif.finish();

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, gif.bytes());
console.log(`Wrote ${OUT} (${(gif.bytes().length / 1024 / 1024).toFixed(2)} MB)`);
