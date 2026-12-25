import { describe, expect, test } from "bun:test";
import { buildCsp } from "../src/lib/security/csp";

function withNodeEnv(value: string, fn: () => void) {
  const previous = process.env.NODE_ENV;
  process.env.NODE_ENV = value;
  try {
    fn();
  } finally {
    if (previous === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previous;
  }
}

describe("buildCsp", () => {
  test("strict defaults include nonce, object-src none, base-uri none, frame-ancestors none", () => {
    const csp = buildCsp({ nonce: "abc123", pathname: "/" });
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("script-src 'self' 'nonce-abc123' 'strict-dynamic'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("connect-src 'self';");
    expect(csp).toContain("worker-src 'self' blob:;");
    expect(csp).not.toContain("openrouter.ai");
    expect(csp).not.toContain("files.pythonhosted.org");
    expect(csp).not.toContain("wss://");
  });

  test("production and test CSPs omit 'unsafe-eval'", () => {
    for (const env of ["production", "test"]) {
      withNodeEnv(env, () => {
        const csp = buildCsp({ nonce: "n", pathname: "/" });
        expect(csp).not.toContain("'unsafe-eval'");
        expect(csp).toContain(
          "script-src 'self' 'nonce-n' 'strict-dynamic' 'wasm-unsafe-eval'",
        );
      });
    }
  });

  test("development CSP includes 'unsafe-eval' for React debugging features", () => {
    withNodeEnv("development", () => {
      const csp = buildCsp({ nonce: "dev", pathname: "/" });
      expect(csp).toContain(
        "script-src 'self' 'nonce-dev' 'strict-dynamic' 'wasm-unsafe-eval' 'unsafe-eval'",
      );
      expect(csp).toContain("https://rt.browserpod.io");
      expect(csp).toContain("object-src 'none'");
    });
  });

  test("live neuralcode route widens only the required external hosts", () => {
    const csp = buildCsp({ nonce: "n", pathname: "/lab/neuralcode" });
    expect(csp).toContain("https://rt.browserpod.io");
    expect(csp).toContain("https://openrouter.ai");
    expect(csp).toContain("https://files.pythonhosted.org");
    expect(csp).toContain("wss://*.browserpod.io");
    expect(csp).toContain("worker-src 'self' blob: https://rt.browserpod.io");
  });

  test("other lab routes do not inherit the live sandbox allowances", () => {
    const elsewhere = buildCsp({ nonce: "n", pathname: "/lab/routerai" });
    expect(elsewhere).not.toContain("openrouter.ai");
    expect(elsewhere).not.toContain("files.pythonhosted.org");
  });
});
