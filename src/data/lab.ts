export type DemoStatus = "live" | "simulation" | "replay" | "coming soon";

export interface LabDemo {
  /** URL segment under /lab */
  slug: string;
  /** Must match the project title in src/data/resume.tsx */
  projectTitle: string;
  title: string;
  tagline: string;
  status: DemoStatus;
  plannedFormat: string;
  summary: string;
  whatToTry: readonly string[];
  runtime: string;
  safetyNote: string;
  githubUrl: string;
  /** In-app route for now; can become an external URL later. */
  demoHref: string;
  /** Shown on the placeholder page when the demo is a separate deployment. */
  plannedUrl?: string;
  localCommands: readonly string[];
}

export const LAB_DEMOS: readonly LabDemo[] = [
  {
    slug: "neuralcode",
    projectTitle: "NeuralCode",
    title: "NeuralCode",
    tagline: "A coding agent harness you can drive in the browser",
    status: "replay",
    plannedFormat: "Public replay · invite-only live BrowserPod sandbox",
    summary:
      "A minimal terminal-first coding agent written in Python. It runs shell commands, reads and edits files, tracks a todo plan, and asks permission before risky actions.",
    whatToTry: [
      "Watch the agent plan with todos",
      "See pytest fail, then a targeted file edit",
      "Deny a git commit in the permission step",
    ],
    runtime:
      "Python 3.14+ locally · Python 3.12 preview in BrowserPod live demo",
    safetyNote:
      "The replay runs entirely in your browser — playback only, with no code execution. The invite-only live sandbox also runs in your browser inside a BrowserPod WASM microVM, with a network allowlist limited to pinned package downloads during setup and OpenRouter afterwards; your key is typed hidden inside the sandbox terminal and is never sent to this site's server.",
    githubUrl: "https://github.com/theneelbuilds/NeuralCode",
    demoHref: "/lab/neuralcode",
    localCommands: [
      "git clone https://github.com/theneelbuilds/NeuralCode.git",
      "cd NeuralCode",
      "uv sync",
      "# add BASE_URL, API_KEY and MODEL to .envrc",
      "uv run --env-file .envrc neuralcode",
    ],
  },
  {
    slug: "my-fast-rlm",
    projectTitle: "my-fast-rlm",
    title: "my-fast-rlm",
    tagline: "Recursive Language Models with a visible REPL and budget",
    status: "simulation",
    plannedFormat:
      "Captured trace replay + deterministic mock model + browser Python sandbox",
    summary:
      "A lightweight Recursive Language Model framework. An LLM writes Python in a REPL, spawns subagents, and keeps subagent output outside its own context window.",
    whatToTry: [
      "Step through a captured run across two subagents",
      "Switch samples or paste your own text to run the mock model",
      "Run Python cells in the browser Pyodide sandbox",
    ],
    runtime:
      "Python 3.11+ · Deno 2 locally · Pyodide + deterministic mock model in the browser",
    safetyNote:
      "The captured trace is playback only. Other samples use a deterministic mock model with no network calls, and Python cells run in a sandboxed browser iframe with network APIs disabled; nothing you paste leaves your device.",
    githubUrl: "https://github.com/theneelbuilds/my-fast-rlm",
    demoHref: "/lab/my-fast-rlm",
    localCommands: [
      "git clone https://github.com/theneelbuilds/my-fast-rlm.git",
      "cd my-fast-rlm",
      "uv pip install -e .",
      "export RLM_MODEL_API_KEY=sk-or-...",
      'uv run fast-rlm "Generate 50 fruits and count number of r"',
    ],
  },
  {
    slug: "always-on-agent",
    projectTitle: "Always On Agent",
    title: "Always On Agent",
    tagline: "An always-on personal agent, shown as a control room",
    status: "simulation",
    plannedFormat:
      "Interactive control-room simulator with scripted scenarios and fake clock",
    summary:
      "A self-hosted personal agent built around an inbox, timers, memory, approvals, and an outbox, with Claude Code or OpenCode as the pluggable brain.",
    whatToTry: [
      "Ask for a morning brief",
      "Schedule a reminder and watch the timer fire",
      "Approve or deny a git push from the approval queue",
    ],
    runtime:
      "Simulated in browser · real stack: Python · SQLite · Docker · Telegram · MCP",
    safetyNote:
      "Simulation only. No real Telegram bot, container, Tailscale network, MCP server, or credentials are exposed. State and approvals run locally in your browser, and secrets are redacted placeholders.",
    githubUrl: "https://github.com/theneelbuilds/always-on-agent",
    demoHref: "/lab/always-on-agent",
    localCommands: [
      "git clone https://github.com/theneelbuilds/always-on-agent.git",
      "cd always-on-agent",
      "# follow ONBOARDING.md, then:",
      "./setup",
      "docker compose up -d",
    ],
  },
  {
    slug: "routerai",
    projectTitle: "RouterAI",
    title: "RouterAI",
    tagline: "A multi-provider AI chat app with a capped guest demo",
    status: "coming soon",
    plannedFormat: "Hosted guest demo (invite-only)",
    summary:
      "An open-source AI chat application that routes prompts to multiple LLM providers through one interface, with authentication, saved conversations, and a modern UI.",
    whatToTry: [
      "Pick a model and send a prompt",
      "Switch models without signing up",
      "See a streamed answer with no account",
    ],
    runtime: "Next.js · TypeScript · tRPC · Prisma · PostgreSQL",
    safetyNote:
      "The guest demo will use ephemeral chats, free-tier models, a daily cap, and no real user data. It stays invite-only while on the free tier.",
    githubUrl: "https://github.com/theneelbuilds/RouterAI",
    demoHref: "/lab/routerai",
    plannedUrl: "https://neelcontractor-routerai.vercel.app",
    localCommands: [
      "git clone https://github.com/theneelbuilds/RouterAI.git",
      "cd RouterAI",
      "cp .env.example .env",
      "bun install",
      "bunx prisma migrate dev",
      "bun dev",
    ],
  },
];

export function getLabDemo(slug: string): LabDemo | undefined {
  return LAB_DEMOS.find((demo) => demo.slug === slug);
}

export function getLabDemoForProject(
  projectTitle: string,
): LabDemo | undefined {
  return LAB_DEMOS.find((demo) => demo.projectTitle === projectTitle);
}
