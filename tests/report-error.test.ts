import { describe, expect, test } from "bun:test";
import {
  buildErrorReport,
  sanitizeText,
} from "../src/lib/observability/report-error";

describe("error report scrubbing", () => {
  test("redacts API keys, bearer tokens, emails, and IPs", () => {
    const input =
      "Failed with sk-or-v1-abcdefghijklmnop for user neel@example.com from 203.0.113.7 Authorization: Bearer abcdefghijklmnop";
    const output = sanitizeText(input);
    expect(output).not.toContain("sk-or-v1-abcdefghijklmnop");
    expect(output).not.toContain("neel@example.com");
    expect(output).not.toContain("203.0.113.7");
    expect(output).not.toContain("abcdefghijklmnop");
    expect(output).toContain("[redacted-key]");
    expect(output).toContain("[redacted-email]");
    expect(output).toContain("[redacted-ip]");
  });

  test("truncates long messages and stacks", () => {
    const long = "x".repeat(5000);
    expect(sanitizeText(long, 100).length).toBeLessThanOrEqual(101);
    const report = buildErrorReport(
      "Demo",
      new Error(`boom sk-1234567890 ${"a".repeat(5000)}`),
      "at Child\nat Parent",
    );
    expect(report.event).toBe("lab.client_error");
    expect(report.message).not.toContain("sk-1234567890");
    expect(report.componentStack).toContain("at Child");
  });
});
