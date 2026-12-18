// AT AdShield – ẩn phần tử quảng cáo bằng CSS theo cấp độ.
(() => {
  "use strict";
  const CSS = {
    // Cấp 1: chỉ YouTube + khung quảng cáo của Google
    1: {
      youtube: [
        "#masthead-ad", "ytd-ad-slot-renderer", "ad-slot-renderer",
        "ytd-in-feed-ad-layout-renderer", "ytd-banner-promo-renderer",
        "ytd-promoted-sparkles-web-renderer", "ytd-promoted-video-renderer",
        "ytd-display-ad-renderer", "ytd-compact-promoted-video-renderer",
        "ytd-search-pyv-renderer", "ytd-player-legacy-desktop-watch-ads-renderer",
        "ytd-action-companion-ad-renderer", "ytd-companion-slot-renderer",
        "#player-ads", ".ytp-ad-overlay-container", ".ytp-ad-image-overlay",
        "ytd-rich-item-renderer:has(ytd-ad-slot-renderer)",
        "ytd-rich-item-renderer:has(ad-slot-renderer)",
        "ytd-reel-video-renderer:has(ad-slot-renderer)",
        "ytm-promoted-sparkles-web-renderer", "ytm-companion-ad-renderer",
        "ytd-engagement-panel-section-list-renderer[target-id='engagement-panel-ads']",
      ],
      all: [
        "ins.adsbygoogle", "iframe[src*='doubleclick.net']",
        "iframe[src*='googlesyndication.com']", "div[id^='google_ads_iframe']",
        "div[id^='div-gpt-ad']",
      ],
    },
    // Cấp 2: khung quảng cáo phổ biến
    2: {
      youtube: ["ytd-statement-banner-renderer", "ytd-primetime-promo-renderer"],
      all: [
        "[data-ad-slot]", "[data-google-query-id]", "[id^='taboola-']",
        ".OUTBRAIN", "[data-widget-id^='outbrain']", ".trc_related_container",
        "[id*='_ad_container']", "[class*='ad-container']", ".advertisement",
        "[aria-label='Advertisement']", "[aria-label='Quảng cáo']",
        // Classic ad / bait class names (EasyList generic)
        ".textads", ".banner-ads", ".banner_ads", ".ad-unit", ".afs_ads",
        ".ad-zone", ".ad-space", ".adsbox", ".adbox", ".AdBox", ".ADBox",
        ".adbox-wrapper", ".adSocial", ".ad-banner", ".ad_banner", ".adBanner",
        ".ad-slot", ".ad_slot", ".adslot", ".sponsor-ad", ".top-ad", ".sidebar-ad",
      ],
    },
    // Cấp 3: quảng bá, merch, banner dính
    3: {
      youtube: [
        "ytd-merch-shelf-renderer", "ytd-brand-video-singleton-renderer",
        "ytd-brand-video-shelf-renderer", "ytd-mealbar-promo-renderer",
        "tp-yt-paper-dialog:has(ytd-mealbar-promo-renderer)",
        ".ytp-paid-content-overlay", ".ytp-suggested-action",
        "ytd-ticket-shelf-renderer", "ytd-product-details-renderer",
      ],
      all: [
        "[class*='sticky-ad']", "[id*='sticky-ad']", "[class*='adsbox']",
        "[class^='ad-'][class*='banner']", "[id^='ad-'][id*='banner']",
        "[class*='sponsored-content']", "[class*='native-ad']",
        ".banner-ads", ".ads-banner", ".qc-banner", ".box-qc", ".quangcao",
      ],
    },
    // Cấp 4: mạnh tay – có thể ẩn nhầm nội dung
    4: {
      youtube: [
        "tp-yt-paper-dialog:has(ytd-enforcement-message-view-model)",
        "ytd-popup-container:has(ytd-enforcement-message-view-model) ~ tp-yt-iron-overlay-backdrop",
      ],
      all: [
        ".ad", ".ads", ".adv", ".advert", "[class*='-ads-']", "[id*='-ads-']",
        "[class*='popup-ad']", "[id*='popunder']",
        "#onetrust-banner-sdk", "#CybotCookiebarDialog", ".cc-window",
        "[class*='cookie-banner']", "[id*='cookie-banner']",
        ".fb_iframe_widget", ".twitter-follow-button", ".addthis_toolbox",
      ],
    },
  };

  const isYT = /(^|\.)youtube\.com$/.test(location.hostname);
  const STYLE_ID = "at-adshield-style";

  function build(level) {
    const sels = [];
    for (let l = 1; l <= level; l++) {
      sels.push(...CSS[l].all);
      if (isYT) sels.push(...CSS[l].youtube);
    }
    // Viết từng selector riêng để 1 selector lỗi không làm hỏng cả khối
    return sels.map((s) => `${s}{display:none!important}`).join("\n");
  }

  function apply(state) {
    const h = location.hostname;
    const paused = state.paused.some((p) => h === p || h.endsWith("." + p));
    let el = document.getElementById(STYLE_ID);
    if (!state.enabled || paused) { if (el) el.remove(); return; }
    if (!el) {
      el = document.createElement("style");
      el.id = STYLE_ID;
      (document.head || document.documentElement).appendChild(el);
    }
    el.textContent = build(state.level);
  }

  let state = { enabled: true, level: 2, paused: [] };
  chrome.storage.local.get(state).then((s) => { state = s; apply(state); });
  chrome.storage.onChanged.addListener((c, area) => {
    if (area !== "local") return;
    for (const k of ["enabled", "level", "paused"]) if (c[k]) state[k] = c[k].newValue;
    apply(state);
  });
})();
