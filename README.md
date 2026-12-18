# AT AdShield – Ad blocker for Chrome (Manifest V3)

**English** | [Tiếng Việt](README.vi.md)

AT AdShield blocks web and YouTube ads. A slider in the popup picks one of four blocking levels, from light to maximum.

## Install (developer mode)
1. Clone or download this repository.
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and select the folder that contains `manifest.json`.
4. Pin the red shield icon to the toolbar and open the popup to choose a level.

Requires Chrome 111 or later (Manifest V3).

## Four levels
| Level | Network blocking (DNR) | Element hiding (CSS) | Risk of breaking pages |
|---|---|---|---|
| 1 Light | YouTube ads + Google ad networks | YouTube ads, AdSense/GPT frames | Very low |
| 2 Balanced (default) | + about 60 common ad networks | + common ad frames | Low |
| 3 Strong | + trackers/analytics, IMA SDK, Vietnamese ad networks | + merch shelves, promos, sticky banners | Medium |
| 4 Maximum | + social widgets, push notification services | + broad selectors (`.ad`, `.ads`, …), cookie banners, YouTube's ad-block warning box | High |

Levels are cumulative: level N applies levels 1..N.

## How YouTube is handled (3 layers)
1. **`content/yt-main.js`** runs in the MAIN world before YouTube's own scripts. It removes `adPlacements`, `adSlots` and `playerAds` from `ytInitialPlayerResponse`, `JSON.parse`, and `fetch`/XHR responses of `/youtubei/v1/*`, and drops ad tiles from the home and search grids.
2. **`rules/level1.json`** blocks ad and ad-measurement endpoints.
3. **`content/yt-isolated.js`** is the fallback: if an ad still plays, it clicks Skip, mutes the video and seeks to the end.

## Project layout
- `manifest.json` – extension manifest (MV3)
- `background.js` – service worker: rulesets, paused sites, YouTube script registration
- `content/` – cosmetic filtering and YouTube scripts
- `popup/` – toolbar popup UI
- `rules/` – generated `declarativeNetRequest` rulesets (level1–4)
- `tools/build_rules.py` – generator for `rules/*.json`

## Editing the block lists
Edit `tools/build_rules.py`, run `python3 tools/build_rules.py`, then click **Reload** on `chrome://extensions`.
Element-hiding selectors live in `content/cosmetic.js`.

## Limitations
- YouTube changes its internals often. When ads slip through again, keys and selectors need updating.
- If YouTube serves server-side ad insertion (SSAI) to your account or region, layers 1–2 have no effect and only layer 3 (fast-forward) remains.
- The block list is hand-written and much smaller than EasyList or uBlock filter lists.
- Level 4 can break some sites. Use the per-site pause button in the popup, or lower the level.

## Privacy
The extension makes no network requests of its own, has no server, and collects no analytics. Settings (on/off, level, paused sites, counter) are stored locally with `chrome.storage.local`. See [PRIVACY.md](PRIVACY.md).

## Permissions
- `declarativeNetRequest` – block ad and tracker requests
- `declarativeNetRequestFeedback` – lets the popup count blocked requests for the current tab
- `storage` – keep your settings locally
- `scripting` – register the YouTube script that must run before the page's own scripts
- `tabs` – the popup reads the active tab to pause or resume the current site
- `<all_urls>` – apply blocking and element hiding on every site

## Contributing
Issues and pull requests are welcome, especially new selectors or domains and fixes for YouTube changes. Rebuild `rules/*.json` with `tools/build_rules.py` before committing rule changes.

## License
[MIT](LICENSE)
