export interface RlmUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  cachedTokens: number;
  reasoningTokens: number;
  costUsd: number;
}

export interface RlmCell {
  id: string;
  runId: string;
  depth: number;
  step: number;
  eventType: "execution_result" | "code_generated" | string;
  /** True for step 0, the automatic context probe. */
  isProbe: boolean;
  code: string;
  /** Cleaned stdout (without the engine's truncation banner). */
  stdout: string;
  /** Error or schema-validation feedback, when present. */
  stderr: string;
  hasError: boolean;
  usage: RlmUsage;
  timestamp?: string;
  line: number;
  hasFinalResult: boolean;
  finalResult?: unknown;
}

export interface RlmRun {
  runId: string;
  parentRunId?: string;
  depth: number;
  label: string;
  cells: RlmCell[];
  children: RlmRun[];
  usage: RlmUsage;
  startTime?: string;
  endTime?: string;
  hasFinalResult: boolean;
  finalResult?: unknown;
}

export interface RlmTrace {
  roots: RlmRun[];
  root: RlmRun | null;
  runs: RlmRun[];
  /** Cells in narrative order: root cells, injected subagent runs, final cells. */
  sequence: RlmCell[];
  totalUsage: RlmUsage;
  maxDepth: number;
  calls: number;
  hasFinalResult: boolean;
  finalResult?: unknown;
  startedAt?: string;
  endedAt?: string;
  durationMs: number;
  lineCount: number;
  skippedLines: number;
  rawEventCount: number;
}

export interface RlmBudgetSnapshot {
  /** Maximum agent depth observed so far. */
  depth: number;
  /** LLM calls observed so far (cells with token usage). */
  calls: number;
  tokens: number;
  promptTokens: number;
  completionTokens: number;
  costUsd: number;
  /** Index into RlmTrace.sequence. */
  cellIndex: number;
  /** True once the root FINAL result has been revealed. */
  completed: boolean;
}

export interface RlmBudgetLimits {
  maxDepth: number;
  maxCalls: number;
  /** Visual reference limit for the cumulative token meter. */
  maxTokens: number;
  maxCostUsd: number;
}

/** Caps from the captured my-fast-rlm run (tokens use a 50k reference). */
export const RECORDED_BUDGET_LIMITS: RlmBudgetLimits = {
  maxDepth: 1,
  maxCalls: 10,
  maxTokens: 50_000,
  maxCostUsd: 0.25,
};

export interface RlmLogEvent {
  line: number;
  time?: string;
  runId: string;
  parentRunId?: string;
  depth: number;
  step?: number;
  eventType: string;
  code?: string;
  output?: string;
  hasError?: boolean;
  usage?: RlmUsage;
  hasResult?: boolean;
  result?: unknown;
  timestamps?: Record<string, string>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asNonNegativeNumber(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    return 0;
  }
  return value;
}

function parseUsage(value: unknown): RlmUsage | undefined {
  if (!isRecord(value)) return undefined;
  return {
    promptTokens: asNonNegativeNumber(value.prompt_tokens),
    completionTokens: asNonNegativeNumber(value.completion_tokens),
    totalTokens: asNonNegativeNumber(value.total_tokens),
    cachedTokens: asNonNegativeNumber(value.cached_tokens),
    reasoningTokens: asNonNegativeNumber(value.reasoning_tokens),
    costUsd: asNonNegativeNumber(value.cost),
  };
}

export function emptyUsage(): RlmUsage {
  return {
    promptTokens: 0,
    completionTokens: 0,
    totalTokens: 0,
    cachedTokens: 0,
    reasoningTokens: 0,
    costUsd: 0,
  };
}

export function addUsage(a: RlmUsage, b: RlmUsage): RlmUsage {
  return {
    promptTokens: a.promptTokens + b.promptTokens,
    completionTokens: a.completionTokens + b.completionTokens,
    totalTokens: a.totalTokens + b.totalTokens,
    cachedTokens: a.cachedTokens + b.cachedTokens,
    reasoningTokens: a.reasoningTokens + b.reasoningTokens,
    costUsd: a.costUsd + b.costUsd,
  };
}

const OUTPUT_PREFIX = /^\[(?:FULL OUTPUT SHOWN|TRUNCATED:[^\]]*)\]\s*\.\.\.\s?/;

