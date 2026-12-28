"""『ききざけラジオ』大学の公開前検査。リポジトリ直下で python3 check_content.py を実行。"""
import json
import re
import sys
from html import unescape
from pathlib import Path
from urllib.parse import unquote_plus

root = Path(__file__).resolve().parent
page, code, css = [(root / f).read_text(encoding="utf-8")
                   for f in ("_source/index.html", "notebook.js", "notebook.css")]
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
for name, raw in [("index.html", page), ("notebook.js", code),
                  ("reading.js", (root / "reading.js").read_text(encoding="utf-8"))]:
    # Keep two *exact, previously published* essay sentences. E8 is a
    # character's imagined dialogue, E10 a hypothetical editorial example,
    # not a sponsor's personal account. No global exception to the voice rule.
    if name == "index.html":
        excerpts = {
            "e8": "<p>「いやあ、私どもは今日が初めてで」</p>",
            "e10": "<p>私なら、まずその人に道順を描いてもらう。ついで、昼間の道順を、別の色の鉛筆で描き入れてもらう。</p>",
        }
        for key, excerpt in excerpts.items():
            article = pick(fr'<article id="{key}"[^>]*>(.*?)</article>', raw)
            check(article.count(excerpt) == 1, key + " 公開済み例文を維持する")
            if article.count(excerpt) == 1:
                assert raw.count(excerpt) == 1
                raw = raw.replace(excerpt, "", 1)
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
kinds = {"eye": "そこが気になる", "pair": "いったん、並べてみる",
         "ref": "放送のあとで調べた", "B": "勝手にB面"}
totals = dict.fromkeys(kinds, 0)
headlines = set()
catalogue = (root / "episodes.js").read_text(encoding="utf-8")
times = {e["k"]: e["sec"] for e in json.loads(catalogue.split("=", 1)[1].strip().rstrip(";"))}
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
    pieces = re.findall(r'<section class="readingPiece part-(\w+)" data-piece="\1">(.*?)</section>', body, re.S)
    check(len(pieces) == body.count('class="readingPiece ') == len(set(kind for kind, _ in pieces))
          and 1 <= len(pieces) <= len(kinds), prefix + "読みものの数と重複を確認")
    for kind, content in pieces:
        headline = plain(pick(r"<h2>(.*?)</h2>", content))
        check(headline and headline not in headlines, prefix + "読みものの見出しが空欄または重複")
        headlines.add(headline)
        check(kind in kinds and kinds.get(kind) == plain(pick(r'class="pieceType">(.*?)</div>', content)),
              prefix + "欄名と種類の対応を確認")
        totals[kind] = totals.get(kind, 0) + 1
        if kind == "pair":
            check(content.count("<dt>") == content.count("<dd>") >= 2, prefix + "比べる項目を確かめる")
        else:
            check(plain(pick(r"<p>(.*?)</p>", content)), prefix + "読みものの本文を確認")
        if kind == "ref":
            docs = pick(r'class="researchLink">(.*?)</div>', content)
            check(re.search(r'<a [^>]*href="https://[^"]+">[^<]+</a>', docs), prefix + "出典名と資料リンクを確認")
        if kind == "B":
            rows = re.findall(r'class="readTrack" data-ep="(\d+)"><a href="#n\1">第\1回</a><b>(\d+):([0-5]\d)</b>', content)
            following = {n for n, _, _ in rows}
            check(len(rows) == len(following) == content.count('class="cueName"') == 2 and i in following,
                  prefix + "聴き比べの二つの回と章題を確認")
            for num, m, sec in rows:
                check(int(num) in numbers and int(m) * 60 + int(sec) < times.get(int(num), 0),
                      prefix + "章の開始位置が番組の範囲外")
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
        check("『ききざけラジオ』大学の考察" in body, prefix + "独自の考察と番組記事を区別")
    source = pick(r'href="(https://pody.jp/player/1At8iQv7qftlaNpcNgAN/[\w-]+)"', body)
    check(source and source not in sources, prefix + "個別の番組記事リンクが重複または欠落")
    sources.add(source)

