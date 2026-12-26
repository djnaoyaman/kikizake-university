"""ききざけ大学の公開前検査。リポジトリ直下で python3 check_content.py を実行。"""
import json
import re
import sys
from html import unescape
from pathlib import Path
from urllib.parse import unquote_plus

root = Path(__file__).resolve().parent
page, code, css = [(root / f).read_text(encoding="utf-8")
                   for f in ("index.html", "notebook.js", "notebook.css")]
errors = []


def check(ok, message):
    if not ok:
        errors.append(message)


def plain(text):
    return unescape(re.sub(r"<[^>]*>", "", text)).strip()


def pick(expr, text):
    m = re.search(expr, text, re.S)
    return m.group(1) if m else ""


# HTMLの本文・検索語・見出しと、後からJSが挿入する部分も調べる。
for name, raw in [("index.html", page), ("notebook.js", code)]:
    for hit in re.finditer(r"僕|俺|わたし|私(?!設|財)|自分が協賛|提供のあとで|スポンサーの欄外|"
                           r"スポンサー(?:として|による編集|が編集|が企画)|宮崎直哉の私設", unescape(raw)):
        errors.append(f"{name} 一人称・編集主体を再確認　{hit.group()}")
check("スポンサーは番組の編集に関与しません" in page, "番組と副読本の関係を明記する")
check('class="synopsis"><h2>概要</h2>' in code and "plan.outerHTML" in code, "詳細画面の四項目を確認")
for q, title in re.findall(r'<a href="#find\?q=([^"]+)"[^>]*>([^<]+)</a>', page):
    text = unescape(title)
    check(unquote_plus(unescape(q)) in (text, text.split("（")[0]), f"検索語とリンク先が不一致　{text}")

episodes = re.findall(r'<article\b([^>]*\bid="n(\d+)"[^>]*)>(.*?)</article>', page, re.S)
numbers = sorted(int(i) for _, i, _ in episodes)
check(len(numbers) >= 103 and numbers == list(range(len(numbers))), "回番号に重複・欠落がある")
check(f"全{len(numbers)}回" in page, "総数表示を更新する")
sources, leads, lessons = set(), set(), set()
terms = facts = notes = 0
for attrs, i, body in episodes:
    prefix = f"第{i}回　"
    check(f'data-i="{i}"' in attrs and "data-find=" not in attrs, prefix + "番号と検索用原稿を確認")
    summary = pick(r"<summary>(.*?)</summary>", body)
    lead = plain(pick(r"<p>(.*?)</p>", summary))
    check(lead and lead not in leads and f"第{i}回" in summary, prefix + "概要が空欄、重複、または番号違い")
    leads.add(lead)
    lesson = plain(pick(r'<section class="learn"><h2>この回の学び</h2><p>(.*?)</p>', body))
    check(lesson and lesson != lead and lesson not in lessons, prefix + "学びが空欄または重複")
    lessons.add(lesson)
    dl = pick(r'<section class="knowledge"><h2>出てきた知識</h2><dl>(.*?)</dl>', body)
    pairs = re.findall(r'<dt>(.*?)</dt><dd>(.*?)</dd>', dl, re.S)
    check(len(pairs) >= 2 and len(pairs) == dl.count("<dt>") == dl.count("<dd>")
          and len(set(plain(t) for t, _ in pairs)) == len(pairs)
          and all(plain(t) and plain(d) for t, d in pairs), prefix + "用語と説明を対にする")
    facts += len(pairs)
    nav = pick(r'<nav class="ep-words"[^>]*><h2>キーワード</h2>(.*?)</nav>', body)
    links = re.findall(r'<a href="#find\?q=([^"]+)">([^<]+)</a>', nav)
    check(len(links) >= 3 and len({unquote_plus(q) for q, _ in links}) == len(links)
          and len(links) == nav.count("<a "), prefix + "検索できるキーワードを点検")
    terms += len(links)
    if 'class="myNote"' in body:
        notes += 1
        check("ききざけ大学の考察" in body, prefix + "独自の考察と番組記事を区別")
    source = pick(r'href="(https://pody.jp/player/1At8iQv7qftlaNpcNgAN/[\w-]+)"', body)
    check(source and source not in sources, prefix + "個別の番組記事リンクが重複または欠落")
    sources.add(source)

