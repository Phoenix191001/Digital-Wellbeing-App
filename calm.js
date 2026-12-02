// Mood Weather check-in, "Calm down now" breathing, the crisis pathway (Need help now?), app lock (PIN + biometrics),
// the Calm Plant and the daily pick. Built around Don Norman's principles: labelled actions, instant warm feedback,
// low-stigma metaphors, chunky controls, coral red only for crisis, left→right mapping (stormy → sunny), and privacy constraints.
import { COUNSELOR, CRISIS } from "./content.js";
import { loc, trUI } from "./i18n.js";

export const WEATHER = [["stormy", "⛈️"], ["rainy", "🌧️"], ["cloudy", "⛅"], ["sunny", "☀️"]]; // low → high, left → right
const LEGACY = { "😄": "sunny", "🙂": "sunny", "😐": "cloudy", "😔": "rainy", "😣": "stormy" };
export const weatherOf = v => (WEATHER.some(w => w[0] === v) ? v : LEGACY[v] || null);
export const weatherEmoji = v => (WEATHER.find(w => w[0] === weatherOf(v)) || [, "·"])[1];
const PHASES = [["b_in", 4], ["b_hold", 4], ["b_out", 4]]; // In 4 · Hold 4 · Out 4
const CRISIS_WORDS = [
  /\bsuicid(e|al)\b/, /\bkill(ing)?\s+my\s*self\b/, /\bend\s+(it\s+all|my\s+life)\b/, /\b(hurt|harm|cut)(ting)?\s+my\s*self\b/, /\bself[\s-]?harm/,
  /\b(want|wanna|going)\s+to\s+die\b/, /\bwanna\s+die\b/, /\bdon'?t\s+want\s+to\s+(live|be\s+alive)\b/, /\bno\s+reason\s+to\s+live\b/, /\bbetter\s+off\s+dead\b/,
  /\btake\s+my\s+own\s+life\b/, /\bkhud\s*kushi\b/, /\bmarna\s+chah(ta|ti)\b/, /\bjaan\s+de\s+(dun|doon)\b/, /خودکشی/, /مرنا\s*چاہت/,
];
export const isCrisisText = t => CRISIS_WORDS.some(r => r.test(String(t).toLowerCase().replace(/[‘’`]/g, "'")));

export function initCalm(c) {
  const { esc, render, go, toast, today, t } = c;
  const S = () => c.S;
  let mood = { w: null, n: 3, saved: null }, breath = null, pinBuf = "", pinMsg = "", setupStep = null, setupFirst = "", locked = !!(S().lock && S().lock.on);
  const dkey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const vib = p => { try { if (S().settings.haptics !== false && navigator.vibrate) navigator.vibrate(p); } catch { /* ignore */ } };
  const reduce = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rtl = () => (S().settings.lang === "ur" ? ' dir="rtl" lang="ur"' : "");

  /* ---------- Calm Plant: grows with each day you check in or calm down; missed days only pause it ---------- */
  const STAGES = [[0, "🌰", "Seed"], [1, "🌱", "Sprout"], [3, "🌿", "Growing"], [6, "🪴", "Leafy"], [10, "🌳", "Strong"], [15, "🌸", "Blooming"]];
  function plant() {
    const days = new Set([...Object.keys(S().mood), ...S().calmLog.map(x => dkey(new Date(x.ts)))]).size;
    let i = 0; while (i + 1 < STAGES.length && days >= STAGES[i + 1][0]) i++;
    const next = STAGES[i + 1], pct = next ? ((days - STAGES[i][0]) / (next[0] - STAGES[i][0])) * 100 : 100;
    return { days, e: STAGES[i][1], name: t("st_" + STAGES[i][2].toLowerCase()), pct, toNext: next ? next[0] - days : 0 };
  }
  const moodStreak = () => { let n = 0; const d = new Date(); if (!S().mood[dkey(d)]) d.setDate(d.getDate() - 1); while (S().mood[dkey(d)] && n < 400) { n++; d.setDate(d.getDate() - 1); } return n; };
  function pick() {
    const h = new Date().getHours(), last = weatherOf(S().mood[today()]) || (() => { const d = new Date(); d.setDate(d.getDate() - 1); return weatherOf(S().mood[dkey(d)]); })();
    if (h >= 21 || h < 4) return ["🌙", t("pick_wind"), "#/night"];
    if (last === "stormy" || last === "rainy") return ["🫧", t("pick_breath"), "#/calm"];
    return [["🫧", t("pick_breath"), "#/calm"], ["🚶", t("pick_walk"), "#/challenge/m1"], ["🍅", t("pick_focus"), "#/pomo"]][Math.floor(Date.now() / 86400000) % 3];
  }

  /* ---------- Home: 3 primary actions + 1 daily pick (Hick's law) ---------- */
  function homeTop() {
    const p = pick(), pl = plant();
    return `<div${rtl()}><a class="card btn block pick" href="${p[2]}"><span class="fi">${p[0]}</span><span class="grow"><small>${t("today")} · ✨</small><b>${p[1].replace(/^[^:]+:\s*/, "")}</b></span><span class="chev" aria-hidden="true">›</span></a>
    <div class="primary3" role="list">
      <a role="listitem" class="card btn block act" href="#/mood"><span class="fi mint">⛅</span><span class="grow"><b>${t("checkin")}</b><small>${t("checkin_sub")}</small></span><span class="chev" aria-hidden="true">›</span></a>
      <a role="listitem" class="card btn block act" href="#/calm"><span class="fi mint">🫧</span><span class="grow"><b>${t("calm")}</b><small>${t("calm_sub")}</small></span><span class="chev" aria-hidden="true">›</span></a>
      <a role="listitem" class="card btn block act" href="#/talk"><span class="fi mint">💬</span><span class="grow"><b>${t("talk")}</b><small>${t("talk_sub")}</small></span><span class="chev" aria-hidden="true">›</span></a>
    </div>
    <a class="card btn block plantcard" href="#/mood" aria-label="${t("plant")}: ${pl.name}, ${pl.days} check-in days"><span class="plant" aria-hidden="true">${pl.e}</span><span class="grow"><b>${t("plant")} · ${pl.name}</b><small>${t("plant_sub")}</small><span class="progress"><i style="width:${pl.pct}%"></i></span></span></a></div>`;
  }

  /* ---------- Mood Weather ---------- */
  function moodPage() {
    if (mood.saved) {
      const heavy = (mood.saved.w === "stormy" || mood.saved.w === "rainy") && mood.saved.n >= 4, n = moodStreak(), pl = plant();
      return `${c.header(t("checkin"), "#/")}<div${rtl()}><div class="card center saved" role="status"><div class="emoji-xl">${weatherEmoji(mood.saved.w)}</div><h2>${n >= 2 ? t("saved_streak", { n }) : t("saved")}</h2>
        <p class="mute">${pl.e} ${t("plant")} · ${pl.name}</p></div>
        ${heavy ? `<div class="card soft"><p>${t("heavy")}</p><div class="row"><a class="btn primary" href="#/calm">🫧 ${t("calm")}</a><a class="btn" href="#/talk">💬 ${t("talk")}</a></div></div>` : ""}
        <a class="card btn block feature" href="#/notes"><span class="fi">🔒</span><span class="grow"><b>${t("diary")}</b><small>${t("only_you")}</small></span><span class="chev" aria-hidden="true">›</span></a>
        <button class="ghost wide" data-act="moodAgain">Check in again</button></div>`;
    }
    const lbl = ["", t("little"), "", "", "", t("lot")];
    return `${c.header(t("checkin"), "#/")}<div${rtl()}><h2>${t("mood_q")}</h2>
      <div class="weather" role="radiogroup" aria-label="${t("mood_q")}">${WEATHER.map(([k, e]) => `<button role="radio" aria-checked="${mood.w === k}" class="${mood.w === k ? "on" : ""}" data-act="moodPick" data-arg="${k}"><span aria-hidden="true">${e}</span>${t(k)}</button>`).join("")}</div>
      <div class="card"><label for="mstr">${t("strength")}</label>
        <input id="mstr" class="chunky" type="range" min="1" max="5" step="1" value="${mood.n}" data-moodn="1" aria-valuetext="${mood.n} of 5">
        <div class="scale" aria-hidden="true"><span>${t("little")}</span><span>${t("lot")}</span></div></div>
      <button class="primary wide" data-act="moodSave" ${mood.w ? "" : "disabled"}>${t("save")}</button>
      <p class="mute center">${mood.w ? "" : "Pick a weather to save."} 🔒 ${t("only_you")}</p></div>`;
  }

  /* ---------- Breathing ring (Calm down now, and inside the crisis flow) ---------- */
  function ringHTML(id) {
    return `<div class="breath" id="${id}" aria-live="polite"><div class="bring"><i></i></div><div class="bphase"><b class="ph">${t("b_in")}</b><small class="pl">In 4 · Hold 4 · Out 4</small></div></div>`;
  }
  function startBreath(id, minutes, onDone) {
    stopBreath();
    const total = Math.round(minutes * 60) * 1000, endAt = Date.now() + total;
    breath = { id, endAt, i: -1, timer: null, onDone };
    const step = () => {
      const el = document.getElementById(id); if (!breath || !el) return stopBreath();
      if (Date.now() >= breath.endAt) { const cb = breath.onDone; stopBreath(); return cb && cb(); }
      breath.i = (breath.i + 1) % PHASES.length; const [k, secs] = PHASES[breath.i];
      el.dataset.phase = k; el.querySelector(".ph").textContent = t(k);
      const ring = el.querySelector(".bring i");
      if (!reduce()) { ring.style.transitionDuration = `${secs}s`; ring.style.transform = k === "b_out" ? "scale(.55)" : "scale(1)"; }
      const left = Math.max(0, Math.ceil((breath.endAt - Date.now()) / 1000)), pl = el.querySelector(".pl"); if (pl) pl.textContent = trUI(`${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")} left`);
      vib(k === "b_hold" ? 15 : 35);
      breath.timer = setTimeout(step, secs * 1000);
    };
    step();
  }
  function stopBreath() { if (breath && breath.timer) clearTimeout(breath.timer); breath = null; }
  let calmMin = 2, calmState = "idle";
  function calmPage() {
    if (calmState === "done") return `${c.header(t("calm"), "#/")}<div class="screen"${rtl()}><div class="emoji-xl">${plant().e}</div><h1>${t("calm_done")}</h1><p class="mute">${calmMin} min · ${new Date().toLocaleTimeString(loc(), { hour: "numeric", minute: "2-digit" })}</p>
      <a class="btn primary wide" href="#/mood">⛅ ${t("checkin")}</a><a class="btn wide" href="#/">${t("home")}</a></div>`;
    return `${c.header(t("calm"), "#/")}<div${rtl()}>${ringHTML("calmring")}
      ${calmState === "run" ? `<button class="wide" data-act="calmStop">${t("stop")}</button>` : `<div class="chips center" role="group" aria-label="Minutes">${[1, 2, 3].map(m => `<button class="${calmMin === m ? "on" : ""}" aria-pressed="${calmMin === m}" data-act="calmMin" data-arg="${m}">${m} min</button>`).join("")}</div>
      <button class="primary wide" data-act="calmStart">▶ ${t("start")}</button>`}
      <p class="mute center">Follow the circle: it grows as you breathe in, holds, and shrinks as you breathe out.</p></div>`;
  }

  /* ---------- Crisis pathway: Detect → Respond → Connect ---------- */
  function helpPage() {
    const tr = S().trusted || {}, from = S().flags.crisisFrom;
    const tel = n => String(n).replace(/[^\d+]/g, "");
    return `${c.header(t("help_title"), "#/")}<div${rtl()}>
      ${from ? `<div class="card soft" role="alert"><b>It sounds like things feel really heavy right now.</b> Thank you for writing it down. Let's take this one step at a time.</div>` : ""}
      <div class="card center helpcalm"><p><b>${t("help_breathe")}</b></p>${ringHTML("helpring")}
        <details><summary>Or try 5-4-3-2-1 grounding</summary><p>Name <b>5</b> things you can see, <b>4</b> you can touch, <b>3</b> you can hear, <b>2</b> you can smell, and <b>1</b> you can taste.</p></details></div>
      <h2>${t("help_connect")}</h2>
      ${tr.phone ? `<div class="card"><b>${esc(tr.name || "Trusted person")}</b><div class="row" style="margin-top:10px"><a class="btn primary" href="tel:${tel(tr.phone)}">📞 ${t("call")}</a><a class="btn" href="sms:${tel(tr.phone)}?&body=${encodeURIComponent(CRISIS.sms)}">💬 ${t("text")}</a></div><button class="ghost wide" data-act="trustedEdit">Change trusted person</button></div>`
        : `<form class="card" data-act="trustedSave"><b>Add a trusted person</b><p class="mute">A friend, family member or teacher you can call in one tap. Saved only on this phone.</p>
          <label for="trn">Name</label><input id="trn" type="text" maxlength="40" autocomplete="off"><label for="trp">Phone number</label><input id="trp" type="tel" inputmode="tel" maxlength="20" autocomplete="off">
          <button class="primary wide" type="submit">Save</button></form>`}
      <div class="card"><b>Campus counselor · ${esc(COUNSELOR.name)}</b>${COUNSELOR.phone ? `<div class="row" style="margin-top:10px"><a class="btn" href="tel:${tel(COUNSELOR.phone)}">📞 ${t("call")}</a>${COUNSELOR.email ? `<a class="btn" href="mailto:${esc(COUNSELOR.email)}">✉️ Email</a>` : ""}</div>` : `<p class="mute">${COUNSELOR.contact ? esc(COUNSELOR.contact) : "Ask at your campus student office for his room and timings."}</p>`}</div>
      <div class="card crisisbox"><p><b>${t("danger")}</b></p>${CRISIS.emergency.map(e => `<a class="btn crisis wide" href="tel:${tel(e.tel)}">📞 ${esc(e.label)} · ${esc(e.tel)}</a>`).join("")}</div>
      <a class="card btn block feature" href="#/talk"><span class="fi">💬</span><span class="grow"><b>More ways to reach someone</b><small>Message a friend, counselor details</small></span><span class="chev" aria-hidden="true">›</span></a>
      <p class="mute center">سكون is not a counselor and cannot diagnose. Reaching out is a strong thing to do.</p></div>`;
  }

  /* ---------- App lock (privacy screen for shared phones) ---------- */
  const enc = new TextEncoder(), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
  const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (s.length % 4)) % 4)), ch => ch.charCodeAt(0));
  const hashPin = async (pin, salt) => hex(await crypto.subtle.digest("SHA-256", enc.encode(salt + ":" + pin)));
  const bioAvailable = async () => { try { return !!(window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); } catch { return false; } };
  let bioOK = false; bioAvailable().then(v => { bioOK = v; });
  function keypad(act) {
    return `<div class="pindots" dir="ltr" aria-hidden="true">${[0, 1, 2, 3].map(i => `<i class="${i < pinBuf.length ? "on" : ""}"></i>`).join("")}</div><p class="sr-only" aria-live="polite">${pinBuf.length} of 4 digits entered</p>
      <div class="keypad" dir="ltr">${["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"].map(k => k ? `<button type="button" data-act="${act}" data-arg="${k}" aria-label="${k === "⌫" ? "Delete digit" : k}">${k}</button>` : "<span></span>").join("")}</div>`;
  }
  function lockScreen() {
    return `<div class="lockscr"${rtl()}><div class="lockic" aria-hidden="true">🔒</div><h1>${t("locked")}</h1><p class="mute">${t("enter_pin")}</p>
      ${pinMsg ? `<p class="warnmsg" role="alert">${pinMsg}</p>` : ""}${keypad("pinKey")}
      ${S().lock.bio && bioOK ? `<button class="wide" data-act="bioUnlock"><bdi>👆 ${t("bio")}</bdi></button>` : ""}
      <button class="ghost wide" data-act="forgotPin" dir="ltr">Forgot PIN?</button></div>`;
  }
  function lockSetup() {
    const L = S().lock;
    if (setupStep) return `${c.header("App lock", "#/settings")}<div class="center"><p><b>${setupStep === 1 ? "Choose a 4-digit PIN" : "Enter it again to confirm"}</b></p>${pinMsg ? `<p class="warnmsg" role="alert">${pinMsg}</p>` : ""}${keypad("pinSetKey")}
      <button class="ghost wide" data-act="pinSetCancel">Cancel</button></div>`;
    return `${c.header("App lock 🔒", "#/settings")}
      <div class="card"><p>${L.on ? "✅ <b>App lock is on.</b> سكون asks for your PIN when you open it and locks again when you leave it." : "Lock سكون with a PIN so people who share your phone can't open your diary, moods or notes."}</p>
      <p class="mute">This is a privacy screen for shared phones. If you forget the PIN, you can reset the app (local data is removed).</p></div>
      ${L.on ? `${bioOK ? `<div class="sgroup"><div class="srow2"><span class="sic">👆</span><span class="stx"><b>${t("bio")}</b><small>${L.bio ? "On" : "Unlock with your fingerprint or face"}</small></span>${L.bio ? '<button class="ghost smallbtn" data-act="bioOff">Turn off</button>' : '<button class="ghost smallbtn" data-act="bioOn">Turn on</button>'}</div></div>` : ""}
        <button class="wide" data-act="pinChange">Change PIN</button><button class="ghost wide" data-act="lockOff">Turn app lock off</button>`
      : `<button class="primary wide" data-act="pinChange">Set a PIN</button>`}`;
  }

  /* ---------- actions ---------- */
  const actions = {
    moodPick: a => { mood.w = a; vib(10); render(); },
    moodSave: () => {
      if (!mood.w) return;
      const ts = Date.now(), entry = { ts, w: mood.w, n: mood.n };
      S().moodLog.push(entry); S().mood[today()] = mood.w; // optimistic: UI updates now, backup syncs in the background
      mood.saved = entry; c.save(); vib([20, 40, 20]); render();
    },
    moodAgain: () => { mood = { w: null, n: 3, saved: null }; render(); },
    calmMin: a => { calmMin = +a; render(); },
    calmStart: () => { calmState = "run"; render(); startBreath("calmring", calmMin, () => { S().calmLog.push({ ts: Date.now(), min: calmMin }); calmState = "done"; c.save(); vib([30, 60, 30]); render(); }); },
    calmStop: () => { stopBreath(); calmState = "idle"; render(); },
    trustedSave: () => { const n = document.getElementById("trn").value.trim().slice(0, 40), p = document.getElementById("trp").value.trim(); if (!/^\+?[\d\s()-]{6,20}$/.test(p)) return toast("Please enter a phone number."); S().trusted = { name: n, phone: p }; c.save(); render(); toast("Saved on this phone 💚"); },
    trustedEdit: () => { S().trusted = {}; c.save(); render(); },
    pinKey: async a => {
      if (a === "⌫") { pinBuf = pinBuf.slice(0, -1); return render(); }
      if (pinBuf.length >= 4) return; pinBuf += a; pinMsg = ""; render();
      if (pinBuf.length === 4) {
        const ok = (await hashPin(pinBuf, S().lock.salt)) === S().lock.hash; pinBuf = "";
        if (ok) { locked = false; pinMsg = ""; vib(15); render(); } else { pinMsg = t("wrong_pin"); vib([60, 40, 60]); render(); }
      }
    },
    bioUnlock: async () => {
      try {
        await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), allowCredentials: [{ type: "public-key", id: unb64u(S().lock.bio) }], userVerification: "required", timeout: 60000 } });
        locked = false; render();
      } catch { pinMsg = "Fingerprint / Face ID didn't work. Use your PIN."; render(); }
    },
    forgotPin: async () => {
      const v = await c.dialog({ title: "Forgot your PIN?", body: "<p>For your privacy, the only way to remove a forgotten PIN is to reset سكون on this phone. This deletes the data stored here. If you have an account, you can sign in again afterwards to restore your backup.</p>", actions: [{ label: "Keep trying", value: null, kind: "primary" }, { label: "Reset سكون on this phone", value: "reset", kind: "ghost" }] });
      if (v === "reset") c.resetLocal();
    },
    pinChange: () => { setupStep = 1; setupFirst = ""; pinBuf = ""; pinMsg = ""; render(); },
    pinSetCancel: () => { setupStep = null; pinBuf = ""; pinMsg = ""; render(); },
    pinSetKey: async a => {
      if (a === "⌫") { pinBuf = pinBuf.slice(0, -1); return render(); }
      if (pinBuf.length >= 4) return; pinBuf += a; pinMsg = ""; render();
      if (pinBuf.length < 4) return;
      if (setupStep === 1) { setupFirst = pinBuf; pinBuf = ""; setupStep = 2; return render(); }
      if (pinBuf !== setupFirst) { pinBuf = ""; setupStep = 1; pinMsg = "Those didn't match. Let's try again."; return render(); }
      const salt = [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, "0")).join("");
      S().lock = { on: true, salt, hash: await hashPin(pinBuf, salt), bio: (S().lock && S().lock.bio) || "" }; pinBuf = ""; setupStep = null; c.saveLocal(); toast("App lock is on 🔒"); if (!S().onboarded) go("#/onboard/4"); else render();
    },
    lockOff: async () => {
      const v = await c.dialog({ title: "Turn app lock off?", body: "<p>Anyone who opens سكون on this phone will be able to see your diary and moods.</p>", actions: [{ label: "Keep it on", value: null, kind: "primary" }, { label: "Turn off", value: "off", kind: "ghost" }] });
      if (v === "off") { S().lock = { on: false, salt: "", hash: "", bio: "" }; c.saveLocal(); render(); }
    },
    bioOn: async () => {
      try {
        const cred = await navigator.credentials.create({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), rp: { name: "سكون" }, user: { id: crypto.getRandomValues(new Uint8Array(16)), name: "sukoon", displayName: "سكون" }, pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }], authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "discouraged" }, timeout: 60000 } });
        S().lock.bio = b64u(cred.rawId); c.saveLocal(); render(); toast("Fingerprint / Face ID is on 👆");
      } catch { toast("Couldn't set up fingerprint / Face ID on this device."); }
    },
    bioOff: () => { S().lock.bio = ""; c.saveLocal(); render(); },
    quickLock: () => { if (S().lock && S().lock.on) { locked = true; pinBuf = ""; render(); } else { go("#/lock"); toast("Set a PIN first to use the quick lock."); } },
  };
  document.addEventListener("input", e => { if (e.target.dataset && e.target.dataset.moodn) { mood.n = +e.target.value; e.target.setAttribute("aria-valuetext", `${mood.n} of 5`); vib(5); } });
  // Re-lock the moment سكون goes to the background (shared phones).
  document.addEventListener("visibilitychange", () => { if (document.hidden && S().lock && S().lock.on) { locked = true; pinBuf = ""; render(); } });
  // Leaving a screen stops its breathing timer; arriving starts it where needed.
  window.addEventListener("hashchange", () => {
    const r = location.hash;
    if (!r.startsWith("#/calm")) { if (breath && breath.id === "calmring") stopBreath(); calmState = "idle"; }
    if (!r.startsWith("#/mood")) mood.saved = null;
    if (r.startsWith("#/help")) setTimeout(() => startBreath("helpring", 1.5), 60); // grounding starts immediately
    else if (breath && breath.id === "helpring") stopBreath();
    if (!r.startsWith("#/help") && S().flags.crisisFrom) { delete S().flags.crisisFrom; c.saveLocal(); }
  });
  const isLocked = () => locked && !!(S().lock && S().lock.on);
  if (location.hash.startsWith("#/help")) setTimeout(() => startBreath("helpring", 1.5), 120);

  return {
    routes: { mood: moodPage, calm: calmPage, help: helpPage, lock: lockSetup }, tabs: { mood: "", calm: "", help: "", lock: "me" },
    actions, homeTop, plant, isLocked, lockScreen, moodStreak,
  };
}
