// Drive the real page at phone size against a TEST deployment (FAKE_SERVICES=1).
//   SITE=http://localhost:8090 PASSPHRASE=... OUT=/some/dir node scripts/e2e.mjs
// Fails on any page error or a step that doesn't appear. Look at the screenshots: a pass
// here says the flow works, not that it looks right.
import { chromium, devices } from "playwright";
import { mkdirSync } from "node:fs";

const SITE = process.env.SITE;
const PASS = process.env.PASSPHRASE;
const OUT = process.env.OUT || "e2e-shots";
if (!SITE || !PASS) throw new Error("Set SITE and PASSPHRASE");
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({ ...devices["iPhone 13"], acceptDownloads: true });
// Headless Chromium can't share files, so stand in for an iPhone's share menu and record
// what the page hands it. Setting e2e-noshare in localStorage plays a browser that can't share.
await ctx.addInitScript(() => {
  window.__shared = [];
  navigator.canShare = (d) => !localStorage.getItem("e2e-noshare") && !!(d && d.files);
  navigator.share = async (d) => { window.__shared.push(d.files.map((f) => ({ name: f.name, size: f.size, type: f.type }))); };
});
const page = await ctx.newPage();
const errors = [];
const hosts = new Set();
page.on("request", (r) => hosts.add(new URL(r.url()).host));
page.on("pageerror", (e) => errors.push(String(e)));
page.on("dialog", (d) => { errors.push(`browser pop-up appeared: ${d.message()}`); d.dismiss(); });
let n = 0;
const shot = async (name) => page.screenshot({ path: `${OUT}/${String(++n).padStart(2, "0")}-${name}.png`, fullPage: true });
const tap = (text) => page.getByRole("button", { name: text, exact: true }).first().click();

