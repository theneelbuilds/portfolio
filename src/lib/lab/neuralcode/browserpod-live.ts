/**
 * Browser-side glue for the invite-only NeuralCode demo.
 *
 * The BrowserPod runtime is loaded from BrowserPod's CDN (not bundled or
 * self-hosted, per the BrowserPod Community Licence). The pod gets a custom
 * fetch network that only permits the pinned PyPI downloads during setup and
 * the fixed OpenRouter chat-completions endpoint afterwards.
 */

export const BROWSERPOD_CDN_URL: string =
  "https://rt.browserpod.io/4.4.0/browserpod.js";

export const LIVE_PROVIDER_LABEL = "OpenRouter";
export const LIVE_MODEL_ID = "openrouter/free";
export const LIVE_MODEL_LABEL = "OpenRouter Free Models Router";
export const LIVE_MODELS_URL = "https://openrouter.ai/keys";

const FILES_URL = "/lab/neuralcode/files.json";
const BOOTSTRAP_URL = "/lab/neuralcode/bootstrap.py";
const SETUP_TIMEOUT_MS = 240_000;

export type LivePhase =
  | "loading-runtime"
  | "booting"
  | "writing-files"
  | "installing-deps"
  | "starting-terminal"
  | "ready";

interface BrowserPodTextFile {
  write(data: string): Promise<number>;
  close(): Promise<void>;
}

interface BrowserPodCustomTerminalOptions {
  cols?: number;
  rows?: number;
  onOutput: (buffer: Uint8Array, vt?: number) => void;
}

interface BrowserPodTerminal {
  write(data: string | Uint8Array): void;
}

interface BrowserPodFetchInit extends RequestInit {
  defaultFetch: typeof fetch;
}

interface BrowserPodNetwork {
  readonly __brand?: "browserpod-network";
}

interface BrowserPodInstance {
  createFile(path: string, mode: "utf-8"): Promise<BrowserPodTextFile>;
  createDirectory(
    path: string,
    options?: { recursive?: boolean },
  ): Promise<void>;
  createCustomTerminal(
    options: BrowserPodCustomTerminalOptions,
  ): Promise<BrowserPodTerminal>;
  createDefaultTerminal(element: HTMLElement): Promise<BrowserPodTerminal>;
  run(
    executable: string,
    args: string[],
    options: {
      terminal: BrowserPodTerminal;
      env?: string[];
      cwd?: string;
      echo?: boolean;
    },
  ): PromiseLike<number>;
}

interface BrowserPodSdk {
  boot(options?: {
    network?: BrowserPodNetwork;
    nodeVersion?: string;
    apiKey?: string;
    storageKey?: string;
  }): Promise<BrowserPodInstance>;
  createFetchNetwork(options?: {
    fetch?: (url: string, init: BrowserPodFetchInit) => Promise<Response>;
  }): Promise<BrowserPodNetwork>;
}

interface BrowserPodRuntimeModule {
  BrowserPod: BrowserPodSdk;
}

export interface StartSessionCallbacks {
  onPhase(phase: LivePhase, detail?: string): void;
}

const ALLOWED_OPENROUTER_PATH = "/api/v1/chat/completions";
const ALLOWED_PYPI_PATH_PREFIX = "/packages/";

export type PodNetworkPhase = "setup" | "session";

/** Pure allowlist check for requests leaving the pod. */
export function isAllowedPodRequest(
  urlString: string,
  options: { phase: PodNetworkPhase; method?: string },
): boolean {
  let url: URL;
  try {
    url = new URL(urlString);
  } catch {
    return false;
  }

  if (url.protocol !== "https:") return false;
  if (url.username || url.password || url.port) return false;

  const method = (options.method ?? "GET").toUpperCase();

  if (options.phase === "setup") {
    return (
      method === "GET" &&
      url.hostname === "files.pythonhosted.org" &&
      url.pathname.startsWith(ALLOWED_PYPI_PATH_PREFIX)
    );
  }

  return (
    method === "POST" &&
    url.hostname === "openrouter.ai" &&
    url.pathname === ALLOWED_OPENROUTER_PATH
  );
}

/**
 * The OpenAI SDK adds `x-stainless-*` telemetry headers that OpenRouter's CORS
 * preflight does not allow. They are not needed for the API call, so remove
 * them before the request leaves the browser sandbox.
 */
function sanitizeRequestHeaders(
  headers: HeadersInit | undefined,
): Headers | undefined {
  if (!headers) return undefined;
  const sanitized = new Headers(headers);
  for (const name of Array.from(sanitized.keys())) {
    if (name.toLowerCase().startsWith("x-stainless-")) {
      sanitized.delete(name);
    }
  }
  return sanitized;
}

