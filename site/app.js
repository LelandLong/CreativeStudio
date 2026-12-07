// CreativeStudio: the page Diane uses. Plain JavaScript, no build step.
// All rules (cap, questions, choices) live on the server; this file only shows them.
// The server address is in config.js. No service key is ever in this page.

const SERVER = window.CREATIVESTUDIO_SERVER;
const app = document.getElementById("app");
const modal = document.getElementById("modal");
const TOKEN_KEY = "cs_token";
const DRAFT_KEY = "cs_draft";
const WELCOMED_KEY = "cs_welcomed";

let token = localStorage.getItem(TOKEN_KEY) || "";
let choices = null;
let pollTimer = null;

// ---------- talking to the server ----------

async function call(kind, path, args = {}) {
  let res;
  try {
    res = await fetch(`${SERVER}/api/${kind}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path, args, format: "json" }),
    });
  } catch {
    throw new Error("Can't reach CreativeStudio. Check the phone's internet and try again.");
  }
  const data = await res.json().catch(() => ({}));
  if (data.status === "success") return data.value;
  const info = data.errorData || {};
  if (info.code === "signed_out") {
    signOut();
    throw new Error(info.message);
  }
  throw new Error(info.message || "Something went wrong. Please try again.");
}
const q = (path, args) => call("query", path, { token, ...args });
const m = (path, args) => call("mutation", path, { token, ...args });
const a = (path, args) => call("action", path, { token, ...args });

function signOut() {
  token = "";
  localStorage.removeItem(TOKEN_KEY);
  location.hash = "#login";
}

// ---------- tiny page-building helpers (text is always set as text, never as HTML) ----------

function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "text") el.textContent = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat()) {
    if (kid === null || kid === undefined || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
}
const p = (text, cls) => h("p", { class: cls }, text);
function show(...els) {
  app.replaceChildren(...els.flat(Infinity).filter((x) => x !== null && x !== undefined && x !== false));
  window.scrollTo(0, 0);
}
function errorBox(msg) { return h("div", { class: "error", role: "alert" }, msg); }
function busy(btn, label) {
  btn.disabled = true;
  btn.dataset.label = btn.textContent;
  btn.textContent = label;
}
function unbusy(btn) {
  btn.disabled = false;
  if (btn.dataset.label) btn.textContent = btn.dataset.label;
}
function money(n) { return n < 1 ? `${Math.round(n * 100)}¢` : `$${n.toFixed(2)}`; }
function mins(sec) {
  if (!sec) return "";
  return `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, "0")}`;
}

function openSheet(...kids) {
  modal.replaceChildren(h("div", { class: "sheet", role: "dialog", "aria-modal": "true" }, ...kids));
  modal.hidden = false;
}
function closeSheet() { modal.hidden = true; modal.replaceChildren(); }
modal.addEventListener("click", (e) => { if (e.target === modal) closeSheet(); });

/** An in-page "are you sure" (never the browser's own pop-up). */
function confirmSheet(title, body, yesLabel, onYes, danger = false) {
  const yes = h("button", { class: danger ? "block danger" : "block primary", onclick: async () => {
    busy(yes, "One moment…");
    try { await onYes(); closeSheet(); } catch (e) { unbusy(yes); sheetErr.replaceChildren(errorBox(e.message)); }
  } }, yesLabel);
  const sheetErr = h("div");
  openSheet(h("h2", {}, title), p(body), sheetErr, yes, h("button", { class: "block", onclick: closeSheet }, "No, go back"));
}

// ---------- the header: this month's running total ----------

async function refreshBudget() {
  const el = document.getElementById("budget");
  try {
    const s = await q("spend:summary");
    document.getElementById("testbanner").hidden = !s.test;
    el.className = `budget-${s.state}`;
    const pct = Math.min(100, Math.round((s.used / s.cap) * 100));
    el.replaceChildren(
      h("div", {}, `This month: ${money(s.used)} of $${s.cap}`),
      h("div", { class: "bar", "aria-hidden": "true" }, h("span", { style: `width:${pct}%` })),
    );
    return s;
  } catch {
    el.replaceChildren();
    return null;
  }
}
function budgetNote(s) {
  if (!s) return null;
  if (s.state === "stopped")
    return h("div", { class: "note" }, "This month's song budget is used up, so new songs are paused until the 1st. Your songs are all still here. If you'd like more this month, ask Leland.");
  if (s.state === "amber")
    return h("div", { class: "note" }, `Heads up: ${money(s.used)} of this month's $${s.cap} is used. Songs are about 8¢ each, so there's still room, but you're getting close.`);
  return null;
}

// ---------- screens ----------

