---
name: feature-flow
description: The standing process for any unit of work in Creative Studio (design rounds, test songs, features, fixes). Use it for every unit so Leland never has to re-drive the process.
---

# feature-flow — Creative Studio (CRS)

Adapted from `~/crossfeed/flows/feature-flow.template.md` (the version is recorded in
`~/crossfeed/flows/ADOPTION.md`, not here). **Git permissions, the no-secrets rule and reply style
live only in CLAUDE.md ("Leland's standing rules")**; channel mechanics live only in the crossfeed
skill. This file points at them and does not restate them.

## 1. Document first
- **Design phase (now):** the tracked home is `docs/decisions.md`. Each grilling round is a dated
  section; every answer is recorded there in Leland's meaning, with open points marked *Open*.
  Research that feeds a decision goes in `docs/` beside it, dated, with where each fact came from.
- **Build phase (after Leland says the design is settled):** a GitHub issue on
  `LelandLong/CreativeStudio` before the work starts, quoting the ask verbatim, with scope and
  what's out of scope. Bugs found while developing don't need one; bugs Diane reports do.

## 2. Branch
`feature/<issue>-<slug>`, `fix/…`, `docs/…` from `main`. One unit per branch. Docs-only changes may
go straight to `main`. One working copy; a worktree for a parallel session.

## 3. Work in the project's idiom
- **Start by reading Diane's feedback:** `npx convex run --prod feedback:all` (cards, lengths,
  singer wishes, notes to Leland). Her answers drive code and vendor changes (round 3,
  decision 4); turn them into proposals for Leland, not changes made on your own.
- Read `docs/decisions.md` before proposing anything: a settled decision is not reopened without
  Leland.
- The three facts in CLAUDE.md ("Facts to keep straight") shape every design: Claude writes words
  and a music service makes sound; keys stay on a server; cost is measured, not guessed.
- For any service's API, read its current documentation rather than memory. Prices and model names
  in `docs/music-services.md` are dated; re-check before relying on them.
- Diane is the user and is not technical. Every screen and message is judged by whether she can use
  it on her phone without help.

## 4. Gates before "done"
1. Lint, typecheck and tests clean once code exists; new behaviour ships with a new test, and that
   test is shown to fail once (break the behaviour, see red, restore).
2. **Verify the real artifact, not the green check:**
   - **A song:** the file exists, is an MP3 that opens, has the expected length, and its vocals
     sing the supplied lyrics. Claude cannot hear. Length and format can be measured; how it
     *sounds* can only be judged by Leland or Diane. Say so in the handoff.
   - **A page:** run `scripts/e2e.mjs` against the TEST deployment (phone size, stand-in
     services), then open the screenshots and look. It once passed every step while the page
     printed "null" and "[object HTMLDivElement]"; only the screenshot showed it.
   - **A cost:** read the charge from the service's own usage page or response, not from the price
     list.
   - **The cap:** prove it refuses. Set it low, try to go past it, watch the request be turned down.
   - **Keys:** search the built page and its network traffic for the key and find nothing.
3. Facts quoted to Leland (prices, limits, what a service can do) carry their source and date.

## 5. Questions up front
Numbered, each marked required/optional, each with a recommended answer. Then execute the answered
plan straight through. Facts Claude can look up are looked up, not asked.

## 6. Ship
- Docs: commit and push to `main`.
- Code: PR from the branch, merged once the gates pass (CLAUDE.md's git rule).
- **Hard gates that never auto-pass:**
  - **Building anything before Leland confirms the design is settled.**
  - **Spending money:** signing up for a paid plan, adding a card, raising the monthly cap, or any
    generation run beyond what Leland approved for that unit.
  - **Creating accounts or keys in Leland's name.** He does those; a wizard can walk him through.
  - **Anything Diane sees for the first time** (the test songs, the first live site) goes through
    Leland first.
  - **Making the site or any song public,** or widening who can log in.
  - **Deleting songs** from her library.

## 7. Paper trail before the commit that ships
`docs/decisions.md` when a decision lands or moves; `docs/music-services.md` when a price or
capability is re-checked; CLAUDE.md's Status line when the project's phase changes; the issue
comment with what was built and how it was verified (build phase). Measured per-song costs are
written down with their date.

## 8. Close the loop
Mark the unit done in its tracked home, return to `main`, set the crossfeed resting status, and
**end the reply with a Summary**: what changed, what it means, and what's on Leland *for this
repo*, last. The summary is extra, not a replacement for the explanation. Never list other seats'
pending items.
