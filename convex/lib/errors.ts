// Turn a service failure into what Diane should be told. Pure, so it can be tested.
// The first real failure (2026-12-05): Google answered 429 "limit: 0 ... on Free Tier" five
// times, and the old message told her to "try again in a few minutes", so she did.

export type Explained = {
  /** "setup" = only Leland can fix it; retrying won't help. */
  kind: "setup" | "busy" | "refused" | "unknown";
  message: string;
};

export function explainSingerError(detail: string): Explained {
  const d = detail.toLowerCase();
  if (d.includes("free tier") || d.includes("limit: 0") || d.includes("billing"))
    return {
      kind: "setup",
      message:
        "The singer's account isn't fully set up yet: Leland needs to turn on paid billing for it. " +
        "Trying again won't help until he does. Nothing was charged, and your words are saved.",
    };
  if (d.includes("api key") || d.includes("api_key") || /\b(401|403)\b/.test(d) || d.includes("not set"))
    return {
      kind: "setup",
      message:
        "The singer's key isn't working, so Leland needs to fix a setting. Trying again won't help until he does. " +
        "Nothing was charged, and your words are saved.",
    };
  if (/\b429\b/.test(d) || d.includes("rate limit") || d.includes("overloaded") || /\b50[0-9]\b/.test(d))
    return {
      kind: "busy",
      message: "The singer is busy right now. Nothing was charged. Please try again in a few minutes.",
    };
  if (d.includes("safety") || d.includes("blocked") || d.includes("no audio"))
    return {
      kind: "refused",
      message:
        "The singer wouldn't sing these words. Sometimes one name or phrase trips its filters. " +
        "Try changing a line or two, then sing again. Nothing was charged.",
    };
  return {
    kind: "unknown",
    message: "The singer couldn't make this one. Nothing was charged. Please try again, and if it fails again, tell Leland below.",
  };
}
