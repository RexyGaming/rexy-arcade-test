// ============================================================
// Rexy Arcade — shell
//   • header + sign-in + profile            (step 1)
//   • games.json -> card grid               (step 2)
//   • game view: iframe + leaderboard panel (step 3)
//
// Auth, profiles, scores and board reads all go through the shared SDK in
// lib/ — this file never talks to Supabase directly. games.json is the only
// place a game is declared; nothing here hard-codes a game.
// ============================================================
import * as Rexy from "./lib/rexy-leaderboard.js";
import * as Bonus from "./lib/rexy-bonuses.js";   // hidden-bonus finds (Pea Shooter)
import * as UI from "./lib/rexy-ui-sound.js";    // the arcade's own clicks

const $ = (id) => document.getElementById(id);

// ---------- the clicks ----------
// One listener for the whole shell rather than a line on every button, so a
// row that did not exist when the page loaded sounds like one that did. What
// a thing does decides which sound it gets: a poster or a row you are moving
// onto selects, the card that starts a game confirms, a game that is not out
// yet is locked, and everything else is an ordinary click.
UI.warm();
document.addEventListener("pointerdown", (e) => {
  const t = e.target.closest?.(".gcard, .poster, button, summary");
  if (!t || t.disabled) return;
  const soon = t.classList.contains("gcard") && t.dataset.soon === "1";
  UI.play(soon ? "locked"
        : t.classList.contains("gcard") ? "confirm"
        : t.classList.contains("poster") ? "select"
        : "click");
}, true);
const el = {
  dot: $("authDot"), who: $("whoami"), btnAuth: $("btnAuth"),
  drawer: $("drawer"), signedOut: $("signedOut"), signedIn: $("signedIn"),
  email: $("email"), pw: $("pw"), pwNew: $("pwNew"),
  userEmail: $("userEmail"), dname: $("dname"), status: $("status"),
  grid: $("grid"), viewHome: $("viewHome"), viewGame: $("viewGame"),
  frame: $("gameFrame"), screen: $("screen"),
  gTitle: $("gTitle"), gCredit: $("gCredit"),
  fControl: $("fControl"), fPeriod: $("fPeriod"),
  boardBody: $("boardBody"), boardStatus: $("boardStatus"),
  story: $("story"), storyBody: $("storyBody"),
};

let currentUser = null, currentProfile = null;
let GAMES = [], activeGame = null;
let filterControl = "all", filterPeriod = "all";

// Which control filter a board opens on. A game says so in games.json with
// board.control -- Rexy Racer League sets "wheels", because a League time is a
// hand-wheel time and that is the board people come to look at. Anything that
// does not say opens on "all".
const defaultFilter = (g) => (g && g.board && g.board.control) || "all";

// How to name a board in a sentence. "all" is just the board; the hand-wheels
// group reads as itself; a single control keeps its proper capitals.
const boardPhrase = (f) =>
  f === "all"    ? "on the board" :
  f === "wheels" ? "on the hand-wheels board" :
                   `on the ${Rexy.controlLabel(f)} board`;

// ---------- helpers ----------
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function say(msg, isError = false) {
  el.status.textContent = msg;
  el.status.classList.toggle("err", !!isError);
}
function boardSay(msg, isError = false) {
  el.boardStatus.textContent = msg;
  el.boardStatus.classList.toggle("err", !!isError);
}
const openDrawer = () => el.drawer.classList.remove("hidden");
const closeDrawer = () => el.drawer.classList.add("hidden");
const setDot = (s) => { el.dot.className = "status-dot " + s; el.dot.title = s; };

function humanError(e) {
  const m = (e && (e.message || e.error_description)) || String(e);
  if (/Invalid login credentials/i.test(m))
    return "Wrong email or password. If you have never set a password, use the email link below.";
  if (/Password should be|at least 8/i.test(m)) return "Password must be at least 8 characters.";
  if (/no profile/i.test(m))          return "Set a display name before submitting a score.";
  if (/not authenticated/i.test(m))   return "Sign in first — scores are tied to an account.";
  if (/rate limited/i.test(m))        return "Too many submissions in a minute. Wait a moment.";
  if (/rate limit|too many/i.test(m)) return "Too many attempts — wait a minute and try again.";
  if (/redirect/i.test(m))            return m + "  (Add this URL to Supabase → Authentication → URL Configuration.)";
  return m;
}

// A game declares in games.json how its raw integer score should read.
// Time trials submit `base - milliseconds`, so faster sorts higher.
function formatScore(game, raw) {
  const f = game?.score || { type: "points" };
  if (f.type === "money") return "£" + Number(raw).toLocaleString("en-GB");
  if (f.type === "time") {
    const ms = Math.max(0, (f.base ?? 600000) - raw);
    return (ms / 1000).toFixed(f.decimals ?? 2) + "s";
  }
  return Number(raw).toLocaleString();
}

// ---------- auth ----------
function renderAuth() {
  if (currentUser) {
    const name = currentProfile?.display_name;
    el.who.textContent = name || currentUser.email;
    el.who.classList.toggle("muted", !name);
    el.btnAuth.textContent = name ? "Profile" : "Choose a name";
    setDot("on");
    el.signedOut.classList.add("hidden");
    el.signedIn.classList.remove("hidden");
    el.userEmail.textContent = currentUser.email || "";
    if (!el.dname.value) el.dname.value = name || "";
    if (!name) { openDrawer(); say("Pick a display name — it's what shows on the leaderboards."); }
  } else {
    el.who.textContent = isGuest() ? "Playing as guest" : "Not signed in";
    el.who.classList.add("muted");
    el.btnAuth.textContent = "Sign in";
    setDot("off");
    el.signedIn.classList.add("hidden");
    el.signedOut.classList.remove("hidden");
  }
  el.btnAuth.classList.remove("hidden");
  // let a running game know who it is submitting as
  postToGame({ type: "rexy:auth", signedIn: !!currentUser,
               displayName: currentProfile?.display_name || null });
}
async function refreshProfile() {
  currentProfile = currentUser ? await Rexy.getProfile().catch(() => null) : null;
}

