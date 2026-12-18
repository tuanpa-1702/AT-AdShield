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
    await chrome.declarativeNetRequest.setExtensionActionOptions({
      displayActionCountAsBadgeText: state.enabled,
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

// Đếm quảng cáo YouTube đã xử lý (gửi từ content script)
chrome.runtime.onMessage.addListener((msg) => {
  if (msg && msg.type === "yt-ad-handled") {
    chrome.storage.local.get({ ytAds: 0 }).then(({ ytAds }) =>
      chrome.storage.local.set({ ytAds: ytAds + 1 })
    );
  }
});
