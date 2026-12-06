import { describe, expect, it } from "vitest";
import { afterFailure, afterSuccess, isLocked, LOCK_MS, MAX_FAILURES, sameText } from "../convex/lib/lockout";

describe("passphrase lockout", () => {
  it("locks on the fifth wrong guess in a row, for 15 minutes", () => {
    let s = afterSuccess();
    for (let i = 1; i < MAX_FAILURES; i++) {
      s = afterFailure(s, 1000);
      expect(isLocked(s, 1000)).toBe(false);
    }
    s = afterFailure(s, 1000);
    expect(isLocked(s, 1000)).toBe(true);
    expect(isLocked(s, 1000 + LOCK_MS - 1)).toBe(true);
    expect(isLocked(s, 1000 + LOCK_MS)).toBe(false);
  });

  it("a right answer clears the count", () => {
    let s = afterFailure(afterFailure(afterSuccess(), 0), 0);
    s = afterSuccess();
    expect(s.failures).toBe(0);
  });

  it("compares text exactly", () => {
    expect(sameText("abc", "abc")).toBe(true);
    expect(sameText("abc", "abd")).toBe(false);
    expect(sameText("abc", "abcd")).toBe(false);
    expect(sameText("", "")).toBe(true);
  });
});