/**
 * The engine stores stdout (and Python tracebacks) in one `output` string with
 * a truncation banner. Strip the banner and split schema-validation feedback
 * into stderr so the cell viewer can show stdout and error output separately.
 */
export function splitCellOutput(
  rawOutput: string,
  hasError: boolean,
): { stdout: string; stderr: string } {
  const cleaned = rawOutput.replace(OUTPUT_PREFIX, "");
  if (!hasError) {
    return { stdout: cleaned, stderr: "" };
  }

  const validationMarker = "FINAL value failed schema validation";
  const validationIndex = cleaned.indexOf(validationMarker);
  if (validationIndex >= 0) {
    return {
      stdout: cleaned.slice(0, validationIndex).trimEnd(),
      stderr: cleaned.slice(validationIndex).trim(),
    };
  }

  const errorMatch = cleaned.match(/\n(?=Error: |Traceback \(most recent call last\))/);
  if (errorMatch && errorMatch.index !== undefined) {
    return {
      stdout: cleaned.slice(0, errorMatch.index).trimEnd(),
      stderr: cleaned.slice(errorMatch.index + 1).trim(),
    };
  }

  return { stdout: "", stderr: cleaned.trim() };
}

function cellUsageTotal(cell: RlmCell): boolean {
  return (
    cell.usage.totalTokens > 0 ||
    cell.usage.promptTokens + cell.usage.completionTokens > 0
  );
}

function parseTimestampMs(time: string | undefined): number | null {
  if (!time) return null;
  const ms = Date.parse(time);
  return Number.isFinite(ms) ? ms : null;
}

/**
 * Build a typed trace tree from validated log events. Exported separately so
 * the deterministic mock model can feed the same tree/playback pipeline.
 */