materials = json.loads(pick(r"(?m)^const materials=(.+?);$", code) or "{}")
bottles = re.findall(r'<article\b[^>]*\bid="(b\d+-\d+)"', page)
check(len(bottles) >= 79 and len(bottles) == len(materials) and set(bottles) == set(materials),
      "酒の項目とラベル台帳のIDを照合する")
# 参照写真と照合記録は台帳に残す。公開画面の画像には描き起こしだけを使う。
ui = re.sub(r"(?m)^const materials=.+?;$", "", code)
about = pick(r'<section\b[^>]*\bid="about"[^>]*>(.*?)</section>', page)
check("生成AI" in about and "描き起こ" in about and "生成AI" not in page.replace(about, "") + ui,
      "制作方法は「この大学について」にまとめる")
check("参考版" in ui and ".src" in ui and ".variant" in ui, "参考版の説明と出典リンクを確認")
check("printBlock(" in ui and ".repro" in css, "描き起こしの表示処理を確認")
check(not re.search(r"sample\d*\.webp|data-source-key|\.img\b|printBlock\([^()]*,", ui + page),
      "ラベルの元写真や写真用の表示処理を公開画面に残さない")
check(not any(t in page + ui for t in ("写真のみ", "写真全体", "写真と描き起こし", "二枚を一緒に拡大",
                                         "AI再現図", "描き起こしの元写真")),
      "ラベルの比較用ボタン、制作方法の帯、旧版の説明が残っている")
check("r.compare" not in ui and ".observation" in ui, "読者向けの文章と照合記録を分ける")
observations = {v.get("observation", "").strip() for v in materials.values()}
check("" not in observations and len(observations) == len(materials), "個々のラベルについて具体的に書く")
check(not any("写真全体" in t for t in observations), "観察文を公開中の図柄に合わせる")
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
slots, images = set(), set()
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
    if not (isinstance(plate, list) and len(plate) == 2 and all(type(x) is int for x in plate)):
        errors.append(k + " 描き起こしの図版番号と位置が必要")
        continue
    num, slot = plate
    rows = 2 if num in (0, 13, 14) else 3
    check(num >= 0 and 0 <= slot < 2 * rows and (num, slot) not in slots,
          k + " 描き起こしの位置が重複または範囲外")
    slots.add((num, slot))
    check(isinstance(entry.get("compare"), str) and entry["compare"].strip(),
          k + " 実物との照合記録を確認")
    image = root / (f"plate{num}.webp" if num else "proof.webp")
    if image in images:
        continue
    images.add(image)
    raw = image.read_bytes() if image.is_file() else b""
    check(raw[:4] == b"RIFF" and raw[8:12] == b"WEBP"
          and int.from_bytes(raw[4:8], "little") + 8 == len(raw),
          image.name + " 描き起こしのファイルに欠落または破損がある")
check(len(slots) == len(materials), "全銘柄に重複のない描き起こしを一枚ずつ割り当てる")

score_ids = re.findall(r"\['(b\d+-\d+)',\[", pick(r"const scoreRows=\[(.*?)\n\]", code))
check(len(set(score_ids)) == len(score_ids) == 10 and all(k in materials for k in score_ids),
      "味の譜面と銘柄の対応を確認")
check('id="labels"' in page and 'id="taste"' in page, "ラベルを読む、味の譜面のページを確認")

print(f"読みもの{sum(totals.values())}本　" + "　".join(f"{kinds[k]} {totals[k]}" for k in kinds))
print(f"{len(episodes)}回　知識{facts}項目　検索語延べ{terms}件　欄外{notes}本")
print(f"酒{len(materials)}点　描き起こし{len(slots)}点　図版ファイル{len(images)}件")
if errors:
    print("\n".join(errors), file=sys.stderr)
    raise SystemExit(1)
print("構造検査を通過。事実と文体、ラベルの文字は原資料と目視で照合してください。")