el.btnAuth.onclick = openDrawer;
$("btnCloseA").onclick = closeDrawer;
$("btnCloseB").onclick = closeDrawer;
el.drawer.addEventListener("click", (e) => { if (e.target === el.drawer) closeDrawer(); });
addEventListener("keydown", (e) => { if (e.key === "Escape") closeDrawer(); });

// Play as guest: no account needed to play anything; it just says so and closes the panel.
// (Posting a score to a board still needs an account.)
const isGuest = () => { try { return localStorage.getItem("rexy.guest") === "1"; } catch (e) { return false; } };
$("btnGuest").onclick = () => {
  try { localStorage.setItem("rexy.guest", "1"); } catch (e) {}
  closeDrawer(); renderAuth(); say("Playing as a guest. Sign in any time to put your scores on the boards.");
};
$("btnPw").onclick = async () => {
  const email = el.email.value.trim(), pw = el.pw.value;
  if (!email || !pw) { say("Enter your email and password, or use the email link below.", true); return; }
  try { say("Signing in…"); await Rexy.signInWithPassword(email, pw); el.pw.value = ""; closeDrawer(); }
  catch (e) { say(humanError(e), true); }
};
el.pw.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); $("btnPw").click(); } });

$("btnSetPw").onclick = async () => {
  try {
    say("Saving password…");
    await Rexy.setPassword(el.pwNew.value);
    el.pwNew.value = "";
    say("Password saved. You can now sign in with your email and password.");
  } catch (e) { say(humanError(e), true); }
};

$("btnMagic").onclick = async () => {
  const email = el.email.value.trim();
  if (!email) { say("Enter your email address first.", true); return; }
  try { say("Sending…"); await Rexy.signIn(email);
        say("Link sent. Open it on this device — it returns you here signed in."); }
  catch (e) { say(humanError(e), true); }
};
$("btnSignOut").onclick = async () => {
  try { await Rexy.signOut(); el.dname.value = ""; say("Signed out."); }
  catch (e) { say(humanError(e), true); }
};
$("btnSaveName").onclick = async () => {
  try {
    say("Saving…");
    const wanted = el.dname.value.trim();
    const r = await Rexy.setDisplayName(wanted);
    currentProfile = r; renderAuth(); say(`Name saved: ${r.display_name}`);
    if (activeGame) loadBoard();
  } catch (e) { say(humanError(e), true); }
};
el.dname.addEventListener("keydown", (e) => {
  if (e.key === "Enter") { e.preventDefault(); $("btnSaveName").click(); }
});

