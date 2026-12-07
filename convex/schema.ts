import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const answersValidator = v.object({
  recipient: v.string(),
  occasion: v.string(),
  name: v.string(),
  sayItLike: v.optional(v.string()),
  pronouns: v.union(v.literal("she"), v.literal("he"), v.literal("they")),
  nicknames: v.array(v.string()),
  age: v.optional(v.string()),
  years: v.optional(v.string()),
  traits: v.array(v.string()),
  details: v.record(v.string(), v.string()),
  leaveOut: v.optional(v.string()),
  signOff: v.optional(v.string()),
  feel: v.string(),
  genre: v.string(),
  voice: v.string(),
});

const spendKind = v.union(v.literal("lyrics"), v.literal("line"), v.literal("song"));
const spendStatus = v.union(v.literal("reserved"), v.literal("settled"), v.literal("released"));

export default defineSchema({
  // Songs belong to a user from day one, so real accounts can come later (decision 2).
  users: defineTable({ name: v.string(), createdAt: v.number() }),

  sessions: defineTable({
    tokenHash: v.string(),
    userId: v.id("users"),
    createdAt: v.number(),
  }).index("by_hash", ["tokenHash"]),

  // One row: the passphrase lockout state.
  lock: defineTable({ failures: v.number(), lockedUntil: v.number() }),

  songs: defineTable({
    userId: v.id("users"),
    answers: answersValidator,
    title: v.string(),
    lyrics: v.string(),
    status: v.union(v.literal("writing"), v.literal("ready"), v.literal("failed")),
    error: v.optional(v.string()),
    drafts: v.number(),
    // True once she changes the words herself (a line or all of them) after the writer's
    // last draft. Missing on songs from before 2026-12-07: treat as "may have been edited".
    editedByHand: v.optional(v.boolean()),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_user", ["userId"]),

  // One sung version of a song. Each "Sing" makes one (round 2, decision 9).
  takes: defineTable({
    songId: v.id("songs"),
    userId: v.id("users"),
    status: v.union(v.literal("singing"), v.literal("ready"), v.literal("failed")),
    error: v.optional(v.string()),
    storageId: v.optional(v.id("_storage")),
    mime: v.optional(v.string()),
    service: v.string(),
    lyricsSung: v.string(),
    durationSec: v.optional(v.number()),
    test: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_song", ["songId"])
    .index("by_user", ["userId"]),

  feedback: defineTable({
    takeId: v.id("takes"),
    songId: v.id("songs"),
    userId: v.id("users"),
    stars: v.optional(v.number()),
    length: v.optional(v.union(v.literal("short"), v.literal("right"), v.literal("long"))),
    liked: v.optional(v.string()),
    change: v.optional(v.string()),
    note: v.optional(v.string()),
    createdAt: v.number(),
  }).index("by_take", ["takeId"]),

  // "I'd like to try this one" on the Choosing the singer page (round 4, decision 4).
  wishes: defineTable({
    userId: v.id("users"),
    service: v.string(),
    note: v.optional(v.string()),
    createdAt: v.number(),
  }),

  // Every failure, kept on our side (Convex's own log keeps only recent history). Issue 3.
  problems: defineTable({
    where: v.string(),
    kind: v.string(),
    detail: v.string(),
    songId: v.optional(v.id("songs")),
    takeId: v.optional(v.id("takes")),
    createdAt: v.number(),
  }),

  // "Send Leland a note", from the home page or a failed version. Issue 3.
  notes: defineTable({
    userId: v.id("users"),
    text: v.string(),
    songId: v.optional(v.id("songs")),
    takeId: v.optional(v.id("takes")),
    createdAt: v.number(),
  }),

  // Every paid step, reserved before it runs and settled after (round 2, decisions 3-4).
  spend: defineTable({
    month: v.string(),
    userId: v.id("users"),
    kind: spendKind,
    estimate: v.number(),
    actual: v.optional(v.number()),
    status: spendStatus,
    test: v.boolean(),
    createdAt: v.number(),
  }).index("by_month", ["month"]),
});