function screenLogin() {
  document.getElementById("top").hidden = true;
  const input = h("input", { type: "password", id: "pass", autocomplete: "current-password", autocapitalize: "none" });
  const err = h("div");
  const go = h("button", { class: "block primary", type: "submit" }, "Come in");
  const form = h("form", { onsubmit: async (e) => {
    e.preventDefault();
    err.replaceChildren();
    busy(go, "Checking…");
    try {
      const r = await call("action", "auth:login", { passphrase: input.value });
      token = r.token;
      localStorage.setItem(TOKEN_KEY, token);
      location.hash = localStorage.getItem(WELCOMED_KEY) ? "#home" : "#welcome";
    } catch (ex) {
      unbusy(go);
      err.replaceChildren(errorBox(ex.message));
    }
  } },
    h("label", { for: "pass" }, "Passphrase"),
    input, err, go,
  );
  show(
    h("h1", { class: "center" }, "CreativeStudio"),
    p("Songs written for the people you love.", "center muted"),
    h("div", { class: "card" }, form,
      p("Leland gave you the passphrase. You only need to type it once on this phone.", "small muted")),
  );
  input.focus();
}

function screenWelcome() {
  localStorage.setItem(WELCOMED_KEY, "1");
  show(
    h("h1", {}, "Welcome, Diane"),
    p("CreativeStudio is your own song maker. You tell it about someone you love, it writes the words, you change anything you like, and then a computer voice sings it with music. You can play it here and download it."),
    h("div", { class: "card" },
      h("h2", {}, "It's just beginning, and you're in charge"),
      p("This isn't finished. Leland built the first version so that you can shape the rest."),
      p("Every time you make a song, a short card asks what you thought: how it sounded, whether it was too short, what you'd change. Those answers are what we use to decide what to fix, what to add, and which singer to use. You're not testing our idea. You're deciding how it turns out."),
    ),
    h("div", { class: "card" },
      h("h2", {}, "What we'd love you to try first"),
      p("Make three or four songs for real people you'd actually write for. A birthday, a thank-you, an anniversary: whatever comes to mind."),
      p("Listen to each one and fill in its card. Be honest: \"too short\" or \"the voice is wrong\" is exactly what we need to hear."),
    ),
    h("div", { class: "card" },
      h("h2", {}, "About the cost"),
      p("Each song costs Leland about 8¢, and the words cost a penny or two. There's a $20 limit each month, which is room for well over a hundred songs. The bar at the top shows how much is used. You can't go over it by accident."),
    ),
    h("a", { class: "btn primary block", href: "#new" }, "Make my first song"),
    h("a", { class: "btn block", href: "#home" }, "Look around first"),
  );
}

async function screenHome() {
  const s = await refreshBudget();
  const songs = await q("songs:list").catch(() => []);
  show(
    h("h1", {}, "Hello, Diane"),
    budgetNote(s),
    h("a", { class: "btn primary block", href: "#new" }, "Make a new song"),
    h("a", { class: "btn block", href: "#songs" }, songs.length ? `My songs (${songs.length})` : "My songs"),
    h("a", { class: "btn block", href: "#singers" }, "Choosing the singer"),
    h("a", { class: "btn block", href: "#welcome" }, "What this is, and your part in it"),
    h("button", { class: "block", onclick: () => {
      openSheet(h("h2", {}, "Send Leland a note"),
        p("Anything at all: something that went wrong, an idea, a question.", "muted"),
        noteBox("Your note", ""), h("button", { class: "block", onclick: closeSheet }, "Close"));
    } }, "Send Leland a note"),
    songs.length ? h("h2", {}, "Latest") : null,
    songs.slice(0, 3).map(songRow),
    h("p", { class: "center" }, h("button", { class: "link small", onclick: () => confirmSheet(
      "Sign out?", "You'll need the passphrase to come back in on this phone.", "Sign out",
      async () => { await m("auth:logout").catch(() => {}); signOut(); }) }, "Sign out")),
  );
}

function songRow(s) {
  const status = s.status === "writing" ? "Writing the words…" : s.takes ? `${s.takes} sung version${s.takes > 1 ? "s" : ""}` : "Words ready, not sung yet";
  return h("a", { class: "card list", href: `#song/${s._id}` },
    h("strong", {}, s.title),
    h("div", { class: "small muted" }, `For ${s.name} · ${s.occasion} · ${s.genre}`),
    h("div", { class: "small" }, status),
  );
}

async function screenSongs() {
  await refreshBudget();
  const songs = await q("songs:list");
  show(
    h("h1", {}, "My songs"),
    songs.length ? songs.map(songRow) : p("No songs yet. Your songs will be kept here.", "muted"),
    h("a", { class: "btn primary block", href: "#new" }, "Make a new song"),
  );
}

// ----- the five question steps -----

