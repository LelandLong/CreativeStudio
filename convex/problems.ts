// Our own record of every failure (issue 3). Read with:  npx convex run --prod feedback:all
import { v } from "convex/values";
import { internalMutation } from "./_generated/server";

export const record = internalMutation({
  args: {
    where: v.string(),
    kind: v.string(),
    detail: v.string(),
    songId: v.optional(v.id("songs")),
    takeId: v.optional(v.id("takes")),
  },
  handler: async (ctx, a) => {
    await ctx.db.insert("problems", { ...a, detail: a.detail.slice(0, 2000), createdAt: Date.now() });
  },
});
