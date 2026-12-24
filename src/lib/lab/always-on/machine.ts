/**
 * Pure state machine for the Always On Agent control-room simulation.
 *
 * Everything here is deterministic and client-side: no Telegram bot, Docker
 * container, model call, or secret ever leaves the page. The fake clock adds
 * `speed` simulated minutes per tick so timers visibly fire.
 */

export type EngineId = "claude-code" | "opencode";
export type HopId =
  | "telegram"
  | "inbox"
  | "worker"
  | "runner"
  | "outbox"
  | "scheduler";
export type ScenarioId =
  | "morning-brief"
  | "schedule-reminder"
  | "deploy-approval";

export interface AlwaysOnMessage {
  id: string;
  from: "user" | "agent" | "system";
  text: string;
  atMinute: number;
  status: "sent" | "queued" | "processing" | "delivered";
  kind?: "brief" | "reminder" | "approval" | "outcome" | "system";
}

export interface QueueItem {
  id: string;
  label: string;
  source: "telegram" | "timer" | "cron";
  state: "inbox" | "processing" | "done";
  createdAtMinute: number;
}

export interface ApprovalRequest {
  id: string;
  action: string;
  consequence: string;
  details?: string;
  status: "pending" | "approved" | "denied";
  createdAtMinute: number;
  resolvedAtMinute?: number;
  outcome?: string;
}

export interface AuditEntry {
  id: string;
  atMinute: number;
  message: string;
  tone: "info" | "approval" | "success" | "denied";
}

export interface MemoryFile {
  id: string;
  name: string;
  content: string;
  updatedAt: string;
}

export interface DreamLog {
  date: string;
  summary: string;
  diff: readonly string[];
  linesAdded: number;
  linesRemoved: number;
}

export interface AlwaysOnState {
  clockMinute: number;
  speed: 1 | 60 | 1440;
  running: boolean;
  engine: EngineId;
  scenario: ScenarioId | null;
  scenarioStep: number;
  scenarioComplete: boolean;
  inbox: QueueItem[];
  messages: AlwaysOnMessage[];
  approvals: ApprovalRequest[];
  memoryFiles: MemoryFile[];
  dream: DreamLog;
  nextTimerMinute: number | null;
  nextTimerLabel: string | null;
  activeHop: HopId;
  audit: AuditEntry[];
}

export interface ScenarioDefinition {
  id: ScenarioId;
  title: string;
  prompt: string;
  description: string;
}

export const DAY_START_MINUTE = 8 * 60;

export const ENGINE_LABELS: Record<EngineId, string> = {
  "claude-code": "Claude Code",
  opencode: "OpenCode",
};

export const ALWAYS_ON_SCENARIOS: readonly ScenarioDefinition[] = [
  {
    id: "morning-brief",
    title: "Morning brief",
    prompt: "Send me a morning brief",
    description: "Telegram → inbox → worker → runner → outbox.",
  },
  {
    id: "schedule-reminder",
    title: "Schedule a reminder",
    prompt: "Remind me to call the dentist in 5 minutes",
    description: "A fake-clock timer fires and the agent messages you.",
  },
  {
    id: "deploy-approval",
    title: "Deploy with approval",
    prompt: "Deploy the latest build",
    description: "git push waits for Approve/Deny and records an audit line.",
  },
];

const INITIAL_MEMORY_FILES: readonly MemoryFile[] = [
  {
    id: "identity",
    name: "IDENTITY.md",
    updatedAt: "Day 0",
    content:
      "# Identity\n- Name: Always On Agent\n- Role: personal operator\n- Channels: Telegram, CLI\n- Rule: never print raw secrets",
  },
  {
    id: "user",
    name: "USER.md",
    updatedAt: "Day 0",
    content:
      "# User\n- Neel\n- Timezone: Asia/Kolkata\n- Prefers concise morning briefs\n- No deploys without approval",
  },
  {
    id: "projects",
    name: "PROJECTS.md",
    updatedAt: "Day 0",
    content:
      "# Active projects\n- NeuralCode\n- my-fast-rlm\n- Portfolio lab\n- RouterAI",
  },
  {
    id: "preferences",
    name: "PREFERENCES.md",
    updatedAt: "Day 0",
    content:
      "# Preferences\n- Quiet hours: 23:00–07:00\n- Ask before `rm` or `git push`\n- Keep secrets out of memory files\n- Nightly dream at 03:00",
  },
];