function blankAnswers() {
  return {
    recipient: "", occasion: "", name: "", sayItLike: "", pronouns: "she", nicknames: ["", "", ""],
    age: "", years: "", traits: [], details: {}, leaveOut: "", signOff: "",
    feel: "", genre: "", voice: "", step: 1, soundFor: "",
  };
}
// A new song keeps its half-done answers under DRAFT_KEY. Changing a song's answers keeps
// them under that song's own key, starting from what she answered before.
const editKey = (songId) => `cs_edit_${songId}`;
function fromSaved(a) {
  const nicks = [...(a.nicknames || []), "", "", ""].slice(0, 3);
  return {
    ...blankAnswers(), ...a, sayItLike: a.sayItLike || "", nicknames: nicks, age: a.age || "", years: a.years || "",
    details: { ...a.details }, leaveOut: a.leaveOut || "", signOff: a.signOff || "", traits: [...a.traits],
    soundFor: `${a.recipient}|${a.occasion}`, step: 1,
    showAllOccasions: !(choices.firstOccasions[a.recipient] || []).includes(a.occasion),
  };
}
function loadDraft(key = DRAFT_KEY, seed = blankAnswers) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? { ...blankAnswers(), ...JSON.parse(saved) } : seed();
  } catch { return seed(); }
}
function toAnswers(d) {
  return {
    recipient: d.recipient, occasion: d.occasion, name: d.name, sayItLike: d.sayItLike || undefined,
    pronouns: d.pronouns, nicknames: d.nicknames.filter((n) => n.trim()), age: d.age || undefined,
    years: d.years || undefined, traits: d.traits, details: Object.fromEntries(Object.entries(d.details).filter(([, v]) => v && v.trim())),
    leaveOut: d.leaveOut || undefined, signOff: d.signOff || undefined, feel: d.feel, genre: d.genre, voice: d.voice,
  };
}

function chipGroup(options, isOn, onTap, labelOf = (o) => o) {
  return h("div", { class: "chips" }, options.map((o) => h("button", {
    class: "chip", type: "button", "aria-pressed": String(isOn(o)), onclick: () => onTap(o),
  }, labelOf(o))));
}

