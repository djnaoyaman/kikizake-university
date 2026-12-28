"""番組紹介の表紙、語り手、二本のラベルと共有画像をローカルで検査。

python3 tools/check_radio_design.py [chromium] [webkit]
BOOK で検査するディレクトリ、CHROMIUM_PATH でブラウザを指定できる。
Spotify は空の文書で代用する。音声や計測の通信は行わない。
"""
import argparse
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from lxml import html
from playwright.sync_api import sync_playwright

ROOT = Path(os.environ.get("BOOK", Path(__file__).resolve().parents[1])).resolve()
LOCAL = "https://university.test/kikizake-university/"
EMBED = "https://open.spotify.com/embed/episode/"
CAST = {"須川 翔太": "n97", "池田 寛人": "n52", "中畑 友歌": "n87", "石川 紋萌": "n82"}
LABELS = ("b2-0", "b95-74")
ROUTES = json.loads((ROOT / "routes.json").read_text(encoding="utf-8"))


def check_card(page):
    image = page.locator('meta[property="og:image"]').get_attribute("content")
    assert image == page.locator('meta[name="twitter:image"]').get_attribute("content")
    schema = json.loads(page.locator('script[type="application/ld+json"]').text_content())
    assert image == schema["image"]["url"]
    assert image.startswith("https://djnaoyaman.github.io/kikizake-university/")
    # SNS が取得する静的な文書と、画面切り替え後の値を比べる。
    raw = html.fromstring((ROOT / "radio/index.html").read_text(encoding="utf-8"))
    assert image == raw.find('.//meta[@property="og:image"]').get("content")
    assert image == raw.find('.//meta[@name="twitter:image"]').get("content")
    assert image == json.loads(raw.find('.//script[@type="application/ld+json"]').text)["image"]["url"]
    for key in (*CAST.values(), *LABELS):
        assert raw.find(f'.//a[@href="/kikizake-university/{ROUTES[key]["path"]}"]') is not None, key
    dimensions = page.evaluate("""async url => {
        const image = new Image();
        image.src = new URL(url).pathname;
        await image.decode();
        return [image.naturalWidth, image.naturalHeight];
    }""", image)
    assert dimensions == [1200, 630], (image, dimensions)
    return image


def check_partners(page, selector):
    partners = page.locator(selector)
    assert partners.locator(":scope > *").count() == 3
    for name, source, dimensions in (
        ("紫波金魚 Shiwa Kingyo", "radio/shiwa-kingyo-logo.png", [540, 530]),
        ("MINERALion", "radio/mineralion-logo.png", [525, 96]),
    ):
        logo = partners.locator(f'img[alt="{name}"]')
        assert logo.count() == 1 and logo.get_attribute("src") == source
        assert logo.evaluate("async img => { img.loading = 'eager'; await img.decode(); return [img.naturalWidth,img.naturalHeight] }") == dimensions
        rect = logo.bounding_box()
        assert rect and rect["width"] >= 80 and rect["height"] > 0
        assert abs(rect["width"] / rect["height"] - dimensions[0] / dimensions[1]) < .06
        assert logo.evaluate("""img => {
            const r = img.getBoundingClientRect(), p = img.closest('.airPartnerMark').getBoundingClientRect();
            return r.left >= p.left - 1 && r.right <= p.right + 1 &&
                   r.top >= p.top - 1 && r.bottom <= p.bottom + 1;
        }""")
    assert partners.locator("img").count() == 2
    assert partners.locator('a[href="https://note.com/shiwa_kingyo"]').count() == 1
    assert partners.locator('a[href="https://lypo-c.shop/collections/mineralion"]').count() == 1
    expected_names = ["紫波金魚", "MINERALion", "Roofs&Hoofs"]
    expected_companies = ["（株式会社フライング・ブレイン）", "（株式会社スピック）", "（株式会社吉田ファーム）"]
    assert partners.locator(".airPartnerName").all_inner_texts() == expected_names
    assert partners.locator(".airPartnerCompany").all_inner_texts() == expected_companies
    assert all(partners.locator(".airPartnerName").nth(i).is_visible() for i in range(3))
    # 会社名の途中改行・クリッピングを生じさせない。生HTML/JS描画の両方でチェック。
    bad_companies = partners.locator(".airPartnerCompany").evaluate_all("""els =>
        els.filter(e => {
            const r = e.getBoundingClientRect(), line = parseFloat(getComputedStyle(e).lineHeight);
            return r.height > line + 1 || e.scrollWidth > e.clientWidth + 1
                || r.left < -1 || r.right > innerWidth + 1;
        }).map(e => e.textContent)""")
    assert not bad_companies, (page.viewport_size, bad_companies)


