export type NeuralCodeTodoStatus = "pending" | "in_progress" | "done";

export interface NeuralCodeTodo {
  content: string;
  activeForm: string;
  status: NeuralCodeTodoStatus;
}

interface StepBase {
  /** Stable key derived from the JSONL line and entry position. */
  id: string;
  /** 0-based source line in the JSONL file. */
  line: number;
}

export interface UserStep extends StepBase {
  kind: "user";
  content: string;
}

export interface ModelStep extends StepBase {
  kind: "model";
  content: string;
}

export interface ToolCallStep extends StepBase {
  kind: "tool_call";
  callId: string;
  tool: string;
  args: Record<string, unknown>;
}

export interface ToolResultStep extends StepBase {
  kind: "tool_result";
  callId: string;
  tool: string;
  args: Record<string, unknown>;
  content: string;
  ok: boolean;
}

export interface PermissionStep extends StepBase {
  kind: "permission";
  callId: string;
  tool: string;
  args: Record<string, unknown>;
  decision: "denied" | "blocked";
  content: string;
}

export interface TodoStep extends StepBase {
  kind: "todo";
  callId: string;
  todos: NeuralCodeTodo[];
}

export type NeuralCodeStep =
  | UserStep
  | ModelStep
  | ToolCallStep
  | ToolResultStep
  | PermissionStep
  | TodoStep;

export interface NeuralCodeStepDiff {
  path: string;
  mode: "replace" | "write";
  before: string;
  after: string;
}

export interface NeuralCodeSessionMeta {
  lineCount: number;
  skippedLines: number;
  userTurns: number;
  modelTurns: number;
  toolCalls: number;
  permissions: number;
  todoUpdates: number;
  toolUsage: Record<string, number>;
}

export interface ParsedNeuralCodeSession {
  steps: NeuralCodeStep[];
  meta: NeuralCodeSessionMeta;
}

