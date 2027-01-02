"""『ききざけラジオ』大学　各記事・索引・共有情報の生成。Python 3 + lxml"""
from pathlib import Path
from copy import deepcopy
from html import escape as esc
from lxml import html as H
import json,re,sys,hashlib
ROOT=Path(__file__).resolve().parents[1]
BASE='https://djnaoyaman.github.io/kikizake-university/'
PREFIX='/kikizake-university/'
from site_name import SITE, SHORT
PODY='https://pody.jp/player/1At8iQv7qftlaNpcNgAN'
def emit(file,s):
 p=ROOT/file;p.parent.mkdir(parents=True,exist_ok=True);p.write_text(s,encoding='utf-8')
def load(f):return (ROOT/f).read_text(encoding='utf-8')
def compact(o):return json.dumps(o,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
def text(el):return ' '.join(el.text_content().split())
original=load('_source/index.html')
# 蔵の図版、読みどころ、出典は同じ台帳の一項目として扱う。
marks=json.loads(load("marks/index.json"))
def add_mark(m):
 k,body=m.groups()
 if k not in marks:return m[0]
 item=marks[k]
 assert (ROOT/'marks'/item['file']).is_file()
 assert item["site"].startswith("https://")
 variant=' dark' if item['dark'] else ''
 mark=f'<span class="kuraMark{variant}"><img loading="lazy" decoding="async" src="marks/{esc(item["file"])}" alt="{esc(item["alt"])}"></span>'
 body=body.replace('<summary>','<summary class="withMark">'+mark,1)
 note=f'<div class="markRead"><b>蔵の紋と題字</b><p>{esc(item["reading"])}</p><a href="{esc(item["site"])}" target="_blank" rel="noopener noreferrer">図版の出典　{esc(item["name"])}</a></div>'
 assert '<div class="inside">' in body
 return '<article id="'+k+'"'+body.replace('<div class="inside">','<div class="inside">'+note,1)
original=re.sub(r'<article id="(k[0-9]+)"([^>]*>.*?</article>)',add_mark,original,flags=re.S)
# A few previously published logo/reference fragments are retained in the
# source as authored; do not duplicate marks from the generated registry.
assert original.count('class="markRead"')==len(marks)+7
for k in ('k12','k26','k31','k32','k37','k41','k59'):
 assert k not in marks and re.search(r'<article id="'+k+r'"[^>]*>.*?class="markRead".*?</article>',original,re.S)
doc=H.fromstring(original)
source={x.get('id'):x for x in doc.xpath('//main/section[not(@id="reader" or @id="detail")]')}
stories={a.get('id'):a for a in doc.xpath('//main/section//article[@id]')}
cast=json.loads(load('episodes.js').split('=',1)[1].strip().rstrip(';'))
data=json.loads(re.search(r'(?m)^const materials=(.+?);$',load('notebook.js'))[1])
counts={s:len(x.xpath('.//article[@id]')) for s,x in source.items()}
chapters={
 'top':f'ポッドキャスト『ききざけラジオ』の非公式副読本。全{counts["notes"]}回の学びと{counts["sake"]}点のラベルを手がかりに、耳に残ったひと言からあの酒を探せます。',
 'sake':f'番組で紹介された日本酒とクラフトサケの図書館。{counts["sake"]}点のラベルの文字や図柄を見比べ、登場した回とその章の時刻をたどれます。',
 'saved':'あとで聴きたい回と、しおりを挟んだ記事をこのブラウザに保存できます。前に開いた番組にもここから戻れます。',
 'contents':'『ききざけラジオ』の各回の学び、お酒の図書館、酒蔵名鑑、流域図、聴き比べ選集など、副読本の全体を見渡す目次。',
 'comparison':'お酒の図書館から二本を選び、ラベルに書かれたことや、番組での味の表現を隣り合わせで読めます。',
 'radio':'岩手県紫波町から届く日本酒豆知識『ききざけラジオ』。語り手の須川翔太、池田寛人、中畑友歌、石川紋萌と、番組の配信先、制作陣、パートナーを紹介します。',
 'about':'ポッドキャスト『ききざけラジオ』と非公式副読本の関係、記事の読み方、ラベルの描き起こし、地図の資料と出典について。',
 'taste':'銘柄を伏せた二本の酒を、香り、口に含んだ瞬間、あと味の順で聴き比べる。指で譜面をなぞると、番組の言葉が現れます。'}
paths={'notes':'episodes','kura':'breweries','flavor':'flavors','find':'search','mix':'playlists','dinner':'table'}
essay_meta=json.loads(load('tools/essay-publication.json'))
routes={}
def put(k,name,desc,section,path):
 title=name+'｜'+('非公式副読本' if k=='top' else ('' if section==k or section=='notes' else source[section].get('data-label')+'｜')+SHORT)
 routes[k]=dict(path=path,name=name,title=title,description=desc,section=section,category=source[section].get('data-label') or '巻頭',index=k not in ('saved','find','comparison'))
for s,x in source.items():
 path=paths.get(s,s)+'/' if s!='top' else ''
 put(s,SITE if s=='top' else x.get('data-label'),chapters.get(s) or text(x.find('.//p')),s,path)
 for a in x.xpath('.//article[@id]'):
  k=a.get('id')
  slug=k[1:].zfill(3) if s=='notes' else k
  title=text(a.find('.//h3'))
  ps=[text(p) for p in a.xpath('.//p[not(@class="rv-over")]') if text(p)]
  desc=ps[0]
  if s=='notes':title='第'+k[1:]+'回　'+title
  if s=='dinner':
   label=text(a.find('.//p/strong'))
   title+='と'+label
   desc=label+'。'+desc[len(label):]
  if s=='sake':
   row=a.find('.//summary/div')
   desc=(''.join(row.xpath('./text()'))+'の「'+title+'」。'+desc)
  if s=='essays':desc=''.join(ps[:3])
  if s in ('lineage','basins'):desc=text(a.find('.//p'))+'。'+desc
  if len(desc)>132:
   end=desc.rfind('。',40,132)
   desc=desc[:end+1] if end!=-1 else desc[:127].rstrip('、。')+'…'
  if s=='essays' and k in essay_meta:desc=essay_meta[k]['description']
  put(k,title,desc,s,path+slug+'/')
  if s=='essays' and k in essay_meta:
   routes[k].update({f:essay_meta[k][f] for f in ('card','dim') if f in essay_meta[k]})
for field in ['title','description','path','name']:
 seen={}
 for k,d in routes.items():
  v=d[field]
  if v in seen:raise ValueError((field,k,seen[v],v))
  seen[v]=k
assert len(routes)==len(stories)+len(source)
# --radio 更新では公開中の随筆・共通の計測設定を保持する。
def digest(f):return hashlib.sha256((ROOT/f).read_bytes()).hexdigest()[:10]
if (ROOT/'cards/radio.jpg').is_file():
 routes['radio']['card']='cards/radio.jpg?v='+digest('cards/radio.jpg')
published=json.loads(load('directory.js').split('=',1)[1].strip().removesuffix(';')) if (ROOT/'directory.js').exists() else {}
# A full build must never erase a published path or change its index policy.
# Check before emitting even --routes output. New public routes may be appended.
for k,r in published.items():
 assert k in routes and routes[k]['path']==r['path'] and routes[k]['index']==r['index'],('published route missing or changed',k)
assert set(essay_meta)<=set(routes)
if published:routes={k:routes[k] for k in [*published,*[k for k in routes if k not in published]]}
if '--radio' not in sys.argv:
 emit('routes.json',json.dumps(routes,ensure_ascii=False,indent=1)+'\n')
print(len(routes),'pages,',sum(a['index'] for a in routes.values()),'indexable')
if '--routes' in sys.argv:sys.exit(0)

def href(k): return PREFIX+routes[k]['path']
def absolute(k):return BASE+routes[k]['path']
def local(t):
 key,_,query=t[1:].partition('?')
 if key not in routes: return t
 return href(key)+('?' + query if query else '')
def anchor(k,label=None):return f'<a href="{href(k)}">{esc(label or routes[k]["name"])}</a>'
def render(el):return H.tostring(el,encoding='unicode',method='html',with_tail=False)
def label_art(k,width=360):
  # 画面版の printBlock と同じ版と位置。外部の資料写真は読み込まない。
  item=data[k]
  plate,i=item['plate']
  rows=2 if plate in (0,13,14) else 3
  file=f'plate{plate}.webp' if plate else 'proof.webp'
  label=esc(routes[k]['name'])+'のラベル'+('（参考版）' if item['variant'] else '')
  pos=f'{(i%2)*100}% {(i//2)*100//(rows-1)}%'
  assert item['src'].startswith('https://')
  return f'<span class="repro" role="img" aria-label="{label}" style="width:min(100%,{width}px);margin-bottom:1em;background-image:url({file}?v=6);background-size:200% {rows*100}%;background-position:{pos}"></span>'

def page_contents(k):
 r=routes[k];sec=r['section']
 if k in source:
  if k=='essays':
   doors=source[k].xpath('.//a[contains(concat(" ",normalize-space(@class)," ")," essaydoor ")]')
   return '<p>'+esc(r["description"])+'</p>'+''.join('<a href="'+href(e.get('href')[1:])+'">'+render(e.xpath('./div[contains(@class,"essayPrint")]')[0])+'<h2>'+esc(routes[e.get('href')[1:]]['name'])+'</h2></a>' for e in doors)
  index=[x for x in stories if routes[x]['section']==k]
  if k in ('top','contents'):
   index=[x for x in source if x not in (k,'top','radio')]
  if k=='labels':index=list(data)
  if k in ('taste','apple','comparison'):index=['n95','n97','b95-74','b97-76','sake']
  if k=='quiz':index=['terms','flavor','lineage','notes']
  if k=='radio':
   profile=deepcopy(source[k])
   for el in profile.xpath('./div[@class="trail"]'):el.drop_tree()
   for slot in profile.xpath('.//*[@data-air-label]'):
    slot.append(H.fragment_fromstring(label_art(slot.get('data-air-label'),260)))
   for button in profile.xpath('.//button[@data-inline]'):
    ep=cast[int(button.attrib.pop('data-inline'))]
    button.tag='a';button.attrib.clear()
    button.attrib.update({'href':ep['spotify'],'target':'_blank','rel':'noopener noreferrer','class':'airExternal'})
    button.set('aria-label','第'+str(ep['k'])+'回をSpotifyで聴く（別タブ）')
   for a in profile.xpath('.//a[starts-with(@href,"#")]'):
    # 旧原稿に未収録の随筆も直リンクで読めるようにする。
    target=local(a.get('href'))
    if target.startswith('#') and target[1:] in published:target=PREFIX+published[target[1:]]['path']
    assert target.startswith(PREFIX),target
    a.set('href',target)
   return ''.join(render(el) for el in profile)
  if k=='about':
   return ''.join(render(p) for p in source[k].xpath('.//h3|.//p[not(a[@href="#radio"])]'))
  return f'<p>{esc(r["description"])}</p><ul>'+''.join('<li>'+anchor(i)+'</li>' for i in index)+'</ul>'
 a=deepcopy(stories[k])
 if sec=='sake':
  intro=a.find('.//summary/p')
  first=a.find('.//div[@class="record"]/p')
  if intro is not None and first is not None and text(intro)==text(first):
   intro.getparent().drop_tree()
  for footer in a.xpath('.//footer[not(normalize-space(.)) and not(.//a)]'):footer.drop_tree()
 for el in a.xpath('.//button|.//input|.//h3[1][not(ancestor::section)]|.//script|.//svg|.//*[@data-lab]'):
  el.drop_tree()
 for el in a.xpath('.//details|.//summary'):el.tag='div'
 featured=[]
 if sec=='notes':
  for link in a.xpath('.//*[text()="今宵の一本"]/following-sibling::*[1]//a[@href]'):
   label_key=link.get('href').removeprefix('#')
   assert label_key in data
   featured.append((link,label_key))
 for el in a.iter():
  for attr in list(el.attrib):
   if attr=='class' and el.get('class') in ('kuraMark','kuraMark dark','markRead'):continue
   if attr=='decoding' and k in ('k12','k31','k32','k37') and el.get('src','').startswith('marks/'):continue
   if attr not in ('href','src','width','height','alt','loading','lang','target','rel'):del el.attrib[attr]
  if el.get('target')=='_blank':el.set('rel','noopener noreferrer')
  u=el.get('href','')
  if u.startswith('#'):el.set('href',local(u))
 for link,label_key in featured:
  art=H.fragment_fromstring(label_art(label_key,480))
  art.tail=link.text
  link.text=None
  link.insert(0,art)
  link.getparent().getparent().set("style","padding:0;list-style:none")
 body=''.join(H.tostring(x,encoding='unicode',method='html',with_tail=True) if sec=='essays' and int(k[1:])>=4 else render(x) for x in a)
 if sec=='essays':
  jacket=deepcopy(doc.xpath('//section[@id="essays"]//a[@href="#'+k+'"]/div[contains(@class,"essayPrint")]')[0])
  # The existing large-format covers eagerly load in individual essays.
  if int(k[1:])>=5:
   jacket.find('.//img').set('sizes','(max-width:760px) 90vw, 480px')
   jacket.find('.//img').set('loading','eager')
  body=render(jacket)+body+essay_meta.get(k,{}).get('related','')
 if sec=='sake':
  item=data[k]
  art=label_art(k)
  note='参考版　'+esc(item['note']) if item['variant'] else ''
  body=art+f'<p>{esc(item["observation"])}</p>'+body+f'<p>{note} <a rel="noopener noreferrer" href="{esc(item["src"])}">ラベルの参考資料</a></p>'
 if sec=='notes':
  episode=cast[int(k[1:])]
  body+='<p>配信原題　'+esc(episode['orig'])+'　'+episode['mmss']+'</p>'
  body+='<nav>'+'　'.join(anchor('n'+str(n)) for n in [episode['k']-1,episode['k']+1] if 0<=n<len(cast))+'</nav>'
 return body
def ld(k):
 r=routes[k];u=absolute(k);sec=r['section']
 kind='Article' if k in stories else 'CollectionPage'
 if k=='top':kind='WebSite'
 elif k in ('about','radio'):kind='AboutPage'
 elif k in ('saved','find','comparison','quiz','taste','apple'):kind='WebPage'
 elif k in stories and sec in ('terms','flavor'):kind='DefinedTerm'
 x={'@context':'https://schema.org','@type':kind,'url':u,'@id':u+'#main','name':r['name'],'description':r['description'],'inLanguage':'ja','image':{'@type':'ImageObject','url':BASE+r.get('card','cards/'+k+'.jpg'),'width':1200,'height':630,'caption':r['name']}}
 if k!='top':x['isPartOf']={'@type':'WebSite','@id':BASE+'#main','name':SITE,'url':BASE}
 if r.get('dim'):x['image'].update(width=r['dim'],height=r['dim'])
 if k in stories:
  if kind=='Article' :x.update(headline=r['name'],mainEntityOfPage=u)
  if sec=='notes':
   ep=cast[int(k[1:])]
   x['about']={'@type':'PodcastEpisode','name':ep['orig'],'url':ep['pody'],'episodeNumber':ep['k'],'datePublished':ep['day'].replace('.','-'),'duration':'PT'+str(ep['sec'])+'S','sameAs':[ep['apple'],ep['spotify']],'partOfSeries':{'@type':'PodcastSeries','name':'日本酒豆知識『ききざけラジオ』','url':PODY}}
  if sec=='sake':x['about']={'@type':'Thing','name':r['name'],'sameAs':data[k]['src']}
 return x
head=f'''<!doctype html>
<html lang="ja"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; base-uri 'self'; script-src 'self' https://www.googletagmanager.com; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com; connect-src 'self' https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com; frame-src https://open.spotify.com https://www.googletagmanager.com; manifest-src 'self'; object-src 'none'; form-action 'self'">
<base href="{PREFIX}"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<link rel="preload" href="wordmark-a.svg?v=8" as="image" fetchpriority="high"><link rel="preload" href="entrance.js?v={digest('entrance.js')}" as="script"><meta name="referrer" content="strict-origin-when-cross-origin"><meta name="theme-color" content="#ffffff">
<link rel="icon" href="icons/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" type="image/png" sizes="32x32" href="icons/favicon-32.png">
<link rel="icon" href="mon-i.svg" type="image/svg+xml" sizes="any"><link rel="apple-touch-icon" sizes="180x180" href="icons/apple-touch-icon.png">
<link rel="mask-icon" href="icons/pinned-tab.svg" color="#10244a"><link rel="manifest" href="site.webmanifest">
<meta name="apple-mobile-web-app-title" content="{SHORT}">
'''
def article_head(k):
 r=routes[k];url=absolute(k);title=esc(r['title']);desc=esc(r['description']);card=BASE+r.get('card','cards/'+k+'.jpg');alt=esc(r['name'] if k=='top' else SHORT+'　'+r['name'])
 kind='article' if k in stories else 'website'
 return head+f'''<title>{title}</title>
<meta name="description" content="{desc}"><link rel="canonical" href="{url}">
<meta name="robots" content="{'index,follow,max-image-preview:large' if r['index'] else 'noindex,follow'}">
<meta property="og:locale" content="ja_JP"><meta property="og:type" content="{kind}"><meta property="og:site_name" content="{SITE}">
<meta property="og:url" content="{url}"><meta property="og:title" content="{title}"><meta property="og:description" content="{desc}">
<meta property="og:image" content="{card}"><meta property="og:image:alt" content="{alt}"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="{r.get('dim',1200)}"><meta property="og:image:height" content="{r.get('dim',630)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{title}"><meta name="twitter:description" content="{desc}"><meta name="twitter:image" content="{card}"><meta name="twitter:image:alt" content="{alt}">
<script type="application/ld+json">{compact(ld(k))}</script>
'''
if '--radio' in sys.argv:
 # 番組紹介だけを組み直す。ほかのページの本文・配信設定には触れない。
 def payload(f):return json.loads(load(f).split('=',1)[1].strip().removesuffix(';'))
 directory=published
 live=json.loads(load('routes.json'))
 assert directory['radio']['path']==live['radio']['path']=='radio/'
 assert 'e4' in directory and directory['e4']['path']=='essays/e4/'
 assert live.keys()<=directory.keys()
 assert all(live[k]['path']==directory[k]['path'] for k in live)
 directory['radio']=routes['radio']
 # HTMLの再シリアライズでSVGの属性名などを変えない。
 pattern=r'<section id="radio"[^>]*>.*?</section>'
 profile,=re.findall(pattern,original,re.S)
 book,n=re.subn(pattern,lambda _:profile,payload('book.js'),flags=re.S)
 assert n==1
 emit('book.js','window.KikiBook='+compact(book)+';\n')
 emit('directory.js','window.KikiDirectory='+compact(directory)+';\n')
 emit('routes.json',json.dumps(directory,ensure_ascii=False,indent=1)+'\n')
 for k in ('radio','top','contents','about','notes','find'):
  file=directory[k]['path']+'index.html'
  page=load(file)
  if k=='radio':
   metadata=article_head(k).split('<title>',1)[1]
   page=page[:page.index('<title>')]+'<title>'+metadata+page[page.index('<link rel="stylesheet"'):]
   page=page[:page.index('</h1>')+5]+page_contents(k)+page[page.index('</main>'):]
  for name in ('listen.css','book.js','notebook.js','directory.js'):
   page,n=re.subn(r'((?:href|src)="'+re.escape(name)+r'\?v=)[\w-]+',lambda m:m[1]+digest(name),page)
   assert n==1,(file,name)
  emit(file,page)
 print('番組紹介と入口を更新。公開台帳',len(directory),'件')
 sys.exit(0)
shell=original.split('<body>')[1].split('<script src=')[0]
shell=shell.replace('<h1>','<h2 class="originalTitle">').replace('</h1>','</h2>')
shell=re.sub(r'(target="_blank" rel=")noopener(")',r'\1noopener noreferrer\2',shell)
shell=shell.replace('<div class="credits">','''<nav class="pageEnd" aria-label="共有とページ移動">
<button type="button" id="nativeShare">共有する</button><button type="button" id="copyPage">URLをコピー</button><button type="button" id="toStart">ページの先頭へ ↑</button>
<span role="status" id="copyStatus"></span><input type="text" id="manualCopy" readonly hidden aria-label="共有用のURL"></nav>
<details class="install"><summary>ホーム画面・ブックマークに追加</summary><p>iPhoneではSafariの共有メニュー、AndroidではChromeのメニューで「ホーム画面に追加」を選びます。パソコンでは ⌘＋D または Ctrl＋D で、今開いているページをブックマークに保存できます。</p></details>
<div class="credits">''')
emit('book.js','window.KikiBook='+compact(shell)+';\n')
emit('directory.js','window.KikiDirectory='+compact(routes)+';\n')
def asset(f):
 return f+'?v='+hashlib.sha256((ROOT/f).read_bytes()).hexdigest()[:10]
styles=''.join(f'<link rel="stylesheet" href="{asset(f+".css")}">' for f in ('notebook','listen','pathways','player','reading','publish'))
scripts=''.join(f'<script defer src="{asset(f+".js")}"></script>' for f in ('episodes','player','pathways','listen','reading','directory','mina','book','publish','notebook'))

intro=f'<header class="staticTop"><a href="{PREFIX}"><img width="225" height="60" src="mobile-f.svg" alt="{SITE}"></a>{anchor("contents")}</header>'
urls=[]; brief=['# '+SITE,'','> '+chapters['top'],'','番組とは独立した非公式の副読本です。各記事の事実と『ききざけラジオ』大学の考察は区別してください。出典は各記事に記載しています。','',f'- [番組の公開記事]({PODY})',''];full=brief.copy()
# 公開台帳は追記順を保ち、記事案内では追加した記事も本来の章に収める。
section_order={k:i for i,k in enumerate(routes)}
for k,r in sorted(routes.items(),key=lambda item:section_order[item[1]['section']]):
 body=page_contents(k)
 nav=anchor(r['section']) if k!=r['section'] else anchor('top','巻頭')
 if k in ('top','contents','about','notes','find'):nav+='　'+anchor('radio','番組紹介')
 article=f'<main class="paperText"><nav>{nav}</nav><h1>{esc(r["name"])}</h1>{body}</main>'
 markup=article_head(k)+styles+scripts+'</head><body><script src="'+asset('entrance.js')+'"></script><div id="originalPage">'+intro+article+f'<footer>{anchor("top","巻頭")}　{anchor("notes")}　{anchor("sake")}　{anchor("about")}</footer></div></body></html>\n'
 emit(r['path']+'index.html',markup)
 if not r['index']:continue
 url=absolute(k)
 urls.append(f'<url><loc>{url}</loc></url>')
 if k==r['section']:brief+=['','## '+r['category'],'']
 brief.append(f'- [{r["name"]}]({url})　{r["description"]}')
 full+=['',f'## [{r["name"]}]({url})','']
 if k in stories:
  node=H.fromstring('<div>'+body+'</div>')
  for e in node.xpath('.//nav|.//footer'):e.drop_tree()
  for e in node.xpath('.//p|.//h2|.//dt|.//dd|.//li|.//div|.//a|.//b|.//time'):e.tail='\n'+(e.tail or '')
  for e in node.xpath('.//span[starts-with(text(),"第") and contains(text(),"回")]'):e.tail='　'+(e.tail or '')
  full.append('\n'.join(s.strip() for s in node.text_content().splitlines() if s.strip()))
  full.extend(f'- [{text(a)}]({a.get("href")})' for a in stories[k].xpath('.//a[starts-with(@href,"https://")]') if text(a))
  if r['section']=='sake':full.append(f'- [ラベルの参考資料]({data[k]["src"]})')
 else:full.append(r['description'])
if (ROOT/'sitemap.xml').exists():
 old_urls=re.findall(r'<loc>(.*?)</loc>',load('sitemap.xml'))
 old_rows=['<url><loc>'+v+'</loc></url>' for v in old_urls]
 assert len(old_rows)==len(set(old_rows)) and set(old_rows)<=set(urls)
 urls=old_rows+[r for r in urls if r not in old_rows]
emit('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+'\n'.join(urls)+'\n</urlset>\n')
emit('sitemap.txt',''.join(absolute(k)+'\n' for k,r in routes.items() if r['index']))
emit('robots.txt','User-agent: *\nAllow: /kikizake-university/\nSitemap: '+BASE+'sitemap.xml\n')
emit('llms.txt','\n'.join(brief)+'\n')
emit('llms-full.txt','\n'.join(full)+'\n')
error_head=re.sub(r'<link rel="preload"[^>]*>','',head).replace('<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; base-uri \'self\'; script-src \'self\' https://www.googletagmanager.com; style-src \'self\' \'unsafe-inline\'; font-src \'self\'; img-src \'self\' data: https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com; connect-src \'self\' https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com; frame-src https://open.spotify.com https://www.googletagmanager.com; manifest-src \'self\'; object-src \'none\'; form-action \'self\'">','<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; base-uri \'self\'; script-src \'self\'; style-src \'self\' \'unsafe-inline\'; font-src \'self\'; img-src \'self\' data:; connect-src \'self\'; frame-src https://open.spotify.com; manifest-src \'self\'; object-src \'none\'; form-action \'self\'">')
emit('404.html',error_head+f'<title>ページが見つかりません｜{SHORT}</title><meta name="robots" content="noindex,follow">'+styles+'</head><body><div id="originalPage">'+intro+
'<main class="paperText"><p>404</p><h1>ページが見つかりません。</h1><p>回の番号か、覚えている酒の名前があれば、もう一度探せます。</p><p>'+
'　'.join([anchor('find','言葉で探す'),anchor('notes','各回の学び'),anchor('sake'),anchor('top','巻頭へ戻る')])+'</p></main></div></body></html>\n')

