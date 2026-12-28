"""各回、今宵の一本、酒の余談、蔵の紋と題字を各画面幅で検査。外部配信先は読み込まない。"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,json,os
site=Path(__file__).resolve().parents[1]
root=Path(os.getenv('BOOK',site))
routes=json.loads((root/'routes.json').read_text())
base='https://djnaoyaman.github.io/kikizake-university/'
episodes=sum(1 for k in routes if k.startswith('n') and k[1:].isdigit())
from lxml import html
source=html.parse(str(site/'_source/index.html'))
registry=json.loads((root/'marks/index.json').read_text())
legacy_marks={a.get('id') for a in source.xpath('//*[@id="kura"]//article') if a.xpath('.//*[contains(concat(" ",normalize-space(@class)," ")," markRead ")]')}
legacy_images={a.get('id') for a in source.xpath('//*[@id="kura"]//article') if a.xpath('.//*[contains(concat(" ",normalize-space(@class)," ")," kuraMark ")]//img')}
assert not (legacy_marks & registry.keys())
marks={'images':sorted(set(registry)|legacy_images),'notes':sorted(set(registry)|legacy_marks)}
essay_keys=sorted((k for k,r in routes.items() if r['section']=='essays' and k!='essays'),key=lambda k:int(k[1:]))
papers=[(root/r['path']/'index.html').read_text() for k,r in routes.items() if k.startswith('n') and k[1:].isdigit()]
labels=sum('今宵の一本' in p for p in papers)
notes=sum('『ききざけラジオ』大学の考察' in p for p in papers)
assert all(('今宵の一本' in p)==('class="repro"' in p) for p in papers)
def intercept(r):
 u=r.request.url
 if u.startswith(base):
  path=u.split('?')[0][len(base):]
  if path.endswith('/') or not path:path+='index.html'
  if (root/path).is_file():r.fulfill(path=root/path)
  else:errs.append('missing '+path);r.abort()
 else:ext.append(u);r.abort()
def make(b,w):
 p=b.new_page(viewport={'width':w,'height':810},is_mobile=w<768,has_touch=w<768,reduced_motion='reduce')
 p.on('pageerror',lambda e:errs.append(str(e)[:100]))
 p.route('**/*',intercept);p.set_default_timeout(3800)
 return p
errs=[];ext=[]
with sync_playwright() as pw:
 for engine in sys.argv[1:] or ['webkit','chromium']:
  if engine=='webkit':b=pw.webkit.launch(executable_path=pw.webkit.executable_path)
  else:b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox'])
  for w in map(int,os.getenv('KIKI_LAYOUT_WIDTHS','402,320,768,1366').split(',')):
   p=make(b,w);p.set_default_timeout(12000);ev=p.evaluate
   p.goto(base+routes["n98"]["path"]);p.locator('#radioEntrance').wait_for(state='hidden',timeout=20000)
   x=ev("""episodes=>{const a=document.getElementById('reader'),bad=[];let num=0,nt=0,pics=0
   for(let i=0;i<episodes;i++){
    a.innerHTML=window.renderEpisode(document.getElementById('n'+i));window.KikiReading.render(a)
    const ep=a.querySelector('.ep-reading'),lead=a.querySelector('.ep-lead'),learn=a.querySelector('.learn p'),note=a.querySelector('.myNote h2 span'),drink=a.querySelector('.tonight')
    if(!ep||!lead||!learn||document.body.scrollWidth>innerWidth+1||getComputedStyle(lead).textWrap==='pretty'||getComputedStyle(learn).textWrap==='pretty')bad.push([i,'width'])
    if(note){nt++;if(note.textContent.trim()!=='『ききざけラジオ』大学の考察')bad.push([i,note.textContent])}
    if(drink){num++
     if(!drink.querySelector('.poster'))bad.push([i,'missing'])
     for(let pic of drink.querySelectorAll('.bottleJump .poster')){
      pics++
      const r=pic.getBoundingClientRect()
      if(innerWidth<=760&&(r.width+1<Math.min(ep.getBoundingClientRect().width,480)||pic.nextElementSibling.getBoundingClientRect().top<r.bottom-1))bad.push([i,'label',r.width])
     }
    }
   }return {num,nt,pics,bad}}""",episodes)
   print(engine,w,episodes,'episodes',str(x)[:400],flush=True)
   if x['bad'] or x['nt']!=notes or x['num']!=labels or x['pics']!=labels:errs.append(str(x)[:400])
   # Verify each essay independently and reach every card with the carousel's
   # own forward control, including the last card on narrow screens.
   for k in ('top','essays',*essay_keys,'kura','n0'):
    ev('key=>KikiURL.visit("#"+key)',k)
    assert p.url==base+routes[k]['path'] and ev('activeKey')==k,(k,p.url)
    if k=='n0':
     note=p.locator('#reader .myNote h2 span')
     note.scroll_into_view_if_needed();assert note.is_visible() and note.inner_text().strip()=='『ききざけラジオ』大学の考察'
     continue
    y=ev("""async ([k,marks,essayKeys])=>{
    const list=k==='kura',single=/^e[0-9]+$/.test(k),selector=list?'#kura .kuraMark img':(single?'#detail .essayPrint img':'#'+k+' .essayPrint img'),pics=[...document.querySelectorAll(selector)]
    await Promise.all(pics.map(img=>{img.loading='eager';return img.decode()}))
    const bad=[],seen=[],notes=[]
    const rail=!list&&!single?document.querySelector('#kySlides-'+(k==='top'?'home':k)):null
    function checkImage(a) {
     if(list){
      const d=a.closest('details');d.open=true
      seen.push(d.closest('article').id)
      if(!d.querySelector('.markRead a[href^="https"]')||a.getBoundingClientRect().width<200||d.scrollWidth>innerWidth+1)bad.push(d.closest('article').id+' mark')
     }
     const r=a.getBoundingClientRect()
     if(!a.naturalWidth||r.width<20||r.right>innerWidth+1||r.left<-1)bad.push(a.getAttribute('src'))
     if(single||!list){const h=a.closest(single?'header':'a').querySelector(single?'h2':'h3').getBoundingClientRect()
      if(h.left<r.right-1&&h.top<r.bottom-1)bad.push(k+' overlap')}
     if(list)a.closest('details').open=false
    }
    if(rail){
     const next=rail.closest('.kyRail').querySelector('button[aria-label="次のジャケット"]')
     const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
     const visited=new Set()
     await frame();await frame()
     for(let page=0;page<pics.length;page++){
      const bounds=rail.getBoundingClientRect()
      const visible=pics.filter(a=>{
       const card=a.closest('.essaydoor').getBoundingClientRect()
       return card.width>0&&card.left>=bounds.left-1&&card.right<=bounds.right+1
      })
      if(!visible.length||(page===0&&visible[0]!==pics[0]))bad.push(k+' carousel position '+page)
      for(const a of visible.filter(a=>!visited.has(a))){
       visited.add(a)
       seen.push(a.closest('.essaydoor').getAttribute('data-nav').slice(1))
       checkImage(a)
      }
      if(next.disabled)break
      const previous=rail.scrollLeft
      next.click()
      await frame();await frame()
      if(rail.scrollLeft<=previous){bad.push(k+' carousel forward '+page);break}
     }
     if(!next.disabled||visited.size!==pics.length)bad.push([k,'carousel did not reach every image',seen])
    }else{
     if(!list&&!single)bad.push(k+' carousel missing')
     pics.forEach(checkImage)
    }
    if(list){
     for(const a of document.querySelectorAll('#kura article .markRead')) {
      const d=a.closest('article');notes.push(d.id)
      if(!a.querySelector('a[href^="https"]')||!a.querySelector('p')?.textContent.trim())bad.push(d.id+' source')
     }
     if(JSON.stringify([...seen].sort())!==JSON.stringify(marks.images)||JSON.stringify(notes.sort())!==JSON.stringify(marks.notes))bad.push(['kura',seen,notes])
    }else if(single?pics.length!==1:(pics.length!==essayKeys.length||JSON.stringify([...seen].sort())!==JSON.stringify([...essayKeys].sort())))bad.push([k,'missing',pics.length,seen])
    if(document.body.scrollWidth>innerWidth+1)bad.push(k+' width')
    return bad}""",[k,marks,essay_keys])
    if y:print(k,y[:5]);errs.extend(y)
   p.close()
  b.close()
print('errors',len(errs),errs[:6],ext[:3])
assert not errs and not ext

