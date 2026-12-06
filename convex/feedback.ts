// Diane's feedback cards and singer wishes (round 4, decisions 3-4).
// Claude sessions read them with:  npx convex run --prod feedback:all
import { v } from "convex/values";
import { internalQuery, mutation, query } from "./_generated/server";
import { fail, requireUser } from "./session";

const text = (s: string | undefined, max: number) => (s ?? "").trim().slice(0, max) || undefined;

export const submit = mutation({
  args: {
    token: v.string(),
    takeId: v.id("takes"),
    stars: v.optional(v.number()),
    length: v.optional(v.union(v.literal("short"), v.literal("right"), v.literal("long"))),
    liked: v.optional(v.string()),
    change: v.optional(v.string()),
    note: v.optional(v.string()),
  },
  handler: async (ctx, a) => {
    const userId = await requireUser(ctx, a.token);
    const take = await ctx.db.get(a.takeId);
    if (!take || take.userId !== userId) fail("not_found", "That version isn't here any more.");
    const stars = a.stars && a.stars >= 1 && a.stars <= 5 ? Math.round(a.stars) : undefined;
    const row = {
      takeId: a.takeId, songId: take.songId, userId, stars, length: a.length,
      liked: text(a.liked, 2000), change: text(a.change, 2000), note: text(a.note, 2000), createdAt: Date.now(),
    };
    const existing = await ctx.db.query("feedback").withIndex("by_take", (q) => q.eq("takeId", a.takeId)).first();
    if (existing) await ctx.db.patch(existing._id, row);
    else await ctx.db.insert("feedback", row);
  },
});

export const forTake = query({
  args: { token: v.string(), takeId: v.id("takes") },
  handler: async (ctx, { token, takeId }) => {
    const userId = await requireUser(ctx, token);
    const fb = await ctx.db.query("feedback").withIndex("by_take", (q) => q.eq("takeId", takeId)).first();
    return fb && fb.userId === userId ? fb : null;
  },
});

export const wish = mutation({
  args: { token: v.string(), service: v.string(), note: v.optional(v.string()) },
  handler: async (ctx, { token, service, note }) => {
    const userId = await requireUser(ctx, token);
    await ctx.db.insert("wishes", { userId, service: service.slice(0, 40), note: text(note, 1000), createdAt: Date.now() });
  },
});

export const myWishes = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    await requireUser(ctx, token);
    return (await ctx.db.query("wishes").collect()).map((w) => ({ service: w.service, createdAt: w.createdAt }));
  },
});

/** Everything Diane has told us, newest first, for the Claude sessions that work on this repo. */
export const all = internalQuery({
  args: {},
  handler: async (ctx) => {
    const cards = await ctx.db.query("feedback").order("desc").collect();
    const out = await Promise.all(
      cards.map(async (f) => {
        const take = await ctx.db.get(f.takeId);
        const song = await ctx.db.get(f.songId);
        return {
          when: new Date(f.createdAt).toISOString(), song: song?.title, genre: song?.answers.genre,
          service: take?.service, seconds: take?.durationSec, test: take?.test,
          stars: f.stars, length: f.length, liked: f.liked, change: f.change, noteToLeland: f.note,
        };
      }),
    );
    const wishes = (await ctx.db.query("wishes").order("desc").collect()).map((w) => ({
      when: new Date(w.createdAt).toISOString(), service: w.service, note: w.note,
    }));
    return { feedback: out, wishes };
  },
});
