// 番組のしおりのIDは変えず、公開URLと画面の遷移を同じ台帳で扱う。
window.KikiURL=(()=>{
 'use strict'
 const map=window.KikiDirectory, root='/kikizake-university/', base='https://djnaoyaman.github.io'+root
 const publication=document.querySelector('meta[name="apple-mobile-web-app-title"]').content
 const paths=new Map(Object.entries(map).map(([key,v])=>[root+v.path,key]))
 const one=s=>document.querySelector(s)
 const rawPage=one('#originalPage')
 const external=u=>new URL(u,base).href
 const valid=k=>Object.hasOwn(map,k)
 function hash(el){
  const raw=el?.getAttribute('href')||''
  if(raw[0]==='#')return raw
  if(!raw.startsWith(root))return ''
  const u=new URL(raw,location.origin),key=paths.get(u.pathname)
  return key?'#'+key+u.search:''
 }
 function current(){
  if(location.hash&&valid(location.hash.slice(1).split('?')[0]))return location.hash
  return '#'+(paths.get(location.pathname.replace(/index\.html$/,''))||'top')+location.search
 }
 function link(legacy) {
  const value=legacy.replace(/^#/,'')
  const key=value.split('?')[0]
  return valid(key)?root+map[key].path+value.slice(key.length):root
 }
 const full=h=>external(link(h))
 function replace(h,state=history.state){history.replaceState(state,'',link(h))}
 function visit(h){
  const url=link(h)
  if(url!==location.pathname+location.search)history.pushState(null,'',url)
  else history.replaceState({...history.state,position:null},'',url)
  route()
 }
 function fix(a){
  const u=a.getAttribute('href')
  if(u?.startsWith('#')&&valid(u.slice(1).split('?')[0])){
   a.dataset.nav=u
   a.setAttribute('href',link(u))
  }
  if(a.target==='_blank'&&!a.rel.includes('noopener'))a.rel='noopener noreferrer'
 }
 function fixTree(node){
  if(node.nodeType!==1)return
  if(node.matches('a[href]'))fix(node)
  node.querySelectorAll('a[href^="#"],a[target="_blank"]:not([rel])').forEach(fix)
 }
 const watch=new MutationObserver(ms=>ms.forEach(m=>{
  if(m.type==='attributes'){if(m.target.tagName==='A')fix(m.target)}
  else for(const n of m.addedNodes)fixTree(n)
 }))
 const sheet=one('script[type="application/ld+json"]')
 const initial=JSON.parse(sheet.textContent)
 const meta=(k,v)=>{const t=one('meta[name="'+k+'"],meta[property="'+k+'"]');if(t)t.content=v}
 let keyNow=''
 // 旧リンクから文書内で移動したときも、直リンクと同じ書誌情報を保つ。
 function metadata(key,r,url,image){
  if(initial.url===url)return initial
  const story=key!==r.section
  const kind=key==='top'?'WebSite':(key==='about'||key==='radio')?'AboutPage':
   ['saved','find','comparison','quiz','taste','apple'].includes(key)?'WebPage':
   !story?'CollectionPage':['terms','flavor'].includes(r.section)?'DefinedTerm':'Article'
  const x={'@context':'https://schema.org','@type':kind,url,'@id':url+'#main',name:r.name,
   description:r.description,inLanguage:'ja',image:{'@type':'ImageObject',url:image,width:r.dim||1200,height:r.dim||630,caption:r.name}}
  if(key!=='top')x.isPartOf={'@type':'WebSite','@id':base+'#main',name:map.top.name,url:base}
  if(kind==='Article')Object.assign(x,{headline:r.name,mainEntityOfPage:url})
  if(story&&r.section==='notes'){
   const ep=window.KIKI_EPISODES[Number(key.slice(1))]
   x.about={'@type':'PodcastEpisode',name:ep.orig,url:ep.pody,episodeNumber:ep.k,
    datePublished:ep.day.replaceAll('.','-'),duration:'PT'+ep.sec+'S',sameAs:[ep.apple,ep.spotify],
    partOfSeries:{'@type':'PodcastSeries',name:'日本酒豆知識『ききざけラジオ』',url:'https://pody.jp/player/1At8iQv7qftlaNpcNgAN'}}
  }
  if(story&&r.section==='sake')x.about={'@type':'Thing',name:r.name,sameAs:materials[key].src}
  return x
 }
 function render(key){
  const r=map[key];if(!r)return
  if(location.hash||location.pathname!==root+r.path)replace(current())
  document.title=r.title
  const url=base+r.path, image=base+(r.card||'cards/'+key+'.jpg')
  if(keyNow!==key){
   one('link[rel="canonical"]').href=url
   one('#routeTitle').textContent=r.name
   meta('description',r.description)
   meta('robots',r.index?'index,follow,max-image-preview:large':'noindex,follow')
   meta('og:image:width',r.dim||1200);meta('og:image:height',r.dim||630);meta('og:image:type',r.card?.endsWith('.png')?'image/png':'image/jpeg')
   meta('og:url',url);meta('og:type',key===r.section?'website':'article')
   for(const p of ['og:','twitter:']){
    meta(p+'title',r.title);meta(p+'description',r.description);meta(p+'image',image)
    meta(p+'image:alt',(key==='top'?'':publication+'　')+r.name)
   }
   sheet.textContent=JSON.stringify(metadata(key,r,url,image))
   one('#manualCopy').hidden=true;one('#copyStatus').textContent=''
   keyNow=key
  }
  window.KikiMina?.view(key,r)
 }
 function start(){
  if(!window.KikiBook||!map||!window.KikiCast||!window.KIKI_EPISODES)throw Error('読書画面の準備ができません。')
  window.addEventListener('error',rescue,{once:true})
  const template=document.createElement('template')
  template.innerHTML=window.KikiBook
  window.KikiBook=null
  rawPage.replaceWith(template.content)
  one('#page').insertAdjacentHTML('afterbegin','<h1 class="screenOnly" id="routeTitle"></h1>')
  one('#mast').insertAdjacentHTML('beforebegin','<button type="button" id="skipPage">本文へ移動</button>')
  one('#skipPage').onclick=()=>one('#page').focus({preventScroll:true})
  one('#toStart').onclick=()=>{one('#page').focus({preventScroll:true});scrollTo(0,0)}
  one('#nativeShare').hidden=!navigator.share
  const shareLink=()=>{
   const r=map[keyNow],u=new URL(base+r.path)
   if(['comparison','taste','labels'].includes(keyNow)){
    const q=new URLSearchParams(location.search)
    for(const name of ['ids','pair','at','b']){
     const v=q.get(name)
     if(v&&/^(?:b\d+-\d+(?:,b\d+-\d+)?|\d+)$/.test(v))u.searchParams.set(name,v)
    }
   }
   return u.href
  }
  one('#nativeShare').onclick=async()=>{
   try{await navigator.share({title:document.title,url:shareLink()});window.KikiMina?.event('share')}
   catch(e){if(e.name!=='AbortError')one('#copyPage').click()}
  }
  one('#copyPage').onclick=async()=>{
   const input=one('#manualCopy'),status=one('#copyStatus'),u=shareLink()
   try{
    await navigator.clipboard.writeText(u);status.textContent='URLをコピーしました。';input.hidden=true;window.KikiMina?.event('share')
   }catch{
    input.hidden=false;input.value=u;input.focus();input.select();status.textContent='URLを選択しました。'
   }
  }
 }
 function ready(){
  window.removeEventListener('error',rescue)
  fixTree(document.body)
  watch.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['href']})
  window.addEventListener('popstate',()=>{if(!location.hash)route()})
  window.addEventListener('hashchange',()=>{if(location.hash)route()})
 }
 const rescue=()=>{if(!one('#originalPage'))document.body.replaceChildren(rawPage)}
 return {current,link,full,hash,render,replace,visit,start,ready,rescue}
})()

