"""Compare the published route ledger to its exact base, then select site checks."""
import argparse
import json
import os
from pathlib import Path
import re
import subprocess
import sys
from urllib.parse import unquote, urlsplit
from lxml import html

SOURCE = "_source/index.html"
IMAGES = {".jpg", ".jpeg", ".png", ".gif", ".webp", ".ico", ".svg", ".avif"}


def git(*args):
    return subprocess.check_output(["git", *args]).decode("utf-8")


def verify_routes(old, new):
    # A coordinated deletion from the source, the route ledger and both
    # sitemaps can look self-consistent. Compare IDs to the last release.
    for key, row in old.items():
        if key not in new or any(new[key][f] != row[f] for f in ("path", "index", "section")):
            raise ValueError(f"Published ID, URL, section or indexing changed: {key}")
    if len({row["path"] for row in new.values()}) != len(new):
        raise ValueError("Duplicate published URL")


def sections(raw, routes):
    source = html.fromstring(raw)
    nodes = source.xpath('//main/section[not(@id="reader" or @id="detail")] | //main/section//article[@id]')
    result = {node.get("id"): html.tostring(node, with_tail=False) for node in nodes}
    if len(nodes) != len(result) or set(result) != set(routes):
        raise ValueError("Missing, duplicated or unregistered article or section in source")
    return result


def verify_credit(raw):
    doc = html.fromstring(raw)
    credit = doc.xpath('//dt[normalize-space()="クリエイティブデザイナー"]/following-sibling::dd[1]/text()')
    if ["".join(value.split()) for value in credit] != ["伊東唯"]:
        raise ValueError("Designer credit has changed")
    for path, name in (("shiwa-kingyo", "紫波金魚 Shiwa Kingyo"), ("mineralion", "MINERALion")):
        src = "radio/" + path + "-logo.png"
        if len(doc.xpath('//img[@alt=$name and @src=$src]', name=name, src=src)) != 1:
            raise ValueError("Missing official logo: " + src)


def images(paths):
    from PIL import Image
    from lxml import etree
    count = 0
    for name in paths:
        path = Path(name)
        ext = path.suffix.lower()
        if ext not in IMAGES:
            continue
        if ext == ".svg":
            parser = etree.XMLParser(resolve_entities=False, no_network=True)
            root = etree.parse(str(path), parser).getroot()
            if etree.QName(root).localname != "svg":
                raise ValueError(f"Invalid SVG: {path}")
        else:
            with Image.open(path) as image:
                image.load()
        count += 1
    return count


def check_changed(report, engine="chromium"):
    """Exercise the actual changed routes even outside the layout suite's sections."""
    plan = json.loads(report.read_text("utf-8"))
    if not plan["changed"]:
        return
    from playwright.sync_api import sync_playwright
    root = Path.cwd().resolve()
    site = "https://djnaoyaman.github.io/kikizake-university/"
    routes = json.loads((root / "routes.json").read_text("utf-8"))
    errors = []

    def intercept(route):
        url = route.request.url
        if url.startswith(site):
            rel = unquote(urlsplit(url[len(site):]).path)
            path = (root / rel).resolve()
            if path.is_dir():
                path = path / "index.html"
            if root in path.parents and path.is_file():
                route.fulfill(path=path)
                return
        errors.append("Blocked external or missing resource " + urlsplit(url).path)
        route.abort()

    with sync_playwright() as pw:
        browser = getattr(pw, engine).launch()
        page = browser.new_page(viewport={"width": 390, "height": 844}, reduced_motion="reduce",
                                is_mobile=True, has_touch=True, service_workers="block")
        page.route("**/*", intercept)
        page.on("pageerror", lambda error: errors.append(str(error)))
        for key in plan["changed"]:
            expected = routes[key]
            url = site + expected["path"]
            page.goto(url)
            page.locator("#radioEntrance").wait_for(state="detached", timeout=20000)
            page.wait_for_function("key => typeof activeKey !== 'undefined' && activeKey === key", arg=key)
            assert page.url == url and page.title() == expected["title"], key
            assert page.locator('link[rel="canonical"]').get_attribute("href") == url, key
            assert page.locator('main > section:not([hidden])').first.inner_text().strip(), key
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), key
            assert not errors, (key, errors[:5])
        browser.close()
    print(f'Checked {len(plan["changed"])} changed routes in {engine}')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base", required=True)
    parser.add_argument("--level", required=True, type=int, choices=range(1, 5))
    parser.add_argument("--report", type=Path, required=True)
    args = parser.parse_args()
    if not re.fullmatch("[0-9a-f]{40}", args.base) or not int(args.base, 16):
        raise ValueError("An exact base commit is required")
    old = json.loads(git("show", args.base + ":routes.json"))
    new = json.loads(Path("routes.json").read_text("utf-8"))
    verify_routes(old, new)
    raw = Path(SOURCE).read_text("utf-8")
    before = sections(git("show", args.base + ":" + SOURCE), old)
    after = sections(raw, new)
    verify_credit(raw)
    verify_credit(Path("radio/index.html").read_text("utf-8"))

    changed = sorted(k for k in new if before.get(k) != after[k] or old.get(k) != new[k])
    files = set(git("diff", "--name-only", "-z", args.base, "HEAD", "--").split("\0")) - {""}
    all_files = git("ls-files", "-z").split("\0") if args.level == 4 else files
    checked = images(all_files)
    # Narrow suites still cover edits to the specific features they protect.
    full_browser = args.level >= 3 or len(changed) > 12
    radio = full_browser or "radio" in changed or any(
        (f.startswith("radio/") and f != "radio/index.html") or f == "cards/radio.jpg" for f in files)
    cards = args.level >= 2 or any(new[k]["section"] == "essays" for k in changed)
    widths = {1: "402", 2: "320,402,1366", 3: "402,320,768,1366", 4: "402,320,768,1366"}[args.level]
    plan = dict(level=args.level, base=args.base, head=git("rev-parse", "HEAD").strip(),
                routes=len(new), changed=changed, images_decoded=checked, widths=widths,
                radio=radio, cards=cards, full_browser=full_browser)
    args.report.write_text(json.dumps(plan, ensure_ascii=False, indent=2) + "\n", "utf-8")
    print(json.dumps(plan, ensure_ascii=False))
    if os.getenv("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as output:
            for field in ("widths", "radio", "cards", "full_browser"):
                print(f"{field}={str(plan[field]).lower()}", file=output)
    if os.getenv("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as summary:
            print(f"#### 公開検査 L{args.level}\n\n台帳 {len(new)} 件、変更記事・章 {len(changed)} 件、"
                  f"画像検査 {checked} 点、Chromium / WebKit 幅 {widths}px", file=summary)


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "--focus":
        check_changed(Path(sys.argv[2]))
    else:
        main()