try {
await page.goto(SITE);
await page.getByLabel("Passphrase").fill("definitely wrong");
await tap("Come in");
await page.getByText("That isn't the passphrase").waitFor();
await shot("login-wrong");

await page.getByLabel("Passphrase").fill(PASS);
await tap("Come in");
await page.getByRole("heading", { name: "Welcome, Diane" }).waitFor();
await shot("welcome");

await page.getByRole("link", { name: "Make my first song" }).click();
await page.getByRole("heading", { name: "Who is this song for?" }).waitFor();
await tap("Next");
await page.getByText("Please pick who it's for.").waitFor();
await tap("A friend");
await tap("Birthday");
await shot("step1");
await tap("Next");

await page.getByLabel("Their name").fill("Rosa");
await shot("step2");
await tap("Next");

await page.getByRole("heading", { name: /What makes Rosa so special/ }).waitFor();
await tap("Always shows up");
await page.getByLabel(/A word from the heart/).fill("You never once let me down");
await shot("step3");
await tap("Next");

await page.getByRole("heading", { name: /The sound of Rosa's song/ }).waitFor();
await shot("step4");
await tap("Next");

await page.getByRole("heading", { name: /Here's what we heard about Rosa/ }).waitFor();
await shot("step5");
await tap("Write my lyrics");

await page.getByRole("heading", { name: /A Song for Rosa/ }).waitFor({ timeout: 60000 });
await shot("lyrics");

// Change one line with the writer.
await page.locator(".lyrics .line").first().click();
await tap("Warmer");
await page.getByRole("button", { name: "Use this line" }).waitFor({ timeout: 30000 });
await shot("line-suggestion");
await tap("Use this line");
await page.locator(".lyrics .line", { hasText: "(changed: warmer)" }).first().waitFor();

await tap("Sing it");
await page.locator("audio").first().waitFor({ state: "attached", timeout: 90000 });
await page.getByText(/Length 0:0\d/).first().waitFor({ timeout: 15000 });
await shot("sung");

// Share hands the phone a real copy of the song file, not a link.
await shot("song-with-share");
await tap("Share");
await page.waitForFunction(() => window.__shared.length === 1, null, { timeout: 15000 });
const shared = await page.evaluate(() => window.__shared[0]);
if (shared.length !== 1 || shared[0].size < 1000 || !/\.(mp3|wav)$/.test(shared[0].name))
  throw new Error(`share got the wrong thing: ${JSON.stringify(shared)}`);
console.log("shared:", JSON.stringify(shared));

// Where files can't be shared, the button is gone and Download is still there.
await page.evaluate(() => localStorage.setItem("e2e-noshare", "1"));
await page.reload();
await page.getByRole("button", { name: "Download", exact: true }).first().waitFor();
if (await page.getByRole("button", { name: "Share", exact: true }).count()) throw new Error("Share shown where it can't work");
await page.evaluate(() => localStorage.removeItem("e2e-noshare"));

// Download works.
const [dl] = await Promise.all([page.waitForEvent("download"), tap("Download")]);
const file = await dl.path();
if (!file) throw new Error("download produced no file");

// Feedback card.
await page.getByRole("button", { name: "4 stars" }).click();
await tap("About right");
await page.getByLabel(/What did you like/).fill("Test: the chorus");
await tap("Send my thoughts");
await page.getByText("Thank you. That's exactly what shapes").waitFor();
await shot("feedback-sent");

// Change my answers: her earlier answers come back filled in, new words are written from
// the changed ones, and the version already sung stays on the song.
const songUrl = page.url();
await page.getByRole("link", { name: "Change my answers" }).click();
await page.getByText(/^Change my answers · A Song for Rosa/).waitFor();
await page.getByRole("heading", { name: "Who is this song for?" }).waitFor();
for (const chip of ["A friend", "Birthday"])
  if ((await page.getByRole("button", { name: chip, exact: true }).getAttribute("aria-pressed")) !== "true")
    throw new Error(`step 1 lost her answer: ${chip}`);
await tap("Next");
const nameBox = page.getByLabel("Their name");
if ((await nameBox.inputValue()) !== "Rosa") throw new Error(`name not filled in: ${await nameBox.inputValue()}`);
await shot("change-answers-filled");
await nameBox.fill("Rosie");
await tap("Next");
await page.getByRole("heading", { name: /What makes Rosie so special/ }).waitFor();
if ((await page.getByLabel(/A word from the heart/).inputValue()) !== "You never once let me down")
  throw new Error("step 3 lost her detail");
await tap("Next");
await page.getByRole("heading", { name: /The sound of Rosie's song/ }).waitFor();
await tap("Next");
await page.getByRole("heading", { name: "Check your new answers" }).waitFor();
await tap("Write new words");
// She changed a line earlier, so she is warned before her words are replaced.
await page.getByRole("heading", { name: "Replace the words you changed?" }).waitFor();
await shot("change-answers-warning");
await tap("Yes, write new words");
await page.getByRole("heading", { name: /A Song for Rosie/ }).waitFor({ timeout: 60000 });
if (page.url() !== songUrl) throw new Error(`landed on a different song: ${page.url()}`);
if (await page.locator(".lyrics .line", { hasText: "(changed: warmer)" }).count()) throw new Error("old words still shown");
if ((await page.locator("audio").count()) !== 1 || !(await page.getByRole("heading", { name: "Version 1" }).count()))
  throw new Error("the version sung before is gone");
await shot("new-words-old-take");

// A new take is made from the new words, and the old one is still there.
await tap("Sing it again");
await page.getByRole("heading", { name: "Version 2" }).waitFor({ timeout: 90000 });
await page.locator("audio").nth(1).waitFor({ state: "attached", timeout: 90000 });
if ((await page.locator("audio").count()) !== 2) throw new Error("expected both versions");

// Untouched words: no warning, straight to writing.
await page.getByRole("link", { name: "Change my answers" }).click();
await page.getByRole("heading", { name: "Who is this song for?" }).waitFor();
for (let i = 0; i < 4; i++) await tap("Next");
await page.getByRole("heading", { name: "Check your new answers" }).waitFor();
await tap("Write new words");
await page.getByRole("heading", { name: /A Song for Rosie/ }).waitFor({ timeout: 60000 });
if (await page.getByRole("heading", { name: "Replace the words you changed?" }).count()) throw new Error("warned with no hand edits");
await shot("changed-answers-done");

// Choosing the singer.
await page.goto(`${SITE}/#singers`);
await page.getByRole("heading", { name: "Choosing the singer" }).waitFor();
await shot("singers");

// Library.
await page.goto(`${SITE}/#songs`);
await page.getByRole("heading", { name: "My songs" }).waitFor();
await shot("library");

} catch (e) {
  await shot("FAILED");
  console.error("FAILED at:", e.message.split("\n")[0], "| page errors:", errors);
  await browser.close();
  process.exit(1);
}
await browser.close();
if (errors.length) {
  console.error("PAGE ERRORS:\n" + errors.join("\n"));
  process.exit(1);
}
console.log(`PASS: ${n} screenshots in ${OUT}`);
console.log("The page talked only to:", [...hosts].join(", "));