// edit = { songId, song } when she is changing the answers of a song she already has.
async function screenNew(edit) {
  await refreshBudget();
  if (!choices) choices = await call("query", "songs:choices", {});
  const key = edit ? editKey(edit.songId) : DRAFT_KEY;
  const d = loadDraft(key, edit ? () => fromSaved(edit.song.answers) : blankAnswers);
  const saveDraft = (x) => { try { localStorage.setItem(key, JSON.stringify(x)); } catch {} };
  const STEPS = 5;
  const rerender = () => { saveDraft(d); screenNew(edit); };
  const header = (title) => [
    edit ? h("div", { class: "eyebrow" }, `Change my answers · ${edit.song.title || "Your song"}`) : null,
    h("h1", {}, title), h("div", { class: "steps" }, `Step ${d.step} of ${STEPS}`)];
  const err = h("div");
  const nav = (canGo, nextLabel = "Next") => h("div", { class: "navrow" },
    d.step > 1 ? h("button", { onclick: () => { d.step--; rerender(); } }, "Back") : h("a", { class: "btn", href: edit ? `#song/${edit.songId}` : "#home" }, "Cancel"),
    h("button", { class: "primary", onclick: () => {
      const problem = canGo();
      if (problem) { err.replaceChildren(errorBox(problem)); return; }
      d.step++; rerender();
    } }, nextLabel),
  );
  const nameOr = () => d.name.trim() || "them";

  if (d.step === 1) {
    const recips = choices.recipients;
    const first = d.recipient ? choices.firstOccasions[d.recipient] : [];
    const showAll = d.showAllOccasions;
    const occs = showAll ? choices.occasions : first;
    return show(...header("Who is this song for?"),
      chipGroup(recips, (r) => d.recipient === r.id, (r) => { d.recipient = r.id; d.occasion = ""; d.traits = []; rerender(); }, (r) => r.label),
      d.recipient ? h("h2", {}, "What's the occasion?") : null,
      d.recipient ? chipGroup(occs, (o) => d.occasion === o, (o) => { d.occasion = o; rerender(); }) : null,
      d.recipient && !showAll ? h("button", { class: "link", onclick: () => { d.showAllOccasions = true; rerender(); } }, "More occasions") : null,
      err,
      nav(() => (!d.recipient ? "Please pick who it's for." : !d.occasion ? "Please pick the occasion." : "")),
    );
  }

  if (d.step === 2) {
    const name = h("input", { type: "text", id: "name", maxlength: "40", value: d.name, placeholder: "e.g. Rosa", oninput: (e) => { d.name = e.target.value; saveDraft(d); } });
    const say = h("input", { type: "text", id: "say", maxlength: "60", value: d.sayItLike, placeholder: "e.g. ROH-zuh", oninput: (e) => { d.sayItLike = e.target.value; saveDraft(d); } });
    const nicks = d.nicknames.map((n, i) => h("input", { type: "text", maxlength: "40", value: n, placeholder: `Nickname ${i + 1}`, id: `nick${i}`, "aria-label": `Nickname ${i + 1}`, style: "margin-bottom:8px", oninput: (e) => { d.nicknames[i] = e.target.value; saveDraft(d); } }));
    const age = d.occasion === "Birthday" ? [h("label", { for: "age" }, "Turning how old? ", h("span", { class: "muted" }, "(optional)")),
      h("input", { type: "text", id: "age", inputmode: "numeric", maxlength: "10", value: d.age, oninput: (e) => { d.age = e.target.value; saveDraft(d); } })] : [];
    const years = d.occasion === "Anniversary" ? [h("label", { for: "years" }, "How many years together? ", h("span", { class: "muted" }, "(optional)")),
      h("input", { type: "text", id: "years", inputmode: "numeric", maxlength: "10", value: d.years, oninput: (e) => { d.years = e.target.value; saveDraft(d); } })] : [];
    return show(...header("What's their name?"),
      p("We'll sing it in the song.", "muted"),
      h("label", { for: "name" }, "Their name"), name,
      h("label", { for: "say" }, "Tricky to say? Spell it how it sounds ", h("span", { class: "muted" }, "(optional)")), say,
      h("h2", {}, "Which pronouns should the song use?"),
      chipGroup(["she", "he", "they"], (x) => d.pronouns === x, (x) => { d.pronouns = x; rerender(); },
        (x) => ({ she: "She / her", he: "He / him", they: "They / them" })[x]),
      h("label", { for: "nick0" }, "Any nicknames? ", h("span", { class: "muted" }, "(optional)")), nicks,
      ...age, ...years,
      err,
      nav(() => (d.name.trim() ? "" : "Please tell us their name.")),
    );
  }

  if (d.step === 3) {
    const chips = d.occasion === "In loving memory" ? choices.memoryTraits : choices.traits[d.recipient] || [];
    const custom = d.traits.filter((t) => !chips.includes(t));
    const own = h("input", { type: "text", maxlength: "80", placeholder: "Something only they do" });
    const addOwn = () => {
      const v = own.value.trim();
      if (!v || d.traits.length >= 5) return;
      d.traits.push(v); rerender();
    };
    const details = choices.details.map((x) => [
      h("label", { for: `d_${x.id}` }, x.label, " ", h("span", { class: "muted" }, "(optional)")),
      x.hint ? p(x.hint, "small muted") : null,
      h("textarea", { id: `d_${x.id}`, maxlength: String(x.max), oninput: (e) => { d.details[x.id] = e.target.value; saveDraft(d); } }, d.details[x.id] || ""),
    ]);
    return show(...header(`What makes ${nameOr()} so special`),
      p("Pick up to 5 that are true. Things they do beat words like \"sweet\" or \"funny\".", "muted"),
      chipGroup([...chips, ...custom], (t) => d.traits.includes(t), (t) => {
        if (d.traits.includes(t)) d.traits = d.traits.filter((x) => x !== t);
        else if (d.traits.length < 5) d.traits.push(t);
        rerender();
      }),
      h("div", { class: "row" }, own, h("button", { type: "button", onclick: addOwn, style: "flex:0 0 auto" }, "Add")),
      h("h2", {}, "Now one real detail"),
      p("Pick whichever comes to mind first. One is enough. Ten words is plenty.", "muted"),
      ...details.flat(),
      h("h2", {}, "A few more touches"),
      h("label", { for: "leave" }, "Anything we should leave out? ", h("span", { class: "muted" }, "(optional)")),
      h("input", { type: "text", id: "leave", maxlength: "300", value: d.leaveOut, placeholder: "e.g. a sad chapter, an ex's name", oninput: (e) => { d.leaveOut = e.target.value; saveDraft(d); } }),
      h("label", { for: "sign" }, "Sign it from… ", h("span", { class: "muted" }, "(optional)")),
      h("input", { type: "text", id: "sign", maxlength: "80", value: d.signOff, placeholder: "e.g. Love, Grandma", oninput: (e) => { d.signOff = e.target.value; saveDraft(d); } }),
      err,
      nav(() => {
        const anyDetail = Object.values(d.details).some((v) => v && v.trim());
        return d.traits.length || anyDetail ? "" : "Please pick at least one thing that's true about them, or write one detail.";
      }),
    );
  }

  if (d.step === 4) {
    const key = `${d.recipient}|${d.occasion}`;
    const opts = await call("query", "songs:soundOptions", { recipient: d.recipient, occasion: d.occasion });
    if (d.soundFor !== key || !opts.feels.includes(d.feel) || !opts.genres.includes(d.genre)) {
      d.feel = opts.defaults.feel; d.genre = opts.defaults.genre; d.voice = d.voice || opts.defaults.voice; d.soundFor = key;
      saveDraft(d);
    }
    return show(...header(`The sound of ${nameOr()}'s song`),
      p("Not sure? Keep the ones we picked. They fit.", "muted"),
      h("h2", {}, "How should it feel?"),
      chipGroup(opts.feels, (f) => d.feel === f, (f) => { d.feel = f; rerender(); }),
      h("h2", {}, "Pick the sound"),
      chipGroup(opts.genres, (g) => d.genre === g, (g) => { d.genre = g; rerender(); }),
      h("h2", {}, "Who sings it?"),
      chipGroup(choices.voices, (v) => d.voice === v, (v) => { d.voice = v; rerender(); }),
      err,
      nav(() => ""),
    );
  }

  // Step 5: review
  const label = choices.recipients.find((r) => r.id === d.recipient)?.label || "";
  const filled = choices.details.filter((x) => d.details[x.id]?.trim());
  const rowEdit = (title, value, step) => h("div", { class: "card" },
    h("div", { class: "small muted" }, title), h("div", {}, value || "—"),
    h("button", { class: "link small", onclick: () => { d.step = step; rerender(); } }, "Change"));
  const write = h("button", { class: "block primary" }, edit ? "Write new words" : "Write my lyrics");
  const start = async () => {
    if (edit) await m("songs:changeAnswers", { songId: edit.songId, answers: toAnswers(d) });
    const songId = edit ? edit.songId : await m("songs:create", { answers: toAnswers(d) });
    localStorage.removeItem(key);
    location.hash = `#song/${songId}`;
  };
  write.addEventListener("click", async () => {
    err.replaceChildren();
    // Words she changed herself would be lost, so say so first. Songs from before the
    // marker existed (editedByHand missing) get the warning too, to be safe.
    if (edit && edit.song.editedByHand !== false) {
      return confirmSheet("Replace the words you changed?",
        "You've changed some of the words yourself. Writing new words from these answers will replace them, and your changes will be lost. The versions already sung are kept.",
        "Yes, write new words", start);
    }
    busy(write, "Starting…");
    try { await start(); } catch (e) { unbusy(write); err.replaceChildren(errorBox(e.message)); }
  });
  return show(...header(edit ? "Check your new answers" : `Here's what we heard about ${nameOr()}`),
    p(edit ? "The writer will write new words from these answers. Every version already sung stays on the song."
      : "Nothing is sung yet. You'll read all the words first and can change anything.", "muted"),
    rowEdit("For", `${label} · ${d.occasion}`, 1),
    rowEdit("Name", [d.name, d.nicknames.filter((n) => n.trim()).join(", ")].filter(Boolean).join(" · "), 2),
    rowEdit("What makes them them", [...d.traits, ...filled.map((x) => `${x.label}: ${d.details[x.id].trim()}`)].join(" · "), 3),
    rowEdit("Sound", `${d.feel} · ${d.genre} · ${d.voice}`, 4),
    err, write,
    h("button", { class: "block", onclick: () => { d.step = 4; rerender(); } }, "Back"),
  );
}

