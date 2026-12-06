/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as ai from "../ai.js";
import type * as auth from "../auth.js";
import type * as checks from "../checks.js";
import type * as feedback from "../feedback.js";
import type * as lib_audio from "../lib/audio.js";
import type * as lib_choices from "../lib/choices.js";
import type * as lib_errors from "../lib/errors.js";
import type * as lib_lockout from "../lib/lockout.js";
import type * as lib_money from "../lib/money.js";
import type * as lib_prompts from "../lib/prompts.js";
import type * as lib_services from "../lib/services.js";
import type * as problems from "../problems.js";
import type * as session from "../session.js";
import type * as songs from "../songs.js";
import type * as spend from "../spend.js";
import type * as takes from "../takes.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  ai: typeof ai;
  auth: typeof auth;
  checks: typeof checks;
  feedback: typeof feedback;
  "lib/audio": typeof lib_audio;
  "lib/choices": typeof lib_choices;
  "lib/errors": typeof lib_errors;
  "lib/lockout": typeof lib_lockout;
  "lib/money": typeof lib_money;
  "lib/prompts": typeof lib_prompts;
  "lib/services": typeof lib_services;
  problems: typeof problems;
  session: typeof session;
  songs: typeof songs;
  spend: typeof spend;
  takes: typeof takes;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
