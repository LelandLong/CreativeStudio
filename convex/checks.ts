// Leland's check that the real singer works, without Diane:  npx convex run --prod checks:singer
// Costs one song (about 8¢), counted against the month like any other.
import { internalAction, internalMutation } from "./_generated/server";

import { internal } from "./_generated/api";
import { askLyria } from "./ai";
import { songPrompt } from "./lib/prompts";
import { explainSingerError } from "./lib/errors";
import { LYRIA_PER_SONG, monthKey } from "./lib/money";

const LYRICS = `[Verse 1]
Morning light across the kitchen floor
Coffee on and someone at the door

[Chorus]
This is just a little test of mine
To hear the singer sing a simple line

[Verse 2]
If you can hear these words come back to me
Then everything is working as it should be

[Chorus]
This is just a little test of mine
To hear the singer sing a simple line`;

export const singer = internalAction({
  args: {},
  handler: async (ctx): Promise<{ ok: boolean; message: string; url?: string; bytes?: number; mime?: string }> => {
    try {
      const { bytes, mime } = await askLyria(
        songPrompt({ feel: "Happy tears", genre: "Acoustic Pop", voice: "Female voice" }, LYRICS),
      );
      const storageId = await ctx.storage.store(new Blob([bytes.slice().buffer as ArrayBuffer], { type: mime }));
      await ctx.runMutation(internal.checks.charge, {});
      const url = (await ctx.storage.getUrl(storageId)) ?? undefined;
      return { ok: true, message: "The singer works.", url, bytes: bytes.length, mime };
    } catch (e) {
      const detail = e instanceof Error ? e.message : String(e);
      await ctx.runMutation(internal.problems.record, { where: "check", kind: explainSingerError(detail).kind, detail });
      return { ok: false, message: detail.slice(0, 600) };
    }
  },
});

export const charge = internalMutation({
  args: {},
  handler: async (ctx) => {
    const user = await ctx.db.query("users").first();
    if (!user) return;
    await ctx.db.insert("spend", {
      month: monthKey(Date.now()), userId: user._id, kind: "song", estimate: LYRIA_PER_SONG,
      actual: LYRIA_PER_SONG, status: "settled", test: false, createdAt: Date.now(),
    });
  },
});

