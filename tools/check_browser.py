from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,json,os
# 本番の照合には verify_launch.py --live --mirror で保存したディレクトリを渡す。
site=Path(__file__).resolve().parents[1]
root=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else site
base='https://djnaoyaman.github.io/kikizake-university/'
table=json.loads((site/'routes.json').read_text())
def intercept(r):
 u=r.request.url
 if u.startswith(base):
  path=u.split('?')[0][len(base):]
  if path.endswith('/') or not path:path+='index.html'
  if (root/path).is_file():r.fulfill(path=root/path)
  else:errs.append('missing '+path);r.abort()
 else:ext.append(u);r.abort()
def visit(k):
 ev("s=>KikiURL.visit(s)",k)
def check(k):
 p.wait_for_timeout(65); assert ev("KikiURL.current()")=="#"+k,(k,p.url)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox'])
 for w,h in [(390,844),(1366,900),(320,640),(768,1024),(844,390),(1024,768)]:
  p=b.new_page(viewport={'width':w,'height':h},is_mobile=w<=844,has_touch=w<=1024)
  p.set_default_timeout(15000)
  errs=[];ext=[]
  p.on('pageerror',lambda e:errs.append(str(e)))
  p.on('console',lambda m:errs.append(m.text[:200]) if 'Content Security Policy' in m.text else None)
  p.route('**/*',intercept);ev=p.evaluate
  p.goto(base+'#n35?at=eye');p.locator('#radioEntrance').wait_for(state='detached',timeout=20000);p.wait_for_timeout(180)
  print(w,p.url,errs[:4],ext[:3],flush=True)
  def click(t):p.locator(t).first.click()
  def txt(t):return p.locator(t).first.inner_text()
  def shown(t):return p.locator(t).first.is_visible()
  try:
   assert p.url==base+'episodes/035/?at=eye' and shown('#reader .part-eye')
   assert p.locator('h1').count()==1
   click('#reader .labBar button:nth-child(2)');click('#reader .sideBy')
   check('comparison?ids=b35-32,b35-34');assert '月桂冠' in txt('#comparison')
   p.go_back();check('n35?at=eye');p.go_forward();check('comparison?ids=b35-32,b35-34')
   p.goto(base+'episodes/097/');p.locator('#radioEntrance').wait_for(state='detached',timeout=20000);check('n97')
   assert '青リンゴ' in txt('#reader .part-B')
   click('#copyPage');p.wait_for_timeout(200);assert ev('document.querySelector("#manualCopy").value.includes("/episodes/097/") || document.querySelector("#copyStatus").textContent.includes("コピーしました")')
   click('#toStart');assert ev("scrollY<2")
   visit('top');check('top')
   click('.onAir [data-nav="#notes?f=short"]');check('notes?f=short')
   assert txt('#notes .number').startswith('58話')
   click('#notes .reset');click('#notes [data-order=first]')
   assert txt('#notes article:visible .castEntry>b')=='000'
   click('#notes [data-step="1"]');assert txt('#notes article:visible .castEntry>b')=='010'
   p.fill('#notes .filters input','#035');old=ev('KikiURL.current()')
   click('#notes article:visible .castEntry');check('n35')
   assert p.locator('#reader .castTimes a').count()==6
   click('.ep-back');check(old[1:]);assert p.input_value('#notes .filters input')=='#035'
   click('#notes article:visible .castEntry');check('n35')
   click('#reader [data-later="35"]');click('#reader [data-pin]');assert shown('#pinDot')
   click('#reader .castTimes [data-nav="#b6-4"]');check('b6-4')
   assert '24:24' in txt('#backPod')
   click('.bArt a.poster');check('labels?b=b6-4')
   click('#paper [data-mag="2"]');assert shown('.matched[data-zoom="2"]')
   assert p.locator('#paper .castOptions').count()==2
   click('#backPod a');check('n35?at=sake')
   visit('saved');p.reload();p.locator('#radioEntrance').wait_for(state='detached',timeout=20000);p.wait_for_timeout(120)
   assert shown('#listenLater [data-later="35"]') and shown('#bookmarks [data-remove="n35"]')
   click('#listenLater [data-later="35"]');click('#bookmarks [data-remove="n35"]');assert not shown('#pinDot')
   visit('top');click('#doubleFeature [data-inline="6"]')
   ev('window.fp=document.querySelector("#kiki-player iframe")')
   click('#kiki-player a[data-nav="#n6"]');check('n6');assert ev('window.fp && window.fp === document.querySelector("#kiki-player iframe")')
   visit('n35');assert ev('window.fp === document.querySelector("#kiki-player iframe")')
   click('#reader [data-inline="35"]');assert ev('window.fp !== document.querySelector("#kiki-player iframe")')
   click('.kp-links button');assert not p.locator('iframe').count()
   visit('taste');click('#uncover');assert p.locator('#sourceScore [data-inline]').count()==2
   visit('notes?piece=B');click('#notes article:visible .castEntry');assert '?at=B' in p.url
   assert not errs and all(x.startswith('https://open.spotify.com/embed/') for x in ext),(errs,ext)
   print(w,'PASS',len(ext),flush=True)
  except:
   print('error',p.url,errs[:5],ext[:5],flush=True);raise
  p.close()

 p=b.new_page(viewport={'width':390,'height':844})
 errs=[];ext=[]
 p.on('pageerror',lambda e:errs.append(str(e)))
 p.on('console',lambda m:errs.append(m.text[:160]) if 'Content Security Policy' in m.text else None)
 p.route('**/*',intercept);ev=p.evaluate
 p.goto(base);p.locator('#radioEntrance').wait_for(state='detached',timeout=20000)
 from lxml import html
 expected={k:json.loads(html.parse(str(root/v['path']/'index.html'),html.HTMLParser(encoding='utf-8')).xpath('//script[@type="application/ld+json"]/text()')[0]) for k,v in table.items()}
 for w,h in [(390,844),(1366,900),(320,640),(768,1024)]:
  p.set_viewport_size({'width':w,'height':h})
  if w in (390,1366):
   for k in ('top','n35','about','contents','b35-34','m0','n97','taste','t0'):
    p.goto(base+table[k]['path']);p.locator('#radioEntrance').wait_for(state='detached',timeout=20000)
    assert ev("activeKey")==k
    p.wait_for_timeout(75)
  p.evaluate("obj=>{window.testSchema=obj}",expected)
  v=ev("""async()=>{let bad=[],legacy=[],seen=0
   const norm=obj=>JSON.stringify(obj,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b))):v)
   for(let [key,r] of Object.entries(KikiDirectory)){
    history.replaceState(null,'','#'+key)
    route();await Promise.resolve()
    let u='https://djnaoyaman.github.io/kikizake-university/'+r.path
    if(norm(JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent))!==norm(testSchema[key]))bad.push([key,'JSON-LD'])
    if(location.href!==u||document.title!==r.title||activeKey!==key||document.querySelector('link[rel="canonical"]').href!==u||document.querySelector('#routeTitle').textContent!==r.name||document.querySelectorAll('h1').length!==1)bad.push([key,location.href,activeKey,document.title])
    const meta=q=>document.querySelector(q).content
    const brand='『ききざけラジオ』大学',alt=(key==='top'?'':brand+'　')+r.name
    if(meta('meta[name="apple-mobile-web-app-title"]')!==brand
       ||meta('meta[property="og:title"]')!==document.title||meta('meta[name="twitter:title"]')!==document.title
       ||meta('meta[property="og:image:alt"]')!==alt||meta('meta[name="twitter:image:alt"]')!==alt
       ||(key!=='top'&&!document.title.endsWith('｜'+brand)))bad.push([key,'サイト名'])
    if(document.documentElement.scrollWidth>innerWidth+1)bad.push([key,'width',document.documentElement.scrollWidth])
    let active=document.querySelector('main>section:not([hidden])')
    if(!active||!active.innerText.trim())bad.push([key,'content'])
    if(key.startsWith('n')&&r.section==='notes'&&key!=='notes'&&(!active.querySelector('.learn p')||!active.querySelector('.part-eye,.part-pair,.part-B,.part-ref')))bad.push([key,'learn'])
    for(let a of active.querySelectorAll('a[href^="#"]'))if(!legacy.includes(a.hash))legacy.push(a.hash)
    seen++
   }return {seen,bad:bad.slice(0,6),count:bad.length,legacy:legacy.slice(0,4)}}""")
  print(w,v,errs[:6],ext[:3],flush=True)
  if v['count'] or errs or ext:sys.exit(1)
 p.close()

 # 端末の共有機能を模擬。外部への投稿やクリップボードへの書き込みは行わない。
 p=b.new_page(viewport={'width':320,'height':720},java_script_enabled=False)
 errs=[];ext=[]
 p.on('pageerror',lambda e:errs.append(str(e)))
 p.route('**/*',intercept)
 count=0
 for key,r in table.items():
  if r['section']!='sake' or key=='sake':continue
  p.goto(base+r['path'])
  h=p.locator('span.repro')
  assert h.count()==1 and h.bounding_box()['height']>200 and 'url(' in h.evaluate('e=>getComputedStyle(e).backgroundImage')
  assert p.locator('body').evaluate('b=>b.scrollWidth<=innerWidth+1'),key
  assert p.locator('a:text("ラベルの参考資料")').count()==1
  paras=p.locator('main p').all_text_contents()
  assert len(set(paras))==len(paras),key
  count+=1
 print('JS off',count,errs,ext)
 assert count==sum(1 for k,r in table.items() if r['section']=='sake' and k!='sake') and not errs and not ext
 p.close()
 p=b.new_page(viewport={'width':390,'height':844})
 p.route('**/*',intercept)
 p.add_init_script("""window.log=[];Object.defineProperty(navigator,'share',{value:async x=>window.log.push(x)});Object.defineProperty(navigator,'clipboard',{value:{writeText:async url=>window.log.push({url})}})""")
 p.goto(base+'#n35?at=eye');p.locator('#radioEntrance').wait_for(state='detached',timeout=20000)
 v=p.evaluate("""async()=>{let test=0,bad=[]
 for(const [k,r] of Object.entries(KikiDirectory)){
  KikiURL.visit('#'+k)
  await document.querySelector('#nativeShare').onclick()
  await document.querySelector('#copyPage').onclick()
  const [share,copy]=window.log.splice(0)
  if(share.title!==r.title||share.url!==copy.url||share.url!==new URL(r.path,'https://djnaoyaman.github.io/kikizake-university/').href)bad.push([k,share.url,copy.url])
  test++
 }
 return {test,bad}}""")
 print('Share tests',v)
 assert not v['bad'] and v['test']==len(table)
 p.goto(base+'taste/');p.locator('#radioEntrance').wait_for(state='detached',timeout=20000)
 p.click('#sameSet')
 t=p.evaluate('log.at(-1).url')
 print('taste',t)
 assert 'taste/?pair=' in t
 b.close()
