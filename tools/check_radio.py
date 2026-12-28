"""番組紹介の直接表示、学内の導線と検索、再生操作をローカルファイルだけで確認する。"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json, os, sys

root=Path(os.environ.get("BOOK",Path(__file__).resolve().parents[1]))
base="https://djnaoyaman.github.io/kikizake-university/"
radio=base+"radio/"
routes=json.loads((root/"routes.json").read_text())
errors, external=[], []

def intercept(r):
    url=r.request.url
    if not url.startswith(base):
        external.append(url)
        r.abort()
        return
    name=url[len(base):].split("?")[0]
    if not name or name.endswith("/"):
        name+="index.html"
    path=root/name
    if path.is_file():
        r.fulfill(path=path)
    else:
        errors.append(name)
        r.abort()

def open_page(browser, dynamic=True):
    p=browser.new_page(viewport={"width":390,"height":844},java_script_enabled=dynamic,
                       reduced_motion="reduce",service_workers="block")
    p.route("**/*",intercept)
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.set_default_timeout(12000)
    p.goto(radio)
    p.locator("#radioEntrance").wait_for(state="detached")
    assert p.title()==routes["radio"]["title"]
    assert p.locator('link[rel="canonical"]').get_attribute('href')==radio
    return p

def test(b,engine):
    raw=open_page(b,False)
    assert raw.locator(".airCast h4").count()==4
    assert not raw.locator(".airSample button").count()
    schema=json.loads(raw.locator('script[type="application/ld+json"]').text_content())
    raw.close()
    p=open_page(b)
    def visit(k):
        p.evaluate("k=>KikiURL.visit(k)",k)
    def check(k):
        # 履歴と表示の両方を待つ。外部プレーヤーの読込完了には依存しない。
        url=base+routes[k]["path"]
        p.wait_for_url(url,wait_until="commit")
        assert p.evaluate("activeKey")==k,(k,p.url)
        p.evaluate("()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))")
    def click(sel):
        item=p.locator(sel).first
        item.evaluate("a=>a.scrollIntoView({block:'center',behavior:'instant'})")
        item.click(delay=65)
    sec=p.locator("#radio")
    assert sec.is_visible() and p.locator('h1').count()==1
    assert schema==json.loads(p.locator('script[type="application/ld+json"]').text_content())
    assert sec.locator('.airPlatforms a').count()==4
    assert sec.locator('.airPartners>*').count()==3
    assert sec.locator('.airRow dl>div').count()==3
    assert sec.locator('.airCast h4').all_text_contents()==['須川 翔太','池田 寛人','中畑 友歌','石川 紋萌']
    logo=sec.locator('.airArt img')
    assert logo.get_attribute("src")=="radio/kikizake-logo.png"
    assert "番組ロゴ" in logo.get_attribute("alt")
    assert logo.evaluate("img=>img.decode().then(()=>img.naturalWidth===1080 && img.naturalHeight===1080)")
    assert sec.locator('a[target="_blank"]:not([rel~="noopener"][rel~="noreferrer"])').count()==0
    assert sec.locator('a[data-nav]').count()>=10
    for width in [320,360,375,390,402,430,600,760,768,820,960,980,1024,1366,1600]:
        p.set_viewport_size({"width":width,"height":844})
        rect=logo.bounding_box()
        jacket=sec.locator('.airArt').bounding_box()
        assert rect and jacket and rect['width']>=100 and abs(rect['width']-rect['height'])<1
        assert abs(rect['width']/jacket['width']-.44)<.01
        bad=sec.evaluate("""s=>[s,...s.querySelectorAll('a,h2,h3,h4,p,span,button,img,dd,dt,time')]
         .filter(e=>{const r=e.getBoundingClientRect();return r.left < -1 || r.right>innerWidth+1}).map(e=>e.outerHTML.slice(0,52))""")
        assert not bad and p.evaluate('document.body.scrollWidth<=innerWidth+1'),(width,bad)
    for width in [390,1366]:
        # 画面幅ごとに閲覧履歴とプレーヤーの状態を独立させる。
        if width==1366:
            p.close()
            p=open_page(b)
            sec=p.locator("#radio")
        p.set_viewport_size({"width":width,"height":844})
        for k,link in [('top','.onAir'),('contents','#contents .idxList'),('about','#about .editor'),('notes','#notes')]:
            visit(k)
            check(k)
            click(link+' a[data-nav="#radio"]')
            check('radio')
            assert sec.is_visible()
        for query in ['番組紹介','石川紋萌','須川 翔太','MINERALion','OFFICE SCENE 8']:
            visit('find')
            p.locator('#seek').fill(query)
            assert p.locator('#result a[href="/kikizake-university/radio/"]').count()==1,query
            click('#result a[data-nav="#radio"]')
            check('radio')
        for key in ['n2','n0','n95','n99','b2-0','notes','sake','about','contents','top']:
            click('#radio a[data-nav="#'+key+'"]')
            check(key)
            p.go_back()
            check('radio')
        assert not errors and not external,(errors,external)
        click('#radio [data-inline="2"]')
        frame=p.locator('#kiki-player iframe')
        assert frame.count()==1
        url=frame.get_attribute('src')
        assert url.startswith('https://open.spotify.com/embed/episode/')
        click('#radio a[data-nav="#n2"]')
        check('n2')
        assert frame.get_attribute('src')==url
        click('#kiki-player .kp-links button')
        assert not frame.count()
        assert not errors and all(x.startswith("https://open.spotify.com/embed/episode/") for x in external),(errors,external)
        external.clear()
        visit("radio")
        print(engine,width,"PASS",flush=True)
    p.close()

with sync_playwright() as pw:
    for engine in sys.argv[1:] or ["chromium","webkit"]:
        b=(pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox'])
           if engine=="chromium" else pw.webkit.launch(executable_path=pw.webkit.executable_path))
        test(b,engine)
        b.close()
