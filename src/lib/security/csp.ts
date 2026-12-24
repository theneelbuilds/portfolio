/**
 * Content-Security-Policy builder shared by the proxy (nonce generation) and
 * tests. The policy is intentionally strict by default and only widens
 * connect/worker/script sources on the routes that need them.
 */

export interface CspOptions {
  nonce: string;
  pathname: string;
  /** Base64 SHA-256 hash (without prefix) for static inline sandbox bootstraps. */
  rlmSandboxHash?: string;
}

function isNeuralCodeLive(pathname: string): boolean {
  return pathname === "/lab/neuralcode" || pathname.startsWith("/lab/neuralcode/");
}

function isRlmPlayground(pathname: string): boolean {
  return pathname === "/lab/my-fast-rlm" || pathname.startsWith("/lab/my-fast-rlm/");
}

export function buildCsp(options: CspOptions): string {
  const { nonce, pathname, rlmSandboxHash } = options;
  const live = isNeuralCodeLive(pathname);
  const rlm = isRlmPlayground(pathname);

  const scriptSrc = [
    "'self'",
    `'nonce-${nonce}'`,
    "'strict-dynamic'",
    "'wasm-unsafe-eval'",
    // Fallback for browsers without strict-dynamic support. Also the source
    // the BrowserPod runtime module is dynamically imported from.
    "https://rt.browserpod.io",
  ];
  if (rlm && rlmSandboxHash) {
    // The Pyodide iframe is srcdoc, so it inherits this policy. Its inline
    // bootstrap must be explicitly allowed by hash.
    scriptSrc.push(`'sha256-${rlmSandboxHash}'`);
  }

  const connectSrc = ["'self'"];
  if (live) {
    connectSrc.push(
      "https://rt.browserpod.io",
      "https://*.browserpod.io",
      "wss://*.browserpod.io",
      "https://main.browserportal.io",
      "https://files.pythonhosted.org",
      "https://openrouter.ai",
    );
  }

  const workerSrc = ["'self'", "blob:"];
  if (live) workerSrc.push("https://rt.browserpod.io");

  return [
    "default-src 'self'",
    `script-src ${scriptSrc.join(" ")}`,
    // xterm.js, BrowserPod, and React style attributes rely on inline styles.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src ${connectSrc.join(" ")}`,
    `worker-src ${workerSrc.join(" ")}`,
    "child-src 'self' blob:",
    "frame-src 'self' blob: data:",
    "media-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "manifest-src 'self'",
    "upgrade-insecure-requests",
  ].join("; ");
}

export function generateNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}
