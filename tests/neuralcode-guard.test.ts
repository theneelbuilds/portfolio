import { describe, expect, test } from "bun:test";
import { isAllowedPodRequest } from "../src/lib/lab/neuralcode/browserpod-live";

describe("isAllowedPodRequest", () => {
  test("allows pinned PyPI downloads only during setup GET", () => {
    expect(
      isAllowedPodRequest(
        "https://files.pythonhosted.org/packages/ab/cd/pkg-1.0-py3-none-any.whl",
        { phase: "setup", method: "GET" },
      ),
    ).toBe(true);
    expect(
      isAllowedPodRequest(
        "https://files.pythonhosted.org/packages/ab/cd/pkg-1.0-py3-none-any.whl",
        { phase: "setup", method: "POST" },
      ),
    ).toBe(false);
    expect(
      isAllowedPodRequest("https://files.pythonhosted.org/simple/pkg/", {
        phase: "setup",
        method: "GET",
      }),
    ).toBe(false);
    expect(
      isAllowedPodRequest("https://files.pythonhosted.org/packages/x", {
        phase: "session",
        method: "GET",
      }),
    ).toBe(false);
  });

  test("allows only the fixed OpenRouter chat-completions POST in session", () => {
    expect(
      isAllowedPodRequest("https://openrouter.ai/api/v1/chat/completions", {
        phase: "session",
        method: "POST",
      }),
    ).toBe(true);
    expect(
      isAllowedPodRequest("https://openrouter.ai/api/v1/chat/completions", {
        phase: "session",
        method: "GET",
      }),
    ).toBe(false);
    expect(
      isAllowedPodRequest("https://openrouter.ai/api/v1/models", {
        phase: "session",
        method: "POST",
      }),
    ).toBe(false);
    expect(
      isAllowedPodRequest("https://openrouter.ai/api/v1/chat/completions", {
        phase: "setup",
        method: "POST",
      }),
    ).toBe(false);
  });

  test("rejects other hosts, schemes, ports, userinfo, and bad URLs", () => {
    expect(
      isAllowedPodRequest("https://example.com/packages/x", {
        phase: "setup",
        method: "GET",
      }),
    ).toBe(false);
    expect(
      isAllowedPodRequest("http://files.pythonhosted.org/packages/x", {
        phase: "setup",
        method: "GET",
      }),
    ).toBe(false);
    expect(
      isAllowedPodRequest("https://files.pythonhosted.org:444/packages/x", {
        phase: "setup",
        method: "GET",
      }),
    ).toBe(false);
    expect(
      isAllowedPodRequest("https://user:pass@openrouter.ai/api/v1/chat/completions", {
        phase: "session",
        method: "POST",
      }),
    ).toBe(false);
    expect(
      isAllowedPodRequest("not a url", { phase: "setup", method: "GET" }),
    ).toBe(false);
  });
});
