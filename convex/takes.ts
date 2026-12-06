// "Sing": one sung version per tap (round 2, decision 9).
import { v } from "convex/values";
import { internalMutation, internalQuery, mutation } from "./_generated/server";
import { internal } from "./_generated/api";
import { LYRIA_PER_SONG } from "./lib/money";
import { reserve } from "./spend";
import { fail, requireUser, testMode } from "./session";

export const sing = mutation({
  args: { token: v.string(), songId: v.id("songs") },
  handler: async (ctx, { token, songId }) => {
    const userId = await requireUser(ctx, token);
    const song = await ctx.db.get(songId);
    if (!song || song.userId !== userId) fail("not_found", "That song isn't here any more.");
    if (song.status !== "ready" || !song.lyrics.trim()) fail("not_ready", "The lyrics need to be ready first.");
    const busy = await ctx.db.query("takes").withIndex("by_song", (q) => q.eq("songId", songId))
      .filter((q) => q.eq(q.field("status"), "singing")).first();
    if (busy) fail("busy", "This song is already being sung. It usually takes a minute or two.");
    const spendId = await reserve(ctx, userId, "song", LYRIA_PER_SONG);
    const takeId = await ctx.db.insert("takes", {
      songId, userId, status: "singing", service: "Google Lyria", lyricsSung: song.lyrics,
      test: testMode(), createdAt: Date.now(),
    });
    await ctx.scheduler.runAfter(0, internal.ai.singTake, { takeId, spendId });
    return takeId;
  },
});

/** The page measures the length when the audio loads; we keep it to judge "too short". */
export const setDuration = mutation({
  args: { token: v.string(), takeId: v.id("takes"), seconds: v.number() },
  handler: async (ctx, { token, takeId, seconds }) => {
    const userId = await requireUser(ctx, token);
    const take = await ctx.db.get(takeId);
    if (!take || take.userId !== userId || take.durationSec) return;
    if (seconds > 0 && seconds < 3600) await ctx.db.patch(takeId, { durationSec: Math.round(seconds) });
  },
});

export const forSinging = internalQuery({
  args: { takeId: v.id("takes") },
  handler: async (ctx, { takeId }) => {
    const take = await ctx.db.get(takeId);
    if (!take) return null;
    const song = await ctx.db.get(take.songId);
    return song ? { take, answers: song.answers } : null;
  },
});

export const done = internalMutation({
  args: { takeId: v.id("takes"), storageId: v.id("_storage"), mime: v.string() },
  handler: async (ctx, { takeId, storageId, mime }) => {
    await ctx.db.patch(takeId, { status: "ready", storageId, mime });
  },
});

export const failed = internalMutation({
  args: { takeId: v.id("takes"), error: v.string() },
  handler: async (ctx, { takeId, error }) => {
    await ctx.db.patch(takeId, { status: "failed", error });
  },
});