function createGuardedFetch(getPhase: () => PodNetworkPhase) {
  return async (url: string, init: BrowserPodFetchInit): Promise<Response> => {
    const method = (init.method ?? "GET").toUpperCase();
    if (!isAllowedPodRequest(url, { phase: getPhase(), method })) {
      throw new TypeError("Blocked by the NeuralCode sandbox network policy.");
    }

    if (method !== "GET" && method !== "POST") {
      throw new TypeError("Method blocked by the NeuralCode sandbox network policy.");
    }

    const { defaultFetch, headers, ...requestInit } = init;
    const sanitizedHeaders = sanitizeRequestHeaders(headers);
    const nextInit: RequestInit = {
      ...requestInit,
      method,
      credentials: "omit",
      referrerPolicy: "no-referrer",
      redirect: "error",
    };
    if (sanitizedHeaders) nextInit.headers = sanitizedHeaders;
    return defaultFetch(url, nextInit);
  };
}

async function loadBrowserPodRuntime(): Promise<BrowserPodSdk> {
  const runtime = (await import(
    /* webpackIgnore: true */ /* turbopackIgnore: true */ BROWSERPOD_CDN_URL
  )) as BrowserPodRuntimeModule;
  if (!runtime?.BrowserPod) {
    throw new Error("BrowserPod runtime did not load.");
  }
  return runtime.BrowserPod;
}

async function fetchText(url: string): Promise<string> {
  const response = await fetch(url, { credentials: "omit" });
  if (!response.ok) {
    throw new Error(`Could not load ${url} (${response.status}).`);
  }
  return response.text();
}

async function writeWorkFiles(
  pod: BrowserPodInstance,
  files: Record<string, string>,
): Promise<void> {
  const base = "/home/user/work";
  const directories = new Set<string>();

  for (const relativePath of Object.keys(files)) {
    const segments = relativePath.split("/");
    if (
      !relativePath ||
      relativePath.startsWith("/") ||
      segments.some((segment) => !segment || segment === "." || segment === "..")
    ) {
      throw new Error(`Refusing to write unsafe path: ${relativePath}`);
    }
    const slash = relativePath.lastIndexOf("/");
    if (slash > 0) {
      directories.add(`${base}/${relativePath.slice(0, slash)}`);
    }
  }

  for (const directory of [...directories].sort()) {
    await pod.createDirectory(directory, { recursive: true });
  }

  for (const [relativePath, content] of Object.entries(files)) {
    const file = await pod.createFile(`${base}/${relativePath}`, "utf-8");
    await file.write(content);
    await file.close();
  }
}

async function writeTextFile(
  pod: BrowserPodInstance,
  path: string,
  content: string,
): Promise<void> {
  const file = await pod.createFile(path, "utf-8");
  await file.write(content);
  await file.close();
}

function withTimeout<T>(
  promise: PromiseLike<T>,
  timeoutMs: number,
  message: string,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let settled = false;
    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new Error(message));
    }, timeoutMs);

    Promise.resolve(promise).then(
      (value) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        resolve(value);
      },
      (reason: unknown) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        reject(reason);
      },
    );
  });
}

