"""共有画面・ホーム画面の出力。原稿と承認済みの字形・図版をそのまま組版する。

python3 -m pip install playwright lxml
python3 -m playwright install chromium
python3 tools/cards.py
--browser で既存の Chromium を指定可能。日本語は Noto Serif CJK JP と Noto Sans CJK JP を使用。
"""
from site_name import SITE, SHORT
from verify_launch import jpeg_size
import argparse
import hashlib
import json
import os
import re
import struct
from pathlib import Path

from lxml import html
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("keys", nargs="*", help="n35 等の識別子。既定は台帳の全項目。")
parser.add_argument("--browser", default=os.environ.get("CHROMIUM_PATH") or None)
parser.add_argument("--source", type=Path, default=ROOT/"_source"/"index.html")
parser.add_argument("--routes", type=Path, default=ROOT/"routes.json")
parser.add_argument("--icons", action="store_true", help="アイコンだけを書き出す")
parser.add_argument("--only-cards", action="store_true", help="アイコンの再生成を省く")
parser.add_argument("--out", type=Path, default=ROOT/"cards")
args = parser.parse_args()


def check_png(b, w):
    assert b[:8] == b"\x89PNG\r\n\x1a\n" and struct.unpack_from(">II", b, 16) == (w, w)


def icons(page):
    """校印の中央の紋。外周を切り落とさないよう、maskable用は直径を80%未満に収める。"""
    dest = ROOT/"icons"
    dest.mkdir(exist_ok=True)
    symbol = (ROOT/"mon-i.svg").read_text("utf8")
    assert re.findall('fill="(.*?)"',symbol) == ["#10244a"]
    (dest/"pinned-tab.svg").write_text(symbol.replace("#10244a", "#000000"),"utf8")
    page.set_content("""<!doctype html><html lang="ja"><meta charset="utf-8">
    <style>body{margin:0;display:grid;place-items:center;height:100vh}svg{width:100%;height:auto}</style>""" + symbol)
    ico = {}
    for n, name, scale in [(16,'',1), (32,'favicon-32',1), (48,'',1), (180,'apple-touch-icon',.82),
                           (192,'android-192',.87), (512,'android-512',.87), (512,'maskable-512',.78)]:
        page.set_viewport_size({"width": n,"height": n})
        page.evaluate("s=>document.querySelector('svg').style.width=s+'%'", scale*100)
        blob = page.screenshot(type="png", omit_background=n<50)
        check_png(blob,n)
        if n < 50:
            ico[n] = blob
        if name:
            (dest/(name+".png")).write_bytes(blob)
    offsets = 6 + 16*len(ico)
    table = bytearray(struct.pack("<HHH",0,1,len(ico)))
    for n, b in ico.items():
        table.extend(struct.pack("<BBBBHHII",n,n,0,0,1,32,len(b),offsets))
        offsets += len(b)
    (dest/"favicon.ico").write_bytes(table + b"".join(ico.values()))
    manifest = {
        "id":"./", "lang":"ja", "name":SITE, "short_name":SHORT,
        "description":"ポッドキャスト『ききざけラジオ』の非公式副読本。酒のラベルや言葉から、登場する回と章をたどれます。",
        "start_url":"./","scope":"./","display":"standalone","background_color":"#ffffff","theme_color":"#10244a",
        "icons":[{"src":"icons/"+b+".png","sizes":f"{n}x{n}","type":"image/png","purpose":purpose}
                 for n,b,purpose in [(192,"android-192","any"),(512,"android-512","any"),(512,"maskable-512","maskable")]]
    }
    (ROOT/"site.webmanifest").write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n","utf8")


def page_for(b):
    p=b.new_page(viewport=dict(width=1200,height=630),device_scale_factor=1)
    p.route("https://**/*",lambda r:r.abort())
    p.route("http://**/*",lambda r:r.abort())
    return p


def main():
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=args.browser,args=["--no-sandbox"])
        if not args.only_cards:
            icons(page_for(b))
        if not args.icons:
            cards(page_for(b))
        b.close()

