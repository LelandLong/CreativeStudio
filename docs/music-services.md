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
