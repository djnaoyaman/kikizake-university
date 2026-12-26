// 各回の読みものにだけ使う実験と再生操作。元の原稿はindex.htmlに残す。
window.KikiReading=(()=>{
 'use strict'
 const q=(root,selector)=>root.querySelector(selector)
 const bar=(label,texts)=>'<div class="labBar" role="group" aria-label="'+label+'">'+texts.map((t,i)=>'<button type="button" aria-pressed="'+(!i)+'">'+t+'</button>').join('')+'</div>'
 function choices(lab,paint){
  const buttons=[...lab.querySelectorAll('.labBar button')]
  buttons.forEach((b,i)=>b.onclick=()=>{
   buttons.forEach((it,j)=>it.setAttribute('aria-pressed',j===i))
   paint(i)
  })
  paint(0)
 }
 const bottle=(id,name)=>'<a href="#'+id+'">'+printBlock(id)+'<span>'+name+'</span></a>'
 function before(lab){
  lab.innerHTML='<div class="twoGlasses"><div></div><span aria-hidden="true">→</span>'+bottle('b35-34','月桂冠 特撰本醸造')+'</div>'+bar('月桂冠の前の一本',['番組の順で見る','五人娘と入れ替える'])+'<div class="labResult" aria-live="polite"></div><small><a class="sideBy">二本を図書館で比べる　→</a></small>'
  choices(lab,alt=>{
   q(lab,'.sideBy').href='#comparison?ids='+(alt?'b35-32':'b35-33')+',b35-34'
   q(lab,'.twoGlasses div').innerHTML=alt?bottle('b35-32','五人娘 純米酒'):bottle('b35-33','清酒 八海山')
   q(lab,'.labResult').innerHTML=alt?'<b>大学の仮説</b>　濃醇な五人娘を先に置いたら、今度の月桂冠はずいぶん軽く感じられるだろうか。番組では、この順番は試していない。':'<b>番組の順</b>　淡麗な八海山のすぐあと。須川さんは、月桂冠の味がふくらんで感じられると話した。ラベルの目盛りは「中位」。'
  })
 }
 function scale(lab){
  const desc='日本酒度は甲子アップルがマイナス15、五人娘が0、ど辛がプラス15。'
  lab.innerHTML='<small>番組で紹介された日本酒度</small><div class="rPlot" role="img" aria-label="'+desc+'"><div class="rAxis">'+
   [['澪','−70'],['甲子アップル','−15'],['五人娘','0'],['ど辛','＋15']].map(([name,value])=>'<i><span>'+name+'<b>'+value+'</b></span></i>').join('')+
   '</div></div><button type="button" aria-pressed="false">第50回の「澪」を加える</button><small>間隔は日本酒度の差に比例します。甘さの倍率は表していません。</small>'
  const plot=q(lab,'.rPlot'),btn=q(lab,'button')
  btn.onclick=()=>{
   const more=plot.classList.toggle('rWide')
   plot.setAttribute('aria-label',desc+(more?'第50回の澪はマイナス70。':''))
   btn.setAttribute('aria-pressed',more)
   btn.textContent=more?'第35回の三本に戻す':'第50回の「澪」を加える'
  }
 }
 function apple(lab){
  lab.innerHTML='<div class="twoGlasses"><div>'+bottle('b95-74','輪の月')+'<em></em></div><span>／</span><div>'+bottle('b97-76','山北')+'<em></em></div></div><button type="button" aria-pressed="false">青リンゴの続きをめくる</button><small><a href="#taste?pair=b95-74,b97-76">二本を「味の譜面」で読む　→</a></small>'
  const btn=q(lab,'button'),[left,right]=lab.querySelectorAll('em')
  left.textContent=right.textContent='青リンゴ'
  btn.onclick=()=>{
   const open=btn.getAttribute('aria-pressed')==='false'
   btn.setAttribute('aria-pressed',open)
   left.textContent=open?'青リンゴの甘み':'青リンゴ'
   right.textContent=open?'青リンゴの酸味':'青リンゴ'
   btn.textContent=open?'メモを伏せる':'青リンゴの続きをめくる'
  }
 }
 function dots(lab){
  lab.innerHTML='<small>架空の二本　／　横軸は日本酒度</small><div class="rChart"><span class="rY"></span><div><i>甲</i><i>乙</i><b>＋4</b></div></div>'+bar('縦軸を変える',['酸度で見る','アミノ酸度で見る'])+'<div class="labResult" aria-live="polite"></div>'
  choices(lab,split=>{
   lab.classList.toggle('split',!!split)
   q(lab,'.rY').textContent=split?'アミノ酸度':'酸度'
   q(lab,'.labResult').textContent=split?'乙が上に現れた。二本のアミノ酸度は、甲が1.0、乙が2.0。':'甲と乙が同じ点に重なった。どちらも酸度は1.5。'
   q(lab,'i:first-child').textContent=split?'甲':'甲・乙'
  })
 }
 function spines(lab){
  lab.innerHTML='<nav aria-label="言葉の背表紙">'+[['ワカサギ',0],['五人娘',35],['大五郎',76],['そうめん',83],['夕焼け',101]].map(([t,k])=>'<a href="#n'+k+'">'+t+'<small>'+String(k).padStart(3,'0')+'</small></a>').join('')+'</nav>'
 }
 const labs={before,scale,apple,dots,spines}
 function render(root){
  root.querySelectorAll('[data-lab]').forEach(lab=>labs[lab.dataset.lab](lab))
  root.querySelectorAll('.readTrack').forEach(row=>{
   const k=Number(row.dataset.ep)
   const q=window.KIKI_EPISODES[k]
   const btn=document.createElement('button')
   btn.type='button';btn.dataset.inline=k;btn.setAttribute('aria-label','第'+k+'回のSpotifyプレーヤーを開く')
   btn.textContent='プレーヤー'
   const a=document.createElement('a')
   a.href=q.pody;a.target='_blank';a.rel='noopener noreferrer';a.dataset.service=k
   a.setAttribute('aria-label','第'+k+'回をPodyで開く')
   a.textContent='Pody'
   row.append(btn,a)
  })
 }
 return {render}
})()
