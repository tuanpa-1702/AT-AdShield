# AT AdShield

**English** | [Tiếng Việt](README.vi.md)

A lightweight, privacy-first ad and tracker blocker for **Chrome, Edge, Cốc Cốc and Firefox** (Manifest V3). One slider picks how aggressive it is, from *Light* to *Max*, and the popup shows a live count of what was blocked.

<p align="center">
  <img src="docs/images/popup-dark.png" alt="AT AdShield popup – dark theme" width="300">
  &nbsp;&nbsp;
  <img src="docs/images/popup-light.png" alt="AT AdShield popup – light theme" width="300">
</p>

## Test result

**100 % – 130 / 130** on [adblock.turtlecute.org](https://adblock.turtlecute.org/) (Chrome, level *Max*, 18 Dec 2026).

<p align="center">
  <img src="docs/images/test-result.png" alt="adblock.turtlecute.org result: 130 of 130 blocked" width="640">
</p>

> The test checks 126 fixed ad/tracker hostnames plus 4 cosmetic and script checks. A perfect score here does not mean every ad on every site is blocked – real-world coverage depends on the block lists (see [Limitations](#limitations)).

## Features
- **4 blocking levels** on a horizontal slider – changes apply instantly.
- **~215 ad, tracker and telemetry domains** grouped by risk, plus first-party ad-script patterns and ~100 element-hiding selectors.
- **Video ads** are removed from the player data before playback; anything that slips through is skipped, muted and fast-forwarded.
- **Live counters**: ads blocked on the current page and in total, also shown on the toolbar badge.
- **Pause per site** with one click.
- **Third-party aware**: tracker domains are blocked only when another site calls them, so their own dashboards still work.
- **Light and dark theme**, follows the system.
- **No data collection** – no servers, no analytics ([PRIVACY.md](PRIVACY.md)).

## Blocking levels
Levels are cumulative: level N applies everything from levels 1..N.

| Level | Adds | Risk of breaking pages |
|---|---|---|
| 1 Light | Video-ad endpoints, Google ad networks, common ad slots | Very low |
| 2 Balanced *(default)* | ~80 ad networks, trackers & analytics, social pixels, device-maker telemetry, classic ad/bait classes and scripts – similar to uBlock Origin's defaults | Low |
| 3 Strong | Error-reporting services (Sentry, Bugsnag…), video ad SDKs, Vietnamese ad networks, `/ads.js`, sponsored shelves | Medium |
| 4 Max | Social widgets, push-notification services, cookie banners, anti-adblock pop-ups, broad CSS (`.ad`, `.ads`…) | High |

## Install

### From source (all browsers)
```bash
git clone https://github.com/tuanpa-1702/AT-AdShield.git
cd AT-AdShield
python3 tools/build.py
```
This creates `dist/chromium/`, `dist/firefox/` and a `.zip` / `.xpi` package of each.

| Browser | Steps |
|---|---|
| **Chrome** | `chrome://extensions` → turn on **Developer mode** → **Load unpacked** → select `dist/chromium` (or the repo root) |
| **Edge** | `edge://extensions` → **Developer mode** → **Load unpacked** → `dist/chromium` |
| **Cốc Cốc** | `coccoc://extensions` → **Developer mode** → **Load unpacked** → `dist/chromium` |
| **Firefox** (temporary) | `about:debugging#/runtime/this-firefox` → **Load Temporary Add-on** → `dist/firefox/manifest.json` – removed when Firefox closes |
| **Firefox** (permanent) | Sign `dist/AT-AdShield-firefox-*.xpi` on [addons.mozilla.org](https://addons.mozilla.org/developers/) as *unlisted* (self-distribution), then open the signed file in Firefox |

Requirements: Chrome/Edge/Cốc Cốc 111+, Firefox 128+.
On Firefox, if the popup says *"Site access is off"*, click **Allow on all sites**.

### Updating
After pulling new code, run `python3 tools/build.py` and **reload the extension**. The popup detects when the files on disk are newer than the running version and shows a **Reload extension** button.

## How video ads are handled
1. `content/yt-main.js` runs before the page's own scripts and strips ad data (`adPlacements`, `adSlots`, `playerAds`) from the player response, `JSON.parse`, `fetch` and XHR, and drops ad tiles from feeds.
2. `rules/level1.json` blocks ad-serving and ad-measurement endpoints.
3. `content/yt-isolated.js` is the fallback: if an ad still plays it clicks *Skip*, mutes and seeks to the end.

## Project layout
```
manifest.json          Extension manifest (Chromium flavour; build.py derives Firefox)
background.js          Rulesets, paused sites, video script registration, counters
content/cosmetic.js    Element hiding per level
content/yt-main.js     Player-data ad stripping (page context)
content/yt-isolated.js Skip / fast-forward fallback
popup/                 Toolbar popup (slider, pause, counters)
rules/level1-4.json    Generated declarativeNetRequest rulesets
tools/build_rules.py   Block lists → rules/*.json
tools/build.py         Builds dist/chromium and dist/firefox packages
docs/images/           Screenshots
```

## Editing the block lists
- Network lists: edit `tools/build_rules.py`.
- Element hiding: edit `content/cosmetic.js`.
- Run `python3 tools/build.py`, then reload the extension.

## Browser differences
| | Chrome / Edge / Cốc Cốc | Firefox |
|---|---|---|
| Background | Service worker | Event page (`background.scripts`) |
| Live counter | Realtime, per request (unpacked install) | Updates on page load and every second while the popup is open; may undercount slightly |
| Install without store | Load unpacked | Temporary only, unless signed by Mozilla |

## Limitations
- The lists are hand-curated (~215 domains) and far smaller than EasyList / uBlock Origin filters, so some ads on niche sites will get through. Open an issue with the site URL.
- Ads stitched into the video stream on the server side (SSAI) can only be fast-forwarded, not removed.
- Sites change their markup often; when ads come back, keys and selectors need updating.
- On Chromium, the realtime counter relies on a debug API that is only available to unpacked extensions. A store-published build would need a different counting method.
- Levels 3–4 can break some sites. Use **Pause here** or lower the level.
- Blocking ads may conflict with some sites' terms of service. Use at your own discretion.

## Permissions
| Permission | Why |
|---|---|
| `declarativeNetRequest` | Block ad and tracker requests |
| `declarativeNetRequestFeedback` | Count blocked requests for the counters |
| `storage` | Keep settings and counters locally |
| `scripting` | Register the video script that must run before the page's scripts |
| `tabs`, `webNavigation` | Know the current site, reset the per-page counter on navigation |
| `<all_urls>` | Apply blocking and element hiding on every site |

## Changelog
### 1.1.0 – 2026-12-18
- Firefox, Edge and Cốc Cốc support; `tools/build.py` produces Chromium and Firefox packages.
- Balanced level now includes trackers, analytics, social pixels and device telemetry (100 % on adblock.turtlecute.org at Strong/Max).
- Error-reporting services moved to Strong; new bait-class and ad-script filters.
- Realtime counters (page + total) shared with the toolbar badge.
- English UI, redesigned popup, stale-build detection with one-click reload.

### 1.0.0
- First release: Chrome, 4-level slider, video ad handling.

## License
[MIT](LICENSE) © 2026 Tuan PA
