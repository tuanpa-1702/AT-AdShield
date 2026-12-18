// AT AdShield – lớp dự phòng cho YouTube (isolated world).
// Nếu quảng cáo vẫn lọt qua (ví dụ quảng cáo ghép phía máy chủ),
// tự bấm "Bỏ qua", tắt tiếng và tua hết quảng cáo.
(() => {
  "use strict";
  let state = { enabled: true, level: 2, paused: [] };
  let wasAd = false;
  let savedRate = 1;
  let savedMuted = false;

  const SKIP_SEL = [
    ".ytp-skip-ad-button", ".ytp-ad-skip-button", ".ytp-ad-skip-button-modern",
    ".ytp-ad-skip-button-slot button", ".videoAdUiSkipButton",
  ].join(",");
  const OVERLAY_CLOSE_SEL = ".ytp-ad-overlay-close-button";
  // Cấp 4: hộp thoại cảnh báo trình chặn quảng cáo
  const ENFORCE_SEL = "ytd-enforcement-message-view-model";

  function isPaused() {
    const h = location.hostname;
    return state.paused.some((p) => h === p || h.endsWith("." + p));
  }
  function active() { return state.enabled && !isPaused(); }

  function tick() {
    if (!active()) return;
    const player = document.querySelector("#movie_player, .html5-video-player");
    const video = player && player.querySelector("video");
    if (!player || !video) return;

    const isAd = player.classList.contains("ad-showing") ||
                 player.classList.contains("ad-interrupting");

    if (isAd) {
      if (!wasAd) {
        wasAd = true;
        savedRate = video.playbackRate === 16 ? 1 : video.playbackRate;
        savedMuted = video.muted;
        chrome.runtime.sendMessage({ type: "yt-ad-handled" }).catch(() => {});
      }
      const skip = document.querySelector(SKIP_SEL);
      if (skip) skip.click();
      video.muted = true;
      if (Number.isFinite(video.duration) && video.duration > 0) {
        try { video.currentTime = Math.max(video.duration - 0.1, 0); } catch (_) {}
      }
      try { video.playbackRate = 16; } catch (_) {}
    } else if (wasAd) {
      wasAd = false;
      try { video.playbackRate = savedRate; } catch (_) {}
      video.muted = savedMuted;
    }

    const close = document.querySelector(OVERLAY_CLOSE_SEL);
    if (close) close.click();

    if (state.level >= 4) {
      const dlg = document.querySelector(ENFORCE_SEL);
      if (dlg) {
        const box = dlg.closest("tp-yt-paper-dialog");
        if (box) box.remove();
        const bd = document.querySelector("tp-yt-iron-overlay-backdrop");
        if (bd) bd.remove();
        if (video.paused && !isAd) video.play().catch(() => {});
      }
    }
  }

  chrome.storage.local.get({ enabled: true, level: 2, paused: [] }).then((s) => {
    state = s;
    let queued = false;
    const obs = new MutationObserver(() => {
      if (queued) return;
      queued = true;
      setTimeout(() => { queued = false; tick(); }, 50);
    });
    const start = () => {
      obs.observe(document.documentElement, {
        subtree: true, childList: true, attributes: true, attributeFilter: ["class"],
      });
      tick();
    };
    if (document.documentElement) start();
    else document.addEventListener("DOMContentLoaded", start, { once: true });
    setInterval(tick, 500); // phòng khi observer bỏ sót
  });

  chrome.storage.onChanged.addListener((c, area) => {
    if (area !== "local") return;
    for (const k of ["enabled", "level", "paused"]) if (c[k]) state[k] = c[k].newValue;
  });
})();
