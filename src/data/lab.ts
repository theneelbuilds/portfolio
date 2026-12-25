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
  projectPointers: readonly string[];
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
    slug: "neural-swarms",
    projectTitle: "neural-swarms",
    title: "neural-swarms",
    tagline: "A harness that gives birth to swarms of coding agents",
    status: "coming soon",
    plannedFormat: "Local CLI — no browser sandbox yet",
    summary:
      "A minimal harness that gives birth to swarms of coding agents. Describe a problem, and the neural-swarm-god agent designs a team of agents for it; the harness launches them, enforces messaging, folder and token rules, and records everything they do.",
    projectPointers: [
      "Dynamic multi-agent orchestration with specialized coding agents.",
      "YAML-based swarm configuration for roles, permissions, communication and token budgets.",
      "Inter-agent messaging with sleeping and wake-up mechanisms.",
      "Permission enforcement for agent communication and file access.",
      "Live dashboard for monitoring agent activity, tool calls, messages and execution history.",
      "Persistent run history with event logging and replay.",
    ],
    whatToTry: [
      "Ask an AI coding agent to design and launch a swarm.",
      "Run multiple agents to implement and review a feature.",
      "Watch agent communication and execution live in the dashboard.",
      "Budget each agent and the whole swarm with token limits",
    ],
    runtime:
      "Python 3.12+ · uv · Claude Code, Codex, OpenCode or Antigravity",
    safetyNote:
      "No browser demo is hosted for this project yet. This page only shows how to run the real CLI locally; nothing from neural-swarms executes on this site.",
    githubUrl: "https://github.com/theneelbuilds/neural-swarms",
    demoHref: "/lab/neural-swarms",
    localCommands: [
      "uv tool install git+https://github.com/theneelbuilds/neural-swarms",
      "neural-swarm init        # installs the neural-swarm-god skill",
      "neural-swarm providers   # set up the agents you want to use",
      "# open a supported coding agent in your project and ask for a swarm",
    ],
  },
  {
    slug: "neuralcode",
    projectTitle: "NeuralCode",
    title: "NeuralCode",
    tagline: "A coding agent harness you can drive in the browser",
    status: "live",
    plannedFormat: "Invite-only live BrowserPod sandbox",
    summary:
      "A minimal terminal-first coding agent written in Python. It runs shell commands, reads and edits files, tracks a todo plan, and asks permission before risky actions.",
    projectPointers: [
      "Terminal-first AI coding agent built from scratch.",
      "ReAct-style agent loop with shell and file operation tools.",
      "Configurable support for OpenRouter, OpenAI, and local model endpoints.",
      "Tool permission system with user approval for risky operations.",
      "OS-level shell sandboxing using macOS Seatbelt and Linux Bubblewrap.",
      "Subagents for parallel codebase exploration.",
      "Skills support through .agents/skills.",
      "Persistent chat sessions with rewind and context compaction.",
      "Task planning with integrated todo tracking.",
    ],
    whatToTry: [
      "Ask it to fix the failing test in coupon.py",
      "Ask the agent to explore and modify a codebase.",
      "Delegate codebase exploration to subagents.",
      "Create and execute multi-step coding tasks.",
      "Review its diff and permission prompts",
    ],
    runtime:
      "Python 3.14+ locally · Python 3.12 preview in BrowserPod live demo",
    safetyNote:
      "The live sandbox runs in your browser inside a BrowserPod WASM microVM, with a network allowlist limited to pinned package downloads during setup and OpenRouter afterwards; your key is typed hidden inside the sandbox terminal and is never sent to this site's server.",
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
    status: "coming soon",
    plannedFormat: "Local CLI — no browser sandbox yet",
    summary:
      "A lightweight Recursive Language Model framework. An LLM writes Python in a persistent REPL, spawns subagents, and keeps subagent output outside its own context window while tracking depth, call, token, and dollar budgets.",
    projectPointers: [
      "Recursive Language Model (RLM) implementation for processing arbitrarily long prompts.",
      "REPL-based reasoning with Python code execution.",
      "Recursive sub-agent spawning for breaking complex tasks into smaller subtasks.",
      "Custom Python tools and MCP integration.",
      "Resumable sessions with persistent context.",
      "Configurable limits for recursion depth, model calls, token usage, and cost.",
      "Support for OpenAI-compatible APIs, local models, and coding agents.",
      "Structured JSONL execution logs with an interactive TUI viewer.",
    ],
    whatToTry: [
      'Start with `uv run fast-rlm "Generate 50 fruits and count number of r"`, then add `--input-file reviews.json` to aggregate a long file.',
      "Follow up in a saved session with `--session-dir runs --session-id demo` and check that earlier REPL variables are reused.",
      "Step through the run's JSONL trace with `fast-rlm-log logs/run_xxx.jsonl --tui`.",
      "Point `RLM_MODEL_BASE_URL` at a local OpenAI-compatible server and rerun with `-q` for pipeable output.",
      "Cap a run with `--max-depth 1 --max-global-calls 5` to see the budget stop it early.",
    ],
    runtime: "Python 3.11+ · Deno 2 · optional Bun for the TUI",
    safetyNote:
      "No browser demo is hosted for this project yet. This page only shows how to run the real CLI locally; nothing from my-fast-rlm executes on this site.",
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
    tagline: "An always-on personal agent built around an inbox and control plane",
    status: "coming soon",
    plannedFormat: "Local self-hosted stack — no browser sandbox yet",
    summary:
      "A self-hosted personal agent that routes Telegram or terminal messages through a SQLite inbox, a worker, and an outbox. It supports timers, approvals, persistent memory, a nightly memory consolidation job, and pluggable Claude Code or OpenCode execution.",
    projectPointers: [
      "Persistent AI agent with long-term memory across sessions.",
      "Telegram integration for remote interaction and task execution.",
      "Scheduled tasks and background agent execution.",
      "Tool-based agent capable of interacting with external services.",
      "Human-in-the-loop approval for sensitive actions.",
      "Memory management and context retrieval across conversations.",
      "Autonomous task execution with configurable permissions.",
    ],
    whatToTry: [
      "Interact with the agent through Telegram.",
      "Give it tasks to execute in the background.",
      "Schedule recurring tasks and automated routines.",
      "Test memory retention across separate conversations.",
    ],
    runtime: "Python · SQLite · Docker · Telegram · MCP",
    safetyNote:
      "No browser demo is hosted for this project yet. This page only shows how to run the real stack locally; no Telegram bot, container, or credentials of this project run on this site.",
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
    projectPointers: [
      "Unified API gateway for accessing multiple LLM providers.",
      "Intelligent model routing across different providers.",
      "Automatic failover when providers encounter errors or rate limits.",
      "Retry mechanisms with configurable handling for transient failures.",
      "Normalized responses across providers using the OpenAI API format.",
      "Extensible provider architecture for integrating new LLM services.",
      "Support for cloud and local model providers, including Ollama.",
    ],
    whatToTry: [
      "Connect multiple LLM providers through one API endpoint.",
      "Switch models without changing application code.",
      "Test automatic failover between providers.",
      "Use a unified interface for chat completions, embeddings, and model listing.",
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
