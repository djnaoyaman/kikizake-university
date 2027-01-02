// 配信者の原題と大学の独自見出しを別々に扱う。サイトは配信先への入口。
window.KikiCast = (() => {
 'use strict'
 const data=window.KIKI_EPISODES
 const key='kikizake.episodes.v1'
 const read=(field,def)=>{try{return JSON.parse(localStorage.getItem(key+field))??def}catch{return def}}
 let persistent=true
 const save=(field,value)=>{try{localStorage.setItem(key+field,JSON.stringify(value))}catch{persistent=false}}
 const known=k=>Number.isInteger(k)&&data[k]?.k===k
 const prevQueue=read('.queue',[])
 const queue=new Set(Array.isArray(prevQueue)?prevQueue.filter(known):[])
 const initial=read('.recent',null)
 let recent=known(initial)?initial:null
 const stats={opens:0,returns:0,days:0,more:0,...read('.counts',{})}
 let lastAction=null,origin=null,archive='#notes'
 function title(k){
  const original=esc(data[k].orig.replace(/^#\d+\s*/,''))
  // 配信原題のまま、番外編のシリーズ名・題名・括弧書きを読み分ける。
  if(!original.startsWith('【番外編・パーソナリティ深掘り'))return original
  return original.replace(/(】)([^（）]{1,10}さんの)(日々と日本酒)/,'$1<span class="castWord">$2</span><span class="castWord">$3</span>')
   .replace(/^(【番外編・パーソナリティ)(深掘り[①-⑳]】)/,'<span class="castSeries">$1<span class="castWord">$2</span></span>')
   .replace(/（[^（）]+）$/,'<span class="castSubtitle">$&</span>')
 }
 const listenName=k=>'第'+k+'回'
 const cue=(k,label='大学のノート')=>'<a class="castGo" href="#n'+k+'">'+label+'　→</a>'
 const time=k=>'<time class="duration" datetime="PT'+data[k].sec+'S">'+data[k].mmss+'</time>'
 function later(k){
  const on=queue.has(k)
  return '<button type="button" data-later="'+k+'" aria-pressed="'+on+'" aria-label="'+listenName(k)+(on?'をあとで聴くから外す':'をあとで聴く')+'">'+(on?'✓ 追加済み':'＋ あとで聴く')+'</button>'
 }
 function actions(k,kind='path'){
  const q=data[k]
  if(!q)return ''
  const more=kind==='path'||kind==='bottle'
  const providers=[['apple','Apple Podcasts'],['spotify','Spotify'],['pody','Pody']]
  const links=providers.map(([src,label])=>'<a class="castOut '+(src==='pody'?'ep-listen':'')+'" target="_blank" rel="noopener noreferrer" aria-label="'+listenName(k)+'を'+label+'で開く（別タブ）" data-service="'+k+'" href="'+esc(q[src])+'">'+label+'</a>').join('')
  return '<div class="listenLine" role="group" aria-label="'+listenName(k)+'の聴き方">'+
   '<div class="castOptions"><button type="button" data-inline="'+k+'" aria-label="'+listenName(k)+'のSpotifyプレーヤーを開く" title="Spotifyのプレーヤーを開く"><span aria-hidden="true"></span>プレーヤー</button>'+links+'</div>'+
   (more?'<div class="castTail"><span>全長 '+time(k)+'</span>'+later(k)+'</div>':'')+'</div>'
 }
 function openings(q){
  const k=q.k
  const text=Array.from(id('n'+k).querySelectorAll('.mentions li')).map(li=>{
   const a=li.querySelector('a'),ts=plain(li,'span').match(/\d+:\d+$/)?.[0]
   if(!a||!ts)return ''
   return '<a href="'+KikiURL.hash(a)+'" data-chapter="'+k+'"><b>'+ts+'</b> '+esc(a.textContent)+'</a>'
  }).join('')
  return text?'<div class="castTimes"><span>登場章</span>'+text+'</div>':''
 }
 function reader(k,pin){
  const stamp=openings(data[k])
  return '<h2 id="episode-title" class="ep-title" tabindex="-1">'+title(k)+'</h2>'+
   '<div class="castBy"><span>ポッドキャスト　／　全長 '+time(k)+'</span>'+later(k)+'</div>'+actions(k,'reader')+
   (stamp?stamp+'<p class="chapterHint">時刻は章の始まり。銘柄を押すとラベルと解説が開きます。</p>':'')+
   '<div class="keepNote"><span>この記事にしおりを挟む</span>'+pin+'</div>'
 }
 function row(q){
  const k=q.k,o=shelf.get('n'+k)
  return '<div class="castItem"><a href="#n'+k+'" class="castEntry"><b>'+pad(k)+'</b><div><div class="castLabel">'+esc(q.day)+'　／　'+time(k)+'</div><strong>'+title(k)+'</strong></div><span aria-hidden="true">→</span></a>'+
   '<div class="castBelow">'+actions(k,'list')+'<div class="castTail">'+cue(k,'大学のノート　'+esc(o.title))+later(k)+'</div>'+openings(q)+'</div></div>'
 }
 function feature(){
  $('.kidArt').innerHTML=printBlock('b6-4')
  const kid=shelf.get('b6-4')
  id('doubleFeature').innerHTML=all('.record',kid.el).map(el=>{
   const k=Number(KikiURL.hash($('a:is([href^="#n"],[data-nav^="#n"])',el)).slice(2)),stamp=plain(el,'b').match(/\d+:\d+$/)[0]
   return '<div class="listening"><div class="castName"><a href="#n'+k+'">第'+k+'回　'+(k===6?'香りを追う':'六本を比べる')+'</a><span><b>'+stamp+'</b> ／ '+time(k)+'</span></div>'+
    '<a class="feedName" href="#n'+k+'">'+title(k)+'</a>'+actions(k,'front')+
    '<div class="castTail">'+(k===35?cue(k+'?at=eye','月桂冠の広告に八海山？'):cue(k))+later(k)+'</div></div>'
  }).join('')
  const q=data[data.length-1]
  id('newPod').innerHTML='<div><div class="rubric">最新回　／　'+esc(q.day)+'　'+time(q.k)+'</div><a class="newTitle" href="#n'+q.k+'">第'+q.k+'回　'+title(q.k)+'</a></div><div>'+actions(q.k,'front')+'<div class="castTail">'+cue(q.k)+later(q.k)+'</div></div>'
 }
 function showRecent(){
  const p=id('priorPod')
  p.hidden=recent===null
  p.innerHTML=p.hidden?'':'<a href="#n'+recent+'">前回開いた第'+recent+'回　<b>'+esc(shelf.get('n'+recent).title)+'</b>　→</a>'
 }

 function drawSaved(){
  const list=[...queue]
  id('listenLater').innerHTML='<h3 class="bookmarkTitle">あとで聴く　'+list.length+'話</h3>'+
   (list.length?list.map(k=>row(data[k])).join(''):'<p>各回の「＋ あとで聴く」で、ここに聴きたい回を並べられます。</p>')+
   '<a href="#notes" class="castGo">全話から選ぶ　→</a>'+
   (persistent?'':'<p>保存できないため、画面を閉じるまで有効です。</p>')
  drawStats()
 }
 function drawStats(){
  const detail=id('listenStats')
  const rate=stats.days?Math.round(100*stats.more/stats.days)+'%':'—'
  detail.innerHTML='<details><summary>このブラウザの記録</summary><p>配信先・プレーヤーを開いた回数　'+stats.opens+'回<br>ラベルから放送回に戻った回数　'+stats.returns+'回<br>別の回も開いた割合　'+rate+'（'+stats.more+'／'+stats.days+'回）</p><p>同じタブで配信先かプレーヤーを開いた訪問のうち、二つ以上の回を開いた割合です。実際の再生数や完聴率は含みません。</p><button type="button" data-clear-listening>記録を消す</button></details>'
 }
 function updateButtons(){
  all('[data-later]').forEach(b=>{
   const k=Number(b.dataset.later),on=queue.has(k)
   b.setAttribute('aria-pressed',on)
   b.setAttribute('aria-label',listenName(k)+(on?'をあとで聴くから外す':'をあとで聴く'))
   b.textContent=on?(b.closest('#listenLater')?'− リストから外す':'✓ 追加済み'):'＋ あとで聴く'
  })
  all('[data-count]').forEach(c=>c.textContent=queue.size?' '+queue.size:'')
  id('pinDot').hidden=!fav.size&&!queue.size
 }
 // The tab, not a person, is the denominator. No queries, page titles or IDs leave the site.
 function log(type,k){
  if(type==='open'){
   stats.opens++
   if(lastAction===null){stats.days++;lastAction=k}
   else if(lastAction!==-1&&lastAction!==k){stats.more++;lastAction=-1}
  }else stats.returns++
  save('.counts',stats)
  if(activeSec==='saved')drawStats()
 }
 function remember(k){
  if(!known(k))return
  recent=k;save('.recent',k);showRecent()
 }
 function click(e){
  const t=e.target.closest('a,button')
  if(!t)return
  if(t.hasAttribute('data-clear-listening')){
   stats.opens=stats.returns=stats.days=stats.more=0;recent=lastAction=null
   save('.counts',stats);save('.recent',null);drawStats();showRecent()
  }
  if(t.hasAttribute('data-later')){
   const k=Number(t.dataset.later)
   if(!known(k))return
   if(queue.has(k))queue.delete(k);else queue.add(k)
   save('.queue',[...queue])
   if(activeSec==='saved')drawSaved()
   updateButtons()
  }
  if(t.hasAttribute('data-inline')||t.hasAttribute('data-service')||t.closest('#kiki-player')&&t.target==='_blank'){
   const k=Number(t.dataset.inline??t.dataset.service??document.documentElement.dataset.kikiPlayer)
   if(!known(k))return
   if(t.hasAttribute('data-inline')&&!window.KikiPlayer?.open(data[k])){window.open(data[k].spotify,'_blank','noopener,noreferrer')}
   remember(k);log('open',k)
   if(activeSec!=='reader')origin=k
  }
  if(t.closest('#paper.solo,.bCopy')&&/^#n\d+/.test(KikiURL.hash(t)||'')||t.matches('[data-return="bottle"]'))log('return')
 }
 const amount=10
 const form=()=>$('#notes .filters')
 let drawArchive
 function buildArchive(){
  const tab=id('notes'),q=$('input',form()),cat=$('select',form()),lst=$('.catalog',tab)
  const choose=id('choosePiece')
  const pageNav=document.createElement('nav')
  pageNav.className='podPages';pageNav.setAttribute('aria-label','放送一覧のページ');lst.after(pageNav)
  let page=1,first=false,on=new Set()
  const refresh=(viaUI=true)=>{
   const words=tokens(q.value)
   const filtered=data.filter(({k,sec})=>{
    const o=shelf.get('n'+k)
    return fits(o,words)&&(!choose.value||$('.part-'+choose.value,o.el))&&(!cat.value||o.el.dataset.cat.split(' ').includes(cat.value))&&
     (!on.has('drink')||$('.mentions',o.el))&&(!on.has('short')||sec<=900)&&(!on.has('aside')||o.el.classList.contains('opinion'))
   })
   if(!first)filtered.reverse()
   const n=filtered.length,last=Math.ceil(n/amount)
   page=Math.min(last,Math.max(1,page))||1
   const shown=filtered.slice((page-1)*amount,page*amount)
   for(const el of Array.from(lst.children))el.hidden=true
   for(const item of shown){
    const el=id('n'+item.k)
    if(!$('.castItem',el))el.insertAdjacentHTML('afterbegin',row(item))
    const anchor=$('.castEntry',el),story=choose.value&&$('.part-'+choose.value,el)
    anchor.href='#n'+item.k+(story?'?at='+choose.value:'')
    $('strong',anchor).innerHTML=story?esc(plain(story,'h2')):title(item.k)
    anchor.classList.toggle('fromPiece',!!story)
    const summary=$('.castGo',el)
    summary.textContent=(story?'第'+item.k+'回を読む':'大学のノート　'+shelf.get('n'+item.k).title)+'　→'
    el.hidden=false;lst.append(el)
   }
   $('.number',tab).textContent=n?n+'話 ／ 全'+data.length+'話　　'+((page-1)*amount+1)+'〜'+Math.min(page*amount,n)+'話を表示':'該当する回がありません。言葉や条件を変えてみてください。'
   pageNav.hidden=last<2
   pageNav.innerHTML='<button type="button" data-step="-1" '+(page===1?'disabled':'')+'>← 前の10話</button><span>'+page+' ／ '+last+'</span><button type="button" data-step="1" '+(page===last?'disabled':'')+'>次の10話 →</button>'
   all('[data-filter]',tab).forEach(b=>b.setAttribute('aria-pressed',on.has(b.dataset.filter)))
   all('[data-order]',tab).forEach(b=>b.setAttribute('aria-pressed',first===(b.dataset.order==='first')))
   const par=new URLSearchParams()
   if(q.value)par.set('q',q.value)
   if(choose.value)par.set('piece',choose.value)
   if(cat.value)par.set('category',cat.value)
   if(on.size)par.set('f',[...on].join(','))
   if(first)par.set('order','first')
   if(page>1)par.set('p',page)
   archive='#notes'+(par.toString()?'?'+par:'')
   if(viaUI)KikiURL.replace(archive,null)
   updateButtons()
  }
  drawArchive=params=>{
   q.value=params.get('q')||''
   choose.value=params.get('piece')||'';if(choose.selectedIndex<0)choose.value=''
   cat.value=params.get('category')||''
   if(cat.selectedIndex<0)cat.value=''
   page=Math.max(1,parseInt(params.get('p'),10)||1)
   first=params.get('order')==='first'
   on=new Set((params.get('f')||'').split(',').filter(v=>['drink','short','aside'].includes(v)))
   refresh(false)
  }
  q.oninput=choose.onchange=cat.onchange=()=>{page=1;refresh()}
  for(const b of all('.searches button',tab))b.onclick=()=>{q.value=b.textContent;page=1;refresh()}
  $('.reset',form()).onclick=()=>{q.value=cat.value=choose.value='';page=1;first=false;on.clear();refresh();q.focus()}
  tab.addEventListener('click',e=>{
   const b=e.target.closest('[data-step],[data-order],[data-filter]')
   if(!b)return
   const {step,order,filter}=b.dataset
   page=step?page+Number(step):1
   if(order)first=order==='first'
   if(filter){if(on.has(filter))on.delete(filter);else on.add(filter)}
   refresh()
   if(step){
    const n=$('.number',tab);n.tabIndex=-1;n.focus({preventScroll:true});n.scrollIntoView({block:'start'})
   }
  })
 }

 function records(key,solo=false){
  const b=shelf.get(key)
  if(b?.sec!=='sake')return
  const target=solo?$('#paper.solo .proofRow'):$('.bCopy')
  if(!target)return
  if(solo)target.insertAdjacentHTML('beforeend','<div class="castProof">'+all('.record',b.el).map(r=>r.outerHTML).join('')+'</div>')
  for(const rec of all('.record',target)){
   const a=$('a:is([href^="#n"],[data-nav^="#n"])',rec)
   if(!a)continue
   const k=Number(KikiURL.hash(a).slice(2))
   if(!known(k))continue
   $('.bar',rec).outerHTML=actions(k,'bottle')+cue(k,'第'+k+'回のノート')
  }
 }
 function score(){
  for(const article of all('#sourceScore article')){
   const a=$('a:is([href^="#n"],[data-nav^="#n"])',article)
   if(!a)continue
   const k=Number(KikiURL.hash(a).slice(2))
   $('.listenLink',article)?.remove()
   article.insertAdjacentHTML('beforeend',actions(k,'score'))
  }
 }
 function route(sec,keyId,params,previous,initial){
  id('backPod').hidden=true
  if(sec==='notes')drawArchive(params)
  if(sec==='reader'&&/^n\d+$/.test(keyId)){
   origin=+keyId.slice(1)
   remember(origin)
   if(previous!=='notes'&&shelf.get(previous)?.sec!=='notes')archive='#notes'
   $('.ep-back').setAttribute('href',archive)
  }else if(['top','notes','saved'].includes(sec)){
   origin=null
  }else{
   if(history.state&&'fromPod' in history.state)origin=history.state.fromPod
   if(known(origin)){
    const f=id('backPod'),isLabel=sec==='labels'||shelf.get(keyId)?.sec==='sake'
    const dest=shelf.get('n'+origin)
    f.hidden=false
    const specific=isLabel&&$('.mentions',dest.el)
    const k=sec==='labels'?params.get('b'):keyId
    const match=k?all('a',dest.el).find(a=>KikiURL.hash(a)==='#'+k&&a.closest('.mentions')):null
    const tm=match?plain(match.parentNode,'span').match(/\d+:\d+$/)?.[0]:''
    f.innerHTML='<a data-return="'+(isLabel?'bottle':'other')+'" href="#n'+origin+(specific?'?at=sake':'')+'">← 第'+origin+'回'+(specific?'の登場酒':'')+'に戻る'+(tm?'　'+tm:'')+'</a>'
   }
  }
  history.replaceState({...history.state,fromPod:origin},'')
  if(sec==='labels'&&params.get('b'))records(params.get('b'),true)
  if(sec==='detail')records(keyId)
  if(sec==='top')showRecent()
  if(sec==='saved')drawSaved()
  window.KikiPaths?.render(sec,keyId,actions)
  updateButtons()
 }
 function mount(){
  id('page').insertAdjacentHTML('afterbegin','<div id="backPod" hidden></div>')
  feature()
  buildArchive()
  document.addEventListener('click',click)
 }
 return {mount,route,reader,score,listLink:()=>archive,updateButtons}
})()

