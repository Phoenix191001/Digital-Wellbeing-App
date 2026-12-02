// Perceived-performance helpers shared by every screen.
//  • track(promise, steps): if a network call takes longer than 400 ms (Doherty threshold), a one-line
//    status ticker narrates the real steps ("Checking your post is safe…") until it finishes.
//  • skeleton(n): placeholder cards with the same geometry as the content they stand in for.
//  • dialog({...}): accessible confirmation modal (used before sharing or deleting private things).
//  • offline pill: tells people their data is still saved on the phone when the network drops.
import { trUI, isUr, translateTree } from "./i18n.js";

const DOHERTY_MS = 400, STEP_MS = 900;
let tickerTimer = null, stepTimer = null, active = 0;

function ticker() { return document.getElementById("ticker"); }
export function track(promise, steps = ["Working on it…"]) {
  active++;
  const el = ticker(); let i = 0, shown = false;
  clearTimeout(tickerTimer); clearInterval(stepTimer);
  tickerTimer = setTimeout(() => {
    if (!el) return; shown = true; el.hidden = false; el.textContent = trUI(steps[0]);
    stepTimer = setInterval(() => { i = Math.min(i + 1, steps.length); el.textContent = trUI(i < steps.length ? steps[i] : "Almost ready…"); }, STEP_MS);
  }, DOHERTY_MS);
  const done = () => { active--; if (active > 0) return; clearTimeout(tickerTimer); clearInterval(stepTimer); if (el && shown) { el.textContent = trUI("Done ✓"); setTimeout(() => { if (!active) el.hidden = true; }, 500); } else if (el) el.hidden = true; };
  return Promise.resolve(promise).then(v => { done(); return v; }, e => { done(); throw e; });
}

export const skeleton = (n = 3, tall = false) => `<div aria-busy="true" aria-label="Loading">${Array.from({ length: n }, () => `<div class="card skel ${tall ? "tall" : ""}"><i></i><i></i><i class="short"></i></div>`).join("")}</div>`;

// Promise-based modal. options: { title, body (html), actions: [{ label, value, kind }] } → resolves to the chosen value (or null).
export function dialog({ title, body, actions }) {
  return new Promise(resolve => {
    const host = document.getElementById("modal"), prev = document.activeElement;
    host.innerHTML = `<div class="scrim" data-close></div><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="dlg-t"><h2 id="dlg-t">${title}</h2><div class="dlg-body">${body || ""}</div>
      <div class="dlg-actions">${actions.map((a, i) => `<button type="button" class="${a.kind || ""} wide" data-v="${i}">${a.label}</button>`).join("")}</div></div>`;
    if (isUr()) translateTree(host);
    host.hidden = false;
    const close = v => { host.hidden = true; host.innerHTML = ""; document.removeEventListener("keydown", key); if (prev && prev.focus) prev.focus(); resolve(v); };
    const key = e => {
      if (e.key === "Escape") return close(null);
      if (e.key === "Tab") { const f = [...host.querySelectorAll("button")]; const first = f[0], last = f[f.length - 1]; if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); } }
    };
    document.addEventListener("keydown", key);
    host.onclick = e => { const b = e.target.closest("[data-v]"); if (b) close(actions[+b.dataset.v].value); else if (e.target.hasAttribute("data-close")) close(null); };
    host.querySelector("button").focus(); // the safe choice (first button) is focused immediately
  });
}

export function initOffline(onBack) {
  const pill = document.getElementById("offline");
  const upd = () => { if (pill) pill.hidden = navigator.onLine; };
  window.addEventListener("offline", upd);
  window.addEventListener("online", () => { upd(); onBack && onBack(); });
  upd();
}
