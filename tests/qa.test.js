// QA audit from the UX/UI redesign blueprint (section 6), run at 360×800 and 390×844.
// Needs: PORT=8124 node tests/server.js   Writes docs/report/qa-results.json (used by the Word report).
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const U = "http://localhost:8124/", SB = "https://jfchjsvjqwqxwnvstbss.supabase.co";
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const results = []; let failed = 0;
const rec = (domain, vp, name, pass, detail = "") => { results.push({ domain, viewport: vp, check: name, pass, detail }); console.log(`${pass ? "PASS" : "FAIL"} [${vp}] ${domain}: ${name}${detail ? " — " + detail : ""}`); if (!pass) failed++; };
const SCREENS = ["", "mood", "calm", "help", "notes", "pause", "talk", "lock", "settings", "me", "study", "pomo", "cards", "goals", "garden", "sleep", "usage", "insights", "achievements", "limits", "safe", "do", "read", "focus", "install", "night", "week", "privacy", "people", "signin"];

async function fresh(b, vp, extra = {}) {
  const c = await b.newContext({ viewport: { width: vp[0], height: vp[1] }, serviceWorkers: "block", hasTouch: true, ...extra });
  const p = await c.newPage(); p.__errs = [];
  p.on("pageerror", e => p.__errs.push(e.message)); p.on("dialog", d => d.accept());
  await p.goto(U + "__blank");
  await p.evaluate(() => localStorage.setItem("pause.v1", JSON.stringify({ onboarded: true, profile: { name: "Ayesha" }, notes: [{ ts: Date.now() - 3600000, text: "A long day, but okay." }], decks: [{ id: "d1", name: "Bio", emoji: "🔬", cards: [{ id: "c1", f: "q", b: "a", box: 0, due: 0 }] }], goals: [{ id: "g1", emoji: "🧪", title: "Chemistry", target: 120 }], usage: { [new Date().toISOString().slice(0, 10)]: { apps: { instagram: 45 }, u: 1 } } })));
  return { c, p };
}

// Interactive targets on the visible screen and their geometry
const TARGETS = () => {
  const sel = "button, a[href], select, textarea, summary, [role=radio], input:not([type=hidden]):not([type=checkbox]):not([type=radio]), label.sw, label.check";
  const fixedTop = Math.min(...[...document.querySelectorAll(".needhelp, nav.tabs")].map(e => e.getBoundingClientRect().top).filter(Boolean), innerHeight);
  return [...document.querySelectorAll(sel)].filter(el => {
    if (el.closest("label.sw") && el.tagName === "INPUT") return false;                // the switch's label is the target
    if (el.closest("p, li, small, .mute, blockquote") && el.tagName === "A" && !el.classList.contains("btn")) return false; // inline text links (WCAG 2.5.8 exception)
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none" && (el.offsetParent !== null || cs.position === "fixed");
  }).map(el => { const r = el.getBoundingClientRect(); const fixed = !!el.closest(".needhelp, nav.tabs, #ticker, #modal"); return { tag: el.tagName, label: (el.getAttribute("aria-label") || el.textContent || el.value || "").trim().slice(0, 30), x: r.left, y: r.top, w: r.width, h: r.height, fixed, visible: fixed || (r.top >= 0 && r.bottom <= fixedTop), hit: (() => { if (!(fixed || (r.top >= 0 && r.bottom <= fixedTop))) return true; const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!e && (e === el || el.contains(e) || e.closest("label") === el); })() }; });
};

