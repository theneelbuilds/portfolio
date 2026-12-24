/**
 * Static source for the isolated Pyodide iframe.
 *
 * The iframe is mounted with sandbox="allow-scripts" (opaque origin, no DOM
 * access to the parent) and a restrictive CSP. Pyodide is loaded lazily inside
 * a dedicated Worker; once ready, network APIs and Python import escape
 * hatches are disabled and the document CSP is tightened.
 */

export const RLM_PYODIDE_CDN =
  "https://cdn.jsdelivr.net/pyodide/v0.29.3/full/";

const PYTHON_PRELUDE = String.raw`
import builtins as _rlm_builtins
import sys as _rlm_sys
import importlib.abc as _rlm_importlib_abc

_RLM_BLOCKED_ROOTS = {
    "socket",
    "ssl",
    "http",
    "urllib",
    "urllib3",
    "requests",
    "httpx",
    "aiohttp",
    "ftplib",
    "smtplib",
    "telnetlib",
    "poplib",
    "imaplib",
    "xmlrpc",
    "webbrowser",
    "js",
    "micropip",
    "pyodide",
}

def _rlm_is_blocked(name):
    text = str(name or "")
    if not text:
        return False
    root = text.split(".", 1)[0]
    return root in _RLM_BLOCKED_ROOTS or text.startswith("pyodide.http")

_RLM_BLOCKED_MESSAGE = "Network and host access are disabled in this browser sandbox"

class _RLMSandboxFinder(_rlm_importlib_abc.MetaPathFinder):
    def find_spec(self, fullname, path=None, target=None):
        if _rlm_is_blocked(fullname):
            raise ImportError(_RLM_BLOCKED_MESSAGE + ": " + fullname)
        return None

_rlm_sys.meta_path.insert(0, _RLMSandboxFinder())
_rlm_real_import = _rlm_builtins.__import__

def _rlm_guarded_import(name, globals=None, locals=None, fromlist=(), level=0):
    if _rlm_is_blocked(name):
        raise ImportError(_RLM_BLOCKED_MESSAGE + ": " + str(name))
    return _rlm_real_import(name, globals, locals, fromlist, level)

_rlm_builtins.__import__ = _rlm_guarded_import
`;

function buildWorkerSource(): string {
  return String.raw`
var PYODIDE_CDN = ${JSON.stringify(RLM_PYODIDE_CDN)};
var PYTHON_PRELUDE = ${JSON.stringify(PYTHON_PRELUDE)};
var pyodide = null;
var currentStdout = "";
var currentStderr = "";
var lastContext = null;
var queue = Promise.resolve();

function appendOutput(existing, chunk) {
  var text = String(chunk == null ? "" : chunk);
  if (!text) return existing;
  return existing + text + (text.endsWith("\n") ? "" : "\n");
}

function denyWorkerNetwork() {
  var reject = function () {
    return Promise.reject(new Error("Network access is disabled in this sandbox."));
  };
  var boom = function () {
    throw new Error("Network access is disabled in this sandbox.");
  };
  try { Object.defineProperty(self, "fetch", { value: reject, configurable: false, writable: false }); } catch (e) {}
  try { Object.defineProperty(self, "XMLHttpRequest", { value: boom, configurable: false, writable: false }); } catch (e) {}
  try { Object.defineProperty(self, "WebSocket", { value: boom, configurable: false, writable: false }); } catch (e) {}
  try { Object.defineProperty(self, "EventSource", { value: boom, configurable: false, writable: false }); } catch (e) {}
  try { Object.defineProperty(self, "importScripts", { value: boom, configurable: false, writable: false }); } catch (e) {}
  try {
    if (self.navigator && typeof self.navigator.sendBeacon === "function") {
      self.navigator.sendBeacon = function () { return false; };
    }
  } catch (e) {}
}

async function initPyodide() {
  try {
    importScripts(PYODIDE_CDN + "pyodide.js");
    pyodide = await loadPyodide({ indexURL: PYODIDE_CDN });
    await pyodide.runPythonAsync(PYTHON_PRELUDE);
    pyodide.setStdout({
      batched: function (line) {
        currentStdout = appendOutput(currentStdout, line);
      },
    });
    pyodide.setStderr({
      batched: function (line) {
        currentStderr = appendOutput(currentStderr, line);
      },
    });
    denyWorkerNetwork();
    self.postMessage({ type: "ready" });
  } catch (err) {
    self.postMessage({
      type: "init_error",
      message: String((err && err.message) || err || "Pyodide failed to load"),
    });
  }
}

async function runCell(data) {
  if (!pyodide) {
    self.postMessage({
      type: "run_result",
      id: data.id,
      ok: false,
      stdout: "",
      stderr: "Python sandbox is not ready.",
      durationMs: 0,
    });
    return;
  }
  var started = performance.now();
  currentStdout = "";
  currentStderr = "";
  var ok = true;
  try {
    var nextContext = String(data.context == null ? "" : data.context);
    if (nextContext !== lastContext) {
      pyodide.globals.set("context", nextContext);
      lastContext = nextContext;
    }
    await pyodide.runPythonAsync(String(data.code == null ? "" : data.code));
  } catch (err) {
    ok = false;
    var message = String((err && err.message) || err || "Python error");
    currentStderr = currentStderr
      ? currentStderr + (currentStderr.endsWith("\n") ? "" : "\n") + message + "\n"
      : message + "\n";
  }
  self.postMessage({
    type: "run_result",
    id: data.id,
    ok: ok,
    stdout: currentStdout,
    stderr: currentStderr,
    durationMs: Math.round(performance.now() - started),
  });
}

self.onmessage = function (event) {
  var data = event.data || {};
  if (data.type === "init") {
    queue = queue.then(initPyodide);
    return;
  }
  if (data.type === "run") {
    queue = queue
      .then(function () { return runCell(data); })
      .catch(function (err) {
        self.postMessage({
          type: "run_result",
          id: data.id,
          ok: false,
          stdout: "",
          stderr: String((err && err.message) || err || "Sandbox error"),
          durationMs: 0,
        });
      });
  }
};
`;
}

