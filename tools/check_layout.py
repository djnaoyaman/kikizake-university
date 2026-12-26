"""各回、今宵の一本、酒の余談、蔵の紋と題字を各画面幅で検査。外部配信先は読み込まない。"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,json,os
site=Path(__file__).resolve().parents[1]
root=Path(os.getenv('BOOK',site))
routes=json.loads((root/'routes.json').read_text())
base='https://djnaoyaman.github.io/kikizake-university/'
episodes=sum(1 for k in routes if k.startswith('n') and k[1:].isdigit())
marks=len(json.loads((root/'marks/index.json').read_text()))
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
 p=b.new_page(viewport={'width':w,'height':810},is_mobile=w<768,has_touch=w<768)
 p.on('pageerror',lambda e:errs.append(str(e)[:100]))
 p.route('**/*',intercept);p.set_default_timeout(3800)
 return p
errs=[];ext=[]
with sync_playwright() as pw:
 for engine in sys.argv[1:] or ['webkit','chromium']:
  if engine=='webkit':b=pw.webkit.launch(executable_path=pw.webkit.executable_path)
  else:b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox'])
  for w in (402,320,768,1366):
   p=make(b,w);p.set_default_timeout(12000);ev=p.evaluate
   p.goto(base+routes["n98"]["path"])
   x=ev("""episodes=>{const a=document.getElementById('reader'),bad=[];let num=0,nt=0,pics=0
   for(let i=0;i<episodes;i++){
    a.innerHTML=window.renderEpisode(document.getElementById('n'+i));window.KikiReading.render(a)
    const ep=a.querySelector('.ep-reading'),lead=a.querySelector('.ep-lead'),learn=a.querySelector('.learn p'),note=a.querySelector('.myNote h2 span'),drink=a.querySelector('.tonight')
    if(!ep||!lead||!learn||document.body.scrollWidth>innerWidth+1||getComputedStyle(lead).textWrap==='pretty'||getComputedStyle(learn).textWrap==='pretty')bad.push([i,'width'])
    if(note){nt++;if(note.innerText.trim()!=='『ききざけラジオ』大学の考察')bad.push([i,note.innerText])}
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
   for k in ('top','essays','e1','e2','e3','kura'):
    p.goto(base+routes[k]['path']);p.wait_for_timeout(35)
    y=ev("""async ([k,marks])=>{
    const list=k==='kura',single=/^e[123]$/.test(k),s=list?'#kura .kuraMark img':(single?'#detail .essayPrint img':'#'+k+' .essayPrint img'),pics=[...document.querySelectorAll(s)]
    await Promise.all(pics.map(img=>{img.loading='eager';return img.decode()}))
    const bad=[]
    for(let a of pics) {
     const r=a.getBoundingClientRect()
     if(!a.naturalWidth||r.width<20||r.right>innerWidth+1||r.left<-1)bad.push(a.getAttribute('src'))
     if(list) {
      const d=a.closest('details');d.open=true
      if(!d.querySelector('.markRead a[href^="https"]')||a.getBoundingClientRect().width<200||d.scrollWidth>innerWidth)bad.push(a.alt)
      d.open=false
     }
     if(single||!list){const h=a.closest(single?'header':'a').querySelector(single?'h2':'h3').getBoundingClientRect()
      if(h.left<r.right-1&&h.top<r.bottom-1)bad.push(k+' overlap')}
    }
    if(document.body.scrollWidth>innerWidth+1)bad.push(k+' width')
    if(pics.length!==(list?marks:single?1:3))bad.push([k,'missing',pics.length])
    return bad}""",[k,marks])
    if y:print(k,y[:5]);errs.extend(y)
   p.close()
  b.close()
print('errors',len(errs),errs[:6],ext[:3])
assert not errs and not ext