// ----- one song: lyrics, singing, versions, feedback -----

async function screenChangeAnswers(id) {
  let song;
  try { song = await q("songs:get", { songId: id }); }
  catch (e) { return show(errorBox(e.message), h("a", { class: "btn block", href: "#songs" }, "My songs")); }
  if (song.status === "writing")
    return show(h("h1", {}, "The writer is busy"), p("New words for this song are being written right now. Give it a minute, then try again."),
      h("a", { class: "btn block", href: `#song/${id}` }, "Back to the song"));
  return screenNew({ songId: id, song });
}

async function screenSong(id) {
  const s = await refreshBudget();
  let song;
  try { song = await q("songs:get", { songId: id }); }
  catch (e) { return show(errorBox(e.message), h("a", { class: "btn block", href: "#songs" }, "My songs")); }

  const singing = song.takes.some((t) => t.status === "singing");
  if (song.status === "writing" || singing) startPolling(() => screenSong(id));

  if (song.status === "writing") {
    return show(h("h1", {}, song.lyrics ? "Writing a new draft…" : "Writing your lyrics…"),
      h("div", { class: "spinner", role: "status", "aria-label": "Working" }),
      p("This usually takes under a minute. You can leave this page; the song will be waiting in My songs.", "center muted"));
  }
  if (song.status === "failed") {
    const again = h("button", { class: "block primary", onclick: async () => {
      busy(again, "Starting…");
      try { await m("songs:redraft", { songId: id }); screenSong(id); } catch (e) { unbusy(again); app.prepend(errorBox(e.message)); }
    } }, "Try again");
    return show(h("h1", {}, "The words didn't come out"), errorBox(song.error || "Something went wrong."), again,
      h("a", { class: "btn block", href: "#songs" }, "My songs"));
  }

  const lines = song.lyrics.split("\n");
  const isTag = (l) => /^\s*\[[^\]]+\]\s*$/.test(l);
  const err = h("div");
  if (song.error) err.append(h("div", { class: "note" }, song.error));

  const saveLines = async (newLines) => {
    await m("songs:saveLyrics", { songId: id, title: song.title, lyrics: newLines.join("\n") });
    closeSheet();
    screenSong(id);
  };

  const lineSheet = (i) => {
    const out = h("div");
    const opts = { smoother: "Smoother", rhyme: "Better rhyme", shorter: "Shorter", warmer: "Warmer" };
    const own = h("input", { type: "text", id: "own_line", value: lines[i] });
    openSheet(
      h("h2", {}, "Change this line"),
      h("p", { class: "card" }, lines[i]),
      p("Ask the writer to try:", "muted"),
      h("div", { class: "chips" }, Object.entries(opts).map(([k, label]) => {
        const b = h("button", { class: "chip", onclick: async () => {
          out.replaceChildren(h("div", { class: "spinner" }));
          try {
            const line = await a("songs:changeLine", { songId: id, lineIndex: i, change: k });
            out.replaceChildren(h("div", { class: "card" }, h("div", { class: "small muted" }, "Suggestion"), h("div", {}, line)),
              h("button", { class: "block primary", onclick: () => { const nl = [...lines]; nl[i] = line; saveLines(nl); } }, "Use this line"),
              h("button", { class: "block", onclick: closeSheet }, "Keep mine"));
            refreshBudget();
          } catch (e) { out.replaceChildren(errorBox(e.message)); }
        } }, label);
        return b;
      })),
      out,
      h("label", { for: "own_line" }, "Or change it yourself"), own,
      h("button", { class: "block primary", onclick: () => { const nl = [...lines]; nl[i] = own.value; saveLines(nl); } }, "Save my change"),
      h("button", { class: "block", onclick: closeSheet }, "Cancel"),
    );
  };

  const editAll = () => {
    const title = h("input", { type: "text", value: song.title, maxlength: "80" });
    const box = h("textarea", { style: "min-height:50vh" }, song.lyrics);
    const save = h("button", { class: "block primary", onclick: async () => {
      busy(save, "Saving…");
      await m("songs:saveLyrics", { songId: id, title: title.value, lyrics: box.value }).catch((e) => app.prepend(errorBox(e.message)));
      screenSong(id);
    } }, "Save");
    show(h("h1", {}, "Edit the words"), p("Keep the [Verse] and [Chorus] labels on their own lines; the singer uses them.", "small muted"),
      h("label", {}, "Title"), title, h("label", {}, "Words"), box, save,
      h("button", { class: "block", onclick: () => screenSong(id) }, "Cancel"));
  };

  const lyricsView = h("div", { class: "lyrics card" }, lines.map((l, i) => {
    if (!l.trim()) return h("div", { class: "gap" });
    if (isTag(l)) return h("div", { class: "tag" }, l.replace(/[\[\]]/g, ""));
    return h("button", { class: "line", onclick: () => lineSheet(i) }, l);
  }));

  const sing = h("button", { class: "block primary", disabled: singing || (s && s.state === "stopped") }, singing ? "Singing…" : song.takes.length ? "Sing it again" : "Sing it");
  sing.addEventListener("click", async () => {
    busy(sing, "Starting…");
    try { await m("takes:sing", { songId: id }); screenSong(id); }
    catch (e) { unbusy(sing); err.replaceChildren(errorBox(e.message)); }
  });

  const changeAnswers = h("a", { class: "btn block", href: `#song/${id}/answers`,
    onclick: () => { try { localStorage.removeItem(editKey(id)); } catch {} } }, "Change my answers");

  const redraft = h("button", { class: "block" }, "Write a whole new draft");
  redraft.addEventListener("click", () => confirmSheet("Write a new draft?",
    "The writer will start again from your answers. These words will be replaced (any versions already sung are kept).",
    "Yes, write a new draft", async () => { await m("songs:redraft", { songId: id }); screenSong(id); }));

  const del = h("button", { class: "link small", style: "color:var(--red)", onclick: () => confirmSheet(
    "Delete this song?", "The words and every sung version will be gone for good. This can't be undone.",
    "Yes, delete it", async () => { await m("songs:remove", { songId: id }); location.hash = "#songs"; }, true) }, "Delete this song");

  show(
    h("h1", {}, song.title || "Your song"),
    p(`For ${song.answers.name} · ${song.answers.occasion} · ${song.answers.genre} · ${song.answers.voice}`, "small muted"),
    budgetNote(s),
    song.takes.length ? null : h("div", { class: "note" }, "Read the words below. Tap any line to change it. When you're happy, tap \"Sing it\"."),
    err,
    sing,
    singing ? p("The singer is working. It usually takes a minute or two. You can leave this page.", "center muted small") : null,
    song.takes.length ? h("h2", {}, "Sung versions") : null,
    song.takes.map((t, i) => takeView(t, song.takes.length - i, id, song.title)),
    h("h2", {}, "The words"),
    lyricsView,
    changeAnswers,
    h("button", { class: "block", onclick: editAll }, "Edit all the words myself"),
    redraft,
    h("p", { class: "center" }, del),
  );
}

