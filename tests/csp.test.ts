import { describe, expect, test } from "bun:test";
import { buildCsp } from "../src/lib/security/csp";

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

  test("live neuralcode route widens only the required external hosts", () => {
    const csp = buildCsp({ nonce: "n", pathname: "/lab/neuralcode" });
    expect(csp).toContain("https://rt.browserpod.io");
    expect(csp).toContain("https://openrouter.ai");
    expect(csp).toContain("https://files.pythonhosted.org");
    expect(csp).toContain("wss://*.browserpod.io");
    expect(csp).toContain("worker-src 'self' blob: https://rt.browserpod.io");
  });

  test("rlm route allows the sandbox script by hash and other routes do not", () => {
    const withHash = buildCsp({
      nonce: "n",
      pathname: "/lab/my-fast-rlm",
      rlmSandboxHash: "hashvalue=",
    });
    expect(withHash).toContain("'sha256-hashvalue='");
    const elsewhere = buildCsp({
      nonce: "n",
      pathname: "/lab",
      rlmSandboxHash: "hashvalue=",
    });
    expect(elsewhere).not.toContain("sha256-hashvalue");
  });
});
