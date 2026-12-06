import { describe, expect, it } from "vitest";
import {
  isSectionTag, lineChangeRequest, lyricsRequest, parseLyrics, parseOneLine, songPrompt, type Answers,
} from "../convex/lib/prompts";
import { defaultsFor, feelsFor, genresFor } from "../convex/lib/choices";
import { findAudio, fromBase64, testTone } from "../convex/lib/audio";

const answers: Answers = {
  recipient: "friend", occasion: "Birthday", name: "Rosa", pronouns: "she", nicknames: ["Ro"],
  traits: ["Always shows up"], details: { heart: "You are my sunshine", memories: "  " },
  leaveOut: "her ex", feel: "Celebratory", genre: "Upbeat Pop", voice: "Female voice",
};

describe("the lyrics request", () => {
  it("includes what she answered and leaves blanks out", () => {
    const r = lyricsRequest(answers);
    expect(r).toContain("Their name: Rosa");
    expect(r).toContain("Nicknames: Ro");
    expect(r).toContain("build the chorus around this): You are my sunshine");
    expect(r).toContain("Leave out: her ex");
    expect(r).not.toContain("Best memories");
  });

  it("asks to change one line, quoting it", () => {
    const r = lineChangeRequest("[Verse 1]\nHello there\nGoodbye", 1, "warmer");
    expect(r).toContain('line 2, which is:\n"Hello there"');
    expect(r).toContain("warmer");
  });
});

describe("reading Claude's reply", () => {
  it("splits the title from the lyrics", () => {
    const r = parseLyrics('Title: "Rosa Rising"\n\n[Verse 1]\nLine one');
    expect(r.title).toBe("Rosa Rising");
    expect(r.lyrics).toBe("[Verse 1]\nLine one");
  });

  it("copes with no title line", () => {
    expect(parseLyrics("[Verse 1]\nLine one")).toEqual({ title: "Untitled song", lyrics: "[Verse 1]\nLine one" });
  });

  it("takes one line, without quotes", () => {
    expect(parseOneLine('\n"A warmer line"\nextra')).toBe("A warmer line");
  });

  it("knows a section tag from a lyric", () => {
    expect(isSectionTag("[Chorus]")).toBe(true);
    expect(isSectionTag("I love you [softly]")).toBe(false);
  });
});

describe("the song prompt", () => {
  it("names the sound, the feel, the voice and the length, then the exact lyrics", () => {
    const p = songPrompt(answers, "[Chorus]\nRosa");
    expect(p).toContain("3-minute bright upbeat pop");
    expect(p).toContain("feels celebratory");
    expect(p).toContain("a female lead vocal");
    expect(p.endsWith("[Chorus]\nRosa")).toBe(true);
  });
});

describe("choices", () => {
  it("offers memorial songs only gentle feels and genres", () => {
    expect(feelsFor("parent", "In loving memory")).toEqual(["Warm remembrance", "Quiet and peaceful", "Grateful"]);
    expect(genresFor("parent", "In loving memory")).not.toContain("Upbeat Pop");
  });

  it("keeps Romantic for partners and kids' genres for children", () => {
    expect(feelsFor("friend", "Birthday")).not.toContain("Romantic");
    expect(feelsFor("partner", "Birthday")).toContain("Romantic");
    expect(genresFor("friend", "Birthday")).not.toContain("Kids' Party");
    expect(genresFor("grandchild", "Birthday")).toContain("Kids' Party");
  });

  it("pre-fills picks that are on offer", () => {
    for (const r of ["partner", "child", "grandchild", "friend", "parent", "grandparent", "sibling", "other"])
      for (const o of ["Birthday", "In loving memory", "New baby", "Christmas", "Anniversary", "Thank you"]) {
        const d = defaultsFor(r, o);
        expect(feelsFor(r, o), `${r} ${o}`).toContain(d.feel);
        expect(genresFor(r, o), `${r} ${o}`).toContain(d.genre);
      }
  });
});

describe("Lyria's reply", () => {
  it("finds the audio in the REST shape", () => {
    const reply = { steps: [{ type: "model_output", content: [{ type: "text", text: "x" }, { type: "audio", data: "AAEC", mime_type: "audio/mpeg" }] }] };
    expect(findAudio(reply)).toEqual({ data: "AAEC", mime: "audio/mpeg" });
  });

  it("finds the audio in the SDK shape", () => {
    expect(findAudio({ output_audio: { data: "AAEC" } })).toEqual({ data: "AAEC", mime: "audio/mpeg" });
  });

  it("returns null when there is no audio", () => {
    expect(findAudio({ steps: [{ type: "model_output", content: [{ type: "text", text: "sorry" }] }] })).toBeNull();
    expect(findAudio(null)).toBeNull();
  });

  it("decodes base64", () => {
    expect([...fromBase64("AAEC")]).toEqual([0, 1, 2]);
  });

  it("makes a valid test WAV", () => {
    const wav = testTone(1);
    expect(String.fromCharCode(...wav.slice(0, 4))).toBe("RIFF");
    expect(wav.length).toBe(44 + 8000);
  });
});