materials = json.loads(pick(r"(?m)^const materials=(.+?);$", code) or "{}")
bottles = re.findall(r'<article\b[^>]*\bid="(b\d+-\d+)"', page)
check(len(bottles) >= 79 and len(bottles) == len(materials) and set(bottles) == set(materials),
      "酒の項目と写真台帳のIDを照合する")
check("pixels<360" in code and "描き起こし" in code and "実物写真" in code
      and "参考版" in code and ".autoProof .studyproof" in css, "画像の表示条件と区別を確認")
check("AI再現図" not in page + code and ".studyproof>span" not in css,
      "画像に制作方法を示す帯を重ねない")
check("生成AI" in page and "写真の出典" in page + code, "制作情報と出典を確認")
check("r.compare" not in code and "r.observation" in code, "読者向けの文章と照合記録を分ける")
observations = {v.get("observation", "").strip() for v in materials.values()}
check("" not in observations and len(observations) == len(materials), "個々のラベルについて具体的に書く")
check('class="mapprint"' not in page and page.count('class="geo"') == 6, "日本酒流域図の点数と形式を確認")
for i in range(1, 7):
    area = pick(fr'<article id="w{i}"[^>]*>(.*?)</article>', page)
    check("地理院地図で開く" in area and 'type="range"' in area and "図版出典" in area,
          f"流域図{i}の地図リンク、操作部と出典を確認")
    for kind in ("map", "photo"):
        filename = f"river-{i}-{kind}.webp"
        file = root / filename
        check(filename in area and file.is_file() and file.read_bytes()[8:12] == b"WEBP",
              f"流域図{i}の写真・地図を確認　{filename}")
slots = set()
low = 0
for k, entry in materials.items():
    check(entry.get("src", "").startswith("https://") and entry.get("img")
          and entry.get("note") and type(entry.get("variant")) is bool, k + " 写真出典・版を確認")
    try:
        width, height = entry["size"]
        px = int(max(width, height) * entry["cut"][2] / 100)
        check(px > 0 and px == entry["pixels"], k + " 有効画素数を再計算")
    except (KeyError, TypeError, IndexError, ValueError):
        errors.append(k + " 寸法か切り出し範囲が不正")
        continue
    plate = entry.get("plate")
    if px < 360:
        low += 1
        check(plate, k + " 低解像度のため再現図が必須")
    if not plate:
        continue
    if not (isinstance(plate, list) and len(plate) == 2 and all(type(x) is int for x in plate)):
        errors.append(k + " 再現図の位置指定が不正")
        continue
    num, slot = plate
    check(num >= 0 and 0 <= slot < (6 if num else 4) and (num, slot) not in slots,
          k + " 再現図の位置が重複または範囲外")
    slots.add((num, slot))
    image = root / (f"plate{num}.webp" if num else "proof.webp")
    check(image.is_file() and image.read_bytes()[8:12] == b"WEBP", k + " 再現図のファイルを確認")

    check(entry.get("compare"), k + " 実物との照合記録を確認")
    photo = root / f"sample{num}.webp"
    check(photo.is_file() and photo.read_bytes()[8:12] == b"WEBP", k + " 比較用の実物写真を確認")

score_ids = re.findall(r"\['(b\d+-\d+)',\[", pick(r"const scoreRows=\[(.*?)\n\]", code))
check(len(set(score_ids)) == len(score_ids) == 10 and all(k in materials for k in score_ids),
      "味の譜面と銘柄の対応を確認")
check('id="labels"' in page and 'id="taste"' in page, "ラベル比較と味の譜面のページを確認")

print(f"{len(episodes)}回　知識{facts}項目　検索語延べ{terms}件　欄外{notes}本")
print(f"酒{len(materials)}点　360px未満{low}点　再現図{len(slots)}点")
if errors:
    print("\n".join(errors), file=sys.stderr)
    raise SystemExit(1)
print("構造検査を通過。事実と文体、ラベルの文字は原資料と目視で照合してください。")
