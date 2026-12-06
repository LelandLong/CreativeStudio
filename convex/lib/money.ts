// Money rules for the monthly cap. Pure: no Convex, so it can be tested.
// Prices are dated; re-check them in docs/music-services.md before changing.

/** Lyria 3.5 full song, paid tier, per request (aistudio.google.com/docs/pricing, 2026-12-05). */
export const LYRIA_PER_SONG = 0.08;

/** Claude Sonnet 5.5, dollars per million tokens (Anthropic price table, cached 2026-11-03). */
export const SONNET_INPUT_PER_M = 2;
export const SONNET_OUTPUT_PER_M = 10;

/** What a lyrics call is assumed to cost before it runs (settled to the real figure after). */
export const LYRICS_ESTIMATE = 0.05;

export const DEFAULT_CAP = 20;

/** The cap from the CAP_USD setting; anything unreadable falls back to the default. */
export function capFrom(setting: string | undefined): number {
  const n = Number(setting);
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_CAP;
}

/** "2026-12" for a time in New York, so the month turns over at Diane's midnight. */
export function monthKey(ms: number): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date(ms));
  const y = parts.find((p) => p.type === "year")!.value;
  const m = parts.find((p) => p.type === "month")!.value;
  return `${y}-${m}`;
}

export type SpendRow = { status: "reserved" | "settled" | "released"; estimate: number; actual?: number };

/** What the month has used: settled costs plus anything reserved and still running. */
export function monthUsed(rows: SpendRow[]): number {
  let total = 0;
  for (const r of rows) {
    if (r.status === "settled") total += r.actual ?? r.estimate;
    else if (r.status === "reserved") total += r.estimate;
  }
  return round(total);
}

/** True if a step costing `estimate` still fits under the cap. */
export function fitsUnderCap(used: number, estimate: number, cap: number): boolean {
  return used + estimate <= cap + 1e-9;
}

/** Cost of one Claude call from its reported token counts. */
export function claudeCost(inputTokens: number, outputTokens: number): number {
  return round((inputTokens * SONNET_INPUT_PER_M + outputTokens * SONNET_OUTPUT_PER_M) / 1_000_000);
}

/** "ok" below 80% of the cap, "amber" from 80%, "stopped" when the cheapest step no longer fits. */
export function capState(used: number, cap: number): "ok" | "amber" | "stopped" {
  if (!fitsUnderCap(used, LYRICS_ESTIMATE, cap)) return "stopped";
  return used >= cap * 0.8 ? "amber" : "ok";
}

export function round(n: number): number {
  return Math.round(n * 1_000_000) / 1_000_000;
}