def check_prose(page, prefix):
    paragraphs = page.locator(prefix + " :is(.airNotes, .airCast > div) > p")
    assert paragraphs.count() == 8
    # スマホでは本文の枠を使い切れること。短い語句はまとめて折り返す。
    errors = paragraphs.evaluate_all("""items => items.flatMap(p => {
        const style = getComputedStyle(p), box = p.getBoundingClientRect();
        const parent = p.parentElement.getBoundingClientRect();
        if (/pretty|balance|nowrap/.test(style.textWrapStyle || style.textWrap) ||
            p.scrollWidth > p.clientWidth + 1 ||
            (innerWidth <= 760 && (box.width < parent.width - 1 ||
             [...p.querySelectorAll('br')].some(br => getComputedStyle(br).display !== 'none'))))
            return [p.textContent];
        for (const word of p.querySelectorAll('.airKeep')) {
            if (word.getClientRects().length > 1) return [word.textContent];
        }
        return [];
    })""")
    assert not errors, (page.viewport_size, errors)


def check_media(page, prefix):
    platforms = page.locator(prefix + " .airPlatforms")
    cover = page.locator(prefix + " .airCover")
    assert platforms.bounding_box()["y"] < cover.bounding_box()["y"]
    expected = {
        "spotify.svg": "https://open.spotify.com/show/6XcYMkKE9wljxYx8F1yobD",
        "applepodcasts.svg": "https://podcasts.apple.com/jp/podcast/id1790570706",
        "amazonmusic.png": "https://music.amazon.co.jp/podcasts/f66bd558-4e13-4ddc-bb85-df0dbf434a34/",
        "youtube.svg": "https://www.youtube.com/@hajimari_sakagura",
    }
    assert platforms.locator("a").count() == 4
    for file, url in expected.items():
        link = platforms.locator(f'a[href="{url}"]')
        img = link.locator(f'img[src="radio/media/{file}"]')
        assert img.count() == 1 and img.evaluate("async i => {await i.decode(); return i.naturalWidth > 0}")
        rect = link.bounding_box()
        assert rect and rect["height"] >= 44
    social = page.locator(prefix + " .airSocial")
    assert social.bounding_box()["y"] >= cover.bounding_box()["y"] + cover.bounding_box()["height"] - 1
    assert social.locator("a").count() == 2
    for account in ("kikisake_hajimari", "hajimarino_gakko"):
        link = social.locator(f'a[href="https://www.instagram.com/{account}/"]')
        assert link.count() == 1 and "@" + account in link.inner_text()
        assert link.locator('img[src="radio/media/instagram.svg"]').evaluate("async i => {await i.decode(); return i.naturalWidth > 0}")
        assert link.bounding_box()["height"] >= 44
        assert page.locator(prefix + f' a[href="https://www.instagram.com/{account}/"]').count() == 1
    assert platforms.evaluate("e => [...e.querySelectorAll('a')].every(a => a.scrollWidth <= a.clientWidth + 1)")


def check_layout(page, width, height):
    page.set_viewport_size({"width": width, "height": height})
    page.evaluate("document.fonts.ready")
    bad = page.locator("#radio").evaluate("""section =>
        [...section.querySelectorAll('a, button, h2, h3, h4, p, .airDisc, .repro')]
        .filter(el => {
            const r = el.getBoundingClientRect();
            return r.left < -1 || r.right > innerWidth + 1;
        }).map(el => el.outerHTML.slice(0, 100))""")
    assert not bad and page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), (width, bad)
    check_partners(page, "#radio .airPartners")
    check_prose(page, "#radio")
    check_media(page, "#radio")
    if width in (390, 1366):
        button = page.locator('#radio [data-inline="2"]').bounding_box()
        assert button and button["height"] >= 44 and button["y"] + button["height"] <= height, button
        jacket = page.locator("#radio .airSleeve").bounding_box()
        assert jacket and abs(jacket["width"] - jacket["height"]) < 2, jacket
        if width == 390:
            assert jacket["y"] + jacket["height"] <= button["y"], jacket
        else:
            assert jacket["x"] + jacket["width"] <= button["x"], jacket
    for key in LABELS:
        box = page.locator(f'#radio .airPair [data-nav="#{key}"] .repro').bounding_box()
        assert box and box["width"] >= 90 and abs(box["width"] - box["height"]) < 2, (width, key, box)


def check_routes(page, card):
    assert page.locator('#radio .airClock time[datetime="17:00"]').text_content() == "17:00"
    times = page.evaluate("KIKI_EPISODES.map(ep => ep.mmss)")
    assert page.locator('#radio [data-inline="2"] time').inner_text() == times[2]
    for name, key in CAST.items():
        row = page.locator("#radio .airCast > div").filter(has_text=name)
        link = row.locator(f'a.airCue[data-nav="#{key}"]')
        assert link.is_visible() and link.locator("time").inner_text() == times[int(key[1:])], name
        assert name.replace(" ", "") in link.get_attribute("aria-label"), name
    for key in (*CAST.values(), *LABELS):
        section = ".airPair" if key in LABELS else ".airCast"
        target = page.locator(f'#radio {section} a[data-nav="#{key}"]')
        path = ROUTES[key]["path"]
        assert target.evaluate("a => a.href") == LOCAL + path, key
        target.evaluate("a => a.scrollIntoView({block:'center', behavior:'instant'})")
        y = page.evaluate("scrollY")
        target.click()
        page.wait_for_url(LOCAL + path, wait_until="commit")
        if key in LABELS:
            # 紹介と詳細の図版、切り出し位置、代替テキストを照合する。
            poster = """el => [el.style.backgroundImage, el.style.backgroundSize,
                               el.style.backgroundPosition, el.getAttribute('aria-label')]"""
            source = target.locator(".repro").evaluate(poster)
            assert source[0] and source == page.locator("#detail .bArt .repro").first.evaluate(poster), key
        else:
            assert page.locator(f'#reader [data-inline="{key[1:]}"]').first.is_visible(), key
        page.go_back(wait_until="commit")
        page.wait_for_function("y => activeKey === 'radio' && Math.abs(scrollY-y)<3", arg=y)
        assert page.locator('meta[property="og:image"]').get_attribute("content") == card, key