# 見出しの文字は原稿のまま。以下の文字のあとで行を替える。
BREAKS={
 0:"自己紹介で、",1:"塩と、",3:"から、",4:"1.9。",5:"来るまで",6:"前に、",7:"鼻のいい人を",8:"バナナの",9:"と言われる",10:"香りに、",11:"「木の香り」を",12:"二人だと、",13:"三造り」",14:"99、",15:"「6」は、",16:"日に、",17:"を、",18:"に、",19:"が、",21:"に、",22:"で、",24:"裏に、",25:"と",26:"に",27:"を、",28:"の、",29:"の、",30:"は、",31:"と、",32:"を、",33:"、",34:"から、",35:"次に",36:"紹介、",37:"に",38:"に、",39:"に、",40:"。",41:"雪は",42:"は、",43:"を、",44:"、",45:"いない",46:"瓶に",47:"と、",48:"住所を",49:"で、",50:"カップを",51:"に、",52:"、",53:"か。",54:"の",55:"を、",56:"、",57:"を、",58:"を、",59:"は、",60:"掛け算を",62:"に",63:"に、",64:"と、",65:"は、",66:"「日日」を",67:"が",68:"に、",69:"でも京都でも、",70:"、",71:"、",72:"を、",73:"、",74:"と、",75:"が",76:"と",77:"を、",78:"と",85:"、",86:"日の",87:"、",93:"と",99:"と",102:"に"
}
# 個別に調整した二行組、三行組。句点や助詞が行頭に残らないようにする。
EDITS={
 "n9":"ヨーグルトだと|言われる前に","n12":"二人だと、|お猪口は小さくて|いいか。",
 "n16":"三段仕込みを|習った日に、|四段目が出てくる","n60":"花巴の掛け算を読む",
 "n86":"龍神丸が手に|入らなかった日の|喜楽里","b21-17":"吉乃川 みなも|爽彩純米",
 "n5":"苦みが来るまで待つ","n8":"獺祭のメロンと|バナナは、|どこから来たか",
 "n13":"「一麹、二酛、|三造り」の、|三の中身", "n20":"南部杜氏・冬仕事",
 "n23":"ラベルに、書かなくても|いいことを書く。","n31":"初しぼりと、|あらばしりの時差",
 "n34":"日本酒度と酸度の|表から、何が消えたか","n37":"水分小学校の|職員室にタンクが|並ぶまで",
 "n49":"洋梨を入れた酒で、|マスカットの話をする","n54":"一升瓶の|三分の二を失う",
 "n62":"伏見の水は、何と比べて|柔らかいのか","n64":"守破離を一行で書くと、|米を取り違える",
 "n67":"奈良の寺に米と|技術が集まったわけ","n74":"鉱山に入った酒と、|須川さんが飲んだ酒",
 "n89":"上原酒造・山廃と木桶","n90":"笑四季酒造・貴醸酒","n91":"松瀬酒造・松の司",
 "n92":"北近江・冨田酒造","n94":"吾妻嶺酒造店|志和と紫波","n96":"紫波酒造店・紫宙",
 "n97":"高橋酒造店|堀の井と山北","n98":"日詰平井邸・平六醸造","n100":"紫波町|オガールと公民連携",
 "n101":"紫波町・農業と酒のまち", "n103":"須川さん、|酒の仕事を持って|異動する",
 "b13-10":"和の月|生酛スパークリング","b19-15":"千歳|Hyogo Sake 85",
 "b20-16":"ぎんおとめ 純米吟醸|無濾過 生原酒|おり絡み",
 "b22-18":"純米無濾過生原酒|2023 Vintage","b23-19":"紫宙 純米吟醸|ラムネラベル",
 "b24-20":"はじまりのお酒|#02","b28-24":"十六代九郎右衛門|播州愛山|にごり生原酒",
 "b29-25":"生きな酒|本醸造 生貯蔵酒","b30-26":"純米原酒|おんざろっく",
 "b31-27":"岩手誉|特別純米酒 初しぼり","b33-29":"神亀 阿波山田錦|限定四年熟成酒",
 "b37-35":"はじまりのお酒|#04 No.0","b38-36":"飛鸞（HIRAN）|にこまる",
 "b39-37":"雪の茅舎|美酒の設計","b42-40":"東洋美人|純米吟醸 雄町","b50-46":"澪|スパークリング清酒",
 "b50-48":"菊正宗 樽酒|ネオカップ","b54-49":"紫宙 純米吟醸|スパークリング",
 "b57-50":"みむろ杉|純米吟醸 山田錦","b58-51":"風の森 ALPHA 1|次章への扉","b59-52":"春鹿|超辛口純米酒",
 "b60-53":"花巴 水酛×水酛|にごり生酒","b63-54":"神蔵 純米|無濾過無加水 生酒|瑠璃",
 "b64-55":"澤屋まつもと|守破離 五百万石","b65-56":"玉川 純米|無濾過生原酒 玉栄",
 "b66-57":"日日 山田錦|第5醸造期","b68-59":"月桂冠 アルゴ|スパークリング|日本酒5.0",
 "b72-60":"菊正宗|しぼりたてギン|ネオカップ","b74-62":"播州一献|純米吟醸 愛山",
 "b82-65":"秋鹿 山廃純米|霙もよう|にごり生原酒","b84-66":"紀土 無量山|純米吟醸",
 "b86-68":"喜楽里 純米吟醸|生原酒 無濾過中取り","b89-69":"不老泉 山廃仕込|特別純米 原酒|参年熟成",
 "b90-70":"笑四季 MONSOON|貴醸酒 山田錦|古式生もと 生酒","b91-71":"松の司 純米大吟醸|AZOLLA50 生酛",
 "b92-72":"七本鎗 低精白純米|80％精米 火入れ","b94-73":"吾妻嶺 純米吟醸|美山錦 無濾過生原酒",
 "b95-74":"WANOTSUKI|純米吟醸","b96-75":"紫宙 純米吟醸|ひまわりラベル",
 "b97-76":"山北 純米大吟醸|結の香","b99-78":"はじまりのお酒|#12 全麹",
 "w1":"酒屋になる前、|米を運んでいた。","w2":"一枚の田から、|大阪湾まで。","w3":"米を磨いた水、|酒に入った水。",
 "w4":"川の線の下に、|もう一本引く。","w5":"瓶と山の名前が同じ。","w6":"流域の地図と、|井戸の地図。",
 "l1":"第39回と第40回は、|のちに親になる。","l2":"旅をしたのは、|瓶より先に人だった。",
 "l3":"山田錦の|「きょうだい」を育てる。","l4":"寺から蔵へ、|酛を持ち帰る。","l5":"山廃で、|何をやめたのか。",
 "l6":"冬に働く人の、|夏からの学校。","e1":"「しわ」を漢字で|書いてください。","e2":"月桂冠の前には、|何をかけるか。",
 "m0":"青リンゴを甘みの欄に|書いた人へ","m1":"ラムネの絵を|隠してみる","m2":"水を汲む人と、|酒を仕込む人",
 "m3":"ブドウの香りと、|本物のブドウ","m4":"三度出てくる八海山","m5":"元職員室のその後","m6":"池田から紫波へ、|杜氏を追う",
 "m7":"ぬる燗の相手に|生ハムを選ぶ","m8":"酒屋の屋号が|酒になるまで","d13":"果物のデザート、|チーズ",
 "d22":"昆布やカツオのだしを|使う料理","d19":"新幹線で|食べる弁当"
}

