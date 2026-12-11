/* UPRR App Store — storefront SPA, vanilla JS, apps.apple.com design system */

const $ = (s, el=document) => el.querySelector(s);
const $$ = (s, el=document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Shelf blurb clip: cut at a word boundary (or sentence end when close) so text never ends mid-word.
const clip = (s, n) => { const t = String(s ?? "").trim(); if (t.length <= n) return t;
  const w = t.slice(0, n); const sent = Math.max(w.lastIndexOf("."), w.lastIndexOf("!"), w.lastIndexOf("?"));
  if (sent > n * 0.55) return t.slice(0, sent + 1).trim();
  const sp = w.lastIndexOf(" "); return ((sp > n * 0.6 ? t.slice(0, sp) : w)).replace(/[ ,;:-]+$/, "") + "…"; };

let ME = null;          // {ok,email,name,github,admin,myApps,pendingReview}
let editingSlug = null; // slug being edited (null → publishing new)
let draftShots = [];    // screenshot order for the edit form
let pendingIcon = null; // File picked in the form

const $view = () => $("#view");
const viewTitle = t => { const e=$("#tbTitle"); if(e){ t=(window.T?T(t):t); if(t!==e.textContent) e.textContent=t; } };

// ---------------- api helpers
// Split deployment: static frontend on GitHub Pages + API backend elsewhere (Fly.io).
// window.__API__ is injected by index.html; empty => same-origin (local dev / single host).
const API_BASE = String(window.__API__ || "").replace(/\/+$/, "");
function absUrl(u){ return (!u || /^(https?:|data:|blob:)/i.test(String(u))) ? u : API_BASE + u; }

async function api(path, opts={}) {
  const headers = Object.assign({}, opts.headers||{});
  // iOS Safari drops cross-site cookies on the split Pages->Fly deployment:
  // send the session both ways — cookie (if allowed) AND bearer token.
  const tok = (() => { try { return localStorage.getItem("asid") || ""; } catch { return ""; } })();
  if (tok && !headers["Authorization"]) headers["Authorization"] = "Bearer " + tok;
  let body;
  if (opts.form) {
    body = opts.form;                       // FormData — browser sets multipart boundary
  } else if (!["GET","DELETE"].includes(opts.method || "GET")) {
    body = JSON.stringify(opts.json ?? {});
    headers["Content-Type"] = "application/json";
  }
  const res = await fetch(API_BASE + path, Object.assign({credentials: "include"}, opts, {headers, body}));
  let data; try { data = await res.json(); } catch { data = {}; }
  if (!res.ok) throw new Error(data.detail || `${res.status} ${res.statusText}`);
  return data;
}

function toast(msg, ms=3800) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.remove("hidden", "err");
  if (String(msg).startsWith("!")) t.classList.add("err");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.add("hidden"), ms);
}

// ---------------- auth state + shell
const PF = {android:"Android", ios:"iOS", both:"Multi platform"};
const GRAD = ["#4a5b8c","#3d6e5a","#7a4a8c","#8c5a4a","#2f6f8c","#5a4f9c","#7c3f5e","#3f7a44"];
function tint(seed, i=0){ const s=String(seed||""); let h=i; for(const c of s) h=(h*13+c.charCodeAt(0))%997; return GRAD[h % GRAD.length]; }

async function loadMe() {
  try { ME = await api("/api/me"); if (!ME.ok) ME = null; } catch { ME = null; }
  renderShell();
}

const ICONS = {
  spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M12 3l1.9 5.6L20 10.5l-5.4 2L13 18h-2l-1.6-5.5L4 10.5l6.1-1.9z"/><path d="M18 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M5 13v6h14"/><rect x="6" y="10" width="3.4" height="9" rx="1" fill="currentColor" stroke="none" opacity=".85"/><rect x="12" y="5" width="3.4" height="14" rx="1" fill="currentColor" stroke="none" opacity=".65"/></svg>',
  cat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 7h5M8 10.5h8M8 14h8M8 17.5h5"/></svg>',
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="8.2" r="3.6"/><path d="M5 19.6c1.3-3.2 4-4.8 7-4.8s5.7 1.6 7 4.8"/></svg>',
  audit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M13 4h5a2 2 0 0 1 2 2v13l-3.5-2.5H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z"/></svg>',
  upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V5m0 0l-4.2 4.2M12 5l4.2 4.2"/><path d="M4.5 15v3a2.5 2.5 0 0 0 2.5 2.5h10a2.5 2.5 0 0 0 2.5-2.5v-3"/></svg>',
};

function renderShell() {
  const sb = $("#sideBar"); if (!sb) return;
  const h = location.hash || "#/";
  const on = p => (h===p ? " class=\"on\"" : "");
  const navItem = (href, label, ic) =>
    `<a href="${href}"${on(href)}>${ICONS[ic]}<span class="lbl">${T(label)}</span></a>`;
  sb.innerHTML = `
    <div class="brand"><span class="brand-mark">A</span><span class="brand-name">App Store</span></div>
    ${ME?.ok ? `
      <a class="side-user" href="#" id="suLink">
        <span class="avatar">${esc((ME.name||ME.email||"?")[0].toUpperCase())}</span>
        <span style="min-width:0"><span class="su-name">${esc(ME.name||ME.email)}</span><br class="hide-m"><span class="su-sub">${ME.admin?T("Instructor · admin"):""}${(ME.pendingReview||[]).length?`${ME.admin?" · ":""}${(ME.pendingReview||[]).length} ${T("flagged")}`:""}</span></span>
      </a>` : ""}
    <div class="search-box">${'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="6.2"/><path d="M15.6 15.6L20 20"/></svg>'}
      <input id="sideSearch" type="text" placeholder="App Store"/>
    </div>
    <nav class="side-nav">
      ${navItem("#/", "Today", "spark")}
      ${navItem("#/all", "Charts", "chart")}
      ${navItem("#/cats", "Categories", "cat")}
    </nav>
    ${ME?.ok ? `
      <div class="side-nav">
        ${navItem("#/my", "My Apps", "user")}
        ${navItem("#/submit", "Submit App", "upload")}
        ${ME.admin?navItem("#/audit","Admin","audit"):""}
      </div>` : ""}`;

  const su = sb.querySelector("#suLink");
  if (su) su.onclick = e => { e.preventDefault(); openProfile(); };

  // top-right controls — guests get a sign-in button (iOS Safari can drop the session cookie;
  // without this there was no way back into the account, and the Admin tab vanished with it)
  $("#tbRight").innerHTML = ME?.ok
    ? `<button class="get-button gray" onclick="logout()">${T("Sign out")}</button>`
    : `<button class="get-button blue" onclick="openAuth('login')">${T("Sign in")}</button>`;

  syncSubmitGates();   // the deadline gate depends on who is signed in (admins always pass)
}

async function logout() { try { await api("/api/logout", {method:"POST"}); } catch {} try { localStorage.removeItem("asid"); } catch {} ME=null; renderShell(); location.hash = "#/"; router(); }

function openAuth(tab) { $("#authOverlay").classList.add("on"); setAuthTab(tab||"login"); authMsg(""); }
function closeAuth() { $("#authOverlay").classList.remove("on"); }
function setAuthTab(t) {
  const login = t === "login";
  $("#tabLogin").classList.toggle("on", login);
  $("#tabRegister").classList.toggle("on", !login);
  $("#loginForm").classList.toggle("hidden", !login);
  $("#registerForm").classList.toggle("hidden", login);
}
function authMsg(m, err=true) { const el=$("#authMsg"); if (el){el.textContent=m; el.classList.toggle("hidden",!m); el.classList.toggle("err",!!err);} }

async function doLogin(e) {
  e.preventDefault();
  try {
    const r = await api("/api/login", {method:"POST", json: Object.fromEntries(new FormData(e.target))});
    if (r?.token) { try { localStorage.setItem("asid", r.token); } catch {} }
    closeAuth(); toast(`Welcome back!`); await loadMe(); router();
  } catch (err) { authMsg(String(err.message||err)); }
}
async function doRegister(e) {
  e.preventDefault();
  try {
    const r = await api("/api/register", {method:"POST", json: Object.fromEntries(new FormData(e.target))});
    if (r?.token) { try { localStorage.setItem("asid", r.token); } catch {} }
    closeAuth(); toast(`Account created — welcome ${r.name}!`); await loadMe(); router();
  } catch (err) { authMsg(String(err.message||err)); }
}

// ---------------- profile modal (display name + GitHub handle)
function openProfile() {
  if (!ME?.ok) return openAuth("login");
  $("#pfName").value = ME.name || "";
  $("#pfGh").value = ME.github || "";
  $("#profileModal .pf-email").textContent = `Signed in as ${ME.email}`;
  $("#profileModal").classList.add("on");
}
function closeProfile() { $("#profileModal")?.classList.remove("on"); }

async function saveProfile(e) {
  e.preventDefault();
  const form = e.target; const btn = form.querySelector('button[type=submit]'); btn.disabled = true;
  try {
    await api("/api/me", {method:"POST", json:{name:$("#pfName").value, github:$("#pfGh").value}});
    ME.github = ($("#pfGh").value||"").replace(/^@/,"").toLowerCase();
    closeProfile(); toast("Saved."); renderShell();
  } catch (err) { toast("!"+(err.message||err),6000); }
  finally { btn.disabled = false; }
}

