const LEVELS = {
  1: ["Light", "Blocks video ads and the largest ad networks. Almost never breaks sites."],
  2: ["Balanced", "Blocks ad networks plus trackers, analytics, social pixels and device telemetry – similar to uBlock's defaults. Recommended."],
  3: ["Strong", "Adds error-reporting services, video ad SDKs, regional ad networks and sponsored promos. Some embedded players or sites may misbehave."],
  4: ["Max", "Adds social widgets, push notifications, cookie banners, anti-adblock pop-ups and broad CSS filters. May hide real content."],
};

const $ = (id) => document.getElementById(id);
let state = { enabled: true, level: 2, paused: [], ytAds: 0 };
let host = "";
let tabId = null;

function render() {
  document.body.classList.toggle("off", !state.enabled);
  $("enabled").checked = state.enabled;
  $("status").textContent = state.enabled ? "Protection on" : "Protection off";
  $("level").value = state.level;
  const [name, desc] = LEVELS[state.level];
  $("levelName").textContent = name;
  $("levelDesc").textContent = desc;
  const pct = ((state.level - 1) / 3) * 100;
  $("level").style.background =
    `linear-gradient(to right, var(--accent) ${pct}%, var(--track) ${pct}%)`;
  document.querySelectorAll(".marks span").forEach((s) =>
    s.classList.toggle("on", Number(s.dataset.v) === state.level));

  $("host").textContent = host || "Not available";
  const btn = $("pauseBtn");
  btn.disabled = !host;
  const paused = host && state.paused.includes(host);
  btn.textContent = paused ? "Paused · Resume" : "Pause here";
  btn.classList.toggle("paused", !!paused);
}

// Firefox may install MV3 extensions without site access; ask for it once
async function checkHostAccess() {
  try {
    const ok = await chrome.permissions.contains({ origins: ["<all_urls>"] });
    if (ok) return;
  } catch (_) { return; }
  const f = document.querySelector("footer");
  f.innerHTML = '<span class="warn">Site access is off, so ads can\'t be hidden.</span> <button id="grant">Allow on all sites</button>';
  document.getElementById("grant").addEventListener("click", async () => {
    const granted = await chrome.permissions.request({ origins: ["<all_urls>"] });
    if (granted) location.reload();
  });
}

function showReloadHint() {
  const f = document.querySelector("footer");
  f.innerHTML = '<span class="warn">Updated files are not active yet.</span> <button id="reloadExt">Reload extension</button>';
  document.getElementById("reloadExt").addEventListener("click", () => chrome.runtime.reload());
}

// The popup is read from disk every time, but block rules and the background
// script only load on extension reload. Compare the build stamp to detect that.
async function checkStale() {
  try {
    const res = await fetch(chrome.runtime.getURL("manifest.json"), { cache: "no-store" });
    const disk = await res.json();
    if (disk.version_name !== chrome.runtime.getManifest().version_name) showReloadHint();
  } catch (_) {}
}

const fmt = (n) => Number(n || 0).toLocaleString("en-US");

// Animate a counter from its current value to the new one
function setCount(el, value) {
  const from = Number(el.dataset.v || 0);
  el.dataset.v = value;
  if (value === from) { el.textContent = fmt(value); return; }
  if (value > from && from > 0) {
    el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump");
  }
  const start = performance.now(), dur = Math.min(400, 60 * (value - from) + 120);
  const step = (t) => {
    const k = Math.min(1, (t - start) / dur);
    el.textContent = fmt(Math.round(from + (value - from) * k));
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

async function loadCounts() {
  const { totalBlocked = 0 } = await chrome.storage.local.get("totalBlocked");
  setCount($("total"), totalBlocked);
  let tab = 0;
  if (tabId != null) {
    const { tabCounts = {} } = await chrome.storage.session.get("tabCounts");
    tab = tabCounts[tabId] || 0;
  }
  setCount($("blocked"), tab);
}

// Live update while the popup is open
chrome.storage.onChanged.addListener((c) => {
  if (c.totalBlocked || c.tabCounts) loadCounts();
});

async function init() {
  state = await chrome.storage.local.get({ enabled: true, level: 2, paused: [], ytAds: 0 });
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab && /^https?:/.test(tab.url || "")) {
    host = new URL(tab.url).hostname.replace(/^www\./, "");
    tabId = tab.id;
  }
  render();
  loadCounts();
  // Detect an outdated background script (extension not reloaded after update)
  chrome.runtime.sendMessage({ type: "ping" }).then((r) => {
    if (!r || !r.counters) showReloadHint();
  }).catch(showReloadHint);
  // Firefox has no per-request event: poll the background while the popup is open
  if (!chrome.declarativeNetRequest.onRuleMatchedDebug && tabId != null) {
    const sync = () => chrome.runtime.sendMessage({ type: "sync", tabId }).catch(() => {});
    sync();
    setInterval(sync, 1000);
  }
  checkHostAccess();
  checkStale();
}

function setLevel(v) {
  state.level = v;
  render();
  chrome.storage.local.set({ level: v });
}

$("level").addEventListener("input", (e) => { state.level = Number(e.target.value); render(); });
$("level").addEventListener("change", () => chrome.storage.local.set({ level: state.level }));
document.querySelectorAll(".marks span").forEach((s) =>
  s.addEventListener("click", () => setLevel(Number(s.dataset.v))));

$("enabled").addEventListener("change", (e) => {
  state.enabled = e.target.checked;
  chrome.storage.local.set({ enabled: state.enabled });
  render();
});

$("pauseBtn").addEventListener("click", async () => {
  if (!host) return;
  const set = new Set(state.paused);
  set.has(host) ? set.delete(host) : set.add(host);
  state.paused = [...set];
  await chrome.storage.local.set({ paused: state.paused });
  render();
  if (tabId != null) chrome.tabs.reload(tabId);
});

init();
