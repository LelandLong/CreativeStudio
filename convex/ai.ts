// The only file that talks to the paid services. Keys come from the deployment's settings
// (ANTHROPIC_API_KEY, GEMINI_API_KEY), set by Leland with the setup wizard.
// With FAKE_SERVICES=1 (test deployments only) it uses stand-ins and spends nothing real.
import Anthropic from "@anthropic-ai/sdk";
import { v } from "convex/values";
import { internalAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { claudeCost, LYRIA_PER_SONG, LYRICS_ESTIMATE } from "./lib/money";
import {
  LYRICS_SYSTEM, lineChangeRequest, lyricsRequest, parseLyrics, parseOneLine, songPrompt,
  type LineChange,
} from "./lib/prompts";
import { findAudio, fromBase64, testTone } from "./lib/audio";
import { fail, testMode } from "./session";
import { explainSingerError } from "./lib/errors";

const LYRICS_MODEL = "claude-sonnet-5-5"; // round 3, decision 5
const LYRIA_MODEL = "lyria-3.5";

/** One Claude call. Returns the text and what it cost. */
async function askClaude(system: string, user: string): Promise<{ text: string; cost: number }> {
  const client = new Anthropic(); // reads ANTHROPIC_API_KEY from the deployment settings
  const res = await client.beta.messages.create({
    model: LYRICS_MODEL,
    max_tokens: 16000,
    output_config: { effort: "medium" },
    // If the model declines, the API retries on a fallback model in the same call.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system,
    messages: [{ role: "user", content: user }],
  });
  const cost = claudeCost(res.usage.input_tokens, res.usage.output_tokens);
  if (res.stop_reason === "refusal") return { text: "", cost };
  const text = res.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
  return { text, cost };
}

function fakeLyrics(name: string): string {
  return `Title: A Song for ${name} (test)

[Verse 1]
This is a test verse, written by a stand-in
So the page can be checked before the real thing

[Chorus]
${name}, ${name}, this is only a test
The real song comes later, and it will be the best

[Verse 2]
A second verse to fill the space
A placeholder line in a placeholder place

[Chorus]
${name}, ${name}, this is only a test
The real song comes later, and it will be the best`;
}

export const writeLyrics = internalAction({
  args: { songId: v.id("songs"), spendId: v.id("spend") },
  handler: async (ctx, { songId, spendId }): Promise<void> => {
    const song = await ctx.runQuery(internal.songs.forWriting, { songId });
    if (!song) {
      await ctx.runMutation(internal.spend.release, { id: spendId });
      return;
    }
    try {
      const { text, cost } = testMode()
        ? { text: fakeLyrics(song.answers.name), cost: LYRICS_ESTIMATE }
        : await askClaude(LYRICS_SYSTEM, lyricsRequest(song.answers));
      await ctx.runMutation(internal.spend.settle, { id: spendId, actual: cost });
      if (!text) {
        await ctx.runMutation(internal.songs.lyricsFailed, {
          songId, error: "The writer couldn't make lyrics from these answers. Try changing a detail and asking again.",
        });
        return;
      }
      const { title, lyrics } = parseLyrics(text);
      await ctx.runMutation(internal.songs.lyricsDone, { songId, title, lyrics });
    } catch (e) {
      const detail = e instanceof Error ? e.message : String(e);
      console.error("writeLyrics failed", detail);
      await ctx.runMutation(internal.problems.record, { where: "lyrics", kind: "unknown", detail, songId });
      await ctx.runMutation(internal.spend.release, { id: spendId });
      await ctx.runMutation(internal.songs.lyricsFailed, {
        songId, error: "Something went wrong writing the lyrics. Nothing was charged. Please try again in a minute.",
      });
    }
  },
});

export const rewriteLine = internalAction({
  args: { spendId: v.id("spend"), lyrics: v.string(), lineIndex: v.number(), change: v.string() },
  handler: async (ctx, { spendId, lyrics, lineIndex, change }): Promise<string> => {
    try {
      if (testMode()) {
        await ctx.runMutation(internal.spend.settle, { id: spendId, actual: 0.01 });
        return `${lyrics.split("\n")[lineIndex]} (changed: ${change})`;
      }
      const { text, cost } = await askClaude(LYRICS_SYSTEM, lineChangeRequest(lyrics, lineIndex, change as LineChange));
      await ctx.runMutation(internal.spend.settle, { id: spendId, actual: cost });
      const line = parseOneLine(text);
      if (!line) fail("no_line", "The writer couldn't change that line. Try a different choice.");
      return line;
    } catch (e) {
      await ctx.runMutation(internal.spend.release, { id: spendId });
      if (e instanceof Error && e.name === "ConvexError") throw e;
      const detail = e instanceof Error ? e.message : String(e);
      console.error("rewriteLine failed", detail);
      await ctx.runMutation(internal.problems.record, { where: "line", kind: "unknown", detail });
      fail("failed", "Something went wrong changing that line. Please try again.");
    }
  },
});

/** Ask Lyria to sing. Raw HTTP: Google's documented REST call for lyria-3.5. */
export async function askLyria(prompt: string): Promise<{ bytes: Uint8Array; mime: string }> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY is not set");
  const res = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Api-Revision": "2026-05-20", "x-goog-api-key": key },
    body: JSON.stringify({ model: LYRIA_MODEL, input: prompt }),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(`Lyria ${res.status}: ${JSON.stringify(body).slice(0, 500)}`);
  const audio = findAudio(body);
  if (!audio) throw new Error(`Lyria reply had no audio: ${JSON.stringify(body).slice(0, 500)}`);
  return { bytes: fromBase64(audio.data), mime: audio.mime };
}

export const singTake = internalAction({
  args: { takeId: v.id("takes"), spendId: v.id("spend") },
  handler: async (ctx, { takeId, spendId }): Promise<void> => {
    const found = await ctx.runQuery(internal.takes.forSinging, { takeId });
    if (!found) {
      await ctx.runMutation(internal.spend.release, { id: spendId });
      return;
    }
    try {
      if (testMode() && found.take.lyricsSung.includes("[test: singer free tier]"))
        throw new Error('Lyria 429: {"error":{"message":"Rate limit exceeded for model lyria-3-pro (limit: 0 requests per day on Free Tier)."}}');
      const { bytes, mime } = testMode()
        ? { bytes: testTone(3), mime: "audio/wav" }
        : await askLyria(songPrompt(found.answers, found.take.lyricsSung));
      const storageId = await ctx.storage.store(new Blob([bytes.slice().buffer as ArrayBuffer], { type: mime }));
      await ctx.runMutation(internal.spend.settle, { id: spendId, actual: LYRIA_PER_SONG });
      await ctx.runMutation(internal.takes.done, { takeId, storageId, mime });
    } catch (e) {
      const detail = e instanceof Error ? e.message : String(e);
      console.error("singTake failed", detail);
      const why = explainSingerError(detail);
      // Google bills only songs it returns, so a failure is not counted.
      await ctx.runMutation(internal.spend.release, { id: spendId });
      await ctx.runMutation(internal.problems.record, {
        where: "sing", kind: why.kind, detail, songId: found.take.songId, takeId,
      });
      await ctx.runMutation(internal.takes.failed, { takeId, error: why.message });
    }
  },
});
