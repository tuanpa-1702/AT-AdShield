#!/usr/bin/env python3
"""Build AT AdShield for every browser.

    python3 tools/build.py

Output (in dist/):
  chromium/                       -> Chrome, Edge, Cốc Cốc (Load unpacked)
  AT-AdShield-chromium-<ver>.zip  -> upload to Chrome Web Store / Edge Add-ons
  firefox/                        -> Firefox (about:debugging -> Load Temporary Add-on)
  AT-AdShield-firefox-<ver>.xpi   -> sign on addons.mozilla.org, then install
"""
import json, os, shutil, subprocess, sys, zipfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
DIST = os.path.join(ROOT, "dist")
SHIP = ["background.js", "content", "icons", "popup", "rules"]  # files that go into the package

GECKO_ID = "at-adshield@at.local"
FIREFOX_MIN = "128.0"   # DNR + MAIN-world content scripts + storage.session


def load_manifest():
    with open(os.path.join(ROOT, "manifest.json"), encoding="utf-8") as f:
        return json.load(f)


def copy_tree(dest):
    if os.path.exists(dest):
        shutil.rmtree(dest)
    os.makedirs(dest)
    for item in SHIP:
        src = os.path.join(ROOT, item)
        if os.path.isdir(src):
            shutil.copytree(src, os.path.join(dest, item))
        else:
            shutil.copy2(src, dest)


def write_manifest(dest, manifest):
    with open(os.path.join(dest, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2, ensure_ascii=False)


def zip_dir(src, out):
    if os.path.exists(out):
        os.remove(out)
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
        for base, _, files in os.walk(src):
            for name in files:
                full = os.path.join(base, name)
                z.write(full, os.path.relpath(full, src).replace(os.sep, "/"))


def chromium(m):
    m = json.loads(json.dumps(m))
    m["background"] = {"service_worker": "background.js"}
    m.pop("browser_specific_settings", None)
    return m


def firefox(m):
    m = json.loads(json.dumps(m))
    m["background"] = {"scripts": ["background.js"]}       # Firefox: event page, no service worker
    m["browser_specific_settings"] = {
        "gecko": {
            "id": GECKO_ID,
            "strict_min_version": FIREFOX_MIN,
            "data_collection_permissions": {"required": ["none"]},
        }
    }
    m.pop("minimum_chrome_version", None)
    return m


def stamp_source():
    """Give every build a unique version_name so the popup can tell when the
    running extension is older than the files on disk (needs a Reload)."""
    import datetime
    m = load_manifest()
    m["version_name"] = f'{m["version"]} build {datetime.datetime.now():%Y%m%d-%H%M%S}'
    write_manifest(ROOT, m)


def main():
    subprocess.run([sys.executable, os.path.join(ROOT, "tools", "build_rules.py")], check=True)
    stamp_source()
    base = load_manifest()
    ver = base["version"]
    os.makedirs(DIST, exist_ok=True)
    for name, fn, ext in (("chromium", chromium, "zip"), ("firefox", firefox, "xpi")):
        out = os.path.join(DIST, name)
        copy_tree(out)
        write_manifest(out, fn(base))
        pkg = os.path.join(DIST, f"AT-AdShield-{name}-{ver}.{ext}")
        zip_dir(out, pkg)
        print("built", os.path.relpath(out, ROOT), "and", os.path.relpath(pkg, ROOT))


if __name__ == "__main__":
    main()
