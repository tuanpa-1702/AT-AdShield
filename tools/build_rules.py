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
    # Ad endpoints of large platforms (full hostnames, not whole platforms)
    "adtago.s3.amazonaws.com", "advice-ads.s3.amazonaws.com",
    "pagead2.googleadservices.com", "afs.googlesyndication.com",
    "an.facebook.com", "ads-api.twitter.com", "ads.pinterest.com",
    "ads.youtube.com", "ads.tiktok.com", "ads-sg.tiktok.com", "ads-api.tiktok.com",
    "partnerads.ysm.yahoo.com", "gemini.yahoo.com", "adtech.yahooinc.com",
    "adfox.yandex.ru", "offerwall.yandex.net",
    "iadsdk.apple.com", "api-adservices.apple.com",
]
L2_URL_FILTERS = [  # first-party bait/ad scripts (script requests only)
    "/pagead.js", "/widget/ads.", "/adsbygoogle.js", "/show_ads.js",
]

# ---------- Trackers (EasyPrivacy-like) – enabled from level 2, like uBlock's defaults ----------
TRACKERS = [
    "google-analytics.com", "googletagmanager.com",
    "scorecardresearch.com", "quantserve.com", "quantcount.com", "hotjar.com",
    "mixpanel.com", "segment.io", "clarity.ms", "moatads.com",
    "adsafeprotected.com", "doubleverify.com", "chartbeat.com",
    "krxd.net", "bluekai.com", "demdex.net", "everesttech.net", "mathtag.com",
    "rlcdn.com", "agkn.com", "tapad.com", "crwdcntrl.net", "exelator.com",
    "eyeota.net", "bat.bing.com", "analytics.tiktok.com", "ads-twitter.com",
    "ads.linkedin.com", "px.ads.linkedin.com",
    # Session recording / analytics
    "analytics.google.com", "click.googleanalytics.com",
    "analyticsengine.s3.amazonaws.com", "analytics.s3.amazonaws.com",
    "mouseflow.com", "freshmarketer.com", "luckyorange.com", "luckyorange.net",
    "stats.wp.com", "fullstory.com", "smartlook.com", "crazyegg.com",
    "inspectlet.com", "logrocket.com", "heapanalytics.com", "amplitude.com",
    # Social trackers
    "pixel.facebook.com", "analytics.pointdrive.linkedin.com",
    "log.pinterest.com", "trk.pinterest.com", "ct.pinterest.com",
    "events.reddit.com", "events.redditmedia.com", "alb.reddit.com",
    "business-api.tiktok.com", "analytics-sg.tiktok.com", "log.byteoversea.com",
    "snap.licdn.com", "tr.snapchat.com", "sc-static.net",
    # Mixed ad & tracking (Yahoo, Yandex)
    "analytics.yahoo.com", "geo.yahoo.com", "udcm.yahoo.com",
    "analytics.query.yahoo.com", "log.fc.yahoo.com",
    "appmetrica.yandex.ru", "adfstat.yandex.ru", "metrika.yandex.ru",
    "mc.yandex.ru",
    # Device-maker telemetry & ads (OEMs)
    "iot-eu-logser.realme.com", "iot-logser.realme.com",
    "bdapi-ads.realmemobile.com", "bdapi-in-ads.realmemobile.com",
    "api.ad.xiaomi.com", "sdkconfig.ad.xiaomi.com", "sdkconfig.ad.intl.xiaomi.com",
    "data.mistat.xiaomi.com", "data.mistat.india.xiaomi.com",
    "data.mistat.rus.xiaomi.com", "tracking.rus.miui.com", "tracking.miui.com",
    "adsfs.oppomobile.com", "adx.ads.oppomobile.com", "ck.ads.oppomobile.com",
    "data.ads.oppomobile.com",
    "metrics.data.hicloud.com", "metrics2.data.hicloud.com", "grs.hicloud.com",
    "logservice.hicloud.com", "logservice1.hicloud.com", "logbak.hicloud.com",
    "click.oneplus.cn", "click.oneplus.com",
    "samsungads.com", "smetrics.samsung.com", "nmetrics.samsung.com",
    "2o7.net", "analytics-api.samsunghealthcn.com",
    "metrics.icloud.com", "metrics.mzstatic.com",
    "books-analytics-events.apple.com", "weather-analytics-events.apple.com",
    "notes-analytics-events.apple.com",
]

# ---------- Level 3: error reporting, video ad SDKs, Vietnamese ad networks ----------
L3_DOMAINS = [
    "imasdk.googleapis.com",
    "eclick.vn", "adtima.vn", "ambientplatform.vn", "admicro.vn",
    "bugsnag.com", "sentry-cdn.com", "getsentry.com", "ingest.sentry.io",
    "rollbar.com", "trackjs.com", "raygun.io", "extmaps-api.yandex.net",
]
L3_URL_FILTERS = ["/ads.js"]

# ---------- Cấp 4: widget MXH, thông báo đẩy, chia sẻ ----------
L4_DOMAINS = [
    "connect.facebook.net", "platform.twitter.com", "addthis.com",
    "sharethis.com", "onesignal.com", "pushcrew.com", "pushengage.com",
    "subscribers.com", "izooto.com", "disqusads.com", "zergnet.com",
    "newsmax.com", "intergient.com", "cdn.pushalert.co",
]


def rules(domains, url_filters, third_party=False, filter_types=SUB):
    """third_party=True: only block when the request comes from another site,
    so e.g. analytics.google.com still works when you open it directly."""
    out, rid = [], 1
    if domains:
        cond = {"requestDomains": sorted(set(domains)), "resourceTypes": SUB}
        if third_party:
            cond["domainType"] = "thirdParty"
        out.append({"id": rid, "priority": 1, "action": {"type": "block"}, "condition": cond})
        rid += 1
    for f in url_filters:
        out.append({
            "id": rid, "priority": 1, "action": {"type": "block"},
            "condition": {"urlFilter": f, "resourceTypes": filter_types},
        })
        rid += 1
    return out


def main():
    base = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "rules")
    os.makedirs(base, exist_ok=True)
    levels = {
        "level1": rules(L1_DOMAINS, L1_URL_FILTERS),
        "level2": rules(L2_DOMAINS + TRACKERS, L2_URL_FILTERS, True, ["script"]),
        "level3": rules(L3_DOMAINS, L3_URL_FILTERS, True, ["script"]),
        "level4": rules(L4_DOMAINS, [], True),
    }
    for name, data in levels.items():
        with open(os.path.join(base, name + ".json"), "w", encoding="utf-8") as f:
            json.dump(data, f, indent=1)
        print(name, len(data), "rules")


if __name__ == "__main__":
    main()
