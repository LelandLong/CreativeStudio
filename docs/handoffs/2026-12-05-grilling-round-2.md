# Handoff: continue the design grilling (2026-12-05)

**From:** the XFD session in crossfeed-monitor, which created this repo and seat CRS. **To:** the first CRS session.

## State
- Repo created (private), wired and registered on crossfeed as **CRS**. Registration ran its own checks and passed.
- No code yet. Read `CLAUDE.md`, then `docs/decisions.md` (round 1 is answered) and `docs/music-services.md` (research; prices as of 2026-12-05).

## Do next, in order
1. **Finish crossfeed onboarding, steps 4 to 7** of `~/crossfeed/NEW-PROJECT-PROMPT.md`: catch up on mail, take over `status-crs.md`, adopt feature-flow into `.claude/skills/feature-flow/`, and post the CRS-001 announcement. Steps 1 to 3 are already done.
2. **Find these facts yourself** (sub-agents are fine; don't ask Leland):
   - **yourmelody.ai:** its question flow, song length, styles and output. Use the public pages only; don't sign up or pay.
   - **Higgsfield:** does it offer music with vocals through an API Leland's existing subscription covers, or is it video only? Leland asked; answer him plainly.
3. **Run grilling round 2** with the `matt-grilling` skill: numbered questions, each with a recommended answer. The frontier now includes:
   - which service makes the test songs (Lyria 3.5 and ElevenLabs, or Higgsfield if it fits);
   - the questions Diane answers (modelled on yourmelody.ai);
   - where the site and its small server live, keeping service keys off the page;
   - how she logs in;
   - the monthly cap amount and what happens when it's reached;
   - where songs are stored for her library.
4. Record each answer in `docs/decisions.md`. **Build nothing until Leland confirms the design is settled.** The first build step is the test songs for Diane (decision 7).
