// Captures every main screen with realistic demo data.  Usage: node tests/shots.js <outdir> [width] [height]
// Needs the test server: PORT=8124 node tests/server.js
const { chromium } = require("playwright");
const OUT = process.argv[2], W = +(process.argv[3] || 390), H = +(process.argv[4] || 844), U = "http://localhost:8124/";
const SCREENS = [
  ["01-welcome", "onboard"], ["02-home", ""], ["03-home-more", "", 900], ["04-mood-checkin", "mood"], ["05-calm-breathing", "calm"],
  ["06-need-help", "help"], ["07-private-diary", "notes"], ["08-talk", "talk"], ["09-study", "study"], ["10-pomodoro", "pomo"],
  ["11-flashcards", "cards/d1/review"], ["12-goals", "goals"], ["13-garden", "garden"], ["14-sleep", "sleep"], ["15-app-usage", "usage"],
  ["16-insights", "insights"], ["17-achievements", "achievements"], ["18-limits", "limits"], ["19-me", "me"], ["20-settings", "settings"],
  ["21-stay-safe", "safe"], ["22-community", "people"], ["23-sign-in", "signin"], ["24-install", "install"], ["25-lock", "lock"],
];
(async () => {
  const b = await chromium.launch({ channel: "chromium" });
  const c = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, serviceWorkers: "block", reducedMotion: "reduce" });
  await c.route("https://jfchjsvjqwqxwnvstbss.supabase.co/**", r => r.abort());
  const p = await c.newPage(); await p.goto(U + "__blank");
  await p.evaluate(() => {
    const day = 86400000, now = Date.now(), dk = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
    const usage = {}, mood = {}, sleepLog = [], focus = [];
    for (let i = 0; i < 12; i++) { const t = now - i * day; usage[dk(t)] = { apps: { instagram: 50 + (i * 17) % 60, whatsapp: 40, youtube: 30, study: 25 }, u: 1 }; if (i) mood[dk(t)] = ["sunny", "cloudy", "rainy", "sunny", "cloudy", "stormy", "sunny"][i % 7]; if (i < 6 && i) sleepLog.push({ start: t - day + 23.2 * 3600000 - (new Date(t).getHours() * 3600000), end: t }); }
    for (let i = 0; i < 9; i++) focus.push({ ts: now - i * day * 0.7 - 3600000, min: 25, kind: "pomo", goal: i % 2 ? "g1" : undefined });
    localStorage.setItem("pause.v1", JSON.stringify({
      onboarded: true, profile: { name: "Ayesha" }, usage, mood, sleepLog, focus, why: "More sleep, more time with friends",
      goals: [{ id: "g1", emoji: "🧪", title: "Chemistry", target: 180 }], tasks: [{ id: "t1", text: "Finish lab report intro", done: false, date: dk(now) }, { id: "t2", text: "Revise lecture 3", done: true, date: dk(now) }],
      decks: [{ id: "d1", name: "Biology ch. 2", emoji: "🔬", cards: [{ id: "c1", f: "What does the mitochondria do?", b: "Releases energy from food (cellular respiration).", box: 0, due: 0 }] }],
      notes: [{ ts: now - 3 * 3600000, text: "Felt overwhelmed before the quiz, better after a walk." }], limits: { instagram: 60 }, notNow: [1, 2, 3], badges: {},
    }));
  });
  for (const [name, route, scroll] of SCREENS) {
    if (route === "onboard") { await p.evaluate(() => { const s = JSON.parse(localStorage.getItem("pause.v1")); s.onboarded = false; localStorage.setItem("pause.v1", JSON.stringify(s)); }); }
    await p.goto(U + "#/" + route); await p.reload(); await p.goto(U + "#/" + route); await p.waitForTimeout(500);
    if (scroll) await p.evaluate(y => { const d = document.querySelector("details.more"); if (d) { d.open = true; d.scrollIntoView(); } else document.getElementById("app").scrollTop = y; }, scroll);
    if (route === "cards/d1/review") { const f = p.locator("button.flip"); if (await f.count()) { await f.click(); await p.waitForTimeout(500); } }
    await p.waitForTimeout(150); await p.screenshot({ path: `${OUT}/${name}.jpg`, type: "jpeg", quality: 82 });
    if (route === "onboard") await p.evaluate(() => { const s = JSON.parse(localStorage.getItem("pause.v1")); s.onboarded = true; localStorage.setItem("pause.v1", JSON.stringify(s)); });
  }
  await b.close(); console.log("captured", SCREENS.length, "screens to", OUT);
})().catch(e => { console.error(e); process.exit(1); });
