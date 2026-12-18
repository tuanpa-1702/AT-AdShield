// AT AdShield – service worker
const DEFAULTS = { enabled: true, level: 2, paused: [] };
const RULESETS = ["level1", "level2", "level3", "level4"];
const YT_SCRIPT_ID = "yt-main";
const PAUSE_RULE_BASE = 1000;

async function getState() {
  const s = await chrome.storage.local.get(DEFAULTS);
  return { ...DEFAULTS, ...s };
}

async function applyRulesets({ enabled, level }) {
  const on = enabled ? RULESETS.slice(0, level) : [];
  const off = RULESETS.filter((r) => !on.includes(r));
  await chrome.declarativeNetRequest.updateEnabledRulesets({
    enableRulesetIds: on,
    disableRulesetIds: off,
  });
}

// Trang tạm dừng: allowAllRequests cho cả trang (bao gồm request con)
async function applyPausedRules(paused) {
  const existing = await chrome.declarativeNetRequest.getDynamicRules();
  const removeRuleIds = existing.map((r) => r.id);
  const addRules = paused.map((host, i) => ({
    id: PAUSE_RULE_BASE + i,
    priority: 100,
    action: { type: "allowAllRequests" },
    condition: { requestDomains: [host], resourceTypes: ["main_frame", "sub_frame"] },
  }));
  await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds, addRules });
}

// Script MAIN world cho YouTube phải chạy TRƯỚC script của YouTube,
// nên đăng ký động để bật/tắt theo trạng thái mà không cần đọc storage.
async function applyYouTubeScript({ enabled, paused }) {
  try {
    await chrome.scripting.unregisterContentScripts({ ids: [YT_SCRIPT_ID] });
  } catch (_) { /* chưa đăng ký */ }
  const ytPaused = paused.some((h) => h === "youtube.com" || h.endsWith(".youtube.com"));
  if (!enabled || ytPaused) return;
  await chrome.scripting.registerContentScripts([{
    id: YT_SCRIPT_ID,
    js: ["content/yt-main.js"],
    matches: ["https://*.youtube.com/*"],
    runAt: "document_start",
    world: "MAIN",
    allFrames: true,
    persistAcrossSessions: true,
  }]);
}

async function applyAll() {
  const state = await getState();
  await applyRulesets(state);
  await applyPausedRules(state.paused);
  await applyYouTubeScript(state);
  chrome.action.setBadgeBackgroundColor({ color: state.enabled ? "#c62828" : "#777" });
  try {
    // Badge is drawn from our own counter so it always matches the popup
    await chrome.declarativeNetRequest.setExtensionActionOptions({
      displayActionCountAsBadgeText: false,
    });
  } catch (_) {}
}

chrome.runtime.onInstalled.addListener(async () => {
  const s = await chrome.storage.local.get(null);
  await chrome.storage.local.set({ ...DEFAULTS, ...s });
  await applyAll();
});
chrome.runtime.onStartup.addListener(applyAll);

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  if (changes.enabled || changes.level || changes.paused) applyAll();
});

// ---------- Ad counters ----------
// tabCounts (session storage): ads blocked on the current page of each tab
// totalBlocked (local storage): all-time total
let pendingTotal = 0;
const pendingTabs = {};
let flushTimer = null;

function bump(tabId, n = 1) {
  pendingTotal += n;
  if (tabId >= 0) pendingTabs[tabId] = (pendingTabs[tabId] || 0) + n;
  if (!flushTimer) flushTimer = setTimeout(flush, 120);
}

async function flush() {
  flushTimer = null;
  const add = pendingTotal;
  const tabs = { ...pendingTabs };
  pendingTotal = 0;
  for (const k in pendingTabs) delete pendingTabs[k];
  const { totalBlocked = 0 } = await chrome.storage.local.get("totalBlocked");
  await chrome.storage.local.set({ totalBlocked: totalBlocked + add });
  const { tabCounts = {} } = await chrome.storage.session.get("tabCounts");
  for (const id in tabs) tabCounts[id] = (tabCounts[id] || 0) + tabs[id];
  await chrome.storage.session.set({ tabCounts });
  for (const id in tabs) setBadge(Number(id), tabCounts[id]);
}

function setBadge(tabId, n) {
  const text = !n ? "" : n > 999 ? Math.floor(n / 1000) + "k" : String(n);
  chrome.action.setBadgeText({ tabId, text }).catch(() => {});
}

// Chromium (unpacked): an event for every blocked request -> true realtime.
// Firefox: no onRuleMatchedDebug yet, so read getMatchedRules() and add the
// difference since the last read (on page load, tab updates and popup polling).
const HAS_DEBUG_EVENT = !!chrome.declarativeNetRequest.onRuleMatchedDebug;

if (HAS_DEBUG_EVENT) {
  chrome.declarativeNetRequest.onRuleMatchedDebug.addListener((info) => {
    if (info.rule.rulesetId === "_dynamic") return; // pause rules are allow, not block
    bump(info.request.tabId);
  });
}

async function syncTab(tabId) {
  if (HAS_DEBUG_EVENT || tabId == null || tabId < 0) return;
  try {
    const { rulesMatchedInfo } = await chrome.declarativeNetRequest.getMatchedRules({ tabId });
    const n = rulesMatchedInfo.filter((m) => m.rule.rulesetId !== "_dynamic").length;
    const { netSeen = {} } = await chrome.storage.session.get("netSeen");
    const seen = netSeen[tabId] || 0;
    if (n > seen) {
      netSeen[tabId] = n;
      await chrome.storage.session.set({ netSeen });
      bump(tabId, n - seen);
    }
  } catch (_) { /* permission missing or tab gone */ }
}

if (!HAS_DEBUG_EVENT) {
  chrome.webNavigation?.onCompleted.addListener((d) => { if (d.frameId === 0) syncTab(d.tabId); });
  chrome.tabs.onUpdated.addListener((tabId) => syncTab(tabId));
}

// Video ads skipped by the content script
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg && msg.type === "ping") { reply({ counters: 1 }); return; }
  if (msg && msg.type === "sync") { syncTab(msg.tabId).then(() => reply({ ok: 1 })); return true; }
  if (msg && msg.type === "yt-ad-handled") {
    bump(sender.tab ? sender.tab.id : -1);
    chrome.storage.local.get({ ytAds: 0 }).then(({ ytAds }) =>
      chrome.storage.local.set({ ytAds: ytAds + 1 })
    );
  }
});

// Reset the per-tab counter when the tab loads a new page
async function resetTab(tabId) {
  const { tabCounts = {} } = await chrome.storage.session.get("tabCounts");
  if (tabId in tabCounts) {
    delete tabCounts[tabId];
    await chrome.storage.session.set({ tabCounts });
  }
  const { netSeen } = await chrome.storage.session.get("netSeen");
  if (netSeen && tabId in netSeen) {
    delete netSeen[tabId];
    await chrome.storage.session.set({ netSeen });
  }
  setBadge(tabId, 0);
}
chrome.webNavigation?.onCommitted.addListener((d) => {
  if (d.frameId === 0 && d.transitionType !== "auto_subframe") resetTab(d.tabId);
});
chrome.tabs.onRemoved.addListener(resetTab);