const INITIAL_DREAM: DreamLog = {
  date: "Today · 03:00",
  summary: "Consolidated 4 memory files and removed one stale note.",
  diff: [
    "  # Memory consolidation",
    "- Call dentist sometime? (stale, unscheduled)",
    "+ Reminder flow now lives in the scheduler",
    "- prefers verbose updates",
    "+ prefers concise morning briefs",
  ],
  linesAdded: 2,
  linesRemoved: 2,
};

export function formatClock(totalMinutes: number): string {
  const wrapped = ((Math.floor(totalMinutes) % 1440) + 1440) % 1440;
  const hours = Math.floor(wrapped / 60);
  const minutes = wrapped % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function formatUptime(clockMinute: number): string {
  const total = Math.max(0, Math.floor(clockMinute));
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  return `${hours}h ${String(minutes).padStart(2, "0")}m`;
}

export function createInitialState(
  engine: EngineId = "claude-code",
  speed: 1 | 60 | 1440 = 1,
): AlwaysOnState {
  return {
    clockMinute: DAY_START_MINUTE,
    speed,
    running: true,
    engine,
    scenario: null,
    scenarioStep: 0,
    scenarioComplete: false,
    inbox: [],
    messages: [],
    approvals: [],
    memoryFiles: INITIAL_MEMORY_FILES.map((file) => ({ ...file })),
    dream: { ...INITIAL_DREAM, diff: [...INITIAL_DREAM.diff] },
    nextTimerMinute: null,
    nextTimerLabel: null,
    activeHop: "telegram",
    audit: [],
  };
}

function addMessage(
  state: AlwaysOnState,
  message: Omit<AlwaysOnMessage, "id">,
): AlwaysOnState {
  return {
    ...state,
    messages: [
      ...state.messages,
      { ...message, id: `msg-${state.messages.length + 1}` },
    ],
  };
}

function addAudit(
  state: AlwaysOnState,
  message: string,
  tone: AuditEntry["tone"] = "info",
): AlwaysOnState {
  return {
    ...state,
    audit: [
      ...state.audit,
      {
        id: `audit-${state.audit.length + 1}`,
        atMinute: state.clockMinute,
        message,
        tone,
      },
    ],
  };
}

function updateLatestQueueItem(
  state: AlwaysOnState,
  nextState: QueueItem["state"],
): AlwaysOnState {
  for (let index = state.inbox.length - 1; index >= 0; index -= 1) {
    if (state.inbox[index].state !== "done") {
      const inbox = state.inbox.map((item, itemIndex) =>
        itemIndex === index ? { ...item, state: nextState } : item,
      );
      return { ...state, inbox };
    }
  }
  return state;
}

function markLatestQueueItemDone(state: AlwaysOnState): AlwaysOnState {
  return updateLatestQueueItem(state, "done");
}

type ScenarioStep = (state: AlwaysOnState) => AlwaysOnState;

const SCENARIO_STEPS: Record<ScenarioId, readonly ScenarioStep[]> = {
  "morning-brief": [
    (state) => {
      let next = addMessage(state, {
        from: "user",
        text: "Good morning — send me a morning brief.",
        atMinute: state.clockMinute,
        status: "sent",
      });
      next = {
        ...next,
        inbox: [
          ...next.inbox,
          {
            id: `queue-${next.inbox.length + 1}`,
            label: "Morning brief",
            source: "telegram",
            state: "inbox",
            createdAtMinute: state.clockMinute,
          },
        ],
        activeHop: "telegram",
      };
      return addAudit(next, "Telegram message received → inbox (SQLite)");
    },
    (state) => {
      let next = updateLatestQueueItem(state, "processing");
      next = { ...next, activeHop: "worker" };
      return addAudit(next, "Worker picked up job from inbox");
    },
    (state) => {
      const engine = ENGINE_LABELS[state.engine];
      const next = { ...state, activeHop: "runner" as const };
      return addAudit(next, `Runner started ${engine} with memory/*.md`);
    },
    (state) => {
      let next = markLatestQueueItemDone(state);
      const clock = formatClock(state.clockMinute);
      next = addMessage(next, {
        from: "agent",
        kind: "brief",
        status: "delivered",
        atMinute: state.clockMinute,
        text: [
          `**Morning brief — ${clock}**`,
          "",
          "- **Today:** ship the my-fast-rlm playground fixes and review the lab copy.",
          "- **Open loop:** reply to the recruiter follow-up.",
          "- **Calendar:** 14:00 portfolio review · 16:30 gym.",
          "- **Guardrail:** no deploys without approval.",
        ].join("\n"),
      });
      next = { ...next, activeHop: "outbox" };
      return addAudit(next, "Outbox delivered morning brief via Telegram", "success");
    },
  ],

  "schedule-reminder": [
    (state) => {
      let next = addMessage(state, {
        from: "user",
        text: "Remind me to call the dentist in 5 minutes.",
        atMinute: state.clockMinute,
        status: "sent",
      });
      next = {
        ...next,
        inbox: [
          ...next.inbox,
          {
            id: `queue-${next.inbox.length + 1}`,
            label: "Schedule reminder: call the dentist",
            source: "telegram",
            state: "inbox",
            createdAtMinute: state.clockMinute,
          },
        ],
        activeHop: "telegram",
      };
      return addAudit(next, "Telegram message received → inbox (SQLite)");
    },
    (state) => {
      let next = updateLatestQueueItem(state, "processing");
      next = { ...next, activeHop: "worker" };
      return addAudit(next, "Worker picked up scheduling request");
    },
    (state) => {
      const targetMinute = state.clockMinute + 5;
      const targetClock = formatClock(targetMinute);
      let next = markLatestQueueItemDone(state);
      next = {
        ...next,
        nextTimerMinute: targetMinute,
        nextTimerLabel: "Call the dentist",
        activeHop: "scheduler",
      };
      next = addMessage(next, {
        from: "agent",
        status: "delivered",
        atMinute: state.clockMinute,
        text: `Scheduled: I'll remind you to **call the dentist** at ${targetClock} (simulated clock).`,
      });
      return addAudit(next, `Timer created for ${targetClock} → scheduler`, "success");
    },
  ],

  "deploy-approval": [
    (state) => {
      let next = addMessage(state, {
        from: "user",
        text: "Ship the latest build to production.",
        atMinute: state.clockMinute,
        status: "sent",
      });
      next = {
        ...next,
        inbox: [
          ...next.inbox,
          {
            id: `queue-${next.inbox.length + 1}`,
            label: "Deploy latest build",
            source: "telegram",
            state: "inbox",
            createdAtMinute: state.clockMinute,
          },
        ],
        activeHop: "telegram",
      };
      return addAudit(next, "Telegram message received → inbox (SQLite)");
    },
    (state) => {
      let next = updateLatestQueueItem(state, "processing");
      next = { ...next, activeHop: "worker" };
      return addAudit(next, "Worker picked up deploy request");
    },
    (state) => {
      let next: AlwaysOnState = {
        ...state,
        approvals: [
          ...state.approvals,
          {
            id: `approval-${state.approvals.length + 1}`,
            action: "git push origin main",
            consequence:
              "Pushes the latest commit to GitHub and triggers the production deploy.",
            details:
              "commit 4c6c53a · 3 files changed · portfolio demo",
            status: "pending",
            createdAtMinute: state.clockMinute,
          },
        ],
        activeHop: "runner",
      };
      next = addMessage(next, {
        from: "agent",
        kind: "approval",
        status: "delivered",
        atMinute: state.clockMinute,
        text:
          "I need approval before pushing: `git push origin main`. Nothing leaves this machine until you approve.",
      });
      return addAudit(next, "Approval requested: git push origin main", "approval");
    },
  ],
};

function runNextScenarioStep(state: AlwaysOnState): AlwaysOnState {
  if (!state.scenario || state.scenarioComplete) return state;
  const steps = SCENARIO_STEPS[state.scenario];
  if (state.scenarioStep >= steps.length) {
    return { ...state, scenarioComplete: true };
  }
  const step = steps[state.scenarioStep];
  let next = step(state);
  next = { ...next, scenarioStep: state.scenarioStep + 1 };
  if (next.scenarioStep >= steps.length) {
    next = { ...next, scenarioComplete: true };
  }
  return next;
}

/** Run one simulated minute step (or `speed` minutes). */
export function tickAlwaysOn(state: AlwaysOnState): AlwaysOnState {
  if (!state.running) return state;

  let next: AlwaysOnState = {
    ...state,
    clockMinute: state.clockMinute + state.speed,
  };

  if (
    next.nextTimerMinute !== null &&
    next.clockMinute >= next.nextTimerMinute
  ) {
    const label = next.nextTimerLabel ?? "Reminder";
    const firedAt = next.clockMinute;
    next = {
      ...next,
      nextTimerMinute: null,
      nextTimerLabel: null,
      activeHop: "outbox",
    };
    next = addMessage(next, {
      from: "agent",
      kind: "reminder",
      status: "delivered",
      atMinute: firedAt,
      text: `⏰ Reminder: **${label}**`,
    });
    next = addAudit(
      next,
      `Timer fired ${formatClock(firedAt)} → outbox: ${label}`,
      "success",
    );
  }

  if (next.scenario && !next.scenarioComplete) {
    const hasPendingApproval = next.approvals.some(
      (approval) => approval.status === "pending",
    );
    if (!hasPendingApproval) {
      next = runNextScenarioStep(next);
    }
  }

  return next;
}

/** Start a scripted scenario from a clean state, preserving engine and speed. */
export function startScenario(
  state: AlwaysOnState,
  scenario: ScenarioId,
): AlwaysOnState {
  const fresh = createInitialState(state.engine, state.speed);
  const started: AlwaysOnState = {
    ...fresh,
    running: true,
    scenario,
    scenarioStep: 0,
    scenarioComplete: false,
  };
  return runNextScenarioStep(started);
}

/** Reset messages, approvals, and timers; keep the chosen engine and speed. */
export function resetAlwaysOn(state: AlwaysOnState): AlwaysOnState {
  return createInitialState(state.engine, state.speed);
}

export function setEngine(
  state: AlwaysOnState,
  engine: EngineId,
): AlwaysOnState {
  if (state.engine === engine) return state;
  const next = { ...state, engine };
  return addAudit(next, `Engine switched → ${ENGINE_LABELS[engine]}`);
}

export function setSpeed(
  state: AlwaysOnState,
  speed: 1 | 60 | 1440,
): AlwaysOnState {
  return { ...state, speed };
}

export function setRunning(
  state: AlwaysOnState,
  running: boolean,
): AlwaysOnState {
  return { ...state, running };
}

/** Resolve a pending approval and record its consequence + audit line. */
export function resolveApproval(
  state: AlwaysOnState,
  approvalId: string,
  decision: "approved" | "denied",
): AlwaysOnState {
  const target = state.approvals.find((approval) => approval.id === approvalId);
  if (!target || target.status !== "pending") return state;

  const resolvedAtMinute = state.clockMinute;
  const outcome =
    decision === "approved"
      ? `${target.action} ran — deploy pipeline started.`
      : `${target.action} was not executed — nothing left this machine.`;

  let next: AlwaysOnState = {
    ...state,
    approvals: state.approvals.map((approval) =>
      approval.id === approvalId
        ? {
            ...approval,
            status: decision,
            resolvedAtMinute,
            outcome,
          }
        : approval,
    ),
    activeHop: "outbox",
  };

  next = markLatestQueueItemDone(next);
  next = addMessage(next, {
    from: "agent",
    kind: "outcome",
    status: "delivered",
    atMinute: resolvedAtMinute,
    text:
      decision === "approved"
        ? "✅ **Approved** — `git push origin main` ran and the deploy pipeline started. Audit line recorded."
        : "🛑 **Denied** — nothing was pushed. The workspace is unchanged.",
  });

  if (decision === "approved") {
    next = {
      ...next,
      memoryFiles: next.memoryFiles.map((file) =>
        file.id === "projects"
          ? {
              ...file,
              updatedAt: `Today ${formatClock(resolvedAtMinute)}`,
              content: `${file.content}\n- Deploy ${formatClock(resolvedAtMinute)} approved via Telegram`,
            }
          : file,
      ),
    };
  }

  return addAudit(
    next,
    `${target.action} → ${decision} → ${decision === "approved" ? "deploy started" : "no side effects"}`,
    decision === "approved" ? "success" : "denied",
  );
}
