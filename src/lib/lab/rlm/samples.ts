export type RlmSampleId = "reviews" | "document" | "code";

export interface RlmSample {
  id: RlmSampleId;
  label: string;
  description: string;
  /** Context string passed to the mock model and the Pyodide `context` global. */
  context: string;
  /** Task instruction shown to the mock root agent. */
  query: string;
  /** Starter Python cell for the browser sandbox. */
  starterCode: string;
}

export const RLM_SAMPLES: readonly RlmSample[] = [
  {
    id: "reviews",
    label: "Reviews",
    description: "Eight Ledgerly app reviews (same context as the captured run).",
    context: `REVIEW 1 — Maya, 4/5
Pros: fast search; clean Markdown editor; offline notes
Cons: sync conflicts on iPad; no PDF export

---

REVIEW 2 — Daniel, 3/5
Pros: fast search; keyboard shortcuts; reasonable price
Cons: sync conflicts on iPad; slow mobile startup

---

REVIEW 3 — Priya, 5/5
Pros: clean Markdown editor; offline notes; excellent tagging
Cons: no PDF export

---

REVIEW 4 — Tom, 2/5
Pros: offline notes; reasonable price
Cons: sync conflicts on iPad; crashes with large notebooks; slow mobile startup

---

REVIEW 5 — Elena, 4/5
Pros: fast search; clean Markdown editor; excellent tagging
Cons: slow mobile startup; no calendar integration

---

REVIEW 6 — Sam, 3/5
Pros: keyboard shortcuts; offline notes; reasonable price
Cons: no PDF export; limited themes

---

REVIEW 7 — Aisha, 5/5
Pros: clean Markdown editor; excellent tagging; fast search
Cons: no calendar integration

---

REVIEW 8 — Leo, 2/5
Pros: reasonable price; fast search
Cons: sync conflicts on iPad; crashes with large notebooks; no PDF export`,
    query:
      "You are looking at eight customer reviews of Ledgerly, a note-taking app. Return a JSON object with a one-paragraph summary, the top strengths, the top complaints, and one concrete action item.",
    starterCode: `reviews = [r.strip() for r in context.split("---") if r.strip()]
print(f"{len(reviews)} reviews in context")
for review in reviews:
    print("-", review.splitlines()[0])`,
  },
  {
    id: "document",
    label: "Long document",
    description:
      "A short design memo about local-first sync (~2.2k characters).",
    context: `## Designing a local-first sync engine

Ledgerly should keep working when the network disappears. This memo proposes an offline-first architecture where the device is the source of truth for edits and the server is a relay for reconciliation.

## Offline writes

Every edit is appended to a local write-ahead log with a monotonic sequence number and a device identifier. The UI acknowledges the write immediately after the log entry is flushed. Background workers compact the log into snapshots so reopening a large notebook does not replay thousands of operations.

## Conflict resolution

Conflicts are detected per paragraph using a vector clock. When two devices edit the same paragraph concurrently, the client preserves both versions and asks the user to choose or merge. Non-overlapping edits are merged automatically. Deletions are tombstoned for thirty days so an offline device cannot resurrect deleted notes.

## Sync transport

Clients push encrypted operation batches to the relay and long-poll for new operations from other devices. Batch sizes are capped at 256 operations to avoid blocking the UI. The relay stores opaque ciphertext and only learns document identifiers and sequence ranges. Retries use exponential backoff with jitter and a hard cap of five attempts.

## Failure recovery

If the local log is corrupted, the client rebuilds state from the latest snapshot and replays valid operations after it. A checksum is verified on every snapshot load. Users can export a plain Markdown archive at any time, which also serves as a disaster-recovery path if the relay is unavailable for an extended period.

## Open questions

How should shared notebooks rotate keys when a collaborator is removed? Should tombstone collection run on the client or server? What is the smallest snapshot interval that still keeps cold-start time under one second on older tablets?`,
    query:
      "You are reading a product design memo. Return a JSON object with a short summary, the section headings, key points, and one recommended action.",
    starterCode: `import re
headings = re.findall(r"^#{1,3}\\s+(.+)$", context, re.M)
print(f"{len(context):,} chars, {len(headings)} headings")
for heading in headings:
    print("-", heading)`,
  },
  {
    id: "code",
    label: "Python code",
    description:
      "A token-bucket rate limiter with two risky comments (~1.6k characters).",
    context: `"""Tiny token-bucket rate limiter used by the Ledgerly sync worker."""

from dataclasses import dataclass
import time

@dataclass
class TokenBucket:
    capacity: int
    refill_per_second: float
    tokens: float = 0.0
    updated_at: float = 0.0

    def refill(self, now: float) -> None:
        elapsed = max(0.0, now - self.updated_at)
        self.tokens = min(self.capacity, self.tokens + elapsed * self.refill_per_second)
        self.updated_at = now

    def allow(self, now: float, cost: int = 1) -> bool:
        self.refill(now)
        if self.tokens >= cost:
            self.tokens -= cost
            return True
        return False

class SyncLimiter:
    def __init__(self, bucket: TokenBucket) -> None:
        self.bucket = bucket
        self.retries: list[float] = []

    def check(self, request_id: str, now: float) -> bool:
        # RISK: request_id is accepted for logging but never recorded, so retries can bypass accounting.
        return self.bucket.allow(now)

def backoff_delay(attempt: int, base: float = 0.5) -> float:
    # WARNING: retry queue is unbounded; add a max_attempts guard before production.
    return base * (2 ** attempt)

def drain_queue(queue: list[dict], limiter: SyncLimiter, now: float) -> list[dict]:
    remaining = []
    for item in queue:
        if limiter.check(item.get("id", ""), now):
            continue
        remaining.append(item)
    return remaining`,
    query:
      "Review this Python module. Return a JSON object with a short summary, the top-level definitions, observations about risky code, and one suggested action.",
    starterCode: `import re
defs = re.findall(r"^(?:async def|def|class) +(\\w+)", context, re.M)
print(f"{len(defs)} top-level definitions:", defs)
flags = [line.strip("# ").strip() for line in context.splitlines() if "RISK:" in line or "WARNING:" in line]
for flag in flags:
    print("-", flag)`,
  },
];

export const CUSTOM_QUERY =
  "Summarize the pasted context and return its most important points.";

export const CUSTOM_STARTER_CODE = `print(f"chars: {len(context):,}")
print(f"words: {len(context.split()):,}")
print("first 200 chars:")
print(context[:200])`;

export function getRlmSample(id: RlmSampleId): RlmSample {
  const sample = RLM_SAMPLES.find((item) => item.id === id);
  if (!sample) return RLM_SAMPLES[0];
  return sample;
}
