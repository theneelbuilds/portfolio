/**
 * Small in-memory daily counter with 50/80/100% alert thresholds.
 *
 * Used as a $0, no-database guard for the invite-only live sandbox: a hard
 * daily cap on successful unlocks plus structured alerts so the operator sees
 * usage approaching the limit in the platform logs.
 */

export type CapAlertThreshold = 50 | 80 | 100;

export interface DailyCapResult {
  allowed: boolean;
  count: number;
  limit: number;
  /** Set only on the request that crosses a threshold, so each fires once. */
  alert?: CapAlertThreshold;
}

function utcDayKey(now: Date): string {
  return now.toISOString().slice(0, 10);
}

export class DailyCap {
  private readonly limit: number;
  private readonly now: () => Date;
  private dayKey: string;
  private count = 0;
  private alerted = new Set<CapAlertThreshold>();

  constructor(options: { limit: number; now?: () => Date }) {
    this.limit = Math.max(1, Math.floor(options.limit));
    this.now = options.now ?? (() => new Date());
    this.dayKey = utcDayKey(this.now());
  }

  record(): DailyCapResult {
    const today = utcDayKey(this.now());
    if (today !== this.dayKey) {
      this.dayKey = today;
      this.count = 0;
      this.alerted.clear();
    }

    if (this.count >= this.limit) {
      return { allowed: false, count: this.count, limit: this.limit };
    }

    this.count += 1;

    let alert: CapAlertThreshold | undefined;
    for (const threshold of [50, 80, 100] as const) {
      const reached = this.count * 100 >= this.limit * threshold;
      if (reached && !this.alerted.has(threshold)) {
        this.alerted.add(threshold);
        alert = threshold;
      }
    }

    return {
      allowed: true,
      count: this.count,
      limit: this.limit,
      ...(alert ? { alert } : {}),
    };
  }

  snapshot(): { dayKey: string; count: number; limit: number } {
    return { dayKey: this.dayKey, count: this.count, limit: this.limit };
  }
}
