import { CUSTOM_QUERY, CUSTOM_STARTER_CODE, getRlmSample, type RlmSampleId } from "./samples";
import {
  buildRlmTrace,
  type RlmLogEvent,
  type RlmTrace,
  type RlmUsage,
} from "./trace";

export type RlmContextKind = RlmSampleId | "custom";

export interface MockRunInput {
  kind: RlmContextKind;
  context: string;
  query?: string;
}

export const MOCK_MODEL_LABEL = "Deterministic mock model";

const BASE_TIME_MS = Date.parse("2026-01-01T00:00:00.000Z");
const MOCK_COST_PER_TOKEN = 0.0000006;

function timestampAt(tick: number): string {
  return new Date(BASE_TIME_MS + tick * 1000).toISOString();
}

function makeUsage(promptTokens: number, completionTokens: number): RlmUsage {
  const totalTokens = promptTokens + completionTokens;
  return {
    promptTokens,
    completionTokens,
    totalTokens,
    cachedTokens: 0,
    reasoningTokens: 0,
    costUsd: Math.round(totalTokens * MOCK_COST_PER_TOKEN * 1e6) / 1e6,
  };
}

function unique(values: readonly string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of values) {
    const trimmed = value.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }
  return result;
}

function splitIntoChunks(context: string): [string, string] {
  const text = context.trim();
  if (!text) return ["", ""];
  const midpoint = Math.floor(text.length / 2);
  let split = text.lastIndexOf("\n", midpoint);
  if (split < text.length * 0.25) {
    split = text.indexOf("\n", midpoint);
  }
  if (split <= 0 || split >= text.length - 1) {
    split = midpoint;
  }
  return [text.slice(0, split).trim(), text.slice(split).trim()];
}

function reviewCount(context: string): number {
  const marked = context.match(/^REVIEW\s+\d+/gm);
  if (marked && marked.length > 0) return marked.length;
  return context
    .split(/\n-{3,}\n/)
    .map((part) => part.trim())
    .filter(Boolean).length;
}

interface ChunkPartial {
  strengths?: string[];
  complaints?: string[];
  headings?: string[];
  key_points?: string[];
  definitions?: string[];
  risky_lines?: string[];
  chars?: number;
  words?: number;
}