const WORKER_SOURCE = buildWorkerSource();

const IFRAME_BOOT_SCRIPT = String.raw`
(function () {
  "use strict";
  var PARENT_SOURCE = "rlm-parent";
  var CHILD_SOURCE = "rlm-sandbox";
  var WORKER_SOURCE = ${JSON.stringify(WORKER_SOURCE)};
  var EXECUTION_TIMEOUT_MS = 6000;
  var worker = null;
  var activeRun = null;
  var locked = false;

  function send(message) {
    message.source = CHILD_SOURCE;
    window.parent.postMessage(message, "*");
  }

  function lockDocument() {
    if (locked) return;
    locked = true;
    try {
      var meta = document.createElement("meta");
      meta.httpEquiv = "Content-Security-Policy";
      meta.content =
        "default-src 'none'; script-src 'none'; connect-src 'none'; worker-src 'none'; style-src 'none'; img-src 'none'";
      document.head.appendChild(meta);
    } catch (e) {}
    var blocked = function () {
      throw new Error("Network access is disabled in this sandbox.");
    };
    try { window.fetch = function () { return Promise.reject(new Error("Network access is disabled in this sandbox.")); }; } catch (e) {}
    try { window.XMLHttpRequest = blocked; } catch (e) {}
    try { window.WebSocket = blocked; } catch (e) {}
    try { window.EventSource = blocked; } catch (e) {}
  }

  function startWorker() {
    try {
      var blob = new Blob([WORKER_SOURCE], { type: "application/javascript" });
      var blobUrl = URL.createObjectURL(blob);
      worker = new Worker(blobUrl);
      URL.revokeObjectURL(blobUrl);
    } catch (err) {
      send({
        type: "sandbox_status",
        status: "failed",
        message: "Could not start the isolated Python worker: " + String((err && err.message) || err),
      });
      return;
    }

    worker.onmessage = function (event) {
      var data = event.data || {};
      if (data.type === "ready") {
        lockDocument();
        send({ type: "sandbox_status", status: "ready" });
        return;
      }
      if (data.type === "init_error") {
        send({ type: "sandbox_status", status: "failed", message: data.message });
        return;
      }
      if (data.type === "run_result") {
        if (activeRun && activeRun.id === data.id) {
          clearTimeout(activeRun.timer);
          activeRun = null;
        }
        send({
          type: "run_result",
          id: data.id,
          ok: Boolean(data.ok),
          stdout: typeof data.stdout === "string" ? data.stdout : "",
          stderr: typeof data.stderr === "string" ? data.stderr : "",
          durationMs: typeof data.durationMs === "number" ? data.durationMs : 0,
          timedOut: data.timedOut === true,
        });
      }
    };

    worker.onerror = function (event) {
      if (activeRun) {
        clearTimeout(activeRun.timer);
        activeRun = null;
      }
      var message = (event && event.message) || "The sandbox worker crashed.";
      send({ type: "sandbox_status", status: "failed", message: message });
    };

    worker.postMessage({ type: "init" });
  }

  window.addEventListener("message", function (event) {
    if (event.source !== window.parent) return;
    var data = event.data || {};
    if (data.source !== PARENT_SOURCE) return;

    if (data.type === "run") {
      if (!worker) {
        send({
          type: "run_result",
          id: data.id,
          ok: false,
          stdout: "",
          stderr: "The sandbox worker is stopped. Restart the sandbox to run more cells.",
          durationMs: 0,
        });
        return;
      }
      if (activeRun) {
        send({
          type: "run_result",
          id: data.id,
          ok: false,
          stdout: "",
          stderr: "Another cell is still running in this sandbox.",
          durationMs: 0,
        });
        return;
      }
      var id = data.id;
      var timer = setTimeout(function () {
        if (!activeRun || activeRun.id !== id) return;
        activeRun = null;
        try { worker.terminate(); } catch (e) {}
        worker = null;
        send({
          type: "run_result",
          id: id,
          ok: false,
          stdout: "",
          stderr:
            "Execution timed out after 6 seconds and the sandbox worker was stopped. Restart the sandbox to continue.",
          durationMs: EXECUTION_TIMEOUT_MS,
          timedOut: true,
        });
      }, EXECUTION_TIMEOUT_MS);
      activeRun = { id: id, timer: timer };
      worker.postMessage({
        type: "run",
        id: id,
        code: String(data.code == null ? "" : data.code),
        context: String(data.context == null ? "" : data.context),
      });
    }
  });

  send({ type: "sandbox_status", status: "booting" });
  startWorker();
})();
`;

export const RLM_SANDBOX_SRCDOC = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval' https://cdn.jsdelivr.net; connect-src https://cdn.jsdelivr.net; worker-src blob:; style-src 'unsafe-inline'">
</head>
<body>
<script>${IFRAME_BOOT_SCRIPT}</script>
</body>
</html>`;

export const RLM_SANDBOX_TIMEOUT_MS = 6000;

/**
 * SHA-256 (base64) of the inline script inside RLM_SANDBOX_SRCDOC. The srcdoc
 * iframe inherits the parent page CSP, so this hash must be allowed in
 * script-src on /lab/my-fast-rlm. tests/rlm.test.ts verifies it stays in sync.
 */
export const RLM_SANDBOX_SCRIPT_HASH =
  "vZDPcn/qb9XWOmSjIciHVadG9femP36vBPazveE/WKE=";
