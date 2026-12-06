# Music services that can sing (researched 2026-12-05)

Claude writes the lyrics and style; one of these makes the voice and instruments. Prices are from
each service's pricing page on 2026-12-05. Re-check them before relying on them.

| Service | Official API | Sings supplied lyrics | Price per ~3-min song | Notes |
|---|---|---|---|---|
| Google Lyria 3.5 (Gemini API) | Yes | Yes, `[Verse]`/`[Chorus]` tags | $0.08 flat | MP3/WAV; inaudible watermark; selling rights not spelled out |
| ElevenLabs Music | Yes (paid plan from $6/mo) | Yes, section by section | about $0.45 ($0.15/min) | up to 5 min; clearest commercial licence; Starter plan forbids streaming services |
| MiniMax Music (via fal.ai) | Direct API closed to new users; fal.ai yes | Yes | about $0.03 | licence terms thin |
| Mureka | Yes | Yes | about $0.05 (unconfirmed) | pricing not public |
| ACE-Step 1.5 (open source) | Free, runs on the Mac | Yes, voice quality disputed | free | test first |
| Stable Audio 3.0 | Yes | No (instrumental) | $0.08 | unsuitable |
| Suno / Udio | No public API | n/a | n/a | unofficial wrappers break Suno's terms; avoid |

All the official ones refuse "in the style of <named artist>"; describe genre, mood and instruments instead.

**Shortlist:** Lyria 3.5 first (cheapest, official), ElevenLabs second (best licence). Decide by
playing test songs to Diane.

## Higgsfield (checked 2026-12-05): not usable for songs

Public pages only. Answers the open point in decision 3.

- **No song generator.** Higgsfield's audio tools are speech, voice change, dubbing, lip-sync and
  background sound attached to video. Its own audio guide (2026-07-31) says "there's no dedicated
  music or sound-effects generator working independently of dialogue yet."
  (`https://higgsfield.ai/blog/higgsfield-audio`)
- **One unknown:** Seed Audio 1.5 (added November 2026) can put music inside a "sound scene" and
  outputs MP3, but nothing public says it sings supplied lyrics. The pages were only partly read.
- **The subscription does not cover the API.** "A plan on higgsfield.ai neither grants API access
  nor changes API pricing." The API has its own dollar balance and is described as image and video.
  (`https://higgsfield.ai/blog/higgsfield-api`)
- **Plan credits can be spent by a program** only through Higgsfield's MCP connector and CLI, and
  those list no song generation either.
- **Scripting the consumer web app is against its terms** (`https://higgsfield.ai/terms`, 5.2).

## Lyria 3.5 re-checked (2026-12-05)
From `https://aistudio.google.com/docs/music-generation` and `/docs/pricing` (the old
ai.google.dev addresses redirect there).
- Model `lyria-3.5`. **$0.08 per song, paid tier only** (no free tier), so the Gemini key needs
  billing turned on. Paid-tier prompts are not used to train Google's products.
- Lyrics go in the prompt with `[Verse]`, `[Chorus]`, `[Bridge]` tags. The docs don't promise it
  sings them word for word.
- **Length is the risk:** the docs say songs "last a couple of minutes", and a prompt like
  "create a 2-minute song" influences it. No maximum is stated. Decision 4 wants 2 to 4 minutes,
  so the test songs must measure it.
- MP3 by default (WAV possible), 44.1 kHz stereo, returned in the same call as base64. Every song
  carries a SynthID watermark. Artist-voice and copyrighted-lyric prompts are blocked.
- The response reports no cost, so the app counts its own successful calls.