function takeView(t, n, songId, title) {
  const box = h("div", { class: "take" }, h("h3", {}, `Version ${n}`));
  if (t.status === "singing") {
    box.append(h("div", { class: "spinner" }), p("Being sung now…", "center muted"));
    return box;
  }
  if (t.status === "failed") {
    box.append(errorBox(t.error || "This one didn't work."),
      noteBox("Tell Leland what happened (optional)", "e.g. I tried three times and it kept failing", { songId, takeId: t._id }));
    return box;
  }
  const audio = h("audio", { controls: true, preload: "metadata", src: t.url });
  const length = h("div", { class: "small muted" }, t.durationSec ? `Length ${mins(t.durationSec)}` : "");
  audio.addEventListener("loadedmetadata", () => {
    if (isFinite(audio.duration) && audio.duration > 0) {
      length.textContent = `Length ${mins(audio.duration)}`;
      if (!t.durationSec) m("takes:setDuration", { takeId: t._id, seconds: audio.duration }).catch(() => {});
    }
  });
  const ext = (t.mime || "").includes("wav") ? "wav" : "mp3";
  const dl = h("button", { class: "block" }, "Download");
  dl.addEventListener("click", async () => {
    busy(dl, "Getting it ready…");
    try {
      const blob = await (await fetch(t.url)).blob();
      const url = URL.createObjectURL(blob);
      const link = h("a", { href: url, download: `CreativeStudio song ${n}.${ext}` });
      document.body.append(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch { window.open(t.url, "_blank"); }
    unbusy(dl);
  });
  const share = shareButton(t, n, ext, title);
  box.append(audio, length, ...(share ? [share] : []), dl, feedbackCard(t, songId));
  return box;
}

// Share sends a copy of the song file through the phone's own share menu. Never a link.
// Shown only where the browser can share files; elsewhere Download is the way.
function canShareFiles() {
  try {
    return !!(navigator.share && navigator.canShare &&
      navigator.canShare({ files: [new File([""], "test.mp3", { type: "audio/mpeg" })] }));
  } catch { return false; }
}
function shareButton(t, n, ext, title) {
  if (!canShareFiles()) return null;
  const btn = h("button", { class: "block primary" }, "Share");
  const name = `${(title || `CreativeStudio song ${n}`).replace(/[\\/:*?"<>|]/g, "")}.${ext}`;
  let file = null;
  btn.addEventListener("click", async () => {
    try {
      if (!file) {
        // iPhones only open the share menu right after a tap, and fetching the song can take
        // longer than that. If it does, the file is kept and one more tap shares it.
        busy(btn, "Getting it ready…");
        const blob = await (await fetch(t.url)).blob();
        file = new File([blob], name, { type: blob.type || (ext === "wav" ? "audio/wav" : "audio/mpeg") });
        unbusy(btn);
      }
      await navigator.share({ files: [file], title: title || "A song for you" });
    } catch (e) {
      unbusy(btn);
      if (e && e.name === "AbortError") return; // she closed the menu
      if (e && e.name === "NotAllowedError" && file) { btn.textContent = "Tap again to share"; return; }
      btn.textContent = "Couldn't share. Try Download below";
    }
  });
  return btn;
}

function feedbackCard(t, songId) {
  const card = h("div", { class: "card" });
  const state = { stars: 0, length: "", liked: "", change: "", note: "" };
  const draw = () => {
    const starRow = h("div", { class: "stars", role: "group", "aria-label": "How much do you like it?" },
      [1, 2, 3, 4, 5].map((n) => h("button", { "aria-pressed": String(state.stars >= n), "aria-label": `${n} star${n > 1 ? "s" : ""}`,
        onclick: () => { state.stars = n; draw(); } }, "★")));
    const lengthRow = chipGroup(["short", "right", "long"], (x) => state.length === x, (x) => { state.length = x; draw(); },
      (x) => ({ short: "Too short", right: "About right", long: "Too long" })[x]);
    const field = (key, label) => [h("label", { for: `fb_${key}_${t._id}` }, label, " ", h("span", { class: "muted" }, "(optional)")),
      h("textarea", { id: `fb_${key}_${t._id}`, oninput: (e) => { state[key] = e.target.value; } }, state[key])];
    const msg = h("div");
    const send = h("button", { class: "block primary", onclick: async () => {
      busy(send, "Sending…");
      try {
        await m("feedback:submit", { takeId: t._id, stars: state.stars || undefined, length: state.length || undefined,
          liked: state.liked, change: state.change, note: state.note });
        t.hasFeedback = true;
        card.replaceChildren(p("Thank you. That's exactly what shapes what we do next.", "ok"),
          h("button", { class: "link small", onclick: () => { card.replaceChildren(); draw(); } }, "Change my feedback"));
      } catch (e) { unbusy(send); msg.replaceChildren(errorBox(e.message)); }
    } }, "Send my thoughts");
    card.replaceChildren(
      h("h3", {}, "What did you think?"),
      p("Your answers decide what we fix, what we add, and which singer we use.", "small muted"),
      starRow,
      h("div", { class: "small muted" }, "How long did it feel?"), lengthRow,
      ...field("liked", "What did you like?"),
      ...field("change", "What would you change?"),
      ...field("note", "Note to Leland (anything at all)"),
      msg, send,
    );
  };
  if (t.hasFeedback) {
    card.append(p("Thanks, your thoughts on this one are in.", "ok"),
      h("button", { class: "link small", onclick: async () => {
        const fb = await q("feedback:forTake", { takeId: t._id }).catch(() => null);
        if (fb) Object.assign(state, { stars: fb.stars || 0, length: fb.length || "", liked: fb.liked || "", change: fb.change || "", note: fb.note || "" });
        draw();
      } }, "Change my feedback"));
  } else draw();
  return card;
}

// ----- a note to Leland, from anywhere -----

function noteBox(title, hint, extra = {}) {
  const card = h("div", { class: "card" });
  const id = `note_${extra.takeId || extra.songId || "home"}`;
  const box = h("textarea", { id, placeholder: hint });
  const msg = h("div");
  const send = h("button", { class: "block primary", onclick: async () => {
    busy(send, "Sending…");
    try {
      await m("feedback:note", { text: box.value, ...extra });
      card.replaceChildren(p("Sent. Leland will see it.", "ok"));
    } catch (e) { unbusy(send); msg.replaceChildren(errorBox(e.message)); }
  } }, "Send to Leland");
  card.append(h("label", { for: id }, title), box, msg, send);
  return card;
}

// ----- Choosing the singer -----

async function screenSingers() {
  await refreshBudget();
  if (!choices) choices = await call("query", "songs:choices", {});
  const wishes = await q("feedback:myWishes").catch(() => []);
  const cards = choices.services.map((sv) => {
    const asked = wishes.some((w) => w.service === sv.id);
    const action = sv.status === "on"
      ? p("This is the singer you're using now.", "ok")
      : asked
        ? p("You've asked to try this one. Leland will switch it on; it can take a day.", "ok")
        : h("button", { class: "block", onclick: () => {
            const note = h("textarea", { placeholder: "Why? (optional) e.g. the songs feel too short" });
            confirmSheet(`Try ${sv.name}?`, `We'll tell Leland. He'll switch it on, which can take a day. Then your next song can use it. ${sv.price}. ${sv.monthly}.`,
              "Yes, I'd like to try it", async () => { await m("feedback:wish", { service: sv.id, note: note.value }); screenSingers(); });
            modal.querySelector(".sheet").insertBefore(note, modal.querySelector(".sheet .block"));
          } }, "I'd like to try this one");
    return h("div", { class: "card service" },
      h("h3", {}, sv.name, " ", h("span", { class: sv.status === "on" ? "badge" : "badge off" }, sv.status === "on" ? "In use" : "Not switched on")),
      h("div", {}, h("strong", {}, sv.price), " · ", sv.monthly),
      h("div", { class: "small muted", style: "margin-top:8px" }, "Good"), h("ul", {}, sv.pros.map((x) => h("li", {}, x))),
      h("div", { class: "small muted" }, "Not so good"), h("ul", {}, sv.cons.map((x) => h("li", {}, x))),
      action,
    );
  });
  show(
    h("h1", {}, "Choosing the singer"),
    p("A different company makes the singing voice and the music. You pick which one, by ear. Start with Google Lyria; if the songs aren't right (too short, wrong voice, not musical enough), ask to try another and compare."),
    p("The words are always written the same way. Only the singing changes.", "muted small"),
    cards,
  );
}

// ---------- routing ----------

function startPolling(fn) {
  stopPolling();
  pollTimer = setTimeout(fn, 3000);
}
function stopPolling() { if (pollTimer) clearTimeout(pollTimer); pollTimer = null; }

async function route() {
  stopPolling();
  closeSheet();
  const hash = location.hash || "#home";
  if (!SERVER) return show(errorBox("This copy of CreativeStudio has no server address. Leland needs to set it in config.js."));
  if (!token && hash !== "#login") { location.hash = "#login"; return; }
  if (hash === "#login") return screenLogin();
  document.getElementById("top").hidden = false;
  try {
    if (hash === "#welcome") return screenWelcome();
    if (hash === "#new") return await screenNew();
    if (hash === "#songs") return await screenSongs();
    if (hash === "#singers") return await screenSingers();
    const editing = hash.match(/^#song\/([^/]+)\/answers$/);
    if (editing) return await screenChangeAnswers(editing[1]);
    if (hash.startsWith("#song/")) return await screenSong(hash.slice(6));
    return await screenHome();
  } catch (e) {
    if (token) show(errorBox(e.message), h("button", { class: "block", onclick: route }, "Try again"));
  }
}

window.addEventListener("hashchange", route);
route();