// ---------------- routing
const routes = [
  [/^#\/?$/, viewStore],
  [/^#\/all$/, () => viewAll()],
  [/^#\/cats$/, () => viewCats()],
  [/^#\/app\/([\w.-]+)$/, m => viewApp(decodeURIComponent(m[1]))],
  [/^#\/publish$/, () => guard(viewPublish)],
  [/^#\/edit\/([\w.-]+)/, m => guard(() => viewEdit(decodeURIComponent(m[1])))],
  [/^#\/my$/, () => guard(viewMy)],
  [/^#\/submit$/, () => guard(viewSubmit)],
  [/^#\/audit$/, () => guard(viewAdmin)],
];
function router() {
  const h = location.hash || "#/";
  for (const [re, fn] of routes) { const m = h.match(re); if (m) return void fn(m); }
  $view().innerHTML = `<div class="center-empty"><h2>${T("404 — that page doesn't exist.")}</h2><a class="get-button gray" href="#/">${T("Back to the store")}</a></div>`;
  viewTitle("App Store");
}
function guard(fn) { if (ME?.ok) return fn(); openAuth("login"); setTimeout(()=>toast(T("!Sign in first")), 50); }

// ---------------- shared pieces
const AVATARS = ["#c9d8ff,#a4bff7","#ffe3c9,#f6b26a","#d4f0d4,#8fd08f","#e8dcff,#bfa9f5","#ffd6de,#f59aab"];
function avatar(name, size=36){ const s=(name||"?"); let h=0; for(const c of s)h=(h*13+c.charCodeAt(0))%997; const g=AVATARS[h % AVATARS.length].split(","); return `<span style="width:${size}px;height:${size}px;border-radius:50%;background:linear-gradient(160deg,${g[0]},${g[1]});display:inline-grid;place-items:center;font-weight:650;color:#2c3a5e;font-size:${Math.round(size*0.4)}px">${esc(s[0]?.toUpperCase()||"?")}</span>`; }

const _iconFb = {};          // keyed index -> pre-rendered letter-tile HTML (onerror swap)
let _fbn = 0;

function iconHtml(app, size=84) {
  const n = String(size);
  const s = /^[\d.]+$/.test(n) ? `width:${n}px;height:${n}px` : `width:${n};height:${n}`;
  if (app.icon_path) return `<img class="app-icon" style="${s}" src="${esc(absUrl(app.icon_path))}" alt="">`;
  const letter = `<div class="app-icon ph" style="${s};background:linear-gradient(150deg,${tint(app.slug)},color-mix(in srgb,${tint(app.slug)},#26304d 55%))">${esc((app.name||"?")[0].toUpperCase())}</div>`;
  const m = String(app.repo_url || "").match(/github\.com\/([\w.-]+)\/([\w.-]+)/);
  if (m && window.__API__ !== undefined) {
    // No uploaded icon: try the repo's GitHub social-preview image via the API proxy.
    const key = _fbn++;
    _iconFb[key] = letter;
    return `<img class="app-icon" style="${s}" src="${esc(window.__API__)}/ghimg/${esc(m[1])}/${esc(m[2].replace(/\.git$/, ""))}?v=${esc(app.updated_at || "")}" alt="" onerror="_iconFbSwap(${key},this)">`;
  }
  return letter;
}

function _iconFbSwap(key, img) { const h = _iconFb[key]; if (h && img && img.parentNode) img.outerHTML = h; }
window._iconFbSwap = _iconFbSwap;

function verChip(a) { return a?.verified === "verified" ? `<span class="badge ok" title="${T("Instructor-reviewed: the publisher's GitHub account matches this repository's owner.")}">✓ ${T("Verified")}</span>` : ""; }

// ---------------- store status (deadline countdown banner + post-deadline read-only gate)
// The server owns the deadline (GET /api/store-status → {deadline_ts, open, seconds_left}). Clients only RENDER it —
// never compute it — so a stale cached bundle can't disagree with the API about whether submissions are blocked.
let STORE_STATUS = null;

async function refreshStoreStatus() {
  try { const s = await api("/api/store-status"); if (s && typeof s === "object") STORE_STATUS = s; } catch { return; }
  renderDeadline(); syncSubmitGates();
}

// Formatting only — no deadline arithmetic lives here.
function countdownText(secs) {
  let s = Math.max(0, Math.floor(Number(secs || 0)));
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m} min`;
  return "<1 min";
}

// Instructor verdict: admins are never deadline-blocked. Unknown status (failed fetch) does NOT block the UI —
// the server still rejects with a 409, so this is presentation only.
function submissionsOpen() {
  if (!STORE_STATUS) return true;
  if (ME?.admin) return true;
  return STORE_STATUS.open !== false && STORE_STATUS.submissions_open !== false;
}

const CLOSED_MSG = "Submissions are closed — the deadline has passed.";
const DEADLINE_BASE = "padding:10px 18px;font-size:13.5px;font-weight:600;line-height:1.45;border-bottom:1px solid rgba(128,128,128,.18)";
function renderDeadline() {
  const bar = $("#deadlineBar");
  if (!bar || !STORE_STATUS) return;
  const open = STORE_STATUS.open !== false && STORE_STATUS.submissions_open !== false;
  const left = countdownText(STORE_STATUS.seconds_left);
  const when = new Date(Number(STORE_STATUS.deadline_ts || 0) * 1000).toLocaleString([], {weekday:"short", month:"short", day:"numeric", hour:"numeric", minute:"2-digit"});
  bar.classList.remove("hidden");
  if (!open) {
    bar.style.cssText = DEADLINE_BASE + "background:rgba(255,69,58,.13);color:#c2271e;";
    bar.innerHTML = `🔒 <span>${T("Submissions are closed")} — ${T("the store is read-only until your instructor reopens it.")}</span>`;
  } else if (Number(STORE_STATUS.seconds_left) <= 2 * 3600) {
    bar.style.cssText = DEADLINE_BASE + "background:rgba(255,159,10,.16);color:#8a5b00;";
    bar.innerHTML = `⚠ <span>${T("Closing soon")} — ${T("submissions end in")} <b>${left}</b> (${when}).</span>`;
  } else {
    bar.style.cssText = DEADLINE_BASE + "background:rgba(10,132,255,.10);color:#0a6cd4;";
    bar.innerHTML = `⏳ <span>${T("Submissions close in")} <b>${left}</b> — ${when}.</span>`;
  }
}

// Reflect the gate on the chrome (Publish button, Submit nav item) so nobody clicks into a form that will 409.
function syncSubmitGates() {
  const pub = $("#publishBtn");
  if (pub) {
    const open = submissionsOpen();
    pub.disabled = !open;
    pub.style.opacity = open ? "" : ".45";
    pub.title = open ? T("Publish your app to the store") : T(CLOSED_MSG);
  }
}


// ---------------- store (Today feed: editorial card + shelves)
async function fetchApps(){ try { const r = await api("/api/apps"); return r.apps||[]; } catch(e){ return []; } }
async function fetchCharts(){ try { const r = await api("/api/charts?limit=200"); return r.apps||[]; } catch(e){ return fetchApps(); } }

// "1.4k" style counts — students should see popularity at a glance, not an unrounded number.
function dlCount(n){
  const v = Number(n)||0;
  if (v <= 0) return T("No downloads yet");
  if (v < 1000) return `${v} ${T("downloads")}`;
  const k = Math.round(v/100)/10;
  return `${k}${k>=10?"":".0"}k ${T("downloads")}`;
}

function lkItem(a, i=0) {
  const dl = (a.downloads||0) > 0 ? `<span class="lk-dl-badge">⬇ ${dlCount(a.downloads)}</span>` : "";
  return `<a class="lk-item" href="#/app/${encodeURIComponent(a.slug)}">
    <span class="lk-ico">${iconHtml(a, "58px")}</span>
    <span class="lk-body">
      <span class="lk-title">${esc(a.name)}</span>
      <span class="lk-sub">${esc(clip(a.short_desc,90)||T("No description yet."))}</span>
    </span>${dl}</a>`;
}

function shelf(title, itemsHtml, seeHref) {
  return `<section class="shelf"><h2 class="shelf-title">${title}${seeHref?`<span style="float:right;font-size:13.5px;font-weight:450;color:var(--keyColor);margin-top:7px"><a href="${seeHref}">${T("See All")}</a></span>`:""}</h2>
    <div class="sh-list">${itemsHtml}</div></section>`;
}

function shotUrl(s){ return absUrl(typeof s === "string" ? s : (s && (s.path || s.url)) || ""); }   // API returns shot objects; tolerate plain paths too

function seeAllBtn(n, href) {
  return `<div class="see-all-row"><a class="get-button gray pill" href="${href}">${T("See All")}${n>0?` (${n})`:""}</a></div>`;
}

function todayCard(a, i=0) {
  const art = shotUrl((a.shots||[])[0]) || a.icon_path || ((a.icons||[]).length ? absUrl(String(a.icons[a.icons.length-1][1])) : "");
  const img = art ? `background-image:url('${esc(absUrl(art))}')` : "";
  return `<a class="td-card" style="--cardGrad:${tint(a.slug,i)};${img}" href="#/app/${encodeURIComponent(a.slug)}">
    <span class="td-in">
      <span class="eyebrow">${PF[a.platform]||esc(a.platform)}</span>
      <h2>${esc(a.name)}</h2>
      ${a.flagged?`<span style="color:#ffd06e;font-size:12.5px;margin-top:4px">🚩 ${T("Under instructor review")}</span>`:""}
      <p class="fdesc">${esc(clip(a.short_desc,90)||"")}</p>
      <span class="td-by">by ${esc(a.owner_name||"unknown")} · UPRR Mobile Programming</span>
    </span></a>`;
}

async function viewStore() {
  const v = $view();
  viewTitle("Today");
  let apps = await fetchApps();
  if (!apps.length) {
    v.innerHTML = `<div class="center-empty"><h2>${T("No apps on the shelf yet")}</h2><p>${T("Be the first — publishing takes about two minutes.")}</p>${ME?.ok ? `<a class="get-button blue pill" href="#/publish">${T("Publish your app")}</a>` : `<button class="get-button blue pill" onclick="openAuth('register')">${T("Create an account & publish")}</button>`}</div>`;
    return;
  }
  const featured = apps.find(a => a.verified && Array.isArray(a.shots) && a.shots.length > 0) || apps[0];
  const rest = apps.filter(a => a.slug !== featured.slug);
  const shown = rest.slice(0,5), hidden = Math.max(0, rest.length - shown.length);
  v.innerHTML = `
    <div class="td-card-row">${todayCard(featured, 1)}</div>
    ${rest.length ? shelf(`${T("All Apps")} · ${rest.length}`, shown.map((a,i)=>lkItem(a,i)).join(""), "#/all") : ""}${hidden > 0 ? seeAllBtn(hidden, "#/all") : ""}`;
}

async function viewAll() {
  const v = $view();
  viewTitle("Charts");
  // Ranked server-side by real download counts (rating then recency as tiebreakers) — the old client-side
  // sort on updated_at only reordered "most recently edited", which reads like a popularity chart but isn't.
  let apps = await fetchCharts();
  if (!apps.length) { v.innerHTML = `<div class="center-empty"><h2>${T("Nothing charted yet")}</h2><p>${T("Once students publish, every app lands here.")}</p></div>`; return; }
  const top = apps.map((a,i)=>({rank: a.rank || i+1, ...a}));
  v.innerHTML = `
    <section class="shelf"><h2 class="shelf-title">${T("Top Free")} · ${T("All Apps")}</h2>
      <p class="chart-note">${T("Ranked by downloads — updated every time a student gets the app.")}</p>
      <div class="all-list">${top.map((a,i)=>`<span class="ranked" data-rank="${i+1}"><b class="rk">${String(a.rank||i+1).padStart(2,"0")}</b>${lkItem(a,i)}</span>`).join("")}</div>
    </section>`;
}

async function viewCats() {
  const v = $view();
  viewTitle("Categories");
  let apps = await fetchApps();
  if (!apps.length) { v.innerHTML = `<div class="center-empty"><h2>${T("No categories yet")}</h2><p>${T("Categories appear as soon as apps are published.")}</p></div>`; return; }
  const groups = {};
  for (const a of apps) { const k = PF[a.platform]||"Other"; (groups[k] ||= []).push(a); }
  v.innerHTML = Object.entries(groups)
    .map(([k, list], i) => shelf(k + " · " + list.length, list.map((a,j)=>lkItem(a,i*7+j)).join("")))
    .join("");
}

// ---------------- download state (OS-aware)
function clientOS(){
  const ua = navigator.userAgent || "";
  if (/android/i.test(ua)) return "android";
  if (/iphone|ipad|ipod/i.test(ua)) return "ios";   // iPadOS <13 UA-spoofs Mac on Safari, fine here
  if (navigator.maxTouchPoints > 2 && /Macintosh/.test(ua)) return "ios";   // modern iPad Safari
  return "desktop";
}
function buildOS(d){   // which OS does this build target? 'both'/'other' = no lock-in
  const os = String((d && d.resolved_for) || "");
  if (os === "android" || os === "ios") return os;
  const f = ((d && d.filename) || "").toLowerCase();
  if (/\.apk(\?|$)/.test(f)) return "android";
  if (/\.ipa(\?|$)|\.app$/.test(f)) return "ios";
  return "other";
}
function dlBlock(a){
  const os = clientOS(), all = a.download || {};
  const nested = !!(all.android || all.ios);          // Multi platform listings cache one entry per build
  const want = os === "ios" ? "ios" : "android";
  const key = nested ? (all[want] ? want : (all.ios ? "ios" : "android")) : null;
  const d = nested ? (all[key] || {}) : all;
  if (d.found) {
    const bOS = key || buildOS(d);
    if (os !== "desktop" && bOS !== "other" && bOS !== os) {
      const need = bOS === "android" ? "Android" : "iOS";
      return `<div class="ph-btns"><button class="get-button gray pill" disabled>${T("Not available on")} ${os==="ios"?T("your Apple device"):T("this Android")} · ${need} ${T("only")}</button></div>`;
    }
    const otherK = nested ? (key === "ios" ? "android" : "ios") : null;
    const other = otherK && (all[otherK] || {}).found
      ? `<div style="margin-top:8px"><a class="dim" style="font-size:13px" href="${esc(absUrl(all[otherK].url))}" target="_blank" rel="noopener nofollow">${key==="ios"?T("Android version"):T("iOS version")}</a></div>` : "";
    return `<div class="ph-btns">
      <a class="get-button blue pill" href="${esc(absUrl(d.url))}" target="_blank" rel="noopener nofollow">${dlLabel(a,d)}</a>
      <button class="get-button gray pill dl-sub" onclick="refreshDl('${esc(a.slug)}')">↻</button></div>${other}`;
  }
  if (Object.keys(all).length) {
    return `<div class="no-dl"><b>${T("No installable build found yet.")}</b><p>${esc(d.reason||"This repo has no release with an .apk/.ipa file.")}</p>
            <button class="get-button gray pill" onclick="refreshDl('${esc(a.slug)}')">${T("Check again")}</button></div>`;
  }
  return `<div class="no-dl"><b>${T("Finding your latest build…")}</b><p>${T("The download link appears as soon as GitHub has a release with an .apk or .ipa.")}</p>
          ${ME?.ok && (ME.admin||ME.myApps.includes(a.slug)) ? `<button class="get-button gray pill" onclick="refreshDl('${esc(a.slug)}')">${T("Check now")}</button>`:""}</div>`;
}
function dlLabel(a, d){
  d = d || a.download || {};
  const label = /\.apk(\?|$)/i.test(d.filename||"") ? "APK"
              : /\.ipa(\?|$)/i.test(d.filename||"") ? "IPA"
              : (d.prerelease ? T("build (pre-release)") : T("download"));
  return `${T("Get")} ${label}`;   // filename stays out of the button — long asset names break phone widths
}

async function refreshDl(slug) {
  toast(T("Checking GitHub…"));
  try {
    const a = await api(`/api/apps/${encodeURIComponent(slug)}/refresh`, {method:"POST"});
    if (a.download?.found) toast(`Found ${a.download.filename || (a.download.ios && a.download.ios.filename) || (a.download.android && a.download.android.filename) || "a build"}`);
    else toast(String(a.download?.reason||"Nothing found yet — add an .apk/.ipa release asset to your repo."));
  } catch (e) { toast("!"+(e.message||e), 6000); }  const m = location.hash.match(/^#\/app\/([\w.-]+)$/);
  if (m && decodeURIComponent(m[1]) === slug) viewApp(slug); else router();
}

// ---------------- product page
// Repo link label reads "owner/repo" on GitHub (and host + path elsewhere) — never a mashed hostname+fragment.
function repoShort(u){ try { const p = new URL(u); const parts = p.pathname.split("/").filter(Boolean).slice(0,2).join("/");
  return /(^|\.)github\.com$/i.test(p.hostname) ? parts : (p.hostname.replace(/^www\./,"") + "/" + parts); } catch { return u; } }

async function viewApp(slug) {
  const v = $view();
  let a;
  try { a = await api(`/api/apps/${encodeURIComponent(slug)}`); }
  catch { v.innerHTML = `<div class="center-empty"><h2>${T("App not found")}</h2><a class="get-button gray" href="#/">${T("Back to the store")}</a></div>`; viewTitle("App Store"); return; }

  const canManage = ME?.ok && a.is_owner;
  const isAdm = !!ME?.admin;
  viewTitle(a.name);
  const tintBg = tint(a.slug, 1);
  // The manage bar is a dashed yellow admin/owner strip — render it only when it has buttons,
  // otherwise logged-out visitors got an empty yellow band at the bottom of every app page.
  const manageBtns = [
    canManage ? `<a class="get-button gray pill" href="#/edit/${esc(a.slug)}">✎ ${T("Edit listing")}</a>` : "",
    canManage ? `<button class="get-button gray pill" title="${T("Pull this listing's link, icon, screenshots and build again from GitHub")}" onclick='refreshFromRepo(${JSON.stringify(slug)})'>↻ ${T("Re-fetch from GitHub")}</button>` : "",
    (canManage && !a.published) && submissionsOpen() ? `<button class="get-button blue pill" title="${T("Re-check your repo against the assignment rules and put this back in the review queue")}" onclick='resubmitListing(${JSON.stringify(slug)})'>↻ ${T("Resubmit for review")}</button>` : "",
    isAdm && a.flagged ? `<button class="get-button blue pill" onclick='adminAction(${JSON.stringify(slug)}, "approve")'>${T("✓ Approve flagged report")}</button>` : "",
    isAdm && a.published ? `<button class="get-button gray pill" title="${T("Soft-remove: gone from the shelf, still here via its link (and the audit page)")}" onclick='adminAction(${JSON.stringify(slug)}, "unpublish")'>🙈 ${T("Hide from store")}</button>` : "",
    isAdm && !a.published ? `<button class="get-button blue pill" title="${T("Put it back on the shelf")}" onclick='adminAction(${JSON.stringify(slug)}, "republish")'>↺ ${T("Republish")}</button>` : "",
    isAdm && !a.published && a.admin_note ? `<button class="get-button gray pill" title="${T("Hand it back to the review queue without republishing")}" onclick='adminAction(${JSON.stringify(slug)}, "reopen")'>↩ ${T("Back to review queue")}</button>` : "",
    isAdm ? `<button class="get-button gray pill dangerish" data-purge="${esc(a.slug)}">${T("Hard delete…")}</button>` : "",
    ME?.ok && !a.is_owner ? flagBtn(a) : "",
    isAdm && (a.missing_builds||[]).length ? `<span class="dim" style="font-size:13px;font-weight:650;color:#b26b00" title="${T("Multi platform listing missing a required build — grading flag, not shown to students")}">⚠ ${T("Incomplete build")}: ${(a.missing_builds||[]).map(m=>m==="ios"?".ipa":".apk").join(" & ")}</span>` : "",
  ].filter(Boolean).join("");
  v.innerHTML = `
  <section class="p-hero" style="--heroTint:${tintBg}">
    <div class="p-hero-in">
      <div class="ph-row">
        ${iconHtml(a, "min(194px,30vw)")}
        <div>
          <h1>${esc(a.name)}</h1>
          <p class="ph-dev">${esc(a.owner_name||"unknown")}${a.owner_github?` · @${esc(a.owner_github)}`:""}</p>
          <p class="ph-meta">UPRR Mobile Programming Class Project</p>
          ${verChip(a)}
        </div>
      </div>
      <p class="ph-meta" style="margin-top:${a.repo_url? "10px":"18px"};max-width:560px">${esc(a.short_desc)||""}</p>
      ${(a.missing_builds||[]).includes("ios") ? `<div class="no-dl" style="margin-bottom:14px"><b>${T("iOS build pending.")}</b><p>${T("Only the Android build is published so far — it appears below once an .ipa release asset exists on GitHub.")}</p></div>` : ""}
      ${dlBlock(a)}
    </div>
  </section>

  <div class="ribbon-list">
    <span class="rib-cell"><span class="k">${T("Platform")}</span><span class="v" style="font-size:19px">${PF[a.platform]||esc(a.platform)}</span></span>
    ${a.repo_url ? `<span class="rib-cell"><span class="k">${T("Source Code")}</span><span class="v" style="font-size:15px"><a class="dl-sub" href="${esc(a.repo_url)}" target="_blank" rel="noopener nofollow">${esc(repoShort(a.repo_url))}</a></span></span>` : ""}
    <span class="rib-cell"><span class="k">${T("Last Updated")}</span><span class="v" style="font-size:15px">${a.updated_at? new Date(a.updated_at*1000).toLocaleDateString(): "—"}${a.flagged?`<span style="color:#ff9f0a;font-size:12.5px"> · ${T("under review")}</span>`:""}${isAdm && !a.published ? `<span class="dim" style="font-size:12.5px"> · ${T("hidden from store")}</span>` : ""}</span></span>
    <span class="rib-cell"><span class="k">${T("Downloads")}</span><span class="v" style="font-size:15px">${(a.downloads||0) > 0 ? `${Number(a.downloads).toLocaleString()} ${T((a.downloads===1)?"download":"downloads")}` : T("No downloads yet")}</span></span>
    <span class="rib-cell"><span class="k">${T("Developer")}</span><span class="v" style="font-size:15px">${esc(a.owner_name||"unknown")}</span></span>
  </div>

  ${a.shots.length ? `<section class="shots-title-row"><h2 style="font-size:22px;font-weight:600;letter-spacing:-.02em">${T("Screenshots")}</h2></section>
    <div class="screens-list">${a.shots.map(s=>`<img src="${esc(shotUrl(s))}" alt="" loading="lazy">`).join("")}</div>` : ""}

  ${a.long_desc ? `<section class="p-col"><h2 style="font-size:20px;font-weight:650;letter-spacing:-.01em;margin-bottom:14px">${T("About This App")}</h2><p class="p-desc">${esc(a.long_desc)}</p></section>` : ""}
  ${(a.admin_note && (isAdm || a.is_owner)) ? `<div class="ownbox warn" style="margin-top:24px"><span>📝</span><span>${a.published ? T("Instructor note:") : T("Sent back as a draft by your instructor:")}<br>${esc(a.admin_note)}</span></div>` : ""}
  ${manageBtns ? `<div class="manage-bar">${manageBtns}</div>` : ""}`;
  v.querySelectorAll("[data-withdraw]").forEach(bindWithdraw);
}

function flagBtn(a) {
  const on = !!a.flagged;
  return `<button class="get-button gray pill" data-flag="${esc(a.slug)}">${on?T("🚩 Already flagged"):T("🏳️ Report a problem with this app")}</button>`;
}

// event delegation for buttons generated above
document.addEventListener("click", e => {
  const fl = e.target.closest("[data-flag]");
  if (fl && !e._done) {
    if (!ME?.ok) return openAuth();
    api(`/api/apps/${encodeURIComponent(fl.dataset.flag)}/flag`, {method:"POST"})
      .then(()=>toast("Thanks for flagging it — an instructor will review."))
      .catch(err=>toast("!"+(err.message||err)))
      .finally(()=>setTimeout(router, 700));
    return;
  }
  const pg = e.target.closest("[data-purge]");
  if (pg) {
    const slug = pg.dataset.purge;
    if (!ME?.admin || !confirm(`Hard-delete "${slug}"? Removes the listing and its files permanently.`)) return;
    api(`/api/apps/${encodeURIComponent(slug)}?purge=1`, {method:"DELETE"})
      .then(()=>{toast("Deleted."); setTimeout(router,600);})
      .catch(err=>toast("!"+(err.message||err)));
  }
});

async function adminAction(slug, action) {
  // 'unpublish'/'reject' send the listing back to its owner as a draft — ask for the instructor's note first.
  let body = {action};
  if (action === "unpublish" || action === "reject") {
    const note = prompt(T("Note for the student (why this goes back to them as a draft):"));
    if (note === null) { toast(T("Cancelled — nothing was sent."), 2400); return; }   // dismissed: say so instead of dying silently
    body.note = note.trim();
  }
  try {
    const res = await api(`/api/apps/${encodeURIComponent(slug)}/review`, {method:"POST", json:body});
    if (action === "reopen") toast(T("Back in the review queue."), 3200);
    else toast(res?.already_hidden ? T("Already hidden — your note was saved anyway.") : T("Saved."), 3200);
    setTimeout(router, 600);
  } catch (e) { toast(`!${e.message||e}`, 5000); }
}

// Student-side: re-run the submission pipeline over your own repo and ask for another review
async function resubmitListing(slug) {
  if (!submissionsOpen()) { toast("!" + T(CLOSED_MSG), 5000); return; }
  if (!confirm(T("Re-check your GitHub repo against the assignment rules and send this back for review?"))) return;
  const btn = event && event.target; if (btn) btn.disabled = true;
  try {
    const r = await api(`/api/apps/${encodeURIComponent(slug)}/resubmit`, {method:"POST", json:{}});
    if (r.status === "pending") toast(T("Resubmitted ✓ — it's back in the review queue."), 5000);
    else {
      const miss = r.missing_requirements || [];
      toast(`${T("Still not ready:")}\n• ${miss.join("\n• ")}`, 8000);
    }
    setTimeout(router, 700);
  } catch (e) { toast(`!${e.message||e}`, 6000); }
  finally { if (btn) btn.disabled = false; }
}

// ---- instructor preview of a submission BEFORE approving (read-only; nothing is changed here)
async function previewSubmission(id) {
  let r;
  try { r = await api(`/api/admin/submissions/${Number(id)}/preview`); }
  catch (e) { toast("!"+(e.message||e), 6000); return; }
  const s = r.submission || {}, a = r.listing, g = r.gate;
  const shots = ((a && a.shots) || []).slice(0, 8).map(x => `<img src="${esc(x.path||x.url||"")}" alt="" style="width:120px;border-radius:10px"/>`).join("");
  const gateTxt = !g ? "" : g.ok
    ? `<p class="dim" style="margin:6px 0">✓ ${T("Publish gate passes.")}</p>`
    : `<p style="margin:6px 0;color:#b26b00;font-weight:650">⚠ ${esc(g.blocker||"")}</p>`;
  const imgs = (s.missing_builds||[]).length ? `<p style="color:#b26b00;font-weight:650;margin:4px 0">⚠ ${T("Incomplete build")}: ${(s.missing_builds||[]).map(m=>m==="ios"?".ipa":".apk").join(" & ")}</p>` : "";
  const imgCount = (r.root_images||0) < 8 ? `<p style="color:#b26b00;font-weight:650;margin:4px 0">⚠ ${T("Images")}: ${r.root_images||0}/8</p>` : "";
  let ov = $("#prevOverlay");
  if (!ov) {
    ov = document.createElement("div");
    ov.className = "overlay"; ov.id = "prevOverlay";
    document.body.appendChild(ov);
  }
  ov.innerHTML = `<div class="modal-card" style="position:relative;max-width:760px;max-height:86vh;overflow:auto">
    <button class="x" onclick="document.getElementById('prevOverlay').classList.remove('on')" aria-label="Close">×</button>
    <h2 style="margin:0 0 4px">${esc(a ? a.name : (s.app_name||s.app_slug) || "Submission")}</h2>
    <p class="dim" style="margin:0 0 12px;font-size:13px">${esc(s.student_full_name||s.student_email||"")} · ${esc(s.status)}${a && a.platform ? ` · ${esc(a.platform)}` : ""}${a && a.repo_url ? ` · <a href="${esc(a.repo_url)}" target="_blank" rel="noopener">repo</a>` : ""}</p>
    ${gateTxt}${imgs}${imgCount}
    ${a ? `<div style="display:flex;gap:10px;align-items:flex-start;margin:10px 0">
        <img src="${esc(a.icon_path ? absUrl(a.icon_path) : "")}" alt="" style="width:72px;height:72px;border-radius:16px;background:var(--quinary)"/>
        <div><p style="margin:0;font-weight:650">${esc(a.name)}</p>
          ${a.subtitle?`<p class="dim" style="margin:2px 0">${esc(a.subtitle)}</p>`:""}
          <p style="margin:6px 0;font-size:13.5px;white-space:pre-wrap">${esc((a.short_desc||"") + (a.long_desc?"\n\n"+a.long_desc:""))}</p></div>
      </div>
      ${shots?`<h3 style="font-size:15px;margin:14px 0 6px">Screenshots (${(a.shots||[]).length}/8)</h3><div style="display:flex;gap:8px;flex-wrap:wrap">${shots}</div>`:""}`
      : `<p class="dim" style="margin:10px 0">${T("No listing attached yet — nothing to preview beyond the repo.")}</p>`}
    <div class="row spread" style="margin-top:18px">
      ${s.status==="pending"
        ? `<span><button type="button" class="get-button blue pill" onclick="document.getElementById('prevOverlay').classList.remove('on');subAction(${Number(s.id)},'approve')">✓ ${T("Approve")}</button>
           <button type="button" class="get-button gray pill" onclick="document.getElementById('prevOverlay').classList.remove('on');subAction(${Number(s.id)},'reject')">✕ ${T("Reject")}</button></span>`
        : `<span></span>`}
      <a class="get-button gray pill" href="#/app/${esc(a?a.slug:s.app_slug||"")}">Open listing</a>
    </div></div>`;
  ov.classList.add("on");
  ov.onclick = e => { if (e.target === ov) ov.classList.remove("on"); };
}

// ---------------- admin: audit trail + users
function ago(ts) {
  if (!ts) return "—";
  const s = Math.max(1, Math.floor(Date.now()/1000 - ts));
  if (s < 90) return "just now";
  const units = [["year",365*86400],["month",30*86400],["week",7*86400],["day",86400],["hour",3600],["minute",90]];
  for (const [name,sec] of units) if (s >= sec) { const n = Math.floor(s/sec); return `${n} ${name}${n>1?"s":""} ago`; }
  return "just now";
}

async function viewAdmin() {
  const v = $view();
  viewTitle("Admin");
  let audits=[], users=[], subs=[];
  try { audits = (await api("/api/admin/audit?limit=200")).audits || []; } catch {}
  try { users = (await api("/api/admin/users")).users || []; } catch {}
  try { subs = (await api("/api/admin/submissions")).submissions || []; } catch {}
  if (!audits.length && !users.length) {
    v.innerHTML = `<div class="center-empty"><h2>${T("Couldn't load admin data")}</h2><p>${T("Check the connection and hit refresh.")}</p></div>`; return;
  }
  const skip = new Set(["slug","email","when"]);
  const notes = o => Object.entries(o).filter(([k,val]) => !skip.has(k) && val != null && val !== false && val !== "")
      .map(([k,val]) => `${k}: ${typeof val === "object" ? JSON.stringify(val) : val}`).join(" · ");
  v.innerHTML = `
    <div class="guttered">
    <section class="sec-card" style="margin-top:24px"><h2>${T("Submissions queue")}</h2>
      <p class="dim" style="margin:2px 0 10px">${T("Student repo submissions from the store and Classroom. Approve publishes their listing; reject sends it back with a note.")}</p>
      <div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap;align-items:center">
        <button type="button" class="get-button blue pill" onclick="importClassroom()">${T("⇩ Import from Classroom")}</button>
        <button type="button" class="get-button gray pill" onclick="syncRoster()">${T("⟳ Sync roster")}</button>
        <button type="button" class="get-button blue pill" title="${T("Run the assignment rules over every pending submission and send back the ones that fail — so you never approve something incomplete.")}" onclick="autoCheckRequirements()">${T("⚡ Auto-check requirements")}</button>
        <span id="qMsg" class="dim"></span>
      </div>
      ${subs.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>${T("App / student")}</th><th>${T("Repo")}</th><th>${T("Status")}</th><th></th></tr></thead><tbody>
        ${subs.map(s=>`<tr>
          <td>${esc(s.app_name||s.app_slug)}${s.student_full_name?` · ${esc(s.student_full_name)}`:""}${s.student_email?`<br><span class="dim" style="font-size:12px">${esc(s.student_email)}</span>`:""}</td>
          <td class="mono dim" style="font-size:12.5px;max-width:200px;overflow:hidden;text-overflow:ellipsis"><a href="${esc(s.repo_url)}" target="_blank" rel="noopener">${esc((s.repo_url||"").replace(/^https?:\/\/github\.com\//,""))}</a>${s.source==="classroom"?`<br><span class="dim" style="font-size:11.5px">${T("via Classroom")}</span>`:""}</td>
          <td><b>${esc(s.status)}</b>${(s.missing_builds||[]).length?` <span style="font-size:12px;font-weight:650;color:#b26b00" title="${T("Multi platform listing missing a required build — grading flag, not shown to students")}">⚠ ${T("Incomplete build")}: ${(s.missing_builds||[]).map(m=>m==="ios"?".ipa":".apk").join(" & ")}</span>`:""}${s.app_slug&&(s.root_images||0)<8?` <span style="font-size:12px;font-weight:650;color:#b26b00" title="${T("Screenshots required by the assignment: 8 images at the repo root")}">⚠ ${T("Images")}: ${s.root_images||0}/8</span>`:""}${s.app_slug?` · <a href="#/app/${encodeURIComponent(s.app_slug)}">${esc(s.app_slug)}</a>`:""}${s.note?`<br><span class="dim" style="font-size:12px;max-width:260px;display:inline-block">${esc(s.note)}</span>`:""}</td>
          <td style="white-space:nowrap">${s.app_slug?`<button type="button" class="get-button gray pill" style="padding:5px 13px" onclick="previewSubmission(${Number(s.id)})">👁 ${T("Preview")}</button> `:""}${s.status==="pending"?`<button type="button" class="get-button blue pill" style="padding:5px 13px" onclick="subAction(${Number(s.id)},'approve')">${T("✓ Approve")}</button> <button type="button" class="get-button gray pill" style="padding:5px 13px" onclick="subAction(${Number(s.id)},'reject')">${T("✕ Reject")}</button>`:""}${s.status==="rejected"?`<button type="button" class="get-button blue pill" style="padding:5px 13px" title="${T("Put this back in the review queue — rejections are not a dead end.")}" onclick="subAction(${Number(s.id)},'reopen')">↩ ${T("Re-review")}</button>`:""}</td></tr>`).join("")}
      </tbody></table></div>` : `<p class="dim">${T("No submissions yet.")}</p>`}
    </section>
    <h1 style="font-size:28px;font-weight:700;letter-spacing:-.02em;margin-top:36px;padding-bottom:10px">${T("Accounts")}</h1>
    <div class="tbl-wrap" style="margin-top:8px"><table class="tbl"><thead><tr><th>${T("Email")}</th><th>${T("Name (editable)")}</th><th>${T("GitHub handle")}</th><th>${T("Role")}</th><th></th></tr></thead>
      <tbody>${users.map(u=>`<tr data-uid="${u.id}">
        <td style="max-width:240px;overflow:hidden;text-overflow:ellipsis">${esc(u.email)}${u.is_admin?` <span class="dim">· ${T("admin")}</span>`:""}</td>
        <td><input type="text" data-f="name" value="${esc(u.display_name||"")}" style="width:100%;min-width:130px;padding:5px 9px;border:none;background:var(--quinary);border-radius:7px"/></td>
        <td><input type="text" data-f="github" class="mono" value="${esc(u.github||"")}" style="width:100%;min-width:120px;padding:5px 9px;border:none;background:var(--quinary);border-radius:7px"/></td>
        <td class="dim">${u.is_admin?T("admin"):T("student")}</td></tr>`).join("") || `<tr><td colspan="5" class="dim">${T("No accounts yet.")}</td></tr>`}
      </tbody></table></div>

    <section class="sec-card"><h2>${T("Audit log")}</h2>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>${T("When")}</th><th>${T("Who")}</th><th>${T("Action")}</th><th>${T("Listing")}</th><th>${T("Details")}</th></tr></thead>
      <tbody>${audits.map(a=>`<tr>
        <td class="mono dim" style="white-space:nowrap">${ago(a.when)}</td>
        <td style="max-width:230px;overflow:hidden;text-overflow:ellipsis">${esc(a.email||"—")}</td>
        <td><b>${esc(a.action)}</b></td>
        <td class="mono" style="font-size:12.5px">${a.slug?esc(a.slug):"—"}</td>
        <td class="dim" style="font-size:12.5px;max-width:380px">${esc(notes(a))||""}</td></tr>`).join("")
        || `<tr><td colspan="5" class="dim">${T("Nothing yet — actions will appear here as students sign up and publish.")}</td></tr>`}
      </tbody></table></div>
    </section></div>`;

  v.querySelectorAll("tr[data-uid]").forEach(tr => {
    const id = tr.dataset.uid;
    const val = f => tr.querySelector(`[data-f="${f}"]`)?.value ?? "";
    const rowBtns = document.createElement("td");   // action cell per row
    rowBtns.innerHTML = `<button class="get-button blue pill" style="padding:5px 13px">${T("Save")}</button> <button class="get-button gray pill" style="margin-left:6px;padding:5px 13px" data-act="reset" title="${T("Back to defaults")}">${T("Reset")}</button>`;
    tr.appendChild(rowBtns);
    rowBtns.addEventListener("click", async e => {
      const act = e.target.dataset?.act || "save"; if (!act) return;
      try {
        if (act === "save") await api(`/api/users/${id}`, {method:"POST", json:{name:val("name"), github:val("github")}});
        else { if (!confirm(T(`Reset this user's name & handle to defaults?`))) return; await api(`/api/users/${id}`, {method:"POST", json:{reset:true}}); }
        toast("Saved."); setTimeout(viewAdmin, 500);
      } catch (er) { toast("!"+(er.message||er), 6000); }
    });
  });
}

function bindWithdraw(b) {
  b.onclick = async () => {
    const slug = b.dataset.withdraw;
    if (!confirm(`Withdraw this listing? It will be hidden from the store (soft delete — an instructor can restore it).`)) return;
    try { await api(`/api/apps/${encodeURIComponent(slug)}?withdraw=1`, {method:"DELETE"}); toast("Listing withdrawn."); setTimeout(()=>location.hash="#/my", 800); }
    catch (e2) { toast("!"+(e2.message||e2)); }
  };
}

// ---------------- my apps / admin
async function viewMy() {
  const v = $view();
  if (!ME?.ok) return guard(viewMy);
  viewTitle("My Apps");
  v.innerHTML = `<div class="loading">${T("Loading your listings…")}</div>`;
  const rows = [];
  for (const slug of ME.myApps||[]) {
    try { rows.push(await api(`/api/apps/${encodeURIComponent(slug)}`)); } catch {}
  }
  const flagged = ME.admin ? (ME.pendingReview||[]).filter(p => !(ME.myApps||[]).includes(p.slug)) : [];
  v.innerHTML = `
   <div class="guttered">
     <h1 style="font-size:28px;font-weight:700;letter-spacing:-.02em;margin-top:36px;padding-bottom:4px">${T("My Apps")}</h1>
     ${rows.length ? rows.map((a,i)=>`<a class="lk-item" style="max-width:560px;border-top:1px solid var(--quaternary)" href="#/app/${esc(a.slug)}">
       ${iconHtml(a,72)}
       <span class="lk-body"><span class="lk-title">${esc(a.name)}</span>
         <span class="lk-sub" style="-webkit-line-clamp:1">${a.flagged?T("⚠ under review · "):""}${T("Updated")} ${new Date((a.updated_at||0)*1000).toLocaleDateString()}${a.verified==="verified"?T(" · ✓ verified"):""}</span></span>
       <button class="get-button gray pill" style="align-self:center" onclick="event.preventDefault();location.hash='#/edit/${esc(a.slug)}'">${T("Edit")}</button>
     </a>`).join("")
     : `<div class="center-empty"><h2>${T("You haven't published anything yet")}</h2><p>${T("Your first listing is one step away.")}</p><a class="get-button blue pill" href="#/publish">${T("Publish your app →")}</a></div>`}

     ${ME.admin ? `
      <section style="margin-top:40px"><h2 style="font-size:19px;font-weight:650;margin-bottom:14px">Flagged for review${flagged.length?"":" (none right now)"}</h2>
        ${flagged.map(p=>`<p><a href="#/app/${esc(p.slug)}">${esc(p.name)}</a> <span class="dim" style="font-size:12.5px">🚩 flagged</span></p>`).join("")}
      </section>` : ""}
   </div>`;
  v.querySelectorAll("[data-withdraw]").forEach(bindWithdraw);
}

// ---------------- publish / edit form
async function viewPublish() { editingSlug=null; pendingIcon=null; draftShots=[]; renderForm(null, []); }

async function viewEdit(slug) {
  let a;
  try { a = await api(`/api/apps/${encodeURIComponent(slug)}`); }
  catch { toast("!Listing not found."); location.hash="#/my"; return; }
  if (!a.is_owner && !ME?.admin) { toast("!Only the owner can edit this listing."); setTimeout(()=>location.hash=`#/app/${slug}`,900); return; }
  pendingIcon=null; draftShots=[...(a.shots||[])];
  renderForm(a, draftShots);
}

// ---------------- repo intelligence: framework lock + release-asset name check
// The server detects Expo / React Native / Flutter repos and reports which release assets the
// latest tag carries. Forms use it to (a) lock the platform picker to Multi-platform for those
// frameworks and (b) explain, before submitting, when no build is named after the app.
let fwLocked = false;                       // true once repo-check says "must be multi-platform"
let lastDupSlug = "";                        // existing listing whose repo already matches (dup rule) — set by repo-check
function pfOptions(sel) {
  const o = p => `<option value="${p}" ${sel===p?"selected":""} ${fwLocked && p!=="both" ? "disabled" : ""}>${PF[p]}</option>`;
  return `${o("android")}${o("ios")}${o("both")}`;
}

async function repoCheck(repoUrl, appName, platform) {
  const u = new URLSearchParams({repo_url: repoUrl || ""});
  if (appName) u.set("app_name", appName);
  if (platform) u.set("platform", platform);
  return await api(`/api/repo-check?${u.toString()}`);
}

function applyFrameworkLock(form, info) {
  const note = form?.querySelector("#fwNote");
  fwLocked = !!(info && info.locked_to_multiplatform);
  if (!form || !note) return;
  const sel = form.querySelector('[name=platform]');
  const reqs = (info && Array.isArray(info.requirements_missing)) ? info.requirements_missing : [];
  if (sel && fwLocked) {
    [...sel.options].forEach(o => { o.disabled = o.value !== "both"; });
    sel.value = "both";
  } else if (sel) {
    [...sel.options].forEach(o => { o.disabled = false; });
  }
  const lockHtml = fwLocked
    ? `🔒 ${T("This looks like a")} <b>${esc(info.framework)}</b> ${T("project")} (${esc(info.evidence)}) — ${T("it builds for Android and iOS together, so the listing is locked to")} <b>${T("Multi platform")}</b>.`
    : "";
  // One listing per repo: warn while they type instead of letting a 409 land after the whole form is filled.
  const dup = info && info.duplicate_of;
  lastDupSlug = (dup && dup.slug) || "";
  const dupHtml = dup
    ? `<div>📦 ${T("this repo is already in the store as")} <b>${esc(dup.name || dup.slug)}</b> — `
      + `${T("edit that listing instead of publishing it a second time.")} `
      + `<a href="#/app/${encodeURIComponent(dup.slug)}">${T("View listing →")}</a></div>`
    : "";
  const reqHtml = reqs.length
    ? `<div style="margin-top:${lockHtml ? "8px" : "0"}">⚠ ${T("these would get it auto-rejected:")}</div>`
      + reqs.map(m => `<div style="padding-left:14px">• ${esc(m)}</div>`).join("")
    : "";
  note.innerHTML = dupHtml + lockHtml + reqHtml;
  if (note.innerHTML.trim()) note.classList.remove("hidden");
  else { note.textContent = ""; note.classList.add("hidden"); }
}

function wireRepoChecks(form, nameInputSel, platformSelName) {
  const repoInp = form?.querySelector('[name=repo_url]');
  if (!repoInp) return;
  // Rewrite the field to the canonical link the moment they tab away — pasted /releases/latest,
  // /tree/main, a bare owner/repo or a git@ URL all become https://github.com/<owner>/<repo>.
  repoInp.addEventListener("blur", () => {
    const fixed = normRepo(repoInp.value);
    if (fixed && fixed !== repoInp.value.trim()) repoInp.value = fixed;
  });
  let t = null;
  const run = async () => {
    const url = normRepo(repoInp.value);
    if (!url) return;
    try {
      const appName = nameInputSel ? (form.querySelector(nameInputSel)?.value || "") : "";
      const platSel = platformSelName ? form.querySelector(platformSelName) : null;
      const info = await repoCheck(url, appName, platSel?.value || "");
      if (info && info.repo_url && info.repo_url !== repoInp.value.trim()) repoInp.value = info.repo_url;
      applyFrameworkLock(form, info);
    } catch { /* offline / private repo — stay quiet */ }
  };
  repoInp.addEventListener("input", () => { clearTimeout(t); t = setTimeout(run, 600); });
  repoInp.addEventListener("blur", run);
}

function renderForm(app, shots) {
  editingSlug = app?.slug || null;
  const isEdit = !!app;
  viewTitle(isEdit ? T("Edit Listing") : T("Publish"));
  const v = $view();
  const val = n => esc(app ? (app[n] ?? "") : "");
  v.innerHTML = `
   <div class="form-card">
     <h1 style="font-size:28px;font-weight:700;letter-spacing:-.02em">${T(isEdit?"Edit listing":"Publish a new app")}</h1>
     <p class="dim" style="margin-top:6px">${T("Everything students see on your shelf.")}</p>

     <div class="pub-grid">
       <div id="iconPane" style="min-width:120px;max-width:170px;display:flex;flex-direction:column;gap:10px"></div>
       <form id="appForm" novalidate style="flex:1;min-width:0">

         <label>${T("App name")} *<input name="name" required maxlength="80" value="${val("name")}" placeholder="e.g. Planificador de Estudio">
           ${isEdit ? "" : `<span class="dim sub-2">${T("Shown big on your app page.")}</span>`}</label>
         ${isEdit ? "" : `<label>${T("App ID")} <span class="dim">(your store page)</span> *
            <input id="slugInp" name="slug" required pattern="[a-z0-9][a-z0-9_-]{2,39}" value="${esc(defaultSlug(app?.name||""))}">
            <span class="dim sub-2">${T("letters, numbers and dashes — becomes the page #/app/&lt;id&gt;")}</span></label>`}

         <label>${T("Platform")} *<select name="platform">${pfOptions(app?.platform||"android")}</select></label>
         <div id="fwNote" class="hidden" style="margin-top:8px;font-size:12.5px;line-height:1.4;padding:8px 10px;border-radius:9px;background:rgba(255,214,10,.16);border:1px solid rgba(255,193,7,.45)"></div>

         <label>${T("Short description")} * <span class="dim">(shown on the shelf)</span>
           <input name="short_desc" required maxlength="200" value="${val("short_desc")}" placeholder="${T("One good sentence about your app.")}"><span class="dim sub-2">${T("≤ 200 characters")}</span></label>

         <label>${T("Description")}<textarea name="long_desc" rows="7" maxlength="5000" placeholder="${T("What does it do? Why is it cool? What did you learn building it?")}">${val("long_desc")}</textarea></label>

         <label>${T("GitHub repository")} *
           <input name="repo_url" value="${val("repo_url")}" placeholder="https://github.com/you/your-app">
           <span class="dim sub-2">${T("The download button automatically points at the newest .apk/.ipa in this repo's GitHub releases — and we check it really is yours.")}</span></label>

         ${isEdit ? `<div id="ownStatus" class="ownbox dim"></div>` : ""}
         ${isEdit ? "" : `<p class="dim sub-2">${T("Screenshots come next: publish first, then add up to 8 marketing shots from your listing's edit page.")}</p>`}
       </form>
     </div>

     ${isEdit ? `
      <section style="margin-top:40px"><h2 style="font-size:19px;font-weight:650;margin-bottom:10px">Screenshots</h2>
        <p class="dim" style="margin-bottom:8px">Up to 8. First one is the cover shot on your detail page.</p>
        <div id="shotList" class="shots-admin-grid"></div>
        <label class="filelab"><input type="file" name="shotf" accept="image/png,image/jpeg,image/webp" hidden onchange="uploadShot(this)"><span>+ Add screenshot</span></label>
      </section>

      <div class="pub-actions row spread" style="margin-top:28px;max-width:640px">
        <a class="get-button gray pill" href="#/app/${esc(app.slug)}">${T("Cancel")}</a><span>
          ${ME.admin && app.published ? `<button type="button" class="get-button gray pill" onclick='adminAction(${JSON.stringify(app.slug)}, "unpublish")'>${T("Unpublish")}</button>` : ""}
        </span>
        <span>
          <button type="button" class="get-button gray pill dangerish" data-withdraw="${esc(app.slug)}">${T("Withdraw (hide)")}</button>
          <button class="get-button blue pill" onclick="saveEdit()">${T("Save changes")}</button>
        </span>
      </div>` : `
      <div class="pub-actions row spread" style="margin-top:28px;max-width:640px">
        <a class="get-button gray pill" href="#/">${T("Cancel")}</a>
        <span><button class="get-button blue pill" onclick="createApp()">${T("Publish my app →")}</button></span>
      </div>`}`;
  // icon pane (its own mini form-ish area so it can sit left of fields)
  const pane = v.querySelector("#iconPane");
  pane.innerHTML = `
    <div id="iconPrev" class="icon-prev"></div>
    <label class="filelab"><input type="file" accept="image/png,image/jpeg,image/webp" hidden onchange="pickIcon(this)">${T("Choose icon…")}</label>`;

  renderShots();
  setIconPreview(app?.icon_path||"", app ? "" : defaultLetter());
  const slugInp = v.querySelector("#slugInp");
  const nameInp = v.querySelector('[name=name]');
  if (slugInp && nameInp) {
    let touched = false;
    slugInp.addEventListener("input", ()=>{touched=true;});
    nameInp.addEventListener("input", ()=>{ if(!touched) slugInp.value = defaultSlug(nameInp.value); });
  }

  // ownership strip (edit view): does the repo really belong to this publisher?
  const ownBox = v.querySelector("#ownStatus");
  if (app && app.repo_url && ownBox) renderOwnStatus(ownBox, app);

  // framework + release-asset intelligence for the platform picker
  wireRepoChecks(v.querySelector("#editForm"), '[name=name]', '[name=platform]');
}

function renderOwnStatus(box, app) {
  if (app.verified === "verified") {
    box.className = "ownbox ok";
    box.innerHTML = `✓ <b>Verified:</b> GitHub confirms ${esc(app.repo_url)} belongs to the publisher${app.owner_github?` (<span class="mono">@${esc(app.owner_github)}</span>)`:""}.`;
  } else if (app.repo_owner_is) {
    box.className = "ownbox warn";
    box.innerHTML = `⚠ GitHub says this repo belongs to <b>@${esc(app.repo_owner_is.replace(/^@/,""))}</b>${app.owner_github?`, not your handle (@${esc(app.owner_github)})`:""} — the store shows it as unverified.`;
  } else if (app.verified === "none") {
    box.className = "ownbox warn";
    box.innerHTML = `This repository isn't public on GitHub, so nobody can verify it yet.`;
  } else {
    box.className = "ownbox dim";
    box.innerHTML = `<span class="mono">↻</span> <button type="button" class="filelab" onclick="recheckOwn(this,'${esc(app.slug)}')">Verify with GitHub…</button>&nbsp;<span id="ownMsg"></span>`;
  }
}

async function recheckOwn(btn, slug) {
  const box = btn.closest(".ownbox"); const msgEl = box?.querySelector("#ownMsg");
  if (msgEl) msgEl.textContent = "checking…";
  try {
    const a = await api(`/api/apps/${encodeURIComponent(slug)}/refresh`, {method:"POST"});
    renderOwnStatus(box, {...(a||{}), owner_github: ME?.github || ""});
  } catch (e) { if (msgEl) msgEl.textContent = String(e.message||e); }
}

const OK_IMG = /\.(png|jpe?g|webp)$/i;

function defaultLetter(){ const n=$("#appForm [name=name]")?.value||""; return (n.trim()[0]||"?").toUpperCase(); }

function setIconPreview(src, letter) {
  const prev = $("#iconPrev"); if (!prev) return;
  prev.style.width = prev.style.height = "148px";
  prev.innerHTML = src ? `<img src="${esc(absUrl(src))}">` : (letter ? `<b>${esc(letter)}</b>` : "");
}

function pickIcon(inp) {
  const f = inp.files?.[0] || null;
  const form = $("#appForm");
  const nameF = form?.querySelector('[name=name]')?.value || "";
  if (f && !OK_IMG.test(f.name)) { toast("!Icon must be PNG, JPG or WebP."); pendingIcon=null; setIconPreview("", nameF||"?"); return; }
  pendingIcon = f || null;
  setIconPreview(pendingIcon ? URL.createObjectURL(pendingIcon) : "", (pendingIcon ? "" : nameF) || "?");
}

// Any GitHub reference a student pastes -> the canonical repo link (mirror of the server's normalizer).
// 'user/repo', 'github.com/user/repo/releases/latest', 'git@github.com:user/repo.git', '.../tree/main' …
function normRepo(raw) {
  let s = String(raw || "").trim().replace(/^[<"'`]+|[>"'`]+$/g, "").replace(/\s+/g, "").replace(/\\/g, "/");
  if (!s) return "";
  const host = /(^|[/@])github\.com[:/]/i.test(s) || /^(https?:\/\/)?(www\.)?github\.com\//i.test(s);
  if (host) s = s.replace(/^[a-z]+:\/\//i, "").replace(/^(.*@)?(www\.)?github\.com[:/]+/i, "");
  s = s.split(/[?#]/)[0].replace(/^\/+|\/+$/g, "");
  const parts = s.split("/").filter(Boolean);
  if (parts.length < 2) return "";
  const owner = parts[0], repo = parts[1].replace(/\.git$/i, "");
  if (!/^[A-Za-z0-9][\w.-]{0,38}$/.test(owner) || !/^[A-Za-z0-9][\w.-]{0,99}$/.test(repo)) return "";
  return `https://github.com/${owner}/${repo}`;
}

function validRepoUrl(u) {
  return !!normRepo(u);
}

// '↻ Re-fetch from GitHub' — pull the listing's data again (link fixed, art + copy refreshed, build re-resolved)
async function refreshFromRepo(slug) {
  const btn = event && event.target; if (btn) btn.disabled = true;
  toast(T("Re-fetching from GitHub…"), 2500);
  try {
    const r = await api(`/api/apps/${encodeURIComponent(slug)}/refresh`, {method:"POST", json:{}});
    const f = r.refresh || {};
    const bits = [];
    if ((f.changed||[]).includes("repo_url")) bits.push(T("repo link fixed"));
    if (f.shots) bits.push(`${f.shots} ${T("screenshots")}`);
    if (f.icon) bits.push(T("icon"));
    if (f.text) bits.push(T("description"));
    const dl = r.download && (r.download.url || (r.download.android && r.download.android.url));
    toast(bits.length ? `✓ ${T("Refreshed:")} ${bits.join(" · ")}`
                      : `✓ ${T("Refreshed — the repo had nothing new to import.")}` +
                        (dl ? "" : `\n${T("No build in the latest release yet.")}`), 6000);
    setTimeout(router, 500);
  } catch (e) { toast(`!${e.message||e}`, 8000); }
  finally { if (btn) btn.disabled = false; }
}

async function createApp() {
  const form = $("#appForm"); if (!form) return;
  const d = Object.fromEntries(new FormData(form));
  const err = m => toast("!"+m, 6000);
  if (!(d.name||"").trim()) return err("Give your app a name.");
  const slug = (d.slug||"").toLowerCase().replace(/\s+/g,"-");
  if (!/^[a-z0-9][a-z0-9_-]{2,39}$/.test(slug)) return err("App ID: 3–40 chars — lowercase a-z, numbers and dashes.");
  if (!(d.short_desc||"").trim()) return err("Add a short description — it's what sells the app on the shelf.");
  const repo = normRepo((d.repo_url||"").trim());
  if (!repo) return err("That doesn't look like a github.com repository link.");

  try {
    toast("Publishing…");
    let resp;
    for (let attempt = 0; ; attempt++) {
      const s = attempt ? `${slug}-${attempt}` : slug;
      if (s.length > 40) return toast("!That App ID is too long to auto-shorten — pick a shorter name or ID.",5000);
      try {
        resp = await api("/api/apps", {method:"POST", json:{slug:s, name:d.name.trim(), short_desc:(d.short_desc||"").trim(), long_desc:(d.long_desc??""), platform:d.platform||"android", repo_url:repo}});
        break;
      } catch (e) {
        if (attempt >= 4 || !/taken/i.test(String(e.message||e))) throw e; // retry -2, -3… on ID collision
      }
    }
    if (pendingIcon) {
      const fd = new FormData(); fd.append("file", pendingIcon);
      try { await api(`/api/apps/${encodeURIComponent(resp.slug)}/icon`, {method:"POST", form:fd}); } catch(e2){ toast("!Icon upload failed — add it from the edit page.",6000); }
    }
    const own = resp.ownership || {};
    if (own.status === "verified") toast("Published ✓ and verified as yours on GitHub!");
    else if (own.status === "badhandle" && !ME?.github) toast("Published — link your GitHub handle in the profile menu to get the verified badge.", 7000);
    location.hash = `#/app/${resp.slug}`;
  } catch (e) { err(String((e.message)||e)); }
}

async function saveEdit() {
  const form = $("#appForm"); if (!form || !editingSlug) return;
  const d = Object.fromEntries(new FormData(form));
  if (!(d.name||"").trim()) return toast("!App name can't be empty.",5000);
  const repo = normRepo((d.repo_url||"").trim());
  if (!repo) return toast("!This listing still needs its repository link.",6000);
  if (!validRepoUrl(repo)) return toast("!That doesn't look like a github.com repository link.",6000);
  try {
    await api(`/api/apps/${encodeURIComponent(editingSlug)}`, {method:"POST", json:{
      name:d.name.trim(), short_desc:(d.short_desc??"").trim(), long_desc:(d.long_desc??""), platform:d.platform||"android", repo_url:repo}});
    if (pendingIcon) {
      const fd = new FormData(); fd.append("file", pendingIcon);
      try { await api(`/api/apps/${encodeURIComponent(editingSlug)}/icon`, {method:"POST", form:fd}); } catch(e2){ toast("!Icon upload failed."); }
    }
    pendingIcon = null;
    toast("Saved."); location.hash = `#/app/${editingSlug}`;
  } catch (e) { toast("!"+(e.message||e),7000); }
}

async function uploadShot(inp) {
  const f = inp.files?.[0]; if (!f || !editingSlug) return;
  const fd = new FormData(); fd.append("file", f);
  try {
    const r = await api(`/api/apps/${encodeURIComponent(editingSlug)}/shots`, {method:"POST", form:fd});
    draftShots = r.shots||[]; renderShots(); inp.value="";
  } catch (e2){ toast("!"+(e2.message||e2),6000); inp.value=""; }
}

async function shotOp(pos, op) {
  const path = draftShots[pos]; if (!path || !editingSlug) return;
  try { const r = await api(`/api/apps/${encodeURIComponent(editingSlug)}/shot`, {method:"POST", json:{path, op}}); draftShots=r.shots||[]; renderShots(); }
  catch (e){ toast("!"+(e.message||e)); }
}

function renderShots() {
  const box = $("#shotList"); if (!box) return;
  if (!draftShots.length) { box.innerHTML=`<p class="dim" style="width:100%">No screenshots yet — captures of your app in action sell it best.</p>`; return; }
  box.innerHTML = draftShots.map((s,i)=>`<figure class="shot-tile">
     <img src="${esc(shotUrl(s))}" alt="">
     <figcaption class="shotbtns">
       <button type="button" ${i===0?"disabled":""} onclick="shotOp(${i},'up')" title="Move left">‹</button>
       <button type="button" ${i===draftShots.length-1?"disabled":""} onclick="shotOp(${i},'down')" title="Move right">›</button>
       <button type="button" class="dangerish" title="Remove" onclick="if(confirm('Remove this screenshot?'))shotOp(${i},'remove')">✕</button>
     </figcaption></figure>`).join("");
}

// ---------------- submit an app (repo-link pipeline)
async function viewSubmit() {
  const v = $view();
  viewTitle("Submit App");
  // Post-deadline: students can still READ their submissions, they just can't file new ones. Admins always pass.
  const closed = !submissionsOpen();
  v.innerHTML = `<div class="guttered">
    ${closed ? `
    <section class="sec-card" style="border-left:3px solid #c2271e">
      <h2>${T("Submissions are closed")}</h2>
      <p class="dim" style="margin-top:6px">${T("The submission deadline has passed — the store is read-only until your instructor reopens it. Your existing apps and listings stay live.")}</p>
    </section>` : `
    <section class="sec-card">
      <h2>${T("Submit your app")}</h2>
      <p class="dim" style="margin:4px 0 12px">${T(`Paste your GitHub repo link — we check it for you. Put <b>imagen1.png, imagen2.png…</b> (max 8) at the repo root as store art; the first one becomes your icon. Publish a release with an <span class="mono">.apk</span>/<span class="mono">.ipa</span> so students can download it.`)}</p>
      <form id="subForm" style="display:grid;gap:10px;max-width:560px">
        <input name="repo_url" placeholder="https://github.com/you/your-app" required style="padding:9px 12px;border:none;background:var(--quinary);border-radius:9px"/>
        <div style="display:flex;gap:10px">
          <input name="app_name" placeholder="${T("App name (optional — defaults to repo name)")}" style="flex:1;padding:9px 12px;border:none;background:var(--quinary);border-radius:9px"/>
          <select name="platform" style="padding:9px 12px;border:none;background:var(--quinary);border-radius:9px">
            <option value="android">${T("Android (.apk)")}</option>
            <option value="ios">${T("iOS (.ipa)")}</option>
            <option value="both">${T("Multi platform (.apk + .ipa)")}</option>
          </select>
        </div>
        <div id="fwNote" class="hidden" style="font-size:12.5px;line-height:1.4;padding:8px 10px;border-radius:9px;background:rgba(255,214,10,.16);border:1px solid rgba(255,193,7,.45)"></div>
        <button type="submit" class="get-button blue pill" style="justify-self:start">${T("Submit for review →")}</button>
      </form>
      <div id="subResult"></div>
    </section>`}
    <section class="sec-card"><h2>${T("My submissions")}</h2><div id="mySubs"><p class="dim">${T("Loading…")}</p></div></section>
  </div>`;

  const subForm = $("#subForm");           // absent when the deadline has closed the store
  if (subForm) subForm.addEventListener("submit", async e => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type=submit]'); btn.disabled = true;
    try {
      const d = Object.fromEntries(new FormData(e.target));
      const repo = normRepo(d.repo_url);
      if (!repo) throw new Error(T("That doesn't look like a github.com repository link."));
      const r = await api("/api/submit", {method:"POST", json:{repo_url:repo, app_name:(d.app_name||"").trim(), platform:d.platform}});
      if (r.status === "rejected") {
        // Auto-rejected: the requirements weren't met, so it never entered the review queue.
        $(`#subResult`).innerHTML = `<div class="ownbox warn" style="margin-top:14px">✗ <b>${esc(r.name)}</b> ${T("was auto-rejected — these requirements aren't met yet:")}</div>`
          + (r.missing_requirements||[]).map(m=>`<p style="margin:6px 0;color:#b26b00;font-weight:650">• ${esc(m)}</p>`).join("")
          + `<p class="dim" style="margin-top:10px">${T("Fix them and submit the same repo link again — it refreshes this listing automatically.")}</p>
             <a href="#/app/${encodeURIComponent(r.slug)}" style="display:inline-block;margin-top:6px">${T("View listing →")}</a>`;
        toast(T("Auto-rejected — see what's missing")); loadMySubs();
      } else {
        $(`#subResult`).innerHTML = `<div class="ownbox ok" style="margin-top:14px">✓ ${T("Submitted!")} <b>${esc(r.name)}</b> ${T("is queued for review")}${r.release?T(` · release found`):``}. ${r.images?`${r.images} root image(s) imported.`:""}
        ${(r.notes||[]).map(n=>`<br><span class="dim">⚠ ${esc(n)}</span>`).join("")}
        ${(r.warnings||[]).map(w=>`<br><span class="dim">${esc(w)}</span>`).join("")}
        <br><a href="#/app/${encodeURIComponent(r.slug)}" style="display:inline-block;margin-top:8px">${T("View listing →")}</a></div>`;
        toast(T("Submitted ✓")); loadMySubs();
      }
    } catch (err) {
      const msg = String((err && err.message) || err);
      // The server owns the one-listing-per-repo rule; surface its wording with a link to that listing.
      const dupSlug = lastDupSlug || /'([^']+)' is already in the store/.exec(msg)?.[1] || "";
      $(`#subResult`).innerHTML = `<div class="ownbox warn" style="margin-top:12px">📦 ${esc(msg)}`
        + (dupSlug ? ` <a href="#/app/${encodeURIComponent(dupSlug)}">${T("View listing →")}</a>` : "")
        + `</div>`;
    }
    finally { btn.disabled = false; }
  });
  fwLocked = false;   // fresh view — framework lock is re-evaluated by repo-check below
  wireRepoChecks($("#subForm"), '[name=app_name]', '[name=platform]');
  loadMySubs();
}

async function loadMySubs() {
  const box = $(`#mySubs`); if (!box) return;
  try {
    const r = await api("/api/me/submissions");
    const rows = r.submissions || [];
    if (!rows.length) { box.innerHTML = `<p class="dim">${T("Nothing submitted yet.")}</p>`; return; }
    const badge = s => ({pending:`<span class='badge warn'>${T("Pending")}</span>`, approved:`<span class='badge ok'>${T("Approved · live")}</span>`, rejected:`<span class='badge bad'>${T("Rejected")}</span>`}[s] || esc(s));
    box.innerHTML = `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>${T("App")}</th><th>${T("Repo")}</th><th>${T("Status")}</th><th>${T("Note")}</th><th></th></tr></thead><tbody>
      ${rows.map(s=>`<tr>
        <td>${esc(s.app_name||s.app_slug)}${s.app_slug?` · <a href="#/app/${encodeURIComponent(s.app_slug)}">${esc(s.app_slug)}</a>`:""}</td>
        <td class="mono dim" style="font-size:12.5px;max-width:220px;overflow:hidden;text-overflow:ellipsis"><a href="${esc(s.repo_url)}" target="_blank" rel="noopener">${esc((s.repo_url||"").replace(/^https?:\/\/github\.com\//,""))}</a></td>
        <td>${badge(s.status)}</td>
        <td class="dim" style="font-size:12.5px;max-width:300px">${esc(s.note||"")}</td>
        <td style="white-space:nowrap">${(s.status==="rejected"&&s.app_slug)&&submissionsOpen()?`<button type="button" class="get-button blue pill" style="padding:5px 13px" title="${T("Fixed your repo? Send it back for another review.")}" onclick='resubmitListing(${JSON.stringify(s.app_slug)})'>↻ ${T("Resubmit")}</button>`:""}</td></tr>`).join("")}
      </tbody></table></div>`;
  } catch (e) { box.innerHTML = `<p class="dim err">${esc(String(e.message||e))}</p>`; }
}

// ---------------- admin queue actions (inside #/audit)
async function importClassroom() {
  const msg = $("#qMsg"); if (msg) msg.textContent = T("importing from Classroom…");
  try {
    const r = await api("/api/admin/import/classroom", {method:"POST", json:{}});
    if (msg) msg.textContent = `${T("Imported")} ${r.imported} ${r.imported===1?T("submission"):T("submissions")}.` + ((r.errors||[]).length ? ` · ${r.errors.length} ${T("errors")}` : "");
  } catch (e) { if (msg) msg.textContent = String(e.message||e); }
  setTimeout(viewAdmin, 700);
}

async function syncRoster() {
  const msg = $("#qMsg"); if (msg) msg.textContent = T("syncing roster…");
  try {
    const r = await api("/api/admin/roster/sync", {method:"POST", json:{}});
    if (msg) msg.textContent = `${T("Roster synced")}: ${r.students} students across ${r.courses} courses.`;
  } catch (e) { if (msg) msg.textContent = String(e.message||e); }
  setTimeout(viewAdmin, 700);
}

async function subAction(id, act) {
  const label = act === "approve" ? T("Approve submission") : act === "reopen" ? T("Reopen submission") : T("Reject submission");
  let reason = "";
  if (act === "reject") {
    const why = prompt(T("Reason for rejection (sent back to the student):"));
    if (why === null) { toast(`${label}: cancelled — nothing was sent.`, 2600); return; }   // dismissed: say so instead of dying silently
    reason = why.trim();
    if (!reason) { toast(T("Rejection needs a short reason so the student knows what to fix."), 3800); return; }
  }
  try {
    const res = await api(`/api/admin/submissions/${id}/${act}`, { method: "POST", json: { reason } });
    if (act === "reopen") {
      const miss = (res?.missing_requirements || []).length;
      toast(miss ? `${label}: back in the queue — still failing ${miss} rule(s):\n• ${res.missing_requirements.join("\n• ")}`
                 : T("Reopened — it's back in the review queue."), 6000);
    } else {
      toast(res?.already_rejected ? `${label}: updated — it was already handled.`
        : (act === "approve" ? T("Approved — listing is live.") : `${T("Rejected")} ✕ ${T("the student sees your note on their listing")}`), 4200);
    }
    setTimeout(viewAdmin, 500);
  } catch (e) { toast(`!${e.message||e}`, 6000); }
}

async function autoCheckRequirements() {
  const el = document.getElementById("qMsg");
  if (el) el.textContent = T("Checking pending submissions against the assignment rules…");
  try {
    const r = await api("/api/admin/submissions/autocheck", {method:"POST", json:{}});
    const nrej = (r.rejected||[]).length;
    if (el) el.textContent = `${T("Checked")} ${r.checked} · ${nrej} ${T("sent back")} · ${(r.still_pending||[]).length} ${T("still ok")}`;
    toast(nrej ? `Auto-rejected ${nrej}: ${r.rejected.map(x=>x.slug).join(", ")}` : T("Everything still pending meets the rules."), 6000);
    setTimeout(viewAdmin, 700);
  } catch (e) { if (el) el.textContent = ""; toast(`!${e.message||e}`, 5000); }
}

// ---------------- boot
(async function init() {
  refreshStoreStatus();                 // deadline banner + submit gate
  setInterval(refreshStoreStatus, 60_000);   // instructor can move the deadline; clients follow within a minute
  await loadMe();
  window.addEventListener("hashchange", router);
  document.addEventListener("click", e => {
    if (e.target === $("#authOverlay")) closeAuth();
    const prof = e.target;
    if (prof === $("#profileModal")) closeProfile();
  });
  const sideSearch = () => {
    const s = $("#sideSearch"); if (!s) return null;
    if ((location.hash||"#/") !== "#/all") location.hash = "#/all";
    return s.value.trim().toLowerCase();
  };
  window.addEventListener("input", e => {
    if (e.target?.id === "sideSearch" && (location.hash||"#/") === "#/all") filterShelf(e.target.value.toLowerCase());
  });
  renderShots(); // safety: nothing to do before a form exists, keeps shot state consistent
  router();
  const q = new URLSearchParams(location.search);
  if (q.has("signin")) openAuth(q.get("tab") || "login");
})();

function filterShelf(term) {
  $$("#view .lk-item").forEach(el => { el.style.display = (!term || el.textContent.toLowerCase().includes(term)) ? "" : "none"; });
}

// expose to inline onclick handlers
window.$ = $; window.$$=$$; window.esc=esc; window.api=api; window.toast=toast;
window.openAuth=openAuth; window.closeAuth=closeAuth; window.setAuthTab=setAuthTab;
window.goPublish=()=>{
  if (!ME?.ok) return openAuth("register");
  if (!submissionsOpen()) { toast("!"+T(CLOSED_MSG), 5000); return; }
  location.hash = "#/publish";
};
window.doLogin=doLogin; window.doRegister=doRegister; window.guard=guard;
window.logout=logout;
window.openProfile=openProfile; window.closeProfile=closeProfile; window.saveProfile=saveProfile;
window.refreshDl=refreshDl; window.adminAction=adminAction; window.flagBtn=flagBtn;
window.defaultSlug=n=>(n||"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,40);
window.pickIcon=pickIcon; window.createApp=createApp; window.saveEdit=saveEdit;
window.uploadShot=uploadShot; window.shotOp=shotOp; window.renderShots=renderShots;
window.subAction=subAction; window.importClassroom=importClassroom; window.syncRoster=syncRoster; window.resubmitListing=resubmitListing; window.refreshFromRepo=refreshFromRepo;
window.previewSubmission=previewSubmission;
