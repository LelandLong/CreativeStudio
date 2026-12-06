import { describe, expect, it } from "vitest";
import {
  capFrom, capState, claudeCost, fitsUnderCap, LYRIA_PER_SONG, LYRICS_ESTIMATE, monthKey, monthUsed,
} from "../convex/lib/money";

describe("the monthly cap", () => {
  it("defaults to $20 when the setting is missing or nonsense", () => {
    expect(capFrom(undefined)).toBe(20);
    expect(capFrom("abc")).toBe(20);
    expect(capFrom("-5")).toBe(20);
    expect(capFrom("12.5")).toBe(12.5);
  });

  it("counts settled costs and running reservations, not released ones", () => {
    const used = monthUsed([
      { status: "settled", estimate: 0.05, actual: 0.02 },
      { status: "reserved", estimate: 0.08 },
      { status: "released", estimate: 0.08 },
    ]);
    expect(used).toBeCloseTo(0.1, 6);
  });

  it("lets a step land exactly on the cap but not past it", () => {
    expect(fitsUnderCap(19.92, LYRIA_PER_SONG, 20)).toBe(true);
    expect(fitsUnderCap(19.93, LYRIA_PER_SONG, 20)).toBe(false);
  });

  it("turns amber at 80% and stops when not even lyrics fit", () => {
    expect(capState(15.99, 20)).toBe("ok");
    expect(capState(16, 20)).toBe("amber");
    expect(capState(20 - LYRICS_ESTIMATE + 0.001, 20)).toBe("stopped");
  });

  it("prices a Claude call from its token counts", () => {
    // 1,000 in at $2/M + 2,000 out at $10/M = $0.002 + $0.02
    expect(claudeCost(1000, 2000)).toBeCloseTo(0.022, 6);
  });

  it("turns the month over at midnight in New York, not in London", () => {
    // 2026-12-01 03:00 UTC is still 30 November, 10pm in New York.
    expect(monthKey(Date.UTC(2026, 11, 1, 3, 0))).toBe("2026-11");
    expect(monthKey(Date.UTC(2026, 11, 1, 6, 0))).toBe("2026-12");
  });
});