(async () => {
  const b = await chromium.launch({ channel: "chromium" });
  for (const vp of [[360, 800], [390, 844]]) {
    const V = `${vp[0]}×${vp[1]}`;

    /* ---------- 1. Latency & optimistic UI (Slow 3G + offline) ---------- */
    {
      const { c, p } = await fresh(b, vp);
      // a signed-in student, so the offline queue has something to sync to
      const rows = {}; let posts = 0;
      await c.route(SB + "/**", async r => {
        const req = r.request(); if (req.url().includes("/rest/v1/pause_user_data")) { if (req.method() === "GET") return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(rows.u1 ? [rows.u1] : []) }); posts++; rows.u1 = { data: JSON.parse(req.postData()).data }; return r.fulfill({ status: 201, body: "" }); }
        return r.fulfill({ status: 200, contentType: "application/json", body: "{}" });
      });
      await p.evaluate(() => localStorage.setItem("pause.auth", JSON.stringify({ access_token: "tok", refresh_token: "r", expires_at: Date.now() + 3600000, user: { id: "u1", email: "a@b.c", name: "" } })));
      const cdp = await c.newCDPSession(p);
      await cdp.send("Network.enable"); await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 2000, downloadThroughput: 50 * 1024, uploadThroughput: 50 * 1024 }); // Slow 3G
      await p.goto(U + "#/mood"); await p.waitForSelector(".weather");
      await p.click("[role=radio]:has-text('Rainy')");
      const moodMs = await p.evaluate(() => new Promise(res => { const t0 = performance.now(); document.querySelector("[data-act=moodSave]").click(); requestAnimationFrame(() => res(document.querySelector(".saved") ? performance.now() - t0 : 9999)); }));
      rec("Latency & Optimistic UI", V, "Mood check-in updates the UI instantly on Slow 3G", moodMs < 100, `${moodMs.toFixed(1)} ms`);
      await p.goto(U + "#/notes"); await p.fill("#nt", "Tired but proud of today.");
      const diaryMs = await p.evaluate(() => new Promise(res => { const t0 = performance.now(); document.querySelector("[data-act=addNote]").click(); requestAnimationFrame(() => res([...document.querySelectorAll(".entry p")].some(e => e.textContent.includes("proud")) ? performance.now() - t0 : 9999)); }));
      rec("Latency & Optimistic UI", V, "Diary entry appears instantly on Slow 3G", diaryMs < 100, `${diaryMs.toFixed(1)} ms`);
      // network-backed request: skeleton immediately, narrated steps after 400 ms
      await p.goto(U + "#/people");
      const sk = await p.evaluate(() => !!document.querySelector(".skel"));
      const tick = await p.evaluate(() => new Promise(res => { const t0 = performance.now(), el = document.getElementById("ticker"); const iv = setInterval(() => { if (!el.hidden) { clearInterval(iv); res([performance.now() - t0, el.textContent]); } if (performance.now() - t0 > 3000) { clearInterval(iv); res([9999, ""]); } }, 20); }));
      rec("Latency & Optimistic UI", V, "Skeleton placeholders shown while community data loads", sk);
      rec("Latency & Optimistic UI", V, "Live step narration appears for a slow request", tick[0] >= 380 && tick[0] < 520, `after ${Math.round(tick[0])} ms: “${tick[1]}”`);
      // offline queue → syncs on reconnect without data loss
      await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
      await c.setOffline(true); await p.goto(U + "#/mood"); await p.waitForTimeout(150);
      const offlinePill = await p.locator("#offline").isVisible();
      await p.click("[role=radio]:has-text('Sunny')"); await p.click("[data-act=moodSave]"); await p.waitForSelector(".saved");
      const before = posts; await c.setOffline(false); await p.waitForTimeout(2500);
      const synced = rows.u1 && rows.u1.data.moodLog && rows.u1.data.moodLog.length === 2;
      rec("Latency & Optimistic UI", V, "Offline: check-in saved locally, offline notice shown", offlinePill);
      rec("Latency & Optimistic UI", V, "Reconnect: offline check-ins sync automatically, no data loss", posts > before && synced, `${rows.u1 ? rows.u1.data.moodLog.length : 0} of 2 check-ins in backup`);
      await c.close();
    }

    /* ---------- 2. Touch & ergonomics + 3. Color & contrast (every screen, light and dark) ---------- */
    for (const dark of [false, true]) {
      const { c, p } = await fresh(b, vp);
      if (dark) await p.evaluate(() => { const s = JSON.parse(localStorage.getItem("pause.v1")); s.settings = { dark: true }; localStorage.setItem("pause.v1", JSON.stringify(s)); });
      const small = [], overlap = [], covered = [], contrast = [], coral = [];
      for (const h of SCREENS) {
        await p.goto(U + "#/" + h); await p.reload(); await p.goto(U + "#/" + h); await p.waitForTimeout(350);
        if (h === "") await p.evaluate(() => { const d = document.querySelector("details.more"); if (d) d.open = true; });
        await p.waitForTimeout(80);
        if (!dark) {
          const T = await p.evaluate(TARGETS);
          T.filter(t => t.visible && (t.w < 47.5 || t.h < 47.5)).forEach(t => small.push(`#/${h} ${t.tag} “${t.label}” ${Math.round(t.w)}×${Math.round(t.h)}`));
          T.filter(t => t.visible && !t.hit).forEach(t => covered.push(`#/${h} “${t.label}”`));
          const vis = T.filter(t => t.visible);
          for (let i = 0; i < vis.length; i++) for (let j = i + 1; j < vis.length; j++) { const a = vis[i], q = vis[j]; const ox = Math.min(a.x + a.w, q.x + q.w) - Math.max(a.x, q.x), oy = Math.min(a.y + a.h, q.y + q.h) - Math.max(a.y, q.y); if (ox > 1 && oy > 1 && !(ox >= Math.min(a.w, q.w) - 1 && oy >= Math.min(a.h, q.h) - 1)) overlap.push(`#/${h} “${a.label}” × “${q.label}”`); }
        }
        await p.addScriptTag({ content: AXE });
        const v = await p.evaluate(async () => (await axe.run(document, { runOnly: ["color-contrast"], resultTypes: ["violations"] })).violations.flatMap(x => x.nodes.map(n => `${n.target[0]} (${(n.any[0] && n.any[0].data && n.any[0].data.contrastRatio) || "?"}:1)`)));
        v.forEach(x => contrast.push(`#/${h} ${x}`));
        const cr = await p.evaluate(() => [...document.querySelectorAll("body *")].filter(e => { const s = getComputedStyle(e), red = "rgb(225, 29, 72)"; return (s.backgroundColor === red || s.color === red || s.borderTopColor === red) && !e.closest(".needhelp, .crisis, .crisisbox"); }).map(e => e.className || e.tagName));
        cr.forEach(x => coral.push(`#/${h} ${x}`));
      }
      const M = dark ? "dark" : "light";
      if (!dark) {
        rec("Touch & Ergonomics", V, "All interactive targets ≥ 48×48 px", small.length === 0, small.slice(0, 6).join("; ") || `${SCREENS.length} screens`);
        rec("Touch & Ergonomics", V, "No overlapping hitboxes", overlap.length === 0, overlap.slice(0, 4).join("; "));
        rec("Touch & Ergonomics", V, "Every visible target is reachable (not covered)", covered.length === 0, covered.slice(0, 4).join("; "));
        await p.goto(U + "#/"); await p.waitForTimeout(200);
        const nh = await p.evaluate(() => { const r = document.querySelector(".needhelp").getBoundingClientRect(); return [r.top / innerHeight, r.height]; });
        rec("Touch & Ergonomics", V, "“Need help now?” sits in the bottom-third thumb zone, ≥ 52 px tall", nh[0] > 0.66 && nh[1] >= 52, `top at ${(nh[0] * 100).toFixed(0)}% of screen, ${nh[1]} px tall`);
      }
      rec("Color & Contrast", V, `WCAG AA contrast on every screen (${M} mode)`, contrast.length === 0, contrast.slice(0, 5).join("; ") || `${SCREENS.length} screens checked with axe-core`);
      rec("Color & Contrast", V, `Coral red appears only on crisis/help triggers (${M} mode)`, coral.length === 0, coral.slice(0, 4).join("; "));
      await c.close();
    }

    /* ---------- 4. Privacy & shared device ---------- */
    {
      const { c, p } = await fresh(b, vp);
      await p.goto(U + "#/lock"); await p.click("text=Set a PIN");
      for (const k of "24682468") await p.click(`.keypad button[data-arg="${k}"]`);
      await p.waitForSelector("text=App lock is on");
      await p.goto(U + "#/notes"); await p.waitForSelector(".entry");
      await p.evaluate(() => { Object.defineProperty(document, "hidden", { value: true, configurable: true }); document.dispatchEvent(new Event("visibilitychange")); Object.defineProperty(document, "hidden", { value: false, configurable: true }); });
      await p.waitForTimeout(150);
      const lockedNow = await p.locator(".lockscr").count() === 1, leaked = await p.evaluate(() => document.body.innerText.includes("A long day"));
      rec("Privacy & Shared Device", V, "Backgrounding re-locks the app immediately", lockedNow && !leaked, leaked ? "diary text visible!" : "lock screen shown, diary hidden");
      for (const k of "1111") await p.click(`.keypad button[data-arg="${k}"]`);
      const wrong = await p.locator(".lockscr").count() === 1 && await p.locator("text=didn't match").count() === 1;
      for (const k of "2468") await p.click(`.keypad button[data-arg="${k}"]`);
      await p.waitForTimeout(150);
      rec("Privacy & Shared Device", V, "Wrong PIN refused; correct PIN unlocks", wrong && await p.locator(".entry").count() >= 1);
      await p.click(".needhelp").catch(() => {});
      await p.goto(U + "#/notes"); await p.click("button:text-is('Share…')");
      const dlg = await p.evaluate(() => { const d = document.querySelector("#modal [role=dialog]"); return d ? [d.querySelector("h2").textContent, document.activeElement.textContent.trim()] : null; });
      rec("Privacy & Shared Device", V, "Sharing a diary entry needs an explicit 2-step choice (Keep private is the default)", !!dlg && dlg[1].includes("Keep private"), dlg ? `“${dlg[0]}” · focused: ${dlg[1]}` : "no dialog");
      await p.keyboard.press("Escape");
      const src = fs.readFileSync(path.join(__dirname, "..", "reminders.js"), "utf8") + fs.readFileSync(path.join(__dirname, "..", "api", "push.js"), "utf8");
      const texts = [...src.matchAll(/(title|TIMER_TEXT[^\n]*|\[)"([^"]{3,80})"/g)].map(m => m[2]).filter(s => /[a-z]/i.test(s));
      const sensitive = texts.filter(s => /anxi|depress|suicid|self-harm|mental|therapy|mood|lonel|crisis/i.test(s));
      rec("Privacy & Shared Device", V, "Lock-screen notification text is discreet", sensitive.length === 0, sensitive.join("; ") || `${texts.length} notification strings checked`);
      await c.close();
    }

    /* ---------- 5. Crisis pathway ---------- */
    {
      const { c, p } = await fresh(b, vp);
      for (const from of ["", "notes", "calm"]) {
        await p.goto(U + "#/" + from); await p.waitForTimeout(200); await p.click(".needhelp"); await p.waitForTimeout(300);
        const onHelp = await p.evaluate(() => location.hash === "#/help");
        const ph1 = await p.locator("#helpring .ph").textContent(); await p.waitForTimeout(4300); const ph2 = await p.locator("#helpring .ph").textContent();
        const emerg = await p.evaluate(() => [...document.querySelectorAll("a.crisis[href^='tel:']")].map(a => a.getAttribute("href")));
        rec("Crisis Pathway", V, `From ${from ? "#/" + from : "Home"}: 1 tap opens help with a running grounding exercise and one-tap emergency call`, onHelp && ph1 !== ph2 && emerg.length >= 1, `${ph1} → ${ph2}; ${emerg.join(", ")}`);
      }
      await p.fill("#trn", "Ammi"); await p.fill("#trp", "+92 300 1234567"); await p.click("form[data-act=trustedSave] button[type=submit]"); await p.waitForTimeout(200);
      const links = await p.evaluate(() => [...document.querySelectorAll("a[href^='tel:'], a[href^='sms:']")].map(a => a.getAttribute("href")).slice(0, 2));
      rec("Crisis Pathway", V, "Trusted person: one-tap call and SMS links work", links.some(h => h.startsWith("tel:+923001234567")) && links.some(h => h.startsWith("sms:+923001234567")), links.join(" · "));
      await p.goto(U + "#/notes"); await p.fill("#nt", "I want to end it all"); await p.click("[data-act=addNote]"); await p.waitForTimeout(300);
      const detected = await p.evaluate(() => location.hash === "#/help" && document.body.innerText.includes("really heavy"));
      rec("Crisis Pathway", V, "High-risk words in the diary open the crisis flow (Detect → Respond → Connect)", detected);
      await c.close();
    }
  }
  fs.mkdirSync(path.join(__dirname, "..", "docs", "report"), { recursive: true });
  fs.writeFileSync(path.join(__dirname, "..", "docs", "report", "qa-results.json"), JSON.stringify({ ran: new Date().toISOString(), results }, null, 2));
  console.log(`\n${results.length - failed}/${results.length} QA checks passed`); process.exitCode = failed ? 1 : 0;
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
