// The monthly cap (round 2, decisions 3-4). A paid step reserves its estimate first, inside the
// same transaction that starts it, so two taps at once can never both slip under the cap.
import { v } from "convex/values";
import { internalMutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { capFrom, capState, fitsUnderCap, monthKey, monthUsed } from "./lib/money";
import { fail, requireUser, testMode } from "./session";

async function usedThisMonth(ctx: QueryCtx, month: string) {
  const rows = await ctx.db.query("spend").withIndex("by_month", (q) => q.eq("month", month)).collect();
  return monthUsed(rows);
}

/** Reserve money for a paid step, or refuse with the friendly at-the-cap message. */
export async function reserve(
  ctx: MutationCtx,
  userId: Id<"users">,
  kind: "lyrics" | "line" | "song",
  estimate: number,
): Promise<Id<"spend">> {
  const month = monthKey(Date.now());
  const cap = capFrom(process.env.CAP_USD);
  const used = await usedThisMonth(ctx, month);
  if (!fitsUnderCap(used, estimate, cap)) {
    fail(
      "cap",
      "This month's song budget is used up, so new songs and lyrics are paused until the 1st. " +
        "Your songs are all still here to play and download. If you'd like more this month, ask Leland.",
    );
  }
  return ctx.db.insert("spend", {
    month, userId, kind, estimate, status: "reserved", test: testMode(), createdAt: Date.now(),
  });
}

export const settle = internalMutation({
  args: { id: v.id("spend"), actual: v.number() },
  handler: async (ctx, { id, actual }) => {
    await ctx.db.patch(id, { status: "settled", actual });
  },
});

export const release = internalMutation({
  args: { id: v.id("spend") },
  handler: async (ctx, { id }) => {
    await ctx.db.patch(id, { status: "released" });
  },
});

/** The running total shown on every screen. */
export const summary = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    await requireUser(ctx, token);
    const month = monthKey(Date.now());
    const cap = capFrom(process.env.CAP_USD);
    const used = await usedThisMonth(ctx, month);
    return { month, used, cap, state: capState(used, cap), test: testMode() };
  },
});
