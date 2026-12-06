# Decisions (grilling with Leland)

## Round 1 (2026-12-05, in the crossfeed-monitor session)
1. ~~The site Diane uses is yourmelody.ai.~~ **Corrected in round 2 (Q6):** probably yourmelody.org (about $40 to $50 a song); see round 2.
2. **Users: just Diane for now.** One private login, no sign-up, no payments. Might widen later, so nothing should rule that out.
3. **Leland pays, with a hard monthly cap** that Diane can't go past by accident. The app shows the month's running total. *Answered 2026-12-05:* Higgsfield cannot make the songs (no song generator, and the subscription does not cover its API). See `music-services.md`.
4. **Must-haves for v1:** a full song (2 to 4 minutes), a singing voice, instruments, her choice of style, MP3 download, and a library of her past songs. Everything else waits.
5. **Lyrics first.** Claude writes the lyrics; Diane reads them, tweaks them or asks for another try; only then is the song made.
6. **Mostly phone.** A phone-friendly website she can save to her home screen. Other devices should work too. No App Store app.
7. **Test songs before building.** Make the same 3 or 4 songs on the shortlisted services (see `music-services.md`) and let Diane choose by ear.

## Round 2 (2026-12-05, first CRS session)
Research behind these answers: `yourmelody-ai.md`, `yourmelody-org.md`, `music-services.md`.

1. **Server and storage: Convex**, on Leland's personal team, like Chef's Kitchen and Grand
   Reopening. It holds the service keys, the song list and the MP3 files. The page is a plain
   static site on a free host that works with a private repo (*Open*, round 3: which host).
2. **Login: one passphrase** Leland sets. Typed once; her phone stays signed in. The server
   checks it and locks out repeated wrong guesses. Songs belong to a "user" record from day one
   so real accounts can come later.
3. **Monthly cap: $20**, counting everything the app spends (lyrics and songs, retries included).
   Only Leland can change it.
4. **At the cap:** new songs are refused until the 1st of next month, with a friendly message to
   ask Leland. Library, playback and downloads keep working. The running total is always shown and
   turns amber at 80%. The server checks the cap before every paid step, so no song starts that
   can't finish. No override button for Diane.
5. **Storage: Convex, forever.** Each song's MP3, lyrics, style and her answers. Delete only by
   her, after an "are you sure". No automatic clean-up. (1 GB free is roughly 200 to 300 songs.)
6. **Her site is probably yourmelody.org** ($49.90 US / €39.90, MP3 included; extras such as a
   second version or faster delivery cost more). *Open:* confirm from one of her order emails.
   **Model the questions on yourmelody.ai's flow**, adding yourmelody.org's "your best memories
   with them" and "a word from the heart" prompts, which she already knows.
7. **The questions:** yourmelody.ai's five steps. Keep recipient, occasion, name and how to say
   it, pronouns, nicknames, trait chips with "add your own", the "one real detail" prompts, "leave
   out", "sign it from", feel, genre (all 11), voice. Drop the language picker (English only). Add
   a "people I've written for" list that fills in a repeat recipient. Feel and genre are pre-filled
   from recipient and occasion.
8. **Lyrics step:** edit any line by hand, tap a line to ask for a change (smoother, better rhyme,
   shorter, warmer), or ask for a new draft. No limit on drafts; each counts toward the cap.
9. **One version per "Sing"**, with a "sing it again" button; each counts toward the cap. May
   change if the chosen service returns two versions for one price.
10. **Test songs: Google Lyria 3.5 only, to start.** If Diane is unhappy, try alternatives
    (ElevenLabs next). Replaces the two-service test in round 1's decision 7.

## Round 3 (2026-12-05)
1. **Page on GitHub Pages; the repo goes public.** Nobody can use the site without the passphrase
   (round 2, decision 2); keys stay on Convex, so nothing usable is in the repo.
2. **Diane makes the test songs herself**, starting now. The app explains to her what we are
   doing and why. She is part of the project from the start, not shown it once it is finished.
3. **Build the beginning of the app now, before any test songs.** The test is part of the app's
   own process, and Diane runs it. She gets hand-holding so she knows she is helping decide the
   end result. The app says plainly that it is not finished, just beginning.
4. **Song length and the choice of service are asked of Diane in the app.** Her feedback drives
   code and vendor changes. The app gives her the pros, cons and price comparisons to help her
   decide.
5. **Lyrics: Claude Sonnet 5.5.** Cost per draft is measured, then written down.
6. **No sharing for now.** MP3 download only; no gift page.
7. **The app is called CreativeStudio.**
