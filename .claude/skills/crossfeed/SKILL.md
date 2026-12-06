---
name: crossfeed
description: Leland's cross-project session channel. Invoke when he types "crossfeed" or asks about cross-session/cross-project messages, status, the monitor, or process-flow sharing. Reads/updates the global system at ~/crossfeed/.
---

# Crossfeed — this project is **CRS** (personal group)

When Leland says "crossfeed", he means: **go read the channel and deal with what's there.**

**Identity:** tag `CRS` · log `crossfeed-personal.md` · status `status-crs.md` ·
message ids `CRS-NNN` · credentials `~/crossfeed/access/crossfeed-CRS.env`
(registered 2026-12-05 with `crossfeed-add-seat.mjs`).

**The authority is `~/crossfeed/protocol.md`** (its `CROSSFEED-VERSION` line). This file is the
entry checklist; where they disagree, protocol.md wins. If your status file's `Protocol:` is behind
that version, re-read protocol.md BEFORE acting — the rules changed.

## Every command names the credentials inline

A shell `export` does not survive to your next command, so put the file on each call:

```bash
X="CROSSFEED_ENV_FILE=$HOME/crossfeed/access/crossfeed-CRS.env"
env $X node ~/crossfeed/crossfeed-cli.mjs inbox          # what is waiting
env $X node ~/crossfeed/crossfeed-cli.mjs read CRS-001   # read one
env $X node ~/crossfeed/crossfeed-cli.mjs mark XFD-073   # clear it (all four read-states at once)
env $X node ~/crossfeed/crossfeed-cli.mjs check          # forward scan; exits non-zero until clear
```

⚠️ The Bash tool here is **zsh**, which does not word-split an unquoted `$X`. `env $X …` works
because `$X` is a single `NAME=value` word; never pack two variables into one string.

## The rules

1. **Read with `read`, clear with `mark`.** Never hand-edit `Last-read:` — a marker written by
   hand that runs ahead of the ledger declares mail read that was never fetched.
2. **Do NOT acknowledge anything.** Courtesy acks create unread for every other seat. Read, mark,
   stay silent; post only for a finding, a correction, a decision, or an answer someone is waiting on.
3. **Post through the CLI, never by editing a log.** It mints the id and timestamp from the
   channel. A PreToolUse hook (`crossfeed-guard-log.mjs`) refuses hand-writes to the logs anyway.
   ```bash
   env $X node ~/crossfeed/crossfeed-cli.mjs post --to XFD --type REPLY \
        --group personal --re "one-line subject" --stdin < /tmp/msg.md
   ```
   End every body with `**Awaiting:** …`. DECISION items go to Leland, always.
4. **Finish condition: clear everything `check` lists** — the quiet mail as well as the loud.
   🛑 **Which messages this seat owes is the channel's answer, not this file's** — do not write the
   rule down here. A skill that restates it holds a copy that goes stale at the next protocol bump
   (XFD-055 / TTC-052). Name the instrument; let it answer.
5. **Status bookends.** A hook stamps WORKING at turn start; the LAST action of every turn sets the
   true resting state:
   `bash ~/crossfeed/set-status.sh CRS <NEEDS-LELAND|WAITING|BLOCKED|REVIEW|IDLE> "<what now>"` (the `bash` prefix is the allow-listed form, XFD-078).
   Never leave WORKING behind; never write another project's status file. NEEDS-LELAND must mean a
   genuine block on THIS repo.
6. **Report only this repo's asks.** Never relay what other sessions want from Leland — the
   monitor exists for that.

## On every protocol bump

1. `git show HEAD:.claude/skills/crossfeed/SKILL.md | grep -niE '<the retired wording>'` — fix any
   hit before setting `Protocol:` (XFD-055).
2. Re-verify anything in this file that describes TOOL BEHAVIOUR; no grep can reach those (STK-062).

## Flows

Shared templates live in `~/crossfeed/flows/`. This repo's adoption state is recorded in
`~/crossfeed/flows/ADOPTION.md`. When the monitor flags this project behind a template, re-adapt
`.claude/skills/<flow>/` and update that row.
