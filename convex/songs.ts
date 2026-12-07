// A song is Diane's answers plus the lyrics she approves. Its sung versions are "takes".
import { v } from "convex/values";
import { action, internalMutation, internalQuery, mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { answersValidator } from "./schema";
import { LYRICS_ESTIMATE } from "./lib/money";
import { isSectionTag, LINE_CHANGES, type LineChange } from "./lib/prompts";
import * as C from "./lib/choices";
import { SERVICES } from "./lib/services";
import { reserve } from "./spend";
import { fail, requireUser, testMode } from "./session";

/** Everything the question steps need. The page has no copy of these lists. */
export const choices = query({
  args: {},
  handler: async () => ({
    recipients: C.RECIPIENTS,
    occasions: C.OCCASIONS,
    firstOccasions: C.FIRST_OCCASIONS,
    traits: C.TRAITS,
    memoryTraits: C.MEMORY_TRAITS,
    details: C.DETAILS,
    voices: C.VOICES,
    allFeels: C.FEELS,
    allGenres: C.GENRES.map((g) => g.id),
    lineChanges: Object.keys(LINE_CHANGES),
    services: SERVICES,
  }),
});

/** Feels, genres and pre-filled picks for a recipient and occasion. */
export const soundOptions = query({
  args: { recipient: v.string(), occasion: v.string() },
  handler: async (_ctx, { recipient, occasion }) => ({
    feels: C.feelsFor(recipient, occasion),
    genres: C.genresFor(recipient, occasion),
    defaults: C.defaultsFor(recipient, occasion),
  }),
});

function clean(a: typeof answersValidator.type) {
  const trim = (s?: string, max = 2000) => (s ?? "").trim().slice(0, max);
  const name = trim(a.name, 40);
  if (!name) fail("missing", "Please tell us their name.");
  if (!a.occasion) fail("missing", "Please pick an occasion.");
  const details: Record<string, string> = {};
  for (const d of C.DETAILS) {
    const val = trim(a.details[d.id], d.max);
    if (val) details[d.id] = val;
  }
  return {
    ...a,
    name,
    sayItLike: trim(a.sayItLike, 60) || undefined,
    nicknames: a.nicknames.map((n) => trim(n, 40)).filter(Boolean).slice(0, 3),
    traits: a.traits.map((t) => trim(t, 80)).filter(Boolean).slice(0, 5),
    details,
    leaveOut: trim(a.leaveOut, 300) || undefined,
    signOff: trim(a.signOff, 80) || undefined,
    age: trim(a.age, 10) || undefined,
    years: trim(a.years, 10) || undefined,
  };
}

/** Step 5's "Write my lyrics": save the answers and start the first draft. */
export const create = mutation({
  args: { token: v.string(), answers: answersValidator },
  handler: async (ctx, { token, answers }) => {
    const userId = await requireUser(ctx, token);
    const spendId = await reserve(ctx, userId, "lyrics", LYRICS_ESTIMATE);
    const now = Date.now();
    const songId = await ctx.db.insert("songs", {
      userId, answers: clean(answers), title: "", lyrics: "", status: "writing", drafts: 0,
      createdAt: now, updatedAt: now,
    });
    await ctx.scheduler.runAfter(0, internal.ai.writeLyrics, { songId, spendId });
    return songId;
  },
});

async function ownSong(ctx: { db: any }, userId: Id<"users">, songId: Id<"songs">) {
  const song = await ctx.db.get(songId);
  if (!song || song.userId !== userId) fail("not_found", "That song isn't here any more.");
  return song;
}

/** "Write a new draft". No limit on drafts; each counts toward the cap (round 2, decision 8). */
export const redraft = mutation({
  args: { token: v.string(), songId: v.id("songs") },
  handler: async (ctx, { token, songId }) => {
    const userId = await requireUser(ctx, token);
    const song = await ownSong(ctx, userId, songId);
    if (song.status === "writing") return;
    const spendId = await reserve(ctx, userId, "lyrics", LYRICS_ESTIMATE);
    await ctx.db.patch(songId, { status: "writing", error: undefined, updatedAt: Date.now() });
    await ctx.scheduler.runAfter(0, internal.ai.writeLyrics, { songId, spendId });
  },
});

/** "Change my answers": save the new answers and have the writer start again from them.
 *  Sung versions are separate records and stay exactly as they were. */
export const changeAnswers = mutation({
  args: { token: v.string(), songId: v.id("songs"), answers: answersValidator },
  handler: async (ctx, { token, songId, answers }) => {
    const userId = await requireUser(ctx, token);
    const song = await ownSong(ctx, userId, songId);
    if (song.status === "writing") fail("busy", "The writer is already working on this song. Give it a minute.");
    const spendId = await reserve(ctx, userId, "lyrics", LYRICS_ESTIMATE);
    await ctx.db.patch(songId, { answers: clean(answers), status: "writing", error: undefined, updatedAt: Date.now() });
    await ctx.scheduler.runAfter(0, internal.ai.writeLyrics, { songId, spendId });
  },
});

/** Her own edits, by hand. */
export const saveLyrics = mutation({
  args: { token: v.string(), songId: v.id("songs"), title: v.string(), lyrics: v.string() },
  handler: async (ctx, { token, songId, title, lyrics }) => {
    const userId = await requireUser(ctx, token);
    await ownSong(ctx, userId, songId);
    await ctx.db.patch(songId, {
      title: title.trim().slice(0, 80) || "Untitled song",
      lyrics: lyrics.replace(/\r\n/g, "\n").slice(0, 6000),
      editedByHand: true,
      updatedAt: Date.now(),
    });
  },
});

/** Tap a line, pick Smoother / Better rhyme / Shorter / Warmer. Returns the suggested line. */
export const changeLine = action({
  args: { token: v.string(), songId: v.id("songs"), lineIndex: v.number(), change: v.string() },
  handler: async (ctx, args): Promise<string> => {
    if (!(args.change in LINE_CHANGES)) fail("bad", "Please pick one of the choices.");
    const { spendId, lyrics } = await ctx.runMutation(internal.songs.startLineChange, args);
    return ctx.runAction(internal.ai.rewriteLine, {
      spendId, lyrics, lineIndex: args.lineIndex, change: args.change as LineChange,
    });
  },
});

export const startLineChange = internalMutation({
  args: { token: v.string(), songId: v.id("songs"), lineIndex: v.number(), change: v.string() },
  handler: async (ctx, { token, songId, lineIndex }) => {
    const userId = await requireUser(ctx, token);
    const song = await ownSong(ctx, userId, songId);
    const line = song.lyrics.split("\n")[lineIndex];
    if (line === undefined || !line.trim() || isSectionTag(line)) fail("bad", "Please pick a line of the song.");
    const spendId = await reserve(ctx, userId, "line", 0.01);
    return { spendId, lyrics: song.lyrics as string };
  },
});

export const list = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const userId = await requireUser(ctx, token);
    const songs = await ctx.db.query("songs").withIndex("by_user", (q) => q.eq("userId", userId)).order("desc").collect();
    return Promise.all(
      songs.map(async (s) => {
        const takes = await ctx.db.query("takes").withIndex("by_song", (q) => q.eq("songId", s._id)).collect();
        return {
          _id: s._id, title: s.title || "New song", name: s.answers.name, occasion: s.answers.occasion,
          genre: s.answers.genre, status: s.status, createdAt: s.createdAt,
          takes: takes.filter((t) => t.status === "ready").length,
        };
      }),
    );
  },
});

