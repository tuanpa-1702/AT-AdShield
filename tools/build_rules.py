#!/usr/bin/env python3
"""Sinh rules/level1..4.json cho declarativeNetRequest.

Sửa danh sách bên dưới rồi chạy:  python3 tools/build_rules.py
Mỗi cấp chỉ chứa phần BỔ SUNG; cấp N bật đồng thời rules của cấp 1..N.
"""
import json, os

SUB = ["sub_frame", "script", "image", "xmlhttprequest", "ping", "media",
       "object", "stylesheet", "font", "websocket", "other"]

# ---------- Cấp 1: YouTube + mạng quảng cáo của Google ----------
L1_DOMAINS = [
    "doubleclick.net", "googlesyndication.com", "googleadservices.com",
    "adservice.google.com", "pagead2.googlesyndication.com",
    "googletagservices.com",
]
L1_URL_FILTERS = [  # quảng cáo / theo dõi quảng cáo của YouTube
    "||youtube.com/api/stats/ads",
    "||youtube.com/pagead/",
    "||youtube.com/ptracking",
    "||youtube.com/get_midroll_",
    "||youtube.com/pcs/activeview",
    "||youtube.com/youtubei/v1/player/ad_break",
    "||youtube.com/api/stats/delayplay",
    "||youtube.com/generate_204?*ad_",
]

# ---------- Cấp 2: mạng quảng cáo phổ biến ----------
L2_DOMAINS = [
    "adnxs.com", "adsrvr.org", "criteo.com", "criteo.net", "taboola.com",
    "outbrain.com", "amazon-adsystem.com", "pubmatic.com", "rubiconproject.com",
    "openx.net", "casalemedia.com", "indexww.com", "smartadserver.com",
    "33across.com", "sharethrough.com", "teads.tv", "yieldmo.com", "adform.net",
    "bidswitch.net", "contextweb.com", "lijit.com", "sovrn.com", "media.net",
    "revcontent.com", "mgid.com", "propellerads.com", "popads.net",
    "popcash.net", "adsterra.com", "exoclick.com", "juicyads.com",
    "trafficjunky.net", "zedo.com", "adroll.com", "advertising.com",
    "ads.yahoo.com", "adblade.com", "adcolony.com", "applovin.com",
    "unityads.unity3d.com", "inmobi.com", "smaato.net", "spotxchange.com",
    "springserve.com", "undertone.com", "gumgum.com", "kargo.com",
    "triplelift.com", "3lift.com", "onetag-sys.com", "yieldlab.net",
    "adition.com", "stickyadstv.com", "zemanta.com", "popmyads.com",
    "hilltopads.net", "clickadu.com", "adcash.com", "admaven.com",
    "richpartners.co", "pushhouse.io", "galaksion.com",
]

# ---------- Cấp 3: trình theo dõi, đo lường, popup, mạng QC Việt Nam ----------
L3_DOMAINS = [
    "google-analytics.com", "googletagmanager.com", "imasdk.googleapis.com",
    "scorecardresearch.com", "quantserve.com", "quantcount.com", "hotjar.com",
    "mixpanel.com", "segment.io", "clarity.ms", "moatads.com",
    "adsafeprotected.com", "doubleverify.com", "chartbeat.com",
    "krxd.net", "bluekai.com", "demdex.net", "everesttech.net", "mathtag.com",
    "rlcdn.com", "agkn.com", "tapad.com", "crwdcntrl.net", "exelator.com",
    "eyeota.net", "bat.bing.com", "analytics.tiktok.com", "ads-twitter.com",
    "ads.linkedin.com", "px.ads.linkedin.com",
    # Mạng quảng cáo VN – kiểm tra kỹ nếu trang báo nào bị lỗi hiển thị
    "eclick.vn", "adtima.vn", "ambientplatform.vn", "admicro.vn",
]

# ---------- Cấp 4: widget MXH, thông báo đẩy, chia sẻ ----------
L4_DOMAINS = [
    "connect.facebook.net", "platform.twitter.com", "addthis.com",
    "sharethis.com", "onesignal.com", "pushcrew.com", "pushengage.com",
    "subscribers.com", "izooto.com", "disqusads.com", "zergnet.com",
    "newsmax.com", "intergient.com", "cdn.pushalert.co",
]


def rules(domains, url_filters, start_id=1):
    out, rid = [], start_id
    if domains:
        out.append({
            "id": rid, "priority": 1, "action": {"type": "block"},
            "condition": {"requestDomains": sorted(set(domains)),
                          "resourceTypes": SUB},
        })
        rid += 1
    for f in url_filters:
        out.append({
            "id": rid, "priority": 1, "action": {"type": "block"},
            "condition": {"urlFilter": f, "resourceTypes": SUB},
        })
        rid += 1
    return out


def main():
    base = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "rules")
    os.makedirs(base, exist_ok=True)
    levels = {
        "level1": rules(L1_DOMAINS, L1_URL_FILTERS),
        "level2": rules(L2_DOMAINS, []),
        "level3": rules(L3_DOMAINS, []),
        "level4": rules(L4_DOMAINS, []),
    }
    for name, data in levels.items():
        with open(os.path.join(base, name + ".json"), "w", encoding="utf-8") as f:
            json.dump(data, f, indent=1)
        print(name, len(data), "rules")


if __name__ == "__main__":
    main()
