// What we send to Claude (lyrics) and Lyria (the song). Pure, so it can be tested.
import { soundOf } from "./choices";

export type Answers = {
  recipient: string;
  occasion: string;
  name: string;
  sayItLike?: string;
  pronouns: "she" | "he" | "they";
  nicknames: string[];
  age?: string;
  years?: string;
  traits: string[];
  details: Record<string, string>;
  leaveOut?: string;
  signOff?: string;
  feel: string;
  genre: string;
  voice: string;
};

export const LYRICS_SYSTEM = `You write lyrics for personal, one-of-a-kind songs that Diane gives to people she loves. A music service will sing your words exactly, so:

- Write in English, in plain, warm, singable lines. Concrete details from her answers beat general praise.
- Structure for a song of about three minutes: [Verse 1], [Chorus], [Verse 2], [Chorus], [Bridge], [Chorus]. Each tag on its own line. Verses 4 to 6 lines; the chorus 4 lines and the same each time.
- Sing the person's name, mostly in the chorus. Use the pronouns given.
- If she gave "a word from the heart", build the chorus around it.
- Never mention anything listed under "leave out". Never name a real artist or quote existing song lyrics.
- No stage directions, notes or explanations: only the title line and the lyrics.

Reply in exactly this shape:
Title: <a short title>

[Verse 1]
...`;

const PRONOUN_WORDS = { she: "she / her", he: "he / him", they: "they / them" };

/** The user message describing her answers. Empty answers are left out, not sent as blanks. */
export function lyricsRequest(a: Answers): string {
  const lines: string[] = [];
  lines.push(`Who it's for: ${a.recipient === "other" ? "someone special" : a.recipient}`);
  lines.push(`Occasion: ${a.occasion}`);
  lines.push(`Their name: ${a.name}${a.sayItLike ? ` (said like "${a.sayItLike}")` : ""}`);
  lines.push(`Pronouns: ${PRONOUN_WORDS[a.pronouns]}`);
  if (a.nicknames.length) lines.push(`Nicknames: ${a.nicknames.join(", ")}`);
  if (a.age) lines.push(`Age: ${a.age}`);
  if (a.years) lines.push(`Years together: ${a.years}`);
  if (a.traits.length) lines.push(`What makes them them: ${a.traits.join("; ")}`);
  const labels: Record<string, string> = {
    memories: "Best memories together",
    saying: "Something they always say",
    place: "An inside joke or a place that's theirs",
    heart: "A word from the heart (build the chorus around this)",
    other: "Anything else",
  };
  for (const [id, label] of Object.entries(labels)) {
    const v = a.details[id]?.trim();
    if (v) lines.push(`${label}: ${v}`);
  }
  if (a.leaveOut?.trim()) lines.push(`Leave out: ${a.leaveOut.trim()}`);
  if (a.signOff?.trim()) lines.push(`Sign it from (work this into the last chorus or bridge): ${a.signOff.trim()}`);
  lines.push(`How it should feel: ${a.feel}`);
  lines.push(`Style: ${a.genre}`);
  return lines.join("\n");
}

export const LINE_CHANGES = {
  smoother: "Make this line flow more smoothly when sung.",
  rhyme: "Give this line a better rhyme with the lines around it.",
  shorter: "Make this line shorter.",
  warmer: "Make this line warmer and more loving.",
} as const;

export type LineChange = keyof typeof LINE_CHANGES;

/** Ask for one replacement line. */
export function lineChangeRequest(lyrics: string, lineIndex: number, change: LineChange): string {
  const lines = lyrics.split("\n");
  return `Here are song lyrics:\n\n${lyrics}\n\nRewrite only line ${lineIndex + 1}, which is:\n"${lines[lineIndex]}"\n\n${LINE_CHANGES[change]} Keep its meaning and its place in the song. Reply with the new line only, no quotes.`;
}

/** Split Claude's reply into a title and the lyrics. Tolerates a missing title line. */
export function parseLyrics(reply: string): { title: string; lyrics: string } {
  const text = reply.replace(/\r\n/g, "\n").trim();
  const m = text.match(/^\s*Title:\s*(.+)\n/i);
  const title = (m?.[1] ?? "").trim().replace(/^["“]|["”]$/g, "");
  const lyrics = (m ? text.slice(m[0].length) : text).trim();
  return { title: title || "Untitled song", lyrics };
}

/** Clean a one-line reply: first non-empty line, quotes stripped. */
export function parseOneLine(reply: string): string {
  const first = reply.split("\n").map((l) => l.trim()).find((l) => l.length > 0) ?? "";
  return first.replace(/^["“]|["”]$/g, "");
}

/** True if the line is a section tag like [Chorus], which must not be rewritten as a lyric. */
export function isSectionTag(line: string): boolean {
  return /^\s*\[[^\]]+\]\s*$/.test(line);
}

/** The prompt for Lyria: style first, then the exact lyrics with their section tags. */
export function songPrompt(a: Pick<Answers, "feel" | "genre" | "voice">, lyrics: string, minutes = 3): string {
  const voice = a.voice === "Male voice" ? "a male lead vocal" : "a female lead vocal";
  return `Create a ${minutes}-minute ${soundOf(a.genre)} song that feels ${a.feel.toLowerCase()}, sung by ${voice}, with the following lyrics:\n\n${lyrics.trim()}`;
}
