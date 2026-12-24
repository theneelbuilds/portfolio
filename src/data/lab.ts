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
    status: "live",
    plannedFormat: "Invite-only live BrowserPod sandbox",
    summary:
      "A minimal terminal-first coding agent written in Python. It runs shell commands, reads and edits files, tracks a todo plan, and asks permission before risky actions.",
    whatToTry: [
      "Ask it to fix the failing test in coupon.py",
      "Watch it run pytest and edit the file",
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
