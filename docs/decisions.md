# Decisions (grilling with Leland)

## Round 1 (2026-12-05, in the crossfeed-monitor session)
1. **The site Diane uses is yourmelody.ai.** About $40 a song, link only; MP3 download costs more. Match its question flow, song length and styles.
2. **Users: just Diane for now.** One private login, no sign-up, no payments. Might widen later, so nothing should rule that out.
3. **Leland pays, with a hard monthly cap** that Diane can't go past by accident. The app shows the month's running total. *Answered 2026-12-05:* Higgsfield cannot make the songs (no song generator, and the subscription does not cover its API). See `music-services.md`.
4. **Must-haves for v1:** a full song (2 to 4 minutes), a singing voice, instruments, her choice of style, MP3 download, and a library of her past songs. Everything else waits.
5. **Lyrics first.** Claude writes the lyrics; Diane reads them, tweaks them or asks for another try; only then is the song made.
6. **Mostly phone.** A phone-friendly website she can save to her home screen. Other devices should work too. No App Store app.
7. **Test songs before building.** Make the same 3 or 4 songs on the shortlisted services (see `music-services.md`) and let Diane choose by ear.