def check_player(page, embeds):
    disc = page.locator("#radio .airDisc")
    play = page.locator('#radio [data-inline="2"]')
    assert not embeds and not page.locator("#kiki-player").count()
    page.emulate_media(reduced_motion="no-preference")
    initial = disc.bounding_box()
    assert initial and initial["width"] > 0
    play.focus()
    page.keyboard.press("Enter")
    # 回転で外接矩形は大きくなるため、盤の中心の移動で判定する。
    page.wait_for_function("""x => {
        const rect = document.querySelector('#radio .airDisc').getBoundingClientRect();
        return rect.x + rect.width / 2 > x + 1;
    }""", arg=initial["x"] + initial["width"] / 2)
    frame = page.locator("#kiki-player iframe").element_handle()
    expected = page.evaluate("KIKI_EPISODES[2].spotify.replace('/episode/', '/embed/episode/')")
    assert frame.get_attribute("src") == expected
    page.keyboard.press("Escape")
    assert not page.locator("#kiki-player").count() and play.evaluate("b => document.activeElement === b")
    page.emulate_media(reduced_motion="reduce")
    play.click()
    assert disc.evaluate("e => e.getAnimations().every(a => a.effect.getTiming().duration <= 1)")
    frame = page.locator("#kiki-player iframe").element_handle()
    page.locator('#radio a[data-nav="#n2"]').first.click()
    page.wait_for_url(LOCAL + ROUTES["n2"]["path"], wait_until="commit")
    assert frame.evaluate("el => el === document.querySelector('#kiki-player iframe')")
    page.locator("#kiki-player .kp-links button").click()
    assert not page.locator("#kiki-player").count() and set(embeds) == {expected}, embeds


def run(browser, mobile):
    errors, embeds = [], []

    def intercept(route):
        url = route.request.url
        if url.startswith(LOCAL):
            path = (ROOT / urlsplit(url[len(LOCAL):]).path).resolve()
            if path.is_dir():
                path /= "index.html"
            if ROOT in path.parents and path.is_file():
                return route.fulfill(path=path)
        if url.startswith(EMBED):
            embeds.append(url)
            return route.fulfill(content_type="text/html", body="<!doctype html>")
        errors.append(url)
        route.abort()

    # WebKit のオフラインモードではローカルの応答まで遮断される。全リクエストを上で処理する。
    context = browser.new_context(is_mobile=mobile, has_touch=mobile, reduced_motion="reduce",
                                  viewport={"width": 390 if mobile else 1366, "height": 844},
                                  service_workers="block")
    context.route("**/*", intercept)
    page = context.new_page()
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.set_default_timeout(8000)
    page.goto(LOCAL + "radio/")
    page.locator("#radioEntrance").wait_for(state="detached")
    page.locator("#radio .airArt img").evaluate("img => img.decode()")
    card = check_card(page)
    raw = browser.new_context(java_script_enabled=False,
                              viewport={"width": 390 if mobile else 1366, "height": 844})
    raw.route("**/*", intercept)
    raw_page = raw.new_page()
    raw_page.goto(LOCAL + "radio/")
    check_partners(raw_page, "#originalPage .airPartners")
    check_prose(raw_page, "#originalPage")
    check_media(raw_page, "#originalPage")
    raw.close()
    for width in ((320, 360, 375, 390, 402, 430) if mobile else (768, 1024, 1121, 1366)):
        check_layout(page, width, 844)
    check_routes(page, card)
    check_player(page, embeds)
    assert not errors, errors
    context.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("engines", nargs="*", metavar="BROWSER", help="chromium または webkit。省略時は両方")
    engines = parser.parse_args().engines or ["chromium", "webkit"]
    if set(engines) - {"chromium", "webkit"}:
        parser.error("chromium または webkit を指定してください")
    with sync_playwright() as pw:
        for name in engines:
            executable = os.getenv("CHROMIUM_PATH") if name == "chromium" else pw.webkit.executable_path
            browser = getattr(pw, name).launch(executable_path=executable)
            for mobile in (True, False):
                run(browser, mobile)
                print(name, "mobile" if mobile else "desktop", "PASS", flush=True)
            browser.close()


if __name__ == "__main__":
    main()
