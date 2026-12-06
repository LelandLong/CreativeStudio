# CreativeStudio

Diane's song maker. She answers a few questions, Claude writes the lyrics, she changes anything she
likes, and Google Lyria sings it with music. She plays it in the page and downloads it.

- **Site:** https://lelandlong.github.io/CreativeStudio/ (passphrase required)
- **Design and why:** `docs/decisions.md`
- **Status:** first version, built so Diane can shape the rest (issue 1, "First version of
  CreativeStudio").

## How it fits together
- `site/`: the page. Plain HTML/CSS/JS, no build step, published to GitHub Pages by
  `.github/workflows/pages.yml`. It holds no keys, only the server address in `site/config.js`.
- `convex/`: the server, on Convex (team `leland-long`, project `creativestudio`). It checks the
  passphrase, enforces the monthly cap, keeps the songs, and is the only place the service keys live.
  Pure rules are in `convex/lib/` and are tested in `tests/`.

## Setup (once, by Leland)
```bash
scripts/setup-wizard.sh
```
It walks through the Google key, a Google spending alarm, the Anthropic key and Diane's passphrase,
and saves each straight onto the production server. Re-run it to change the passphrase or a key.

## Working on it
```bash
npm install
npm test               # rules: cap, lockout, prompts, choices
npm run typecheck
npx convex dev --once  # push the server to the TEST deployment
npx convex deploy      # push the server to PRODUCTION
```
The test deployment runs with `FAKE_SERVICES=1`: stand-in lyrics and a 3-second tone, nothing
charged. Drive the real page against it at phone size:
```bash
SITE=http://localhost:8090 PASSPHRASE=<test passphrase> OUT=/tmp/shots node scripts/e2e.mjs
```
(serve a copy of `site/` whose `config.js` points at the test deployment).

**Diane's feedback** (feedback cards, singer wishes): `npx convex run --prod feedback:all`.

The monthly cap is `CAP_USD` on the production deployment (default 20). Only Leland changes it.