type CallInfo = {
  tool: string;
  args: Record<string, unknown>;
  isTodo: boolean;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function parseArgs(value: unknown): Record<string, unknown> {
  if (isRecord(value)) return value;
  if (typeof value !== "string" || !value.trim()) return {};
  try {
    const parsed: unknown = JSON.parse(value);
    return isRecord(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function parseTodos(value: unknown): NeuralCodeTodo[] {
  if (!Array.isArray(value)) return [];
  const todos: NeuralCodeTodo[] = [];
  for (const item of value) {
    if (!isRecord(item)) continue;
    const status = item.status;
    if (
      status !== "pending" &&
      status !== "in_progress" &&
      status !== "done"
    ) {
      continue;
    }
    if (typeof item.content !== "string") continue;
    todos.push({
      content: item.content,
      activeForm:
        typeof item.activeForm === "string" ? item.activeForm : item.content,
      status,
    });
  }
  return todos;
}

/**
 * Turns a NeuralCode JSONL transcript into flat, typed steps.
 *
 * Input is untrusted text: every line is parsed defensively, malformed lines
 * are skipped, and nothing is evaluated. The parser never throws on bad data.
 */
export function parseNeuralCodeSession(
  jsonl: string,
): ParsedNeuralCodeSession {
  const lines = jsonl.replace(/\r\n/g, "\n").split("\n");
  const steps: NeuralCodeStep[] = [];
  const calls = new Map<string, CallInfo>();
  const meta: NeuralCodeSessionMeta = {
    lineCount: lines.length,
    skippedLines: 0,
    userTurns: 0,
    modelTurns: 0,
    toolCalls: 0,
    permissions: 0,
    todoUpdates: 0,
    toolUsage: {},
  };

  lines.forEach((rawLine, line) => {
    const trimmed = rawLine.trim();
    if (!trimmed) return;

    let entry: unknown;
    try {
      entry = JSON.parse(trimmed);
    } catch {
      meta.skippedLines += 1;
      return;
    }
    if (!isRecord(entry)) {
      meta.skippedLines += 1;
      return;
    }

    // Session control records: rewinds and compactions are not chat steps.
    if ("rewind_to" in entry || "compacted" in entry) {
      meta.skippedLines += 1;
      return;
    }

    const role = asString(entry.role);

    if (role === "system") {
      // The system prompt is harness scaffolding, not part of the replay.
      return;
    }

    if (role === "user") {
      const content = asString(entry.content).trim();
      if (!content) return;
      steps.push({
        id: `line-${line}-user`,
        kind: "user",
        content,
        line,
      });
      meta.userTurns += 1;
      return;
    }

    if (role === "assistant") {
      const content = asString(entry.content).trim();
      if (content) {
        steps.push({
          id: `line-${line}-model`,
          kind: "model",
          content,
          line,
        });
        meta.modelTurns += 1;
      }

      const toolCalls = Array.isArray(entry.tool_calls)
        ? entry.tool_calls
        : [];
      toolCalls.forEach((call, index) => {
        if (!isRecord(call) || !isRecord(call.function)) return;
        const tool = asString(call.function.name);
        if (!tool) return;

        const callId = asString(call.id) || `line-${line}-call-${index}`;
        const args = parseArgs(call.function.arguments);
        const isTodo = tool === "write_todos";

        calls.set(callId, { tool, args, isTodo });
        meta.toolCalls += 1;
        meta.toolUsage[tool] = (meta.toolUsage[tool] ?? 0) + 1;

        if (isTodo) {
          steps.push({
            id: `line-${line}-todo-${index}`,
            kind: "todo",
            callId,
            todos: parseTodos(args.todos),
            line,
          });
          meta.todoUpdates += 1;
          return;
        }

        steps.push({
          id: `line-${line}-call-${index}`,
          kind: "tool_call",
          callId,
          tool,
          args,
          line,
        });
      });
      return;
    }

    if (role === "tool") {
      const callId = asString(entry.tool_call_id);
      const info = calls.get(callId);
      if (info?.isTodo) {
        // The todo step already renders the updated checklist.
        return;
      }

      const content = asString(entry.content);
      const tool = info?.tool ?? "tool";
      const args = info?.args ?? {};
      const base = { callId, tool, args, content, line };

      if (content === "The user denied this tool call.") {
        steps.push({
          ...base,
          id: `line-${line}-permission`,
          kind: "permission",
          decision: "denied",
        });
        meta.permissions += 1;
        return;
      }

      if (content.startsWith("Blocked by policy:")) {
        steps.push({
          ...base,
          id: `line-${line}-permission`,
          kind: "permission",
          decision: "blocked",
        });
        meta.permissions += 1;
        return;
      }

      const ok = !(
        content.startsWith("Error:") ||
        /\bERROR\b/.test(content) ||
        /\bfailed\b/i.test(content)
      );

      steps.push({
        ...base,
        id: `line-${line}-result`,
        kind: "tool_result",
        ok,
      });
      return;
    }

    meta.skippedLines += 1;
  });

  return { steps, meta };
}

const ESCAPE_SEQUENCE = /\u001b(?:\[[0-?]*[ -/]*[@-~]|\][^\u0007\u001b]*(?:\u0007|\u001b\\)?)/g;
const CONTROL_CHARS = /[\u0000-\u0008\u000b-\u001f\u007f]/g;

/**
 * Replay text is untrusted: remove terminal escape sequences and control
 * characters before it is written to xterm.js. Only our own styling remains.
 */
export function sanitizeReplayText(text: string): string {
  return text.replace(ESCAPE_SEQUENCE, "").replace(CONTROL_CHARS, "");
}

/** A short, human-readable target for a tool call (command or path). */
export function describeToolCall(
  tool: string,
  args: Record<string, unknown>,
): string {
  if (tool === "bash") return asString(args.command);
  if (tool === "read_file" || tool === "write_file" || tool === "str_replace") {
    return asString(args.path);
  }
  if (tool === "read_skill") return asString(args.name);
  if (tool === "task") return asString(args.description);
  return "";
}

/** File edits expose enough information to render a before/after diff. */
export function getStepDiff(step: NeuralCodeStep): NeuralCodeStepDiff | null {
  if (step.kind !== "tool_call") return null;

  if (step.tool === "str_replace") {
    return {
      path: asString(step.args.path) || "(file)",
      mode: "replace",
      before: asString(step.args.old_str),
      after: asString(step.args.new_str),
    };
  }

  if (step.tool === "write_file") {
    return {
      path: asString(step.args.path) || "(file)",
      mode: "write",
      before: "",
      after: asString(step.args.content),
    };
  }

  return null;
}