function analyzeChunk(kind: RlmContextKind, chunk: string): ChunkPartial {
  if (kind === "reviews") {
    const lines = chunk.split("\n").map((line) => line.trim());
    const collect = (prefix: "Pros:" | "Cons:") =>
      unique(
        lines
          .filter((line) => line.startsWith(prefix))
          .flatMap((line) => line.slice(prefix.length).split(";")),
      );
    return { strengths: collect("Pros:"), complaints: collect("Cons:") };
  }

  if (kind === "document") {
    const lines = chunk.split("\n").map((line) => line.trim());
    const headings = unique(
      lines
        .filter((line) => /^#{1,3}\s+/.test(line))
        .map((line) => line.replace(/^#{1,3}\s+/, "")),
    );
    const keyPoints = unique(
      chunk
        .split(/\n\s*\n/)
        .map((paragraph) => paragraph.replace(/\s+/g, " ").trim())
        .filter((paragraph) => paragraph && !paragraph.startsWith("#"))
        .map((paragraph) =>
          paragraph.length > 150 ? `${paragraph.slice(0, 147)}...` : paragraph,
        ),
    ).slice(0, 2);
    return { headings, key_points: keyPoints };
  }

  if (kind === "code") {
    const definitions = unique(
      Array.from(chunk.matchAll(/^(?:async def|def|class)\s+(\w+)/gm)).map(
        (match) => match[1],
      ),
    );
    const riskyLines = unique(
      chunk
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line.includes("RISK:") || line.includes("WARNING:"))
        .map((line) => line.replace(/^#\s*/, "")),
    );
    return { definitions, risky_lines: riskyLines };
  }

  const words = chunk.toLowerCase().match(/[a-z][a-z0-9'-]{2,}/g) ?? [];
  const counts = new Map<string, number>();
  for (const word of words) {
    counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  const keyPoints = Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 4)
    .map(([word]) => word);
  return { key_points: keyPoints, chars: chunk.length, words: words.length };
}

function mergePartials(
  input: MockRunInput,
  partials: readonly ChunkPartial[],
): Record<string, unknown> {
  const context = input.context.trim();

  if (input.kind === "reviews") {
    const strengths = unique(partials.flatMap((part) => part.strengths ?? []));
    const complaints = unique(partials.flatMap((part) => part.complaints ?? []));
    const count = reviewCount(context);
    const summary =
      count === 0
        ? "No reviews were provided to analyze."
        : `Across ${count} reviews, customers praise ${
            strengths.slice(0, 3).join(", ") || "several strengths"
          } while ${
            complaints.slice(0, 3).join(", ") || "no major complaints stand out"
          } are the main complaints.`;
    return {
      summary,
      strengths,
      complaints,
      action_item:
        complaints.length > 0
          ? `Address the most frequent complaint first: ${complaints[0]}.`
          : "Keep the current strengths and collect more feedback.",
    };
  }

  if (input.kind === "document") {
    const headings = unique(partials.flatMap((part) => part.headings ?? []));
    const keyPoints = unique(
      partials.flatMap((part) => part.key_points ?? []),
    ).slice(0, 4);
    const summary =
      headings.length === 0
        ? "No section headings were found in the document."
        : `The document has ${context.length.toLocaleString("en-US")} characters across ${headings.length} section${
            headings.length === 1 ? "" : "s"
          }: ${headings.slice(0, 4).join(", ")}.`;
    return {
      summary,
      headings,
      key_points: keyPoints,
      action_item:
        headings.length > 0
          ? `Review the open questions in "${headings[headings.length - 1]}".`
          : "Add clear section headings before sharing the memo.",
    };
  }

  if (input.kind === "code") {
    const definitions = unique(
      partials.flatMap((part) => part.definitions ?? []),
    );
    const riskyLines = unique(
      partials.flatMap((part) => part.risky_lines ?? []),
    );
    const summary =
      definitions.length === 0
        ? "No top-level definitions were found in the code sample."
        : `The module defines ${definitions.length} top-level name${
            definitions.length === 1 ? "" : "s"
          } (${definitions.slice(0, 5).join(", ")}) and has ${riskyLines.length} flagged line${
            riskyLines.length === 1 ? "" : "s"
          }.`;
    return {
      summary,
      definitions,
      risky_lines: riskyLines,
      action_item:
        riskyLines.length > 0
          ? `Resolve the first flagged line: ${riskyLines[0]}`
          : "Add tests around the public entry points before shipping.",
    };
  }

  const keyPoints = unique(
    partials.flatMap((part) => part.key_points ?? []),
  ).slice(0, 6);
  const chars = context.length;
  const words = context.trim() ? context.trim().split(/\s+/).length : 0;
  const lines = context.trim() ? context.trim().split(/\r?\n/).length : 0;
  return {
    summary: `Custom context: ${chars.toLocaleString("en-US")} characters, ${words.toLocaleString("en-US")} words across ${lines.toLocaleString("en-US")} lines.${
      keyPoints.length > 0
        ? ` Frequent terms: ${keyPoints.slice(0, 4).join(", ")}.`
        : ""
    }`,
    key_points: keyPoints,
    stats: { chars, words, lines },
    action_item:
      "Pick a built-in sample to see structured extraction for reviews, documents, or code.",
  };
}

function probeOutput(input: MockRunInput, context: string): string {
  const chars = context.length;
  const words = context.trim() ? context.trim().split(/\s+/).length : 0;
  return `Context probe: ${chars.toLocaleString("en-US")} chars, ${words.toLocaleString("en-US")} words\nQuery: ${input.query}`;
}

function analysisCode(kind: RlmContextKind): string {
  if (kind === "custom") return CUSTOM_STARTER_CODE;
  return getRlmSample(kind).starterCode;
}

/**
 * Build a deterministic mock run for the selected context. No network or model
 * call is involved: the same context always produces the same trace, and the
 * recursion/delegation shape mirrors the captured my-fast-rlm run.
 */
export function buildMockRlmTrace(input: MockRunInput): RlmTrace {
  const context = input.context;
  const query =
    input.query ?? (input.kind === "custom" ? CUSTOM_QUERY : getRlmSample(input.kind).query);
  const runInput: MockRunInput = { ...input, query };
  const [chunkA, chunkB] = splitIntoChunks(context);
  const partials = [
    analyzeChunk(input.kind, chunkA),
    analyzeChunk(input.kind, chunkB),
  ];
  const finalResult = mergePartials(runInput, partials);

  const events: RlmLogEvent[] = [];
  let line = 0;
  let tick = 0;
  const push = (event: Omit<RlmLogEvent, "line" | "time">) => {
    events.push({ ...event, line, time: timestampAt(tick) });
    line += 1;
    tick += 1;
  };

  const rootId = "mock-root";
  const childIds = ["mock-child-1", "mock-child-2"] as const;
  const probeCode =
    'print("Required output schema for FINAL (JSON Schema):")\n' +
    'print(f"Context chars: {len(context):,}")\n' +
    `print("Query: " + ${JSON.stringify(query)})`;

  push({ runId: rootId, depth: 0, eventType: "agent_start" });
  push({
    runId: rootId,
    depth: 0,
    step: 0,
    eventType: "execution_result",
    code: probeCode,
    output: probeOutput(runInput, context),
    hasError: false,
    usage: makeUsage(0, 0),
  });

  push({
    runId: rootId,
    depth: 0,
    step: 1,
    eventType: "execution_result",
    code:
      'chunks = split_in_half(context)\n' +
      'parts = await batch_llm_query(chunks, query, schema)\n' +
      'print(f"{len(parts)} subagent results ready")',
    output: `Split into ${partials.length} chunks (${chunkA.length.toLocaleString("en-US")} + ${chunkB.length.toLocaleString("en-US")} chars).\nEach chunk was delegated to its own subagent.`,
    hasError: false,
    usage: makeUsage(700 + Math.floor(context.length / 10), 60),
  });

  childIds.forEach((childId, index) => {
    const chunk = index === 0 ? chunkA : chunkB;
    const partial = partials[index];
    const depth = 1;

    push({
      runId: childId,
      parentRunId: rootId,
      depth,
      eventType: "agent_start",
    });

    push({
      runId: childId,
      parentRunId: rootId,
      depth,
      step: 0,
      eventType: "execution_result",
      code: probeCode,
      output: probeOutput(runInput, chunk),
      hasError: false,
      usage: makeUsage(0, 0),
    });

    push({
      runId: childId,
      parentRunId: rootId,
      depth,
      step: 1,
      eventType: "execution_result",
      code: analysisCode(input.kind),
      output:
        index === 0
          ? `Analyzed chunk A (${chunk.length.toLocaleString("en-US")} chars).`
          : `Analyzed chunk B (${chunk.length.toLocaleString("en-US")} chars).`,
      hasError: false,
      usage: makeUsage(420 + Math.floor(chunk.length / 4), 85),
    });

    push({
      runId: childId,
      parentRunId: rootId,
      depth,
      step: 2,
      eventType: "code_generated",
      code: `FINAL(${JSON.stringify(partial, null, 2)})`,
      output: "",
      hasError: false,
      usage: makeUsage(300 + Math.floor(chunk.length / 4), 70),
    });

    push({
      runId: childId,
      parentRunId: rootId,
      depth,
      eventType: "final_result",
      result: partial,
    });

    push({
      runId: childId,
      parentRunId: rootId,
      depth,
      eventType: "agent_end",
    });
  });

  push({
    runId: rootId,
    depth: 0,
    step: 2,
    eventType: "execution_result",
    code:
      'parts = [json.loads(part) for part in parts]\n' +
      'merged = merge_parts(parts)\n' +
      'print("Merged", len(parts), "partial results")',
    output: `Merged ${partials.length} partial results.\n${JSON.stringify(partials, null, 2)}`,
    hasError: false,
    usage: makeUsage(900 + Math.floor(context.length / 6), 80),
  });

  push({
    runId: rootId,
    depth: 0,
    step: 3,
    eventType: "code_generated",
    code: `FINAL(${JSON.stringify(finalResult, null, 2)})`,
    output: "",
    hasError: false,
    usage: makeUsage(520, 65),
  });

  push({
    runId: rootId,
    depth: 0,
    eventType: "final_result",
    result: finalResult,
  });

  push({ runId: rootId, depth: 0, eventType: "agent_end" });

  return buildRlmTrace(events, { lineCount: events.length, skippedLines: 0 });
}
