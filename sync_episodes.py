"""番組の原題・長さ・配信先を更新する。Python 3.9 以上、外部パッケージ不要。

python3 sync_episodes.py --check    手元のデータと記事を照合（引数なしでも同じ）
python3 sync_episodes.py --live     配信元と照合、書き込みなし
python3 sync_episodes.py --sync     新しい回の記事を用意したあとで再生成

回番号は配信タイトル先頭の #000 から採る。RSS の itunes:episode は
1 から始まり、値のない回もある。音源は取り込まない。
"""
import argparse
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from html import unescape
import json
from pathlib import Path
import re
import time
from urllib.error import HTTPError, URLError
from urllib.request import HTTPRedirectHandler, Request, build_opener, urlopen
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parent
OUTPUT = ROOT / "episodes.js"
PREFIX = "window.KIKI_EPISODES = "
JST = timezone(timedelta(hours=9))
RSS = "https://anchor.fm/s/fefd76dc/podcast/rss"
APPLE = "https://itunes.apple.com/lookup?id=1790570706&country=jp&entity=podcastEpisode&limit=200"
PODY = r"https://pody\.jp/player/1At8iQv7qftlaNpcNgAN/[a-zA-Z0-9_-]+"
APPLE_URL = r"https://podcasts\.apple\.com/jp/podcast/[^/?\s#]+/id1790570706\?i=(\d+)"
SPOTIFY = r"https://open\.spotify\.com/episode/[a-zA-Z0-9]{22}"
SOURCE = "https://podcasters.spotify.com/pod/show/sake-radio7/episodes/"
REDIRECT = "https://creators.spotify.com/pod/profile/sake-radio7/episodes/"


def check(condition, message):
    if not condition:
        raise ValueError(message)


def notes():
    page = (ROOT / "_source/index.html").read_text(encoding="utf-8")
    found = {}
    for number, body in re.findall(r'<article\b[^>]*\bid="n(\d+)"[^>]*>(.*?)</article>', page, re.S):
        k = int(number)
        day = re.search(r'<time\b[^>]*>(\d{4}\.\d\d\.\d\d)</time>', body)
        links = set(re.findall('href="(' + PODY + ')"', body))
        check(day and len(links) == 1 and k not in found, f"第{k}回の記事、日付、Podyのリンクを確認")
        stamps = re.findall(r'<li><a href="#b[\d-]+">.*?</a><span>[^<]*?(\d+):(\d\d)</span></li>', body)
        found[k] = (day[1], links.pop(), stamps)
    check(found and sorted(found) == list(range(len(found))), "記事の回番号を確認")
    return found


def load():
    text = OUTPUT.read_text(encoding="utf-8").strip()
    check(text.startswith(PREFIX) and text.endswith(";"), "episodes.js の書式を確認")
    return json.loads(text[len(PREFIX):-1])


def clock(sec):
    return f"{sec // 60}:{sec % 60:02d}"


def validate(rows, articles):
    check(len(rows) == len(articles), f"配信{len(rows)}件と大学の記事{len(articles)}件が一致しません")
    for field in ("guid", "spotify", "apple", "pody"):
        check(len({q[field] for q in rows}) == len(rows), f"{field} の重複を確認")
    apple_ids = set()
    for k, row in enumerate(rows):
        day, pody, stamps = articles[k]
        sec = row["sec"]
        check(row["k"] == k and re.match(f"^#{k:03d}(?![0-9])", row["orig"]), f"第{k}回の番号と原題")
        check(day == row["day"] and pody == row["pody"], f"第{k}回の記事との不一致")
        check(isinstance(sec, int) and sec > 0 and row["mmss"] == clock(sec), f"第{k}回の時間")
        check(all(int(s) < 60 and int(m) * 60 + int(s) < sec for m, s in stamps), f"第{k}回の章時刻")
        check(re.fullmatch(r"[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}", row["guid"]), f"第{k}回のGUID")
        check(re.fullmatch(SPOTIFY, row["spotify"]), f"第{k}回のSpotifyのURL")
        match = re.fullmatch(APPLE_URL, row["apple"])
        check(match and match[1] not in apple_ids, f"第{k}回のApple PodcastsのURL")
        apple_ids.add(match[1])


def fetch(url):
    with urlopen(url, timeout=40) as response:
        return response.read()


class KeepRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def spotify(url):
    # Spotify の配信リンクをたどり、個別のエピソードIDを取り出す。
    check(url.startswith(SOURCE), "Spotify配信URLの変更を確認")
    request = Request(REDIRECT + url[len(SOURCE):], method="HEAD")
    opener = build_opener(KeepRedirect())
    for attempt in range(3):
        try:
            with opener.open(request, timeout=20):
                raise ValueError(f"転送先を確認できません {url}")
        except HTTPError as err:
            err.close()
            if err.code in (301, 302, 303, 307, 308):
                dest = err.headers.get("Location", "").split("?")[0]
                check(re.fullmatch(SPOTIFY, dest), f"Spotify各話URLを確認 {dest}")
                return dest
            if attempt == 2 or (err.code < 500 and err.code != 429):
                raise
        except (URLError, TimeoutError):
            if attempt == 2:
                raise
        time.sleep(2 ** attempt)


def collect(articles):
    items = ElementTree.fromstring(fetch(RSS)).findall("channel/item")
    tracks = [r for r in json.loads(fetch(APPLE))["results"] if r.get("episodeGuid")]
    by_guid = {t["episodeGuid"]: t for t in tracks}
    check(len(items) == len(articles) == len(tracks) == len(by_guid),
          f"RSS {len(items)}、大学 {len(articles)}、Apple {len(tracks)}。記事数と配信先の更新を確認")
    rows, sources = [], []
    for item in items:
        orig = item.findtext("title").strip()
        number = re.match(r"^#(\d+)", orig)
        check(number and int(number[1]) in articles, f"原題の回番号を確認 {orig}")
        k = int(number[1])
        guid = item.findtext("guid")
        a = by_guid[guid]
        pub = parsedate_to_datetime(item.findtext("pubDate")).astimezone(JST)
        day = pub.strftime("%Y.%m.%d")
        h, m, s = map(int, item.findtext("{*}duration").split(":"))
        sec = h * 3600 + m * 60 + s
        check(a["trackName"].strip() == orig and a["trackTimeMillis"] == sec * 1000, f"第{k}回の原題か長さ")
        check(datetime.fromisoformat(a["releaseDate"].replace("Z", "+00:00")).astimezone(JST).date()
              == pub.date(), f"第{k}回のApple Podcasts配信日")
        apple = a["trackViewUrl"].split("&uo=")[0]
        check(apple.endswith("?i=" + str(a["trackId"])), f"第{k}回のApple Podcasts ID")
        pody = articles[k][1]
        links = set(re.findall(PODY, item.findtext("description", "")))
        if links:
            check(links == {pody}, f"第{k}回のPodyとRSSのリンクが不一致")
        else:
            # RSS の概要欄に Pody の記事がない場合は、記事の原題と配信IDを照合。
            article = unescape(fetch(pody).decode("utf-8"))
            check(orig in article and "i=" + str(a["trackId"]) in article, f"第{k}回のPodyを確認")
        rows.append(dict(k=k, orig=orig, day=day, sec=sec, mmss=clock(sec),
                         apple=apple, spotify="", pody=pody, guid=guid))
        sources.append(item.findtext("link"))
    with ThreadPoolExecutor(max_workers=6) as pool:
        for row, url in zip(rows, pool.map(spotify, sources)):
            row["spotify"] = url
    return sorted(rows, key=lambda q: q["k"])


def save(rows):
    data = ",\n".join(json.dumps(row, ensure_ascii=False, separators=(",", ":")) for row in rows)
    temp = OUTPUT.with_suffix(".js.tmp")
    temp.write_text(PREFIX + "[\n" + data + "\n];\n", encoding="utf-8")
    temp.replace(OUTPUT)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    flags = parser.add_mutually_exclusive_group()
    flags.add_argument("--check", action="store_true", help="記事と配信データをオフラインで照合")
    flags.add_argument("--live", action="store_true", help="配信元と照合")
    flags.add_argument("--sync", action="store_true", help="配信元から再生成")
    args = parser.parse_args()
    articles = notes()
    rows = collect(articles) if args.live or args.sync else load()
    validate(rows, articles)
    if args.live:
        check(rows == load(), "配信データに変更があります")
    if args.sync:
        if OUTPUT.exists():
            prior = load()
            check(len(prior) <= len(rows) and all(r["guid"] == rows[i]["guid"] for i, r in enumerate(prior)),
                  "既存のGUIDに変更があるため、更新前に配信元と回番号を確認してください")
        save(rows)
    print(f"全{len(rows)}話、合計{sum(r['sec'] for r in rows)}秒、15分以内{sum(r['sec'] <= 900 for r in rows)}話")


if __name__ == "__main__":
    main()
