// Passphrase lockout. Pure: the caller loads and saves the state.

export const MAX_FAILURES = 5;
export const LOCK_MS = 15 * 60 * 1000;

export type LockState = { failures: number; lockedUntil: number };

export function isLocked(s: LockState, now: number): boolean {
  return s.lockedUntil > now;
}

/** State after one wrong guess: the fifth in a row locks for 15 minutes and resets the count. */
export function afterFailure(s: LockState, now: number): LockState {
  const failures = s.failures + 1;
  if (failures >= MAX_FAILURES) return { failures: 0, lockedUntil: now + LOCK_MS };
  return { failures, lockedUntil: s.lockedUntil };
}

export function afterSuccess(): LockState {
  return { failures: 0, lockedUntil: 0 };
}

/** Compare two strings without stopping at the first difference. */
export function sameText(a: string, b: string): boolean {
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  const n = Math.max(x.length, y.length);
  for (let i = 0; i < n; i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}
