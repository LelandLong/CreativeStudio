// The passphrase (round 2, decision 2). Leland sets PASSPHRASE on the deployment with the
// setup wizard; it never appears in the repo or the page.
import { v } from "convex/values";
import { action, internalMutation, internalQuery, mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import { afterFailure, afterSuccess, isLocked, sameText } from "./lib/lockout";
import { fail, requireUser, sha256 } from "./session";

export const login = action({
  args: { passphrase: v.string() },
  handler: async (ctx, { passphrase }): Promise<{ token: string }> => {
    const now = Date.now();
    const lock = await ctx.runQuery(internal.auth.lockState, {});
    if (isLocked(lock, now)) {
      const mins = Math.ceil((lock.lockedUntil - now) / 60000);
      fail("locked", `Too many tries. Please wait ${mins} minute${mins === 1 ? "" : "s"} and try again.`);
    }
    const expected = process.env.PASSPHRASE;
    if (!expected) fail("not_set_up", "CreativeStudio isn't set up yet. Leland needs to finish one step.");
    const ok = sameText(await sha256(passphrase.trim().toLowerCase()), await sha256(expected.trim().toLowerCase()));
    if (!ok) {
      await ctx.runMutation(internal.auth.saveLock, { ...afterFailure(lock, now) });
      fail("wrong", "That isn't the passphrase. Please try again.");
    }
    await ctx.runMutation(internal.auth.saveLock, afterSuccess());
    const raw = new Uint8Array(32);
    crypto.getRandomValues(raw);
    const token = [...raw].map((b) => b.toString(16).padStart(2, "0")).join("");
    await ctx.runMutation(internal.auth.createSession, { tokenHash: await sha256(token) });
    return { token };
  },
});

export const lockState = internalQuery({
  args: {},
  handler: async (ctx) => {
    const row = await ctx.db.query("lock").first();
    return { failures: row?.failures ?? 0, lockedUntil: row?.lockedUntil ?? 0 };
  },
});

export const saveLock = internalMutation({
  args: { failures: v.number(), lockedUntil: v.number() },
  handler: async (ctx, s) => {
    const row = await ctx.db.query("lock").first();
    if (row) await ctx.db.patch(row._id, s);
    else await ctx.db.insert("lock", s);
  },
});

export const createSession = internalMutation({
  args: { tokenHash: v.string() },
  handler: async (ctx, { tokenHash }) => {
    const user = await ctx.db.query("users").first();
    const userId = user?._id ?? (await ctx.db.insert("users", { name: "Diane", createdAt: Date.now() }));
    await ctx.db.insert("sessions", { tokenHash, userId, createdAt: Date.now() });
  },
});

export const logout = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const tokenHash = await sha256(token);
    const s = await ctx.db.query("sessions").withIndex("by_hash", (q) => q.eq("tokenHash", tokenHash)).first();
    if (s) await ctx.db.delete(s._id);
  },
});

/** Cheap check the page runs on load: is this phone still signed in? */
export const me = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const userId = await requireUser(ctx, token);
    const user = await ctx.db.get(userId);
    return { name: user?.name ?? "Diane" };
  },
});
