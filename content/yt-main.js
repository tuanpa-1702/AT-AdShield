// AT AdShield – chạy trong MAIN world của YouTube, trước script của trang.
// Gỡ dữ liệu quảng cáo khỏi phản hồi player để trình phát không biết có QC.
(() => {
  "use strict";
  if (window.__atAdShield) return;
  window.__atAdShield = true;

  const AD_KEYS = ["adPlacements", "adSlots", "playerAds", "adBreakHeartbeatParams"];
  const AD_HINT = /"(adPlacements|adSlots|playerAds)"/;
  const API_RE = /\/youtubei\/v1\/(player|next|browse|search|reel)/;

  // Gỡ key quảng cáo, đi sâu có giới hạn để tránh tốn CPU
  function prune(obj, depth = 0) {
    if (!obj || typeof obj !== "object" || depth > 14) return obj;
    for (const k of AD_KEYS) {
      if (k in obj) { try { delete obj[k]; } catch (_) { obj[k] = undefined; } }
    }
    // Quảng cáo trong lưới trang chủ / kết quả tìm kiếm
    if (Array.isArray(obj)) {
      for (let i = obj.length - 1; i >= 0; i--) {
        const it = obj[i];
        if (it && typeof it === "object" && isAdItem(it)) obj.splice(i, 1);
        else prune(it, depth + 1);
      }
      return obj;
    }
    for (const k in obj) {
      const v = obj[k];
      if (v && typeof v === "object") prune(v, depth + 1);
    }
    return obj;
  }

  function isAdItem(it) {
    const c = it.richItemRenderer && it.richItemRenderer.content;
    if (c && (c.adSlotRenderer || c.displayAdRenderer)) return true;
    return !!(it.adSlotRenderer || it.promotedSparklesWebRenderer ||
              it.searchPyvRenderer || it.promotedVideoRenderer);
  }

  // 1) JSON.parse
  const origParse = JSON.parse;
  JSON.parse = function (text, reviver) {
    const out = origParse.call(this, text, reviver);
    if (typeof text === "string" && AD_HINT.test(text)) prune(out);
    return out;
  };

  // 2) fetch Response (YouTube dùng fetch cho /youtubei/v1/*)
  const origJson = Response.prototype.json;
  Response.prototype.json = function () {
    const url = this.url || "";
    return origJson.call(this).then((d) => (API_RE.test(url) ? prune(d) : d));
  };
  const origText = Response.prototype.text;
  Response.prototype.text = function () {
    const url = this.url || "";
    return origText.call(this).then((t) => {
      if (!API_RE.test(url) || !AD_HINT.test(t)) return t;
      try { return JSON.stringify(prune(origParse(t))); } catch (_) { return t; }
    });
  };

  // 3) XHR (bản cũ / embed)
  const xhrOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url) {
    this.__atUrl = String(url || "");
    return xhrOpen.apply(this, arguments);
  };
  const rtDesc = Object.getOwnPropertyDescriptor(XMLHttpRequest.prototype, "responseText");
  if (rtDesc && rtDesc.get) {
    Object.defineProperty(XMLHttpRequest.prototype, "responseText", {
      configurable: true,
      get() {
        const t = rtDesc.get.call(this);
        if (this.readyState !== 4 || !API_RE.test(this.__atUrl || "") || !AD_HINT.test(t)) return t;
        try { return JSON.stringify(prune(origParse(t))); } catch (_) { return t; }
      },
    });
  }

  // 4) Biến khởi tạo nhúng sẵn trong HTML
  function trap(name) {
    let value = window[name];
    if (value) prune(value);
    try {
      Object.defineProperty(window, name, {
        configurable: true,
        get() { return value; },
        set(v) { value = prune(v); },
      });
    } catch (_) {}
  }
  trap("ytInitialPlayerResponse");
  trap("ytInitialData");

  // 5) playerResponse truyền qua ytplayer.config / ytcfg
  document.addEventListener("yt-navigate-finish", () => {
    try {
      const p = document.querySelector("#movie_player");
      const r = p && p.getPlayerResponse && p.getPlayerResponse();
      if (r) prune(r);
    } catch (_) {}
  });
})();