export const get = query({
  args: { token: v.string(), songId: v.id("songs") },
  handler: async (ctx, { token, songId }) => {
    const userId = await requireUser(ctx, token);
    const song = await ownSong(ctx, userId, songId);
    const takes = await ctx.db.query("takes").withIndex("by_song", (q) => q.eq("songId", songId)).order("desc").collect();
    const withUrls = await Promise.all(
      takes.map(async (t) => {
        const fb = await ctx.db.query("feedback").withIndex("by_take", (q) => q.eq("takeId", t._id)).first();
        return {
          _id: t._id, status: t.status, error: t.error, service: t.service, test: t.test,
          durationSec: t.durationSec, createdAt: t.createdAt, mime: t.mime,
          url: t.storageId ? await ctx.storage.getUrl(t.storageId) : null,
          hasFeedback: !!fb,
        };
      }),
    );
    return { ...song, takes: withUrls, testMode: testMode() };
  },
});

/** Delete only by her, after an "are you sure" on the page (round 2, decision 5). */
export const remove = mutation({
  args: { token: v.string(), songId: v.id("songs") },
  handler: async (ctx, { token, songId }) => {
    const userId = await requireUser(ctx, token);
    await ownSong(ctx, userId, songId);
    const takes = await ctx.db.query("takes").withIndex("by_song", (q) => q.eq("songId", songId)).collect();
    for (const t of takes) {
      if (t.storageId) await ctx.storage.delete(t.storageId);
      await ctx.db.delete(t._id);
    }
    await ctx.db.delete(songId);
  },
});

// ----- used by ai.ts -----

export const forWriting = internalQuery({
  args: { songId: v.id("songs") },
  handler: async (ctx, { songId }) => ctx.db.get(songId),
});

export const lyricsDone = internalMutation({
  args: { songId: v.id("songs"), title: v.string(), lyrics: v.string() },
  handler: async (ctx, { songId, title, lyrics }) => {
    const song = await ctx.db.get(songId);
    if (!song) return;
    await ctx.db.patch(songId, { title, lyrics, status: "ready", drafts: song.drafts + 1, editedByHand: false, updatedAt: Date.now() });
  },
});

export const lyricsFailed = internalMutation({
  args: { songId: v.id("songs"), error: v.string() },
  handler: async (ctx, { songId, error }) => {
    const song = await ctx.db.get(songId);
    if (!song) return;
    // A failed redraft keeps the lyrics she already had.
    await ctx.db.patch(songId, { status: song.lyrics ? "ready" : "failed", error, updatedAt: Date.now() });
  },
});