export function buildRlmTrace(
  events: readonly RlmLogEvent[],
  meta: { lineCount?: number; skippedLines?: number } = {},
): RlmTrace {
  const runMap = new Map<string, RlmRun>();
  const runOrder: RlmRun[] = [];

  function ensureRun(runId: string, parentRunId: string | undefined, depth: number): RlmRun {
    let run = runMap.get(runId);
    if (!run) {
      run = {
        runId,
        parentRunId,
        depth,
        label: "",
        cells: [],
        children: [],
        usage: emptyUsage(),
        hasFinalResult: false,
      };
      runMap.set(runId, run);
      runOrder.push(run);
    }
    if (parentRunId && !run.parentRunId) run.parentRunId = parentRunId;
    if (depth > run.depth) run.depth = depth;
    return run;
  }

  for (const event of events) {
    const run = ensureRun(event.runId, event.parentRunId, event.depth);

    if (event.eventType === "agent_start") {
      if (!run.startTime && event.time) run.startTime = event.time;
      continue;
    }
    if (event.eventType === "agent_end") {
      if (event.time) run.endTime = event.time;
      continue;
    }
    if (event.eventType === "final_result") {
      const lastCell = [...run.cells]
        .reverse()
        .find((cell) => !cell.hasFinalResult && cell.eventType === "code_generated");
      if (lastCell) {
        lastCell.hasFinalResult = true;
        lastCell.finalResult = event.result;
        run.hasFinalResult = true;
        run.finalResult = event.result;
        if (!run.endTime && event.time) run.endTime = event.time;
      } else {
        const cell: RlmCell = {
          id: `${event.runId}-line-${event.line}-final`,
          runId: event.runId,
          depth: event.depth,
          step: event.step ?? run.cells.length,
          eventType: "final_result",
          isProbe: false,
          code: "",
          stdout: "",
          stderr: "",
          hasError: false,
          usage: event.usage ? { ...event.usage } : emptyUsage(),
          timestamp: event.time,
          line: event.line,
          hasFinalResult: true,
          finalResult: event.result,
        };
        run.cells.push(cell);
        run.hasFinalResult = true;
        run.finalResult = event.result;
      }
      continue;
    }
    if (event.eventType === "execution_result" || event.eventType === "code_generated") {
      const rawOutput = event.output ?? "";
      const hasError = Boolean(event.hasError);
      const { stdout, stderr } = splitCellOutput(rawOutput, hasError);
      const step = typeof event.step === "number" ? event.step : run.cells.length;
      const cell: RlmCell = {
        id: `${event.runId}-line-${event.line}-step-${step}`,
        runId: event.runId,
        depth: event.depth,
        step,
        eventType: event.eventType,
        isProbe: step === 0,
        code: event.code ?? "",
        stdout,
        stderr,
        hasError,
        usage: event.usage ? { ...event.usage } : emptyUsage(),
        timestamp: event.time,
        line: event.line,
        hasFinalResult: false,
      };
      run.cells.push(cell);
    }
  }

  // Link children to parents.
  const roots: RlmRun[] = [];
  for (const run of runOrder) {
    if (run.parentRunId && runMap.has(run.parentRunId) && run.parentRunId !== run.runId) {
      runMap.get(run.parentRunId)!.children.push(run);
    } else {
      roots.push(run);
    }
  }

  const byTime = (a: RlmRun, b: RlmRun) => {
    const diff = (parseTimestampMs(a.startTime) ?? 0) - (parseTimestampMs(b.startTime) ?? 0);
    if (diff !== 0) return diff;
    return runOrder.indexOf(a) - runOrder.indexOf(b);
  };
  roots.sort(byTime);

  let subagentCounter = 0;
  function finalizeRun(run: RlmRun, rootIndex: number): RlmUsage {
    if (run.depth === 0) {
      run.label = roots.length > 1 ? `Root agent ${rootIndex + 1}` : "Root agent";
    } else {
      subagentCounter += 1;
      run.label = `Subagent ${subagentCounter}`;
    }
    run.cells.sort((a, b) => {
      if (a.step !== b.step) return a.step - b.step;
      return a.line - b.line;
    });
    run.children.sort(byTime);
    let total = emptyUsage();
    for (const cell of run.cells) total = addUsage(total, cell.usage);
    // A parent's `usage` field is per-agent; child usage rolls up separately.
    run.usage = total;
    let rolled = total;
    for (const child of run.children) {
      rolled = addUsage(rolled, finalizeRun(child, rootIndex));
    }
    return rolled;
  }

  const runs: RlmRun[] = [];
  let totalUsage = emptyUsage();
  roots.forEach((root, index) => {
    totalUsage = addUsage(totalUsage, finalizeRun(root, index));
    const stack = [root];
    while (stack.length > 0) {
      const run = stack.shift()!;
      runs.push(run);
      stack.unshift(...run.children);
    }
  });

  const sequence: RlmCell[] = [];
  function pushRunInOrder(run: RlmRun) {
    const cells = run.cells;
    if (run.children.length === 0) {
      sequence.push(...cells);
      return;
    }
    const delegateIndex = cells.findIndex((cell) =>
      /\b(?:batch_)?llm_query\s*\(/.test(cell.code),
    );
    const insertAt =
      delegateIndex >= 0
        ? delegateIndex + 1
        : cells.length > 0
          ? cells.length - 1
          : 0;
    sequence.push(...cells.slice(0, insertAt));
    for (const child of run.children) pushRunInOrder(child);
    sequence.push(...cells.slice(insertAt));
  }
  for (const root of roots) pushRunInOrder(root);

  let maxDepth = 0;
  let calls = 0;
  let startedMs: number | null = null;
  let endedMs: number | null = null;
  let startedAt: string | undefined;
  let endedAt: string | undefined;

  for (const event of events) {
    if (event.depth > maxDepth) maxDepth = event.depth;
    const ms = parseTimestampMs(event.time);
    if (ms !== null) {
      if (startedMs === null || ms < startedMs) {
        startedMs = ms;
        startedAt = event.time;
      }
      if (endedMs === null || ms > endedMs) {
        endedMs = ms;
        endedAt = event.time;
      }
    }
  }
  for (const cell of sequence) {
    if (cellUsageTotal(cell)) calls += 1;
  }

  const root = roots[0] ?? null;
  return {
    roots,
    root,
    runs,
    sequence,
    totalUsage,
    maxDepth,
    calls,
    hasFinalResult: root?.hasFinalResult ?? false,
    finalResult: root?.finalResult,
    startedAt,
    endedAt,
    durationMs:
      startedMs !== null && endedMs !== null ? Math.max(0, endedMs - startedMs) : 0,
    lineCount: meta.lineCount ?? 0,
    skippedLines: meta.skippedLines ?? 0,
    rawEventCount: events.length,
  };
}

/**
 * Parses a my-fast-rlm Pino JSONL transcript. Untrusted input: malformed lines
 * and fields are skipped, nothing is evaluated, and the parser never throws on
 * bad data.
 */
export function parseRlmTrace(jsonl: string): RlmTrace {
  const lines = jsonl.replace(/\r\n/g, "\n").split("\n");
  const events: RlmLogEvent[] = [];
  let skippedLines = 0;

  lines.forEach((rawLine, line) => {
    const trimmed = rawLine.trim();
    if (!trimmed) return;
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      skippedLines += 1;
      return;
    }
    if (!isRecord(parsed)) {
      skippedLines += 1;
      return;
    }
    const runId = asString(parsed.run_id);
    const eventType = asString(parsed.event_type);
    if (!runId || !eventType) {
      skippedLines += 1;
      return;
    }
    const depth =
      typeof parsed.depth === "number" && Number.isFinite(parsed.depth)
        ? Math.max(0, parsed.depth)
        : 0;
    const parentRunId = asString(parsed.parent_run_id) || undefined;
    const step =
      typeof parsed.step === "number" && Number.isFinite(parsed.step)
        ? parsed.step
        : undefined;
    const timestamps = isRecord(parsed.timestamps)
      ? Object.fromEntries(
          Object.entries(parsed.timestamps).filter(
            (entry): entry is [string, string] => typeof entry[1] === "string",
          ),
        )
      : undefined;
    events.push({
      line,
      time: asString(parsed.time) || undefined,
      runId,
      parentRunId,
      depth,
      step,
      eventType,
      code: asString(parsed.code),
      output: asString(parsed.output),
      hasError: parsed.hasError === true,
      usage: parseUsage(parsed.usage),
      hasResult: Object.prototype.hasOwnProperty.call(parsed, "result"),
      result: parsed.result,
      timestamps,
    });
  });

  return buildRlmTrace(events, { lineCount: lines.length, skippedLines });
}

