import { createHash } from "node:crypto";
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import {
  RLM_SANDBOX_SCRIPT_HASH,
  RLM_SANDBOX_SRCDOC,
} from "../src/lib/lab/rlm/sandbox-doc";
import { buildMockRlmTrace } from "../src/lib/lab/rlm/mock-model";
import { RLM_SAMPLES } from "../src/lib/lab/rlm/samples";
import {
  computeCumulativeBudgets,
  parseRlmTrace,
} from "../src/lib/lab/rlm/trace";

describe("my-fast-rlm trace playground logic", () => {
  test("CSP hash matches the inline sandbox bootstrap script", () => {
    const start = RLM_SANDBOX_SRCDOC.indexOf("<script>") + "<script>".length;
    const end = RLM_SANDBOX_SRCDOC.indexOf("</script>");
    const script = RLM_SANDBOX_SRCDOC.slice(start, end);
    const hash = createHash("sha256").update(script).digest("base64");
    expect(RLM_SANDBOX_SCRIPT_HASH).toBe(hash);
  });

  test("parses the captured reviews JSONL fixture", () => {
    const jsonl = readFileSync(
      new URL("../public/demos/rlm/reviews.jsonl", import.meta.url),
      "utf8",
    );
    const trace = parseRlmTrace(jsonl);
    expect(trace.runs.length).toBe(3);
    expect(trace.sequence.length).toBeGreaterThan(5);
    expect(trace.hasFinalResult).toBe(true);
    expect(trace.skippedLines).toBe(0);
  });

  test("mock model is deterministic and recursively shaped", () => {
    const sample = RLM_SAMPLES[0];
    const first = buildMockRlmTrace({
      kind: sample.id,
      context: sample.context,
      query: sample.query,
    });
    const second = buildMockRlmTrace({
      kind: sample.id,
      context: sample.context,
      query: sample.query,
    });
    expect(first.sequence.map((cell) => cell.id)).toEqual(
      second.sequence.map((cell) => cell.id),
    );
    expect(first.runs.length).toBe(3);
    expect(first.maxDepth).toBe(1);
    expect(first.hasFinalResult).toBe(true);
    expect(first.sequence.some((cell) => cell.depth === 1)).toBe(true);

    const budgets = computeCumulativeBudgets(first);
    const final = budgets[budgets.length - 1];
    expect(final.completed).toBe(true);
    expect(final.depth).toBe(1);
    expect(final.tokens).toBeGreaterThan(0);
    expect(final.costUsd).toBeLessThan(0.25);
  });

  test("custom context changes the mock result", () => {
    const a = buildMockRlmTrace({
      kind: "custom",
      context: "alpha alpha beta gamma",
      query: "summarize",
    });
    const b = buildMockRlmTrace({
      kind: "custom",
      context: "delta delta epsilon zeta",
      query: "summarize",
    });
    expect(JSON.stringify(a.finalResult)).not.toBe(
      JSON.stringify(b.finalResult),
    );
  });
});
