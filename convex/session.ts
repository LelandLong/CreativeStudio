// Who is asking. Every public function takes the session token and calls requireUser.
import { ConvexError } from "convex/values";
import type { QueryCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";

/** SHA-256 as hex. Tokens and the passphrase are only ever compared as hashes. */
export async function sha256(text: string): Promise<string> {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Throw an error whose message the page shows to Diane as it is. */
export function fail(code: string, message: string): never {
  throw new ConvexError({ code, message });
}

export async function requireUser(ctx: QueryCtx, token: string): Promise<Id<"users">> {
  if (!token) fail("signed_out", "Please sign in again.");
  const tokenHash = await sha256(token);
  const s = await ctx.db
    .query("sessions")
    .withIndex("by_hash", (q) => q.eq("tokenHash", tokenHash))
    .first();
  if (!s) fail("signed_out", "Please sign in again.");
  return s.userId;
}

/** True when the deployment is set to use stand-in services (test deployments only). */
export function testMode(): boolean {
  return process.env.FAKE_SERVICES === "1";
}