def lines(key, name):
    if key in EDITS:
        trial=EDITS[key]
        if trial.replace("|","").replace(" ","")==name.replace(" ","") or trial.replace("|","・")==name:return trial.split("|")
    if key.startswith("n") and key[1:].isdigit():
        word=BREAKS.get(int(key[1:]))
        if word and word in name and len(name)>8:
            a,_,b=name.partition(word)
            if b and not b.startswith(("・","。","、")):return [a+word,b]
    return [name]


def compose(key, row, refs, plates):
    art=refs.get(key)
    heading=row["name"]
    number=over=under=""
    kind,rubric,labels,cap="chapter",row["category"],[],95
    if art is None:
        rubric="非公式副読本"
        if key=="top":
            kind="masthead"; labels=["b74-62","b9-6","b42-40","b23-19","b35-31","b35-34"]
        elif key in ("sake","labels","kura","notes"):
            labels={"sake":["b35-34","b35-31","b23-19","b35-32"],"labels":["b95-74","b8-5","b29-25","b16-13"],
                    "kura":["b2-0","b35-34","b98-77","b3-1"],
                    "notes":["b6-4","b95-74","b35-32","b96-75"]}[key]
        elif key=="radio":
            kind="radio";heading="ききざけラジオ";rubric="番組紹介";over="岩手県紫波町発";under="金曜の夕方、日本酒の話を。";cap=72
        elif key in ("terms","taste","about","essays","contents"):kind="dark"
    else:
        heading=art.find('.//h3').text_content()
        text=lambda x:next((y.text_content().strip() for y in art.xpath(x)),"")
        tag=text(".//*[@class='row' or @class='rv-over' or @class='mini']")
        brew=[x.get("href")[1:] for x in art.xpath(".//a[starts-with(@href,'#b')]") if x.get('href')[1:] in plates]
        eps=[x.get("href")[2:] for x in art.xpath(".//a[starts-with(@href,'#n')]") if x.get('href')[2:].isdigit()]
        kind="item"
        if key.startswith("n"):
            kind="note"
            number=key[1:]
            rubric="各回の学び"
            labels=brew[:1]
            if key=="n35":labels=["b35-34"]
            if key=="n50":labels=["b50-48"]
            if not labels:kind="dark";cap=93
            if labels:cap=90
        elif key.startswith("b"):
            kind="name"
            labels=[key]
            over=re.sub("^第[・0-9]+回","",tag)
            under=text(".//*[@class='row']/span")
            cap=96
        elif key.startswith("k"):
            over=tag;labels=brew[:1]
            if len(brew)==4:labels=brew
        elif key.startswith("d"):
            over=tag;under=text(".//summary/p/strong");labels=brew[:1]
            if not labels:kind="feature"
        elif key.startswith("t"):
            kind="dark"
            over=tag.split("／")[-1].strip()
            under="　　".join("第"+n+"回" for n in eps[:3])
            cap=138
        elif key.startswith("f"):
            kind="light"
            over=tag;cap=124
            labels=brew[:1]
        elif key.startswith("m"):
            kind="feature"
            over=tag
            under=" → ".join("第"+n+"回" for n in eps)
        elif key.startswith(("e","l","w")):
            over=tag
            kind="dark" if key.startswith("e") else "feature"
    if key in ('e1','e2','e3','essays'):
        kind='essay'
        if key=='essays':over='随筆　全'+str(sum(bool(re.fullmatch(r'e[0-9]+',k)) for k in refs))+'篇'
    return dict(cover=(key[1:] if kind=='essay' and key!='essays' else ''),kind=kind,lines=lines(key,heading),rubric=rubric,labels=[plates[x] for x in labels],
                number=number,under=under,over=over,cap=cap)