/** Cumulative budget values after revealing sequence[0..index]. */
export function computeCumulativeBudgets(trace: RlmTrace): RlmBudgetSnapshot[] {
  const snapshots: RlmBudgetSnapshot[] = [];
  let depth = 0;
  let calls = 0;
  let tokens = 0;
  let promptTokens = 0;
  let completionTokens = 0;
  let costUsd = 0;
  let completed = false;

  trace.sequence.forEach((cell, cellIndex) => {
    if (cell.depth > depth) depth = cell.depth;
    if (cellUsageTotal(cell)) calls += 1;
    tokens += cell.usage.totalTokens;
    promptTokens += cell.usage.promptTokens;
    completionTokens += cell.usage.completionTokens;
    costUsd += cell.usage.costUsd;
    if (cell.runId === trace.root?.runId && cell.hasFinalResult) completed = true;
    snapshots.push({
      depth,
      calls,
      tokens,
      promptTokens,
      completionTokens,
      costUsd,
      cellIndex,
      completed,
    });
  });

  return snapshots;
}

/** Short human label for a cell, derived only from its own content. */
export function describeCell(cell: RlmCell): string {
  if (cell.isProbe) return "Initial context probe";
  if (cell.hasFinalResult) {
    return cell.depth === 0 ? "FINAL answer" : "Subagent returns FINAL";
  }
  if (cell.hasError) {
    return cell.stderr.includes("FINAL value failed schema validation")
      ? "Schema validation failed — agent retries"
      : "REPL error";
  }
  if (/\bbatch_llm_query\s*\(/.test(cell.code)) {
    return "Delegate chunks to subagents (parallel)";
  }
  if (/\bllm_query\s*\(/.test(cell.code)) {
    return "Delegate to subagent";
  }
  if (/\bFINAL\s*\(/.test(cell.code)) return "Return FINAL";
  return `REPL cell ${cell.step}`;
}

export function formatTokenCount(tokens: number): string {
  return Math.round(tokens).toLocaleString("en-US");
}

export function formatCompactTokens(tokens: number): string {
  if (tokens >= 1_000_000) return `${(tokens / 1_000_000).toFixed(2)}M`;
  if (tokens >= 10_000) return `${(tokens / 1_000).toFixed(1)}k`;
  return formatTokenCount(tokens);
}

export function formatUsd(costUsd: number): string {
  if (!Number.isFinite(costUsd) || costUsd <= 0) return "$0.00";
  if (costUsd >= 1) return `$${costUsd.toFixed(2)}`;
  if (costUsd >= 0.0001) return `$${costUsd.toFixed(4)}`;
  return "<$0.0001";
}
