# CLAUDE.md — Creative Studio (seat: CRS)

**What this is:** Diane's song maker. She answers a short set of questions; the app writes lyrics and
produces a full song with a human-sounding voice and instruments. It replaces a paid website that
charges about $40 per song (link only) and more for an MP3. First form: a website, like the TTC
study guide and Chef's Kitchen. **Leland builds it on Diane's behalf; she is the user.**

**Status (2026-12-05):** design settled (`docs/decisions.md`, rounds 1 to 4). The first version is
built: Diane runs the song test inside the app, and her feedback cards decide what comes next.
How it fits together, setup and commands: `README.md`. Process: the `feature-flow` skill, which
starts every session by reading Diane's feedback.

## Facts to keep straight
- **Claude writes words, not sound.** Lyrics, song structure and style prompts can come from
  Claude. The singing voice and instruments need a separate music-generation service. The
  site Diane uses almost certainly works the same way.
- **Every service key stays on a server, never in the web page.** A key in the browser can be
  copied and spent by anyone.
- **Per-song cost is real, just far below $40.** Measure it before quoting it.

## Leland's standing rules
- Plain English, no jargon. Bullets first, detail after. **Every substantive reply ends with a
  Summary.** Never a bare issue/PR number: always add a plain label.
- Verify, don't recall: timestamps from `date`, numbers re-measured before citing.
- Routine git (commit, push, PR, merge) runs without asking once work is verified. Destructive
  or hard-to-reverse actions get asked first. **Never `--delete-branch`.**
- **No secrets in the repo** (API keys, `.env`). Private repo or not.
- Commit trailer: `Co-Authored-By: Claude <model> <noreply@anthropic.com>`.

---

- **Crossfeed is retired (12/08).** Don't use it; news for other projects goes to Ghostex AI, which passes it on.

- Dates and times for the user: US format, month first (Dec 4 or 12/04), and a 24-hour clock (20:13, not 8:13 PM).