// ---------- grid ----------
// ---------- test mode ----------
// A games.json entry with "status": "test" (an unreleased game) only shows, and only opens, in test mode:
// visit the page once with ?test to turn it on in this browser (it sticks), and ?test=0 to turn it off.
const TEST = (() => {
  const q = new URLSearchParams(location.search).get("test");
  try {
    if (q === "0") localStorage.removeItem("rexyArcade.test");
    else if (q !== null) localStorage.setItem("rexyArcade.test", "1");
    return localStorage.getItem("rexyArcade.test") === "1";
  } catch (e) { return q !== null && q !== "0"; }
})();
const playable = (g) => g.status === "live" || (TEST && g.status === "test");
const listed = (g) => g.status !== "test" || TEST;
function cardHTML(g) {
  const live = playable(g);
  const thumb = g.thumb ? ` style="background-image:url('${esc(g.thumb)}')"` : "";
  const inputs = (g.inputs || []).map((k) => Rexy.controlLabel(k)).join(" · ");
  return `<article class="gcard" data-id="${esc(g.id)}" ${live ? "" : 'data-soon="1"'}>
    <div class="thumb"${thumb}></div>
    <div class="body">
      <h2>${esc(g.title)}</h2>
      <div class="desc">${esc(g.description || "")}</div>
      ${g.bonuses && g.bonuses.length ? `<div class="bonusline" data-bonus="${esc(g.id)}">🔍 ${g.bonuses.length} bonuses to discover</div>` : ""}
      <div class="foot">
        <span class="faint" style="font-size:.62rem">${esc(inputs)}</span>
        <span class="badge ${live ? "live" : "soon"}">${live ? (g.status === "test" ? "Play (test)" : "Play") : "Coming soon"}</span>
      </div>
      ${live ? `<div class="cardstats" data-stats="${esc(g.id)}"></div>` : ""}
    </div>
  </article>`;
}
// The arcade opens on a poster for each game. Click one and you are on that
// game's shelf: its splash across the top and its levels under it. Nothing is
// hard-coded here either - a game is a group of levels, and a games.json entry
// says which group it is in with "group". Where it doesn't, the url is read
// instead, so a new Rexy Racer level joins the racer shelf on its own with
// nothing to remember - but League courses run the same engine from the same
// folder, so those do have to say so.
// The order here is the order of the front page, and `skin` is the poster the
// game wears there. `tag` is the line under the logo: what the game is, in one
// breath, for somebody who has never played it.
const GROUPS = [
  { id: "racer", name: "Rexy Racer", logo: "art/rexy-racer-logo.webp", skin: "skin-racer",
    tag: "Steady hands. Trace the line, keep off the walls, beat the clock.",
    test: (g) => /(^|\/)games\/racer\//.test(g.url || "") },
  { id: "racer-league", name: "Rexy Racer League", logo: "art/rexy-racer-league-logo.webp",
    skin: "skin-league",
    tag: "Proper racing. Pick a car, and chase somebody's ghost.",
    test: () => false },     // never guessed: a League course says so in games.json
  { id: "pea-shooter", name: "Pea Shooter", logo: "games/pea-shooter/pea-shooter-logo.webp",
    skin: "skin-pea",
    tag: "Clear the room before the timer runs out — and find what is hidden in it.",
    test: (g) => (g.url || "").includes("games/pea-shooter/") },
  { id: "santa-slay", name: "Santa Slays", logo: "games/santa-slay/santa-slays-logo.webp",
    skin: "skin-santa",
    tag: "Slime the naughties before they steal Christmas.",
    test: (g) => (g.url || "").includes("games/santa-slay/") },
];
// Anything that belongs to no game of its own still needs somewhere to live.
const LOOSE = { id: "more", name: "More games", logo: null, skin: "skin-more",
                tag: "Everything else in the arcade." };
const groupOf = (g) => GROUPS.find((gr) => gr.id === g.group)
                    || GROUPS.find((gr) => gr.test(g)) || null;

// Which panels the player has folded away, remembered between visits. Everything
// starts open, so nothing is hidden from someone arriving for the first time.
const SHUT_KEY = "rexyArcade.shut";
const shut = (() => {
  try { return new Set(JSON.parse(localStorage.getItem(SHUT_KEY) || "[]")); }
  catch (e) { return new Set(); }
})();
function setShut(key, isShut) {
  if (isShut) shut.add(key); else shut.delete(key);
  try { localStorage.setItem(SHUT_KEY, JSON.stringify([...shut])); } catch (e) {}
}

// Which shelf the address bar is asking for, if any. No shelf is the front page.
const shelfId = () => {
  const m = location.hash.match(/^#shelf=(.+)$/);
  return m ? decodeURIComponent(m[1]) : null;
};
const shelfOf = (id) => (id === LOOSE.id ? LOOSE : GROUPS.find((g) => g.id === id)) || null;
// "shelf": false in games.json keeps a board off the shelf (it still opens by link, and its game can switch to it):
// Santa Slays shows just Normal solo and co-op; Easy and Hard are picked inside the game.
const gamesOn = (sh) => GAMES.filter(listed).filter((g) => g.shelf !== false).filter((g) => {
  const gr = groupOf(g);
  return sh === LOOSE ? !gr : gr === sh;
});
const testNote = () => TEST
  ? `<div class="testnote">🧪 Test mode: unreleased games are showing in this browser. <a href="?test=0">Turn it off</a></div>`
  : "";

function renderGrid() {
  if (!GAMES.length) {
    el.grid.innerHTML = `<div class="grid"><div class="placeholder muted">No games in games.json yet.</div></div>`;
    return;
  }
  const sh = shelfOf(shelfId());
  if (sh && gamesOn(sh).length) return renderShelf(sh);
  if (shelfId()) { location.hash = ""; return; }      // a shelf that is not there
  renderHome();
}

// ---------- the front page: one poster per game ----------
function renderHome() {
  $("homeLabel").classList.remove("hidden");
  const shelves = [...GROUPS, LOOSE].filter((sh) => gamesOn(sh).length);
  el.grid.innerHTML = testNote() + `<div class="posters">` + shelves.map((sh) => {
    const n = gamesOn(sh).length;
    return `<button class="poster ${esc(sh.skin)}" data-shelf="${esc(sh.id)}">
      <span class="art"></span>
      ${sh.logo ? `<img class="plogo" src="${esc(sh.logo)}" alt="${esc(sh.name)}">`
                : `<span class="plogo pword">${esc(sh.name)}</span>`}
      <span class="pfoot">
        <span class="ptag">${esc(sh.tag)}</span>
        <span class="pgo"><b>${n}</b> level${n === 1 ? "" : "s"} <i>→</i></span>
      </span>
    </button>`;
  }).join("") + `</div>`;
  el.grid.querySelectorAll(".poster").forEach((b) => {
    b.onclick = () => { location.hash = "#shelf=" + b.dataset.shelf; };
  });
  scrollTo(0, 0);
}

// ---------- one game's shelf: its splash, then its levels ----------
function renderShelf(sh) {
  $("homeLabel").classList.add("hidden");   // the splash is the heading here
  const games = gamesOn(sh), n = games.length;
  el.grid.innerHTML = testNote()
    + `<button class="shelfback" id="btnShelfBack">← All games</button>`
    + `<header class="splash ${esc(sh.skin)}"><span class="art"></span>
         ${sh.logo ? `<img class="slogo" src="${esc(sh.logo)}" alt="${esc(sh.name)}">`
                   : `<span class="slogo pword">${esc(sh.name)}</span>`}
         <span class="scopy"><span class="stag">${esc(sh.tag)}</span>
           <span class="scount"><b>${n}</b> level${n === 1 ? "" : "s"}</span></span>
       </header>`
    + shelfBody(games);
  $("btnShelfBack").onclick = () => { location.hash = ""; };
  wireCards();
  scrollTo(0, 0);
}

// The levels of one shelf, in games.json order, under their category headings.
function shelfBody(games) {
  const cats = [];
  for (const g of games) {
    const name = g.category || "";
    let c = cats.find((x) => x.name === name);
    if (!c) cats.push((c = { name, games: [] }));
    c.games.push(g);
  }
  return cats.map((c) => {
    if (!c.name) return `<div class="grid">${c.games.map(cardHTML).join("")}</div>`;
    const key = "c:" + (shelfId() || "-") + "/" + c.name;
    return `<details class="catfold" data-fold="${esc(key)}"${shut.has(key) ? "" : " open"}>
      <summary class="cathead"><span class="catname">${esc(c.name)}</span>
        <span class="catcount">${c.games.length}</span></summary>
      <div class="grid">${c.games.map(cardHTML).join("")}</div>
    </details>`;
  }).join("");
}

function wireCards() {
  // Everything on a shelf is live markup now, so the folds and the cards have
  // to be told what they do each time one is drawn.
  el.grid.querySelectorAll("details[data-fold]").forEach((d) => {
    d.addEventListener("toggle", () => setShut(d.dataset.fold, !d.open));
  });
  el.grid.querySelectorAll(".gcard").forEach((c) => {
    c.onclick = () => {
      if (c.dataset.soon) return;
      location.hash = "#game=" + c.dataset.id;
    };
  });
  hydrateThumbs();
  hydrateBonuses();
  hydrateCardStats();
}

// ---------- under each card: the board's leader, and your own best ----------
// Read from the same board the game opens on (games.json board.control), so the numbers match it.
let statsTick = 0;
async function hydrateCardStats() {
  const tick = ++statsTick, meId = currentUser?.id || null;
  const games = GAMES.filter((g) => listed(g) && playable(g));
  await Promise.all(games.map(async (g) => {
    let rows;
    try { rows = await Rexy.getLeaderboard(g.id, defaultFilter(g), "all", 200); } catch (e) { return; }   // backend not up yet
    if (tick !== statsTick) return;
    const box = el.grid.querySelector('.cardstats[data-stats="' + (window.CSS && CSS.escape ? CSS.escape(g.id) : g.id) + '"]');
    if (!box) return;
    const top = rows[0], mine = meId ? rows.find((r) => r.user_id === meId) : null;
    box.innerHTML = (top
        ? `<div>🏆 <b>${esc(top.display_name)}</b> · ${esc(formatScore(g, top.score))}</div>`
        : `<div class="faint">🏆 No scores yet: be the first</div>`)
      + (meId ? (mine
        ? `<div>⭐ Your best: <b>${esc(formatScore(g, mine.score))}</b> · #${mine.rank}</div>`
        : `<div class="faint">⭐ Your best: not on the board yet</div>`) : "");
  }));
}

// ---------- "17 / 22 bonuses found" on games with hidden bonuses ----------
// games.json "bonuses" is the level's list (Pea Shooter/tools/arcade-cards.mjs keeps it
// up to date); the database says which of them anyone on the board has found.
async function hydrateBonuses() {
  const games = GAMES.filter((g) => g.bonuses && g.bonuses.length);
  if (!games.length) return;
  let found = null;
  try { found = await Bonus.getFoundBonuses(games.map((g) => g.id)); } catch (e) {}
  if (!found) return;                      // backend not ready: keep "N bonuses to discover"
  for (const g of games) {
    const line = el.grid.querySelector('.bonusline[data-bonus="' + (window.CSS && CSS.escape ? CSS.escape(g.id) : g.id) + '"]');
    if (!line) continue;
    const set = found[g.id] || new Set(), n = g.bonuses.filter((b) => set.has(b)).length, left = g.bonuses.length - n;
    line.innerHTML = `🔍 <b>${n}</b> / ${g.bonuses.length} bonuses found`
      + (left ? ` · <span class="undisc">${left} still undiscovered</span>` : " · all found!");
  }
}

// ---------- automatic card thumbnails ----------
// A curated art/<id>.png always wins. If a game has none, fall back to the
// track thumbnail the level editor already embedded in the level file
// (arcade.thumb) — so adding a level needs no thumbnail step at all.
function levelJsonURL(g) {
  const m = /[?&]level=([^&]+)/.exec(g.url || "");
  if (!m) return null;                       // not a racer level; nothing to derive
  const base = (g.url.split("?")[0]).replace(/index\.html$/, "");
  return base + "levels/" + m[1] + ".json";
}
function setCardThumb(id, src) {
  const t = el.grid.querySelector('.gcard[data-id="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"] .thumb');
  if (t) t.style.backgroundImage = "url('" + src + "')";
}
function imageLoads(src) {
  return new Promise((res) => { const im = new Image(); im.onload = () => res(true); im.onerror = () => res(false); im.src = src; });
}
async function hydrateThumbs() {
  for (const g of GAMES) {
    if (g.thumb && await imageLoads(g.thumb)) continue;    // static png present — use it
    const key = "rexyThumb_" + g.id;
    let cached = null; try { cached = localStorage.getItem(key); } catch (e) {}
    if (cached) { setCardThumb(g.id, cached); continue; }
    const lu = levelJsonURL(g); if (!lu) continue;
    try {
      const lv = await (await fetch(lu, { cache: "no-cache" })).json();
      const t = lv && lv.arcade && lv.arcade.thumb;
      if (t) { try { localStorage.setItem(key, t); } catch (e) {} setCardThumb(g.id, t); }
    } catch (e) {}
  }
}

// ---------- leaderboard panel ----------
function renderControlFilter() {
  // CONTROL_FILTERS is "all", the hand-wheels group, then every control, so
  // the whole list comes from the SDK and a new control appears here on its own.
  // A game can trim the list in games.json (board.filters: [[value, label], ...]), e.g. Santa Slays' co-op
  // boards offer just Everything and Hand wheels, since a team often plays on two different controllers.
  el.fControl.innerHTML = filterList(activeGame)
    .map(([k, l]) => `<option value="${k}">${esc(l)}</option>`).join("");
  el.fControl.value = filterControl;
}
function filterList(g) { return (g && g.board && Array.isArray(g.board.filters) && g.board.filters.length) ? g.board.filters : Rexy.CONTROL_FILTERS; }
// the best filter on this game's list for a run on `control`: the one asked for if it's there, else one that covers it
function fitFilter(g, want, control) {
  const ks = filterList(g).map(([k]) => k);
  if (ks.includes(want) && (!control || Rexy.filterCovers(want, control))) return want;
  return ks.find((k) => k !== "all" && control && Rexy.filterCovers(k, control)) || (ks.includes("all") ? "all" : ks[0]);
}
el.fControl.onchange = () => { filterControl = el.fControl.value; loadBoard(); };
el.fPeriod.querySelectorAll("button").forEach((b) => {
  b.onclick = () => {
    filterPeriod = b.dataset.p;
    el.fPeriod.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
    loadBoard();
  };
});

function boardHead(bonuses) {
  const head = el.boardBody.closest("table").tHead;
  head.innerHTML = `<tr><th>#</th><th>Name</th><th style="text-align:right">Score</th>`
    + (bonuses ? `<th class="bcol" title="Bonuses found">★</th><th class="bcol" title="Found first, before anyone else">🥇</th>` : "")
    + `<th></th></tr>`;
}
async function loadBoard() {
  if (!activeGame) return;
  closeChallenge();
  // A reload means a time may have been posted, so whatever the story said is
  // out of date. Redraw it if it is open; otherwise let opening it do the work.
  storyFor = null;
  if (el.story.open) drawStory();
  boardSay("Loading…");
  try {
    const g = activeGame, hasB = !!(g.bonuses && g.bonuses.length);
    const [rows, bonus] = await Promise.all([
      Rexy.getLeaderboard(g.id, filterControl, filterPeriod, 50),
      hasB ? Bonus.getBonusBoard(g.id, g.bonuses).catch(() => null) : null,
    ]);
    if (g !== activeGame) return;          // switched games while loading
    // games with hidden bonuses get two more columns: bonuses found, and found first by anyone
    const showB = hasB && !!bonus, cols = showB ? 6 : 4;
    boardHead(showB);
    const meId = currentUser?.id || null;
    const bCells = (r) => {
      if (!showB) return "";
      const b = bonus.get(Bonus.playerKey(r.user_id, r.display_name)) || { found: 0, firsts: 0 };
      return `<td class="num bcol" title="Bonuses found">${b.found}</td><td class="num bcol" title="Found first, before anyone else">${b.firsts || ""}</td>`;
    };
    if (!rows.length) {
      el.boardBody.innerHTML = `<tr class="emptyRow"><td colspan="${cols}">No scores yet — set the first one.</td></tr>`;
    } else {
      boardRows = rows;
      el.boardBody.innerHTML = rows.map((r, i) => `
        <tr class="${r.user_id === meId ? "me " : ""}${canChallenge(g) ? "pickable" : ""}" data-i="${i}">
          <td class="rank">${r.rank}</td>
          <td>${esc(r.display_name)}${rowActs(g, i)}</td>
          <td class="num" style="text-align:right">${esc(formatScore(activeGame, r.score))}</td>${bCells(r)}
          <td><span class="tag">${esc(Rexy.controlLabel(r.control))}</span></td>
        </tr>`).join("");
    }
    // One row per player per control, so a player can hold several rows on a
    // filter that spans more than one control. Point at their best of them,
    // and name the control, because that is what the row is for.
    const ours = meId ? rows.filter((r) => r.user_id === meId) : [];
    const mine = ours[0] || null;          // rows arrive best-first
    const spans = filterControl === "all" || filterControl === "wheels";
    boardSay(
      mine
        ? `Your best here: #${mine.rank} · ${formatScore(activeGame, mine.score)}`
          + (spans ? ` on ${Rexy.controlLabel(mine.control)}` : "")
          + (ours.length > 1 ? ` · ${ours.length} of your controls on this board` : "")
        : (currentUser ? "No score from you on this filter yet."
                       : "Sign in to appear on the board."));
  } catch (e) {
    el.boardBody.innerHTML = `<tr class="emptyRow"><td colspan="6">Board unavailable.</td></tr>`;
    boardSay(humanError(e), true);
  }
}

// ---------- the story of a board ----------
// Every run anybody has posted is still a row in the table, so this is read,
// not recorded: who turned up, who beat their own time, and who took the lead
// off whom, in the order it happened. Each line keeps the lap that did it, so
// the record of a chart position is the race itself and not just a number.
const ago = (iso) => {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 90) return "just now";
  const m = s / 60; if (m < 60) return Math.round(m) + "m ago";
  const h = m / 60; if (h < 24) return Math.round(h) + "h ago";
  const d = h / 24; if (d < 7) return Math.round(d) + "d ago";
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
};
let storyFor = null;                       // the game whose story is drawn
async function drawStory() {
  const game = activeGame;
  if (!game) return;
  el.storyBody.innerHTML = `<div class="none">Reading the board's history…</div>`;
  let evs = [];
  try {
    const runs = await Rexy.getHistory(game.id);
    if (game !== activeGame) return;
    evs = Rexy.boardStory(runs, filterControl).reverse();      // newest first
  } catch (e) {
    el.storyBody.innerHTML = `<div class="none">${esc(humanError(e))}</div>`;
    return;
  }
  storyFor = game.id + "|" + filterControl;
  if (!evs.length) {
    el.storyBody.innerHTML = `<div class="none">Nothing on this board yet. First time posted writes the first line.</div>`;
    return;
  }
  const fmt = (v) => esc(formatScore(game, v));
  el.storyBody.innerHTML = evs.map((e) => {
    const what = e.kind === "lead"
      ? (e.from
          ? `<strong>${esc(e.who)}</strong> took the lead from ${esc(e.from)}, ${fmt(e.score)} against ${fmt(e.beat)}`
          : `<strong>${esc(e.who)}</strong> set the first time on the board, ${fmt(e.score)}`)
      : e.kind === "pb"
        ? `<strong>${esc(e.who)}</strong> beat their own ${fmt(e.was)} with ${fmt(e.score)}`
        : `<strong>${esc(e.who)}</strong> arrived with ${fmt(e.score)}`;
    return `<div class="ev ${e.kind}">`
      + `<span class="when">${esc(ago(e.at))}</span>`
      + `<span class="what">${what}<span class="tag">${esc(Rexy.controlLabel(e.control))}</span></span>`
      + (canChallenge(game)
          ? `<button class="watch" data-run="${e.run_id}"`
            + (e.rival_run_id ? ` data-rival="${e.rival_run_id}" data-rivalname="${esc(e.rival || "")}"` : "")
            + `>${ACT_WATCH} Watch</button>`
          : `<span></span>`)
      + `</div>`;
  }).join("");
}
// Watching one of those laps is the same machinery as Spectate on a board row:
// fetch that run's own recording and hand it to the game next door.
el.storyBody.addEventListener("click", async (ev) => {
  const b = ev.target.closest(".watch");
  if (!b || b.disabled) return;
  const id = +b.dataset.run, rival = +b.dataset.rival || 0, game = activeGame;
  const label = `${ACT_WATCH} Watch`;
  b.disabled = true; b.textContent = "…";
  let got = null, other = null;
  try {
    // A line of the story is a race: the lap that did it, and the lap it was
    // done to. Fetch both and the game can run them against each other on one
    // clock, which is the thing actually worth watching.
    [got, other] = await Promise.all([
      Rexy.getRunGhostById(id),
      rival ? Rexy.getRunGhostById(rival).catch(() => null) : null,
    ]);
  }
  catch (e) { b.textContent = label; b.disabled = false; boardSay(humanError(e), true); return; }
  if (game !== activeGame) return;
  b.textContent = label; b.disabled = false;
  if (!got) { boardSay("No lap was kept with that time \u2014 there is nothing to watch.", true); return; }
  const who = got.run.player_name || "that lap";
  postToGame({ type: "rexy:spectate", id: game.id, ghost: got.ghost, name: who,
               ghost2: other ? other.ghost : null,
               name2: other ? (b.dataset.rivalname || other.run.player_name || "") : "" });
  boardSay(other
    ? `Watching both laps \u2014 V to follow the other car, E to explore the map.`
    : `Watching the lap that did it \u2014 E to explore the map, Esc to stop.`);
});
el.story.addEventListener("toggle", () => {
  if (el.story.open && storyFor !== activeGame?.id + "|" + filterControl) drawStory();
});

// Two things you can do with somebody else's time, offered on the row itself
// rather than hidden behind opening it: take them on, or watch how they did
// it. Only on games whose runs carry the lap - a score with no recording
// behind it has nothing to challenge and nothing to watch.
const ACT_CHALLENGE = "\u2694\uFE0F";   // crossed swords: have at them
const ACT_WATCH     = "\u{1F440}";      // eyes: sit and watch the lap
function rowActs(g, i) {
  if (!canChallenge(g)) return "";
  return `<span class="rowacts">`
    + `<button class="ract" data-act="chal" data-i="${i}" title="Challenge this lap">${ACT_CHALLENGE}</button>`
    + `<button class="ract" data-act="spec" data-i="${i}" title="Watch this lap">${ACT_WATCH}</button>`
    + `</span>`;
}

// ---------- challenge: race the lap behind a time ----------
// A Rexy Racer League run posts its own recording with its score, so a time on
// the board is a lap and not just a number. Click the row and the lap is
// offered; press Challenge and it is handed to the game running next door,
// which puts it up as the thing you are racing. The shell only fetches and
// forwards -- what a challenge means is the game's business.
let boardRows = [];
const canChallenge = (g) => !!g && /(^|\/)games\/racer\//.test(g.url || "");

function closeChallenge() {
  el.boardBody.querySelectorAll("tr.chalrow").forEach((r) => r.remove());
  el.boardBody.querySelectorAll("tr.picked").forEach((r) => r.classList.remove("picked"));
}
async function pickRow(tr) {
  const row = boardRows[+tr.dataset.i], game = activeGame;
  const was = tr.classList.contains("picked");
  closeChallenge();
  if (was || !row) return;                     // a second click puts it away again
  tr.classList.add("picked");
  const cols = tr.children.length;
  const det = document.createElement("tr");
  det.className = "chalrow";
  det.innerHTML = `<td colspan="${cols}">Looking for the lap…</td>`;
  tr.after(det);
  let got = null;
  try { got = await Rexy.getRunGhost(game.id, row); }
  catch (e) { if (det.isConnected) det.firstChild.textContent = humanError(e); return; }
  if (!det.isConnected || game !== activeGame) return;
  if (!got) {
    det.firstChild.textContent = "No lap was kept with this time — there is nothing to race.";
    return;
  }
  det.innerHTML = `<td colspan="${cols}"><div class="chalcell">`
    + `<button class="seg chalgo">Challenge ${esc(row.display_name)}</button>`
    + `<button class="seg specgo">\u{1F441} Spectate</button>`
    + `<span class="faint">their ${esc(formatScore(game, row.score))} lap, as they drove it</span></div></td>`;
  det.querySelector(".chalgo").onclick = () => {
    postToGame({ type: "rexy:challenge", id: game.id, ghost: got.ghost, name: row.display_name });
    boardSay(`Challenging ${row.display_name} — start a race and you are on their lap.`);
    closeChallenge();
  };
  // Spectate is the same lap, watched instead of raced: the game takes it from
  // here and puts the course on screen from above with nobody driving.
  det.querySelector(".specgo").onclick = () => {
    postToGame({ type: "rexy:spectate", id: game.id, ghost: got.ghost, name: row.display_name });
    boardSay(`Watching ${row.display_name}'s lap — move the frame with your wheels, zoom with the triggers.`);
    closeChallenge();
  };
}
el.boardBody.addEventListener("click", async (e) => {
  const act = e.target.closest(".ract");
  if (act) {
    e.stopPropagation();
    const row = boardRows[+act.dataset.i], game = activeGame;
    if (!row) return;
    const was = act.textContent;
    act.disabled = true; act.textContent = "\u2026";
    let got = null;
    try { got = await Rexy.getRunGhost(game.id, row); }
    catch (err) { boardSay(humanError(err), true); }
    act.textContent = was; act.disabled = false;
    if (game !== activeGame) return;
    if (!got) { boardSay("No lap was kept with this time — there is nothing to race.", true); return; }
    if (act.dataset.act === "chal") {
      postToGame({ type: "rexy:challenge", id: game.id, ghost: got.ghost, name: row.display_name });
      boardSay(`Challenging ${row.display_name} — start a race and you are on their lap.`);
    } else {
      postToGame({ type: "rexy:spectate", id: game.id, ghost: got.ghost, name: row.display_name });
      boardSay(`Watching ${row.display_name}'s lap — E to explore the map, Esc to stop.`);
    }
    return;
  }
  if (e.target.closest("button")) return;
  const tr = e.target.closest("tr[data-i]");
  if (tr && canChallenge(activeGame)) pickRow(tr);
});

// ---------- routing / game view ----------
function postToGame(msg) {
  try { el.frame.contentWindow?.postMessage(msg, location.origin); } catch (e) {}
}
// ---------- anonymous play counts ----------
// How long each game is played for (only while the page is on screen), sent when
// you leave the game or close the page. Signed in or guest, nothing that says who.
const play = { id: null, ms: 0, since: 0 };
function playTick() { if (play.id && play.since) { play.ms += performance.now() - play.since; play.since = document.hidden ? 0 : performance.now(); } }
function playStart(g) { playEnd(); Object.assign(play, { id: g.id, ms: 0, since: document.hidden ? 0 : performance.now() }); }
function playEnd() {
  if (!play.id) return;
  playTick();
  let first = false;   // this browser's first counted play (a glance under 5 s isn't counted, so doesn't use it up)
  if (play.ms >= 5000) try { first = !localStorage.getItem("rexy.played"); localStorage.setItem("rexy.played", "1"); } catch (e) {}
  Rexy.logPlay(play.id, play.ms / 1000, { guest: !currentUser, newVisitor: first });
  play.id = null; play.ms = 0; play.since = 0;
}
document.addEventListener("visibilitychange", () => { if (!play.id) return; if (document.hidden) playTick(); else play.since = performance.now(); });
addEventListener("pagehide", playEnd);

function openGame(g) {
  playStart(g);
  activeGame = g;
  const gr = groupOf(g);
  $("btnBack").textContent = gr ? "← " + gr.name : "← Arcade";
  el.gTitle.textContent = g.title;
  el.gCredit.textContent = g.credit || "";
  el.viewHome.classList.add("hidden");
  el.viewGame.classList.remove("hidden");
  filterControl = defaultFilter(g);        // League opens on hand-wheels
  renderControlFilter();
  el.frame.src = g.url;
  loadBoard();
  scrollTo(0, 0);
}
// show a sibling board (same shelf) beside the running game, without reloading the game. True if it changed.
function switchBoard(id) {
  if (!activeGame || id === activeGame.id) return false;
  const sib = GAMES.find((x) => x.id === id);
  if (!sib || !groupOf(sib) || groupOf(sib) !== groupOf(activeGame)) return false;
  activeGame = sib; el.gTitle.textContent = sib.title; el.gCredit.textContent = sib.credit || "";
  filterControl = defaultFilter(sib); renderControlFilter();
  try { history.replaceState(null, "", "#game=" + sib.id); } catch (e) {}   // no hashchange, so the game isn't reloaded
  return true;
}
function closeGame() {
  playEnd();
  document.body.classList.remove("fillscreen");
  // Out of the game, out of full screen too: the frame is what's full screen, and left there (hidden) it sits
  // over the arcade page and swallows every click (Rob, Chrome on a Mac, 21 Dec).
  if (document.fullscreenElement || document.webkitFullscreenElement) {
    try { const p = (document.exitFullscreen || document.webkitExitFullscreen).call(document); if (p && p.catch) p.catch(() => {}); } catch (e) {}
  }
  activeGame = null;
  el.frame.src = "about:blank";
  el.viewGame.classList.add("hidden");
  el.viewHome.classList.remove("hidden");
}
function route() {
  const m = location.hash.match(/^#game=(.+)$/);
  const g = m ? GAMES.find((x) => x.id === decodeURIComponent(m[1])) : null;
  if (g && playable(g)) { openGame(g); return; }
  if (m) { location.hash = ""; return; }      // hashchange brings us straight back
  closeGame();
  if (GAMES.length) renderGrid();             // front page or a shelf, as the hash says
}
addEventListener("hashchange", route);
// Out of a game goes back to the shelf it came off, not all the way out.
$("btnBack").onclick = () => {
  const gr = activeGame && groupOf(activeGame);
  location.hash = gr ? "#shelf=" + gr.id : "";
};
$("brandHome").onclick = () => { location.hash = ""; };
$("brandHome").addEventListener("keydown", (e) => { if (e.key === "Enter") location.hash = ""; });
// iPhone Safari has no full screen for a page (only for videos; iPad does have it). There the game fills the
// window instead: the frame covers the whole page, with a ✕ to come back out. Safari's own bars still show.
const realFull = () => !!((document.fullscreenEnabled || document.webkitFullscreenEnabled)
  && (el.screen.requestFullscreen || el.screen.webkitRequestFullscreen));
const isFilled = () => document.body.classList.contains("fillscreen");
const anyFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement) || isFilled();
function setFilled(on) {
  if (on === isFilled()) return;
  document.body.classList.toggle("fillscreen", on);
  if (on) scrollTo(0, 0);
  tellFull();
}
const goFull = () => {
  const s = el.screen;
  if (anyFull()) return;
  if (realFull()) (s.requestFullscreen || s.webkitRequestFullscreen).call(s);
  else setFilled(true);
};
const leaveFull = () => {
  if (isFilled()) setFilled(false);
  else (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
};
$("btnGameFull").onclick = () => { if (!anyFull()) goFull(); else leaveFull(); };
$("btnFillExit").onclick = () => leaveFull();   // works in both kinds of full screen now
// Escape is the browser's way out of full screen and the game's way to pause,
// and ordinarily the first wins: the window is back before any page hears the
// key. Keyboard lock is the way out of that, and it is meant for exactly this
// - while the page is full screen the key comes to us instead, and leaving
// full screen becomes press-and-hold Escape, which the browser says on screen
// itself. Chrome and Edge only; everywhere else Escape behaves as it always
// did, which is why nothing here depends on it working.
//
// It is the frame that goes full screen, not the game inside it, so the lock
// belongs to this page even though the key is usually wanted by the game. The
// focused element is inside the frame, so the keydown lands there anyway.
const kb = () => (navigator.keyboard && navigator.keyboard.lock ? navigator.keyboard : null);
function holdEscape(on) {
  const k = kb();
  if (!k) return;
  try {
    if (on) { const p = k.lock(["Escape"]); if (p && p.catch) p.catch(() => {}); }
    else k.unlock();
  } catch (e) {}
}
// It is the frame that goes full screen, not the game inside it, so the game
// cannot see the difference for itself; it is told what happened, and can ask
// to go back in off the click that takes its pause card down.
const tellFull = () => {
  const full = anyFull();
  holdEscape(full);               // and let it go the moment we are out
  postToGame({ type: "rexy:fullscreen", full });
};
document.addEventListener("fullscreenchange", tellFull);
document.addEventListener("webkitfullscreenchange", tellFull);

// ---------- the game contract ----------
// A game posts {type:'rexy:gameover', id, score, control} when a run ends.
// We only trust messages from our own origin and from the running iframe.
addEventListener("message", (e) => {
  if (e.origin !== location.origin) return;
  if (e.source !== el.frame.contentWindow) return;
  const d = e.data;
  if (!d || typeof d !== "object") return;

  // One game can post to several boards (Santa Slays: a board per difficulty, solo and co-op). The game says which
  // board it's on (rexy:board, as you change difficulty or start a round); a run posted to a sibling board on the
  // same shelf moves there too. The game itself keeps running.
  if (d.type === "rexy:board" && d.id) { if (switchBoard(d.id)) loadBoard(); return; }
  if (d.type === "rexy:gameover" && activeGame && d.id !== activeGame.id) switchBoard(d.id);
  if (d.type === "rexy:gameover" && activeGame && d.id === activeGame.id) {
    // Don't hide their own run, and don't quote them a rank against a board
    // they are not looking at. The game says which board it had its run ranked
    // against (League: hand-wheels); if the filter in front of them does not
    // cover the run, move to that board rather than to "all".
    const ranked = d.board || d.control || "all";
    if (d.control && !Rexy.filterCovers(filterControl, d.control)) {
      filterControl = fitFilter(activeGame, Rexy.filterCovers(ranked, d.control) ? ranked : d.control, d.control);
      renderControlFilter();
    }
    loadBoard();
    hydrateCardStats();
    if (typeof d.rank === "number")
      boardSay(`Run submitted — you're #${d.rank} ${boardPhrase(ranked)}.`);
  }
  // The game says which control a run is being driven on as it starts, so the
  // board beside it is the board the run is going on - not the one the level
  // happens to open with.
  if (d.type === "rexy:fullscreen" && activeGame) { goFull(); return; }
  if (d.type === "rexy:control" && activeGame && d.id === activeGame.id && d.control) {
    if (filterControl !== d.control && !Rexy.filterCovers(filterControl, d.control)) {
      filterControl = fitFilter(activeGame, d.control, d.control);
      renderControlFilter();
      loadBoard();
    }
  }
  if (d.type === "rexy:needsauth") { openDrawer(); say("Sign in to post a score to the global board."); }
});

// An auth email can return with an error in the hash instead of a session.
// Left unhandled that just looks like "nothing happened", so say what went wrong.
function consumeAuthHash() {
  const h = location.hash || "";
  if (!h.includes("error")) return null;
  const q = new URLSearchParams(h.replace(/^#/, ""));
  const code = q.get("error_code") || q.get("error") || "";
  const desc = (q.get("error_description") || "").replace(/\+/g, " ");
  history.replaceState(null, "", location.pathname + location.search);
  if (/expired|invalid/i.test(code + desc))
    return "That sign-in link didn't work — they're single use and last an hour. " +
           "Request a fresh one and open it straight away, in this browser.";
  return desc || code || "Sign-in failed.";
}

// ---------- boot ----------
(async function boot() {
  const authErr = consumeAuthHash();
  try {
    GAMES = await (await fetch("games.json", { cache: "no-cache" })).json();
  } catch (e) {
    GAMES = [];
    el.grid.innerHTML = `<div class="grid"><div class="placeholder muted">Could not read games.json — ${esc(e.message)}</div></div>`;
  }
  renderGrid();

  try { Bonus.use(await Rexy.init()); hydrateBonuses(); }
  catch (e) {
    setDot("err"); el.who.textContent = "Backend unavailable";
    el.btnAuth.classList.remove("hidden"); say(humanError(e), true);
    route(); return;
  }

  Rexy.onAuthChange(async (user) => {
    currentUser = user;
    await refreshProfile();
    renderAuth();
    if (activeGame) loadBoard();
    hydrateCardStats();
    if (user) say(`Signed in as ${currentProfile?.display_name || user.email}.`);
  });

  currentUser = await Rexy.getUser().catch(() => null);
  await refreshProfile();
  renderAuth();
  hydrateCardStats();
  if (authErr) { openDrawer(); say(authErr, true); }
  else if (!currentUser) say("Not signed in.");
  route();
})();