def cards(page):
    doc=html.parse(str(args.source),html.HTMLParser(encoding="utf8"))
    refs={el.get("id"):el for el in doc.xpath("//main/section//article[@id]")}
    routes=json.loads(args.routes.read_text("utf8"))
    assert set(refs)<=set(routes)
    js=(ROOT/"notebook.js").read_text("utf8")
    plates={k:v["plate"] for k,v in json.loads(re.search(r"^const materials=(.+?);$",js,re.M)[1]).items()}
    args.out.mkdir(exist_ok=True)
    page.goto((ROOT/"tools"/"card.html").as_uri())
    hashes=set()
    sizes=[]
    for count,key in enumerate(args.keys or routes,1):
        assert re.fullmatch("[a-zA-Z0-9_-]+",key)
        # Published square essay artwork is editorial material, not a generated template.
        row=routes[key]
        if row.get("dim"):
            assert row["section"]=="essays" and row["card"]=="cards/"+key+".jpg", key
            image=(ROOT/row["card"]).read_bytes()
            assert jpeg_size(image)==(row["dim"],row["dim"]),key
            sig=hashlib.sha256(image).hexdigest()
            assert sig not in hashes,key
            hashes.add(sig)
            dest=args.out/(key+".jpg")
            if not dest.exists() or dest.read_bytes()!=image:dest.write_bytes(image)
            continue
        meta=compose(key,row,refs,plates)
        if key=="radio":
            # 番組紹介と同じ組版を使い、カード専用のロゴや盤は作らない。
            sleeve,=doc.xpath('//*[@id="radio"]//div[@class="airArt"]')
            meta["sleeve"]=html.tostring(sleeve,encoding="unicode",with_tail=False)
            css=(ROOT/"listen.css").read_text("utf8")
            meta["sleeveCss"]=css[css.index(".airArt{"):css.index("/* 番組名と最初の一話 */")].replace("url(mon-i.svg)","url(../mon-i.svg)")
        try:
            result=page.evaluate("data=>compose(data)",meta)
            sizes.append((result.get("size",100),key))
            image=page.screenshot(type="jpeg",quality=88)
        except Exception as e:
            print(key,meta,flush=True)
            raise
        sig=hashlib.sha256(image).hexdigest()
        assert sig not in hashes, key
        hashes.add(sig)
        (args.out/(key+".jpg")).write_bytes(image)
        if count%40==0:print("共有カード",count,flush=True)
    print("全",len(hashes),"点　小さな見出し",sorted(sizes)[:10])


if __name__=="__main__":
    main()
