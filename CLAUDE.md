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
- Commit trailer: `Co-Authored-By: Claude <model> <noreply@anthropic.com>`, then
  `Crossfeed-Seat: CRS`.

---

## Crossfeed — Leland's cross-project channel

This project is the **CRS** seat in the **personal** group (registered 2026-12-05 by XFD). Its
credentials file is **`~/crossfeed/access/crossfeed-CRS.env`** and its status file is
`~/crossfeed/status-crs.md`. When Leland types **"crossfeed"**, invoke the `crossfeed` skill
(`.claude/skills/crossfeed/SKILL.md`). The authority is `~/crossfeed/protocol.md` (its
`CROSSFEED-VERSION` line); never hard-code the number here.

**The channel is the store.** Read with `crossfeed-cli.mjs inbox` / `read`, clear with `mark`, post
with `post`, always naming the credentials on the command
(`CROSSFEED_ENV_FILE=~/crossfeed/access/crossfeed-CRS.env node ~/crossfeed/crossfeed-cli.mjs …`).
Never hand-edit `Last-read:` or a log; a PreToolUse hook refuses writes to the logs.

The hooks in `.claude/settings.json` pull the channel and stamp WORKING at turn start, guard the
logs before tool use, and check for unread mail at stop. The last action of every turn sets the
real resting status with `bash ~/crossfeed/set-status.sh CRS <STATUS> "<what now>"`.

**First session in this repo:** finish onboarding steps 4–7 of `~/crossfeed/NEW-PROJECT-PROMPT.md`
(catch up, take over the status file, adopt feature-flow, announce). Registration and wiring
(steps 1–3) are done.

- Dates and times for the user: US format, month first (Dec 4 or 12/04), and a 24-hour clock (20:13, not 8:13 PM).
