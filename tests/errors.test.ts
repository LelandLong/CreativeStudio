import { describe, expect, it } from "vitest";
import { explainSingerError } from "../convex/lib/errors";

// The exact text Google sent on 2026-12-05, from the production log.
const REAL_FREE_TIER =
  'Lyria 429: {"error":{"message":"Rate limit exceeded for model lyria-3-pro (limit: 0 requests per day on Free Tier). Please upgrade your tier at https://ai.dev/rate-limit.","code":"too_many_requests"}}';

describe("explaining a singer failure", () => {
  it("calls the free-tier refusal a setup problem, not 'try again'", () => {
    const e = explainSingerError(REAL_FREE_TIER);
    expect(e.kind).toBe("setup");
    expect(e.message).toContain("turn on paid billing");
    expect(e.message).not.toContain("try again in a few minutes");
  });

  it("calls a missing or bad key a setup problem", () => {
    expect(explainSingerError("Error: GEMINI_API_KEY is not set").kind).toBe("setup");
    expect(explainSingerError('Lyria 403: {"error":{"message":"API key not valid"}}').kind).toBe("setup");
  });

  it("calls an ordinary rate limit 'busy'", () => {
    expect(explainSingerError('Lyria 429: {"error":{"message":"Resource exhausted"}}').kind).toBe("busy");
    expect(explainSingerError("Lyria 503: overloaded").kind).toBe("busy");
  });

  it("calls a filtered prompt 'refused'", () => {
    expect(explainSingerError("Lyria reply had no audio: {}").kind).toBe("refused");
  });

  it("falls back to 'unknown' and still says nothing was charged", () => {
    const e = explainSingerError("TypeError: something odd");
    expect(e.kind).toBe("unknown");
    expect(e.message).toContain("Nothing was charged");
  });
});
