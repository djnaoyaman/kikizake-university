// 最初の文書だけで実行する。サイト内の画面切り替えでは再生しない。
;(() => {
 'use strict'
 const body=document.body
 if(!body||document.getElementById('radioEntrance'))return
 const panel=document.createElement('div')
 panel.id='radioEntrance'
 panel.setAttribute('role','status')
 panel.setAttribute('aria-label','『ききざけラジオ』大学　読み込み中')
 const mark=new Image(1032,480)
 mark.alt='日本酒豆知識『ききざけラジオ』大学'
 mark.fetchPriority='high'
 const signal=document.createElement('span')
 signal.setAttribute('aria-hidden','true')
 ;[4,7,13,6,10,21,12,5,9,15,8,4,6].forEach((h,i)=>{
  const bar=document.createElement('i')
  bar.style.setProperty('--height',h+'px')
  bar.style.setProperty('--delay',i*66+'ms')
  signal.append(bar)
 })
 panel.append(mark,signal)
 body.prepend(panel)
 const root=document.documentElement
 root.classList.add('radioOpening')
 let timer,started=0,loaded=false,done=false
 function remove(){
  if(done)return
  done=true
  clearTimeout(timer)
  panel.remove()
  root.classList.remove('radioOpening')
  document.removeEventListener('visibilitychange',show)
 }
 function end(){
  if(done)return
  if(document.hidden){show();return}
  document.removeEventListener('visibilitychange',show)
  root.classList.remove('radioOpening')
  panel.classList.add('radioFade')
  timer=setTimeout(remove,matchMedia('(prefers-reduced-motion: reduce)').matches?0:280)
 }
 // デコードと初回描画を待ち、手前のタブで2秒以上表示する。
 function show(){
  if(done||!loaded)return
  if(document.hidden){
   clearTimeout(timer)
   started=0
   return
  }
  if(started)return
  started=1
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   if(done||document.hidden||!started)return
   panel.classList.add('radioPlay')
   timer=setTimeout(end,2070)
  }))
 }
 function ready(){
  if(loaded||done)return
  loaded=true
  clearTimeout(fallback)
  show()
 }
 function type(){
  if(loaded||done)return
  const text=document.createElement('b')
  text.textContent='『ききざけラジオ』大学'
  mark.replaceWith(text)
  ready()
 }
 const fallback=setTimeout(type,4500)
 document.addEventListener('visibilitychange',show)
 window.addEventListener('pagehide',remove,{once:true})
 mark.onload=()=>mark.decode?mark.decode().then(ready,ready):ready()
 mark.onerror=type
 mark.src='wordmark-a.svg?v=8'
})()