function stripAnsi(value: string): string {
  return value.replace(/\u001b\[[0-?]*[ -/]*[@-~]/g, "");
}

const START_SCRIPT = [
  'export PATH="$HOME/.local/bin:$PATH"',
  'export PYTHONPATH="$HOME/work"',
  'cd "$HOME/work/toy" || exit 1',
  'export BASE_URL="https://openrouter.ai/api/v1"',
  'export MODEL="openrouter/free"',
  "printf '%s\\n' 'NeuralCode live sandbox' '' 'Toy repo: /home/user/work/toy' 'Model: openrouter/free (OpenRouter Free Models Router)' '' 'Paste an OpenRouter API key below. Input is hidden and the key stays only inside this browser tab. It is sent only to openrouter.ai.' ''",
  "while :; do",
  "  printf '%s' 'OpenRouter API key: '",
  "  IFS= read -rs API_KEY",
  "  printf '\\n'",
  '  [ -n "$API_KEY" ] && break',
  "  printf '%s\\n' 'Key cannot be empty.'",
  "done",
  "export API_KEY",
  "printf '\\n%s\\n\\n' 'Starting NeuralCode. Try: fix the failing test in coupon.py'",
  "neuralcode",
  "status=$?",
  "printf '\\n%s %s\\n' 'NeuralCode exited with status' \"$status\"",
  "printf '%s\\n' 'Reload the page to start a fresh browser sandbox.'",
  'exit "$status"',
].join("\n");

/**
 * Boot a fresh BrowserPod, write the pinned NeuralCode snapshot, install the
 * pure-Python packages, and start the real NeuralCode CLI in the toy repo.
 * Resolves with the CLI exit code when the visitor's session ends.
 */
export async function startBrowserPodSession(
  terminalElement: HTMLElement,
  callbacks: StartSessionCallbacks,
): Promise<number> {
  if (!window.crossOriginIsolated) {
    throw new Error(
      "This page is missing cross-origin isolation, so BrowserPod cannot start. Reload the page directly (not via client-side navigation), or use the replay below.",
    );
  }
  if (typeof SharedArrayBuffer === "undefined") {
    throw new Error(
      "This browser does not expose SharedArrayBuffer. Try a recent desktop Chromium-based browser.",
    );
  }

  callbacks.onPhase("loading-runtime");
  const BrowserPod = await loadBrowserPodRuntime();

  let podPhase: PodNetworkPhase = "setup";
  callbacks.onPhase("booting");
  const network = await BrowserPod.createFetchNetwork({
    fetch: createGuardedFetch(() => podPhase),
  });
  const pod = await BrowserPod.boot({ network });

  callbacks.onPhase("writing-files");
  const [filesJson, bootstrapScript] = await Promise.all([
    fetchText(FILES_URL),
    fetchText(BOOTSTRAP_URL),
  ]);
  let files: Record<string, string>;
  try {
    files = JSON.parse(filesJson) as Record<string, string>;
  } catch {
    throw new Error("The pinned NeuralCode snapshot could not be read.");
  }
  await writeWorkFiles(pod, files);
  await writeTextFile(pod, "/home/user/bootstrap.py", bootstrapScript);

  callbacks.onPhase("installing-deps");
  const decoder = new TextDecoder();
  const pendingRef = { value: "" };
  let logTail = "";
  let bootstrapError: string | null = null;

  const consumeText = (text: string) => {
    logTail = (logTail + text).slice(-3000);
    pendingRef.value = (pendingRef.value + text).slice(-16_384);
    const lines = pendingRef.value.split(/\r\n|\r|\n/);
    pendingRef.value = lines.pop() ?? "";
    for (const rawLine of lines) {
      const line = stripAnsi(rawLine).trim();
      if (line.startsWith("@@NC_STEP@@")) {
        callbacks.onPhase("installing-deps", line.slice("@@NC_STEP@@".length));
      } else if (line.startsWith("@@NC_ERROR@@")) {
        bootstrapError = line.slice("@@NC_ERROR@@".length);
      }
    }
  };

  const setupTerminal = await pod.createCustomTerminal({
    cols: 120,
    rows: 40,
    onOutput: (buffer) => {
      // BrowserPod hands back a view over SharedArrayBuffer; TextDecoder
      // rejects that directly in Chromium, so copy into a regular buffer.
      const copy = new Uint8Array(buffer.byteLength);
      copy.set(buffer);
      consumeText(decoder.decode(copy, { stream: true }));
    },
  });

  const setupProcess = pod.run(
    "bash",
    ["-lc", "python3 /home/user/bootstrap.py"],
    { terminal: setupTerminal, cwd: "/home/user" },
  );

  let setupExit: number;
  try {
    setupExit = await withTimeout(
      Promise.resolve(setupProcess),
      SETUP_TIMEOUT_MS,
      "Preparing the Python sandbox took too long. Check your connection and try the replay below.",
    );
  } finally {
    podPhase = "session";
  }

  if (setupExit !== 0) {
    if (bootstrapError) {
      throw new Error(`Could not prepare the Python sandbox: ${bootstrapError}`);
    }
    const tail = stripAnsi(logTail)
      .split(/\r?\n|\r/)
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(-2)
      .join(" ");
    throw new Error(
      `Could not prepare the Python sandbox (setup exit ${setupExit}).${tail ? ` ${tail}` : ""}`,
    );
  }

  callbacks.onPhase("starting-terminal", "Opening the NeuralCode terminal...");
  const terminal = await pod.createDefaultTerminal(terminalElement);
  const sessionProcess = pod.run("bash", ["-lc", START_SCRIPT], {
    terminal,
    cwd: "/home/user/work/toy",
  });
  callbacks.onPhase("ready");
  return await Promise.resolve(sessionProcess);
}
