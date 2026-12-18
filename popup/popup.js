const LEVELS = {
  1: ["Nhẹ", "Chặn quảng cáo YouTube (video, trang chủ, tìm kiếm, Shorts) và mạng quảng cáo của Google. Hầu như không làm lỗi trang."],
  2: ["Cân bằng", "Thêm ~60 mạng quảng cáo phổ biến (Criteo, Taboola, Outbrain, popup…) và ẩn khung quảng cáo thường gặp. Khuyên dùng."],
  3: ["Mạnh", "Thêm trình theo dõi/đo lường (Analytics, Hotjar, Clarity…), mạng QC Việt Nam, merch/quảng bá trên YouTube. Một số trình phát video trên trang báo có thể lỗi."],
  4: ["Tối đa", "Thêm widget mạng xã hội, thông báo đẩy, banner cookie, ẩn hộp cảnh báo chặn QC của YouTube và bộ lọc CSS rộng. Dễ ẩn nhầm nội dung – dùng khi cần."],
};

const $ = (id) => document.getElementById(id);
let state = { enabled: true, level: 2, paused: [], ytAds: 0 };
let host = "";
let tabId = null;
const fmt = (n) => (n >= 10000 ? (n / 1000).toFixed(1) + "k" : String(n));

function render() {
  document.body.classList.toggle("off", !state.enabled);
  $("enabled").checked = state.enabled;
  $("level").value = state.level;
  const [name, desc] = LEVELS[state.level];
  $("levelName").textContent = name;
  $("levelDesc").textContent = desc;
  const pct = ((state.level - 1) / 3) * 100;
  $("level").style.background =
    `linear-gradient(to right, var(--red) ${pct}%, var(--track) ${pct}%)`;

  $("host").textContent = host || "Không áp dụng";
  const btn = $("pauseBtn");
  btn.disabled = !host;
  const paused = host && state.paused.includes(host);
  btn.textContent = paused ? "Đang tạm dừng – bật lại" : "Tạm dừng trên trang này";
  btn.classList.toggle("paused", !!paused);
  $("ytAds").textContent = fmt(state.ytAds || 0);
}

async function init() {
  state = await chrome.storage.local.get({ enabled: true, level: 2, paused: [], ytAds: 0 });
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab && /^https?:/.test(tab.url || "")) {
    host = new URL(tab.url).hostname.replace(/^www\./, "");
    tabId = tab.id;
    try {
      // Đếm số request bị chặn trong tab này (cần quyền declarativeNetRequestFeedback)
      const r = await chrome.declarativeNetRequest.getMatchedRules({ tabId });
      $("blocked").textContent = fmt(r.rulesMatchedInfo.length);
    } catch (_) {
      $("blocked").textContent = "–";
    }
  }
  render();
}

$("level").addEventListener("input", (e) => {
  state.level = Number(e.target.value);
  render();
});
$("level").addEventListener("change", () => chrome.storage.local.set({ level: state.level }));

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
