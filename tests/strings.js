// Crawls every screen/state in English and lists every visible string (for the Urdu dictionary).
// Usage: PORT=8124 node tests/server.js & node tests/strings.js > docs/i18n/strings.json
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const U = "http://localhost:8124/";
const COLLECT = () => {
  const INLINE = new Set(["B", "I", "A", "SPAN", "BDI", "SMALL", "CODE", "BR", "STRONG", "EM"]);
  const norm = s => s.replace(/\s+/g, " ").trim();
  const out = { text: [], block: [], attr: [] };
  const roots = [document.getElementById("app"), document.getElementById("modal"), document.getElementById("ticker"), document.getElementById("offline")].filter(Boolean);
  const visit = el => {
    if (["SCRIPT", "STYLE", "SVG", "svg", "TEXTAREA"].includes(el.tagName)) return;
    for (const a of ["placeholder", "aria-label", "title", "alt"]) if (el.getAttribute && el.getAttribute(a) && /[a-z]{2}/i.test(el.getAttribute(a))) out.attr.push(norm(el.getAttribute(a)));
    const kids = [...el.childNodes], hasText = kids.some(n => n.nodeType === 3 && /[a-z]{2}/i.test(n.nodeValue)), hasInline = kids.some(n => n.nodeType === 1 && INLINE.has(n.tagName)), hasBlock = kids.some(n => n.nodeType === 1 && !INLINE.has(n.tagName));
    if (hasText && hasInline && !hasBlock && !el.classList.contains("chips")) { out.block.push(norm(el.innerHTML)); return; }
    for (const n of kids) { if (n.nodeType === 3) { const v = norm(n.nodeValue); if (/[a-z]{2}/i.test(v)) out.text.push(v); } else if (n.nodeType === 1) visit(n); }
  };
  roots.forEach(visit);
  return out;
};
(async () => {
  const b = await chromium.launch({ channel: "chromium" });
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
  await c.route("https://jfchjsvjqwqxwnvstbss.supabase.co/**", r => r.abort());
  const p = await c.newPage(); p.on("dialog", d => d.accept());
  const all = { text: new Set(), block: new Set(), attr: new Set() };
  const snap = async () => { await p.waitForTimeout(250); const o = await p.evaluate(COLLECT); for (const k of Object.keys(all)) o[k].forEach(x => all[k].add(x)); };
  const go = async h => { await p.goto(U + "#/" + h); await snap(); };
  await p.goto(U + "__blank");
  const now = Date.now(), day = 86400000, dk = t => new Date(t).toISOString().slice(0, 10);
  await p.evaluate(([now, day]) => {
    const dk = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
    const usage = {}; for (let i = 0; i < 10; i++) usage[dk(now - i * day)] = { apps: { instagram: 90, whatsapp: 40, youtube: 30 }, u: 1 };
    localStorage.setItem("pause.v1", JSON.stringify({ onboarded: false, profile: { name: "A" }, usage, limits: { instagram: 60 }, notes: [{ ts: now, text: "x" }], goals: [{ id: "g1", emoji: "🧪", title: "Chem", target: 120 }], tasks: [{ id: "t1", text: "x", done: false, date: "2000-01-01" }], decks: [{ id: "d1", name: "Bio", emoji: "🔬", cards: [{ id: "c1", f: "q", b: "a", box: 0, due: 0 }, { id: "c2", f: "q", b: "a", box: 5, due: now + day }] }], sleepLog: [{ start: now - 9 * 3600000, end: now - 3600000 }], focus: [{ ts: now, min: 25, kind: "pomo" }], why: "w" }));
  }, [now, day]);
  for (let i = 0; i < 5; i++) await go("onboard/" + i);
  await p.goto(U + "__blank"); await p.evaluate(() => { const s = JSON.parse(localStorage.getItem("pause.v1")); s.onboarded = true; localStorage.setItem("pause.v1", JSON.stringify(s)); });
  await go(""); await p.evaluate(() => { document.querySelector("details.more").open = true; }); await snap();
  const routes = ["pause", "mood", "calm", "help", "notes", "talk", "lock", "settings", "me", "study", "pomo", "goals", "cards", "cards/d1", "garden", "sleep", "usage", "insights", "achievements", "limits", "tour", "helps", "do", "focus", "play", "challenges", "read", "safe", "night", "week", "privacy", "guide", "install", "signin", "signup", "account", "people", "mod", "scroll", "challenge/n1"];
  for (const r of routes) await go(r);
  for (const id of ["scams", "hacked", "privacy", "content", "harass", "notif", "compare", "tools"]) await go("safe/" + id);
  for (const g of ["Move", "Create", "Learn", "Connect", "Calm"]) { await p.goto(U + "#/challenges"); await p.click(`button:text-is("${g}")`); await snap(); }
  for (const id of ["m1", "m2", "m3", "m4", "m5", "c1", "c2", "c3", "c4", "c5", "l1", "l2", "l3", "l4", "l5", "n1", "n2", "n3", "n4", "n5", "a1", "a2", "a3", "a4", "a5"]) await go("challenge/" + id);
  // interactive states
  await go("pause"); await p.click("button:has-text('Study')"); await snap(); await p.click("button:has-text('Lonely')"); await snap(); await p.click("button:has-text('Stressed')"); await snap();
  for (const i of ["Message someone", "Relax", "Just bored", "Not sure"]) { await p.click(`button:has-text('${i}')`); await snap(); }
  await go("mood"); await p.click("[role=radio]:has-text('Stormy')"); await p.fill("#mstr", "5"); await p.locator("#mstr").dispatchEvent("input"); await p.click("[data-act=moodSave]"); await snap();
  await go("notes"); await p.click("button:text-is('Share…')"); await snap(); await p.keyboard.press("Escape"); await p.click("button:text-is('Delete')"); await snap(); await p.keyboard.press("Escape");
  await go("lock"); await p.click("text=Set a PIN"); await snap(); for (const k of "1111") await p.click(`.keypad button[data-arg="${k}"]`); await snap(); for (const k of "1111") await p.click(`.keypad button[data-arg="${k}"]`); await snap();
  await p.click("[data-act=quickLock]"); await snap(); for (const k of "2222") await p.click(`.keypad button[data-arg="${k}"]`); await snap(); await p.click("text=Forgot PIN?"); await snap(); await p.keyboard.press("Escape");
  for (const k of "1111") await p.click(`.keypad button[data-arg="${k}"]`).catch(() => {});
  await go("lock"); await p.click("text=Turn app lock off"); await snap(); await p.keyboard.press("Escape");
  await go("help"); await p.click("summary:has-text('5-4-3-2-1')"); await snap();
  await go("calm"); await p.click("text=Start"); await p.waitForTimeout(500); await snap(); await p.click("[data-act=calmStop]");
  await go("read"); await p.click("button:text-is('Start')"); for (let i = 0; i < 12; i++) { await snap(); const n = p.locator("[data-act=nextBite]"); if (!(await n.count())) break; await n.click(); } await snap();
  // all bites: render every card text
  await p.evaluate(() => { localStorage.setItem("__bites", "1"); });
  await go("focus"); await p.click("button:text-is('Custom')"); await snap(); await p.click("text=Start 30m focus"); await snap(); await p.click("text=Pause session"); await snap(); await p.click("text=End session");
  await go("play"); await p.click("button:text-is('Start')"); await snap(); await p.click("text=Return to Do");
  await go(""); await p.click("details.more > summary"); await p.click("text=Remind me in 10 minutes"); await snap(); await p.click("text=Return to Home");
  await go("pomo"); await p.click("text=Start focusing"); await snap(); await p.click("text=⏸️ Pause"); await snap(); await p.click("text=⏭️ Skip"); await snap(); await p.click("[data-act=pomoGo]"); await snap(); await p.click("text=⏭️ Skip"); await snap(); await p.click("text=Stop for now");
  await go("cards/d1"); await p.click("summary:has-text('Add many')"); await snap(); await p.click("a:has-text('Review')"); await snap(); await p.click("button.flip"); await snap(); await p.click("button.r2"); await snap();
  await go("cards"); await p.click("text=Try a sample deck").catch(() => {}); await snap();
  await go("limits"); await p.click("text=Edit apps"); await snap();
  await go("usage"); await p.click("summary:has-text('limits')"); await snap();
  await go("sleep"); await p.click("text=I'm going to sleep"); await snap(); await p.click("button:has-text('Rain')"); await snap(); await p.click("text=⏹️ Stop"); await p.click("text=Cancel");
  await go("signin"); await p.click("button:text-is('Sign in')"); await snap(); await p.click("text=Forgot password?"); await snap();
  await go("signup"); await p.click("button:text('Create account')"); await snap();
  await go("people"); await snap(); await p.click("text=I agree").catch(() => {}); await snap(); await p.click("[role=radio], .chips button >> nth=0").catch(() => {}); await snap();
  await go("mod"); await p.fill("#mp", "x").catch(() => {}); await snap();
  const out = { text: [...all.text].sort(), block: [...all.block].sort(), attr: [...all.attr].sort() };
  // also: strings passed to toast(), confirm(), dialog() and ticker steps, straight from the source
  const src = ["app.js", "study.js", "wellbeing.js", "insights.js", "auth.js", "people.js", "reminders.js", "calm.js", "ux.js"].map(f => fs.readFileSync(path.join(__dirname, "..", f), "utf8")).join("\n");
  const lits = new Set(); for (const m of src.matchAll(/(?:toast|confirm|title:|label:|msg = )\s*\(?\s*["`]([^"`$]{3,200})["`]/g)) lits.add(m[1]);
  for (const m of src.matchAll(/\[\s*("[^"\]]{4,80}…"(?:\s*,\s*"[^"\]]{4,80}…")*)\s*\]/g)) for (const x of m[1].matchAll(/"([^"]+)"/g)) lits.add(x[1]);
  out.source = [...lits].sort();
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
