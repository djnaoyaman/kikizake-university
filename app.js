const $=(s,r=document)=>r.querySelector(s),all=(s,r=document)=>Array.from(r.querySelectorAll(s));
const id=i=>document.getElementById(i);
const storeKey='shiwa.sake.notes.r1';
let fav=new Set(),chosen=[],persist=true;
try {fav=new Set(JSON.parse(localStorage.getItem(storeKey)||'[]').filter(n=>/^[bn][0-9-]+$/.test(n)&&id(n)))}catch{persist=false}
function pins(){
 all('[data-pin]').forEach(b=>{let on=fav.has(b.dataset.pin);b.textContent=on?'しおりを外す':'しおり';b.setAttribute('aria-pressed',on)});
 if(!persist)id('savedHelp').textContent='しおりはこの画面を閉じるまで有効です。';
 id('bookmarks').innerHTML=[...fav].map(i=>'<div class="bar"><a href="#'+i+'">'+(i.startsWith('n')?'第'+i.slice(1)+'回　':'酒　')+$('h3',id(i)).textContent+'</a><button data-remove="'+i+'">外す</button></div>').join('')||'<p>各回やお酒の見出しを開き、「しおり」を押すとここに残ります。</p><a href="#notes">各回の学びを見る</a>';
}
document.addEventListener('click',e=>{
 let b=e.target.closest('[data-pin],[data-remove]');if(!b)return;
 let key=b.dataset.pin||b.dataset.remove;
 if(fav.has(key))fav.delete(key);else fav.add(key);
 try{localStorage.setItem(storeKey,JSON.stringify([...fav]))}catch{persist=false}
 pins();
});
function norm(s){return s.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,t=>String.fromCharCode(t.charCodeAt(0)-96)).replace(/青林檎/g,'青りんご').replace(/紫宙/g,'しそら').replace(/しわ町/g,'紫波町')}
const filters={};
for(const name of ['notes','sake','terms','flavor','kura','dinner']){
 const tab=id(name),q=$('input',tab),cat=$('select',tab),a=all('.item',tab),list=$('.catalog',tab);
 let desc=false;
 const redraw=()=>{
 let nn=0,terms=norm(q.value.trim()).replace(/^第\s*(\d+)\s*回?$/,'#$1').split(/\s+/).filter(Boolean);
 for(let el of a){
 let t=norm(el.dataset.find),nums=(el.dataset.index||el.dataset.i).split(',').map(Number);
 let match=terms.every(w=>/^#?\d+$/.test(w)?nums.includes(Number(w.replace('#',''))):w==='しわ'?/しわ|紫波|志和/.test(t):t.includes(w));
 el.hidden=!(match&&(!cat.value||el.dataset.cat.split(' ').includes(cat.value)));if(!el.hidden)nn++;
 }
 $('.number',tab).textContent=nn?nn+'件 ／ 全'+a.length+'件':'該当なし。別の言葉を試すか、絞り込みを解除してください。';
 };
 const reset=()=>{q.value='';cat.value='';redraw()};
 filters[name]=reset;q.oninput=redraw;cat.onchange=redraw;$('.reset',tab).onclick=()=>{reset();q.focus()};
 if($('.order',tab))$('.order',tab).onclick=e=>{desc=!desc;e.currentTarget.textContent=desc?'古い順へ':'新しい順へ';[...a].sort((x,y)=>(desc?-1:1)*(Number(x.dataset.i)-Number(y.dataset.i))).forEach(el=>list.append(el))};
 all('.searches button',tab).forEach(b=>b.onclick=()=>{q.value=b.textContent;cat.value='';redraw()});
 redraw();
}
function route(){
 let key=location.hash.slice(1),dest=id(key),sec=dest?.closest('main section')||id('top');
 all('main>section').forEach(t=>t.hidden=t!==sec);all('nav a').forEach(a=>{if(a.hash==='#'+sec.id)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 all('.jump').forEach(t=>t.classList.remove('jump'));
 const sectionTitle=$('h2',sec)?.textContent||'『ききざけラジオ』大学';
 document.title=sec.id==='top'?'日本酒豆知識『ききざけラジオ』大学｜非公式副読本':((dest&&dest!==sec&&$('h3',dest))?$('h3',dest).textContent+' ｜ ':'')+sectionTitle+' ｜ 『ききざけラジオ』大学';
 if(!document.querySelector('nav [aria-current]')||innerWidth<=700&&['mix','essays'].includes(sec.id))$('nav .contents').setAttribute('aria-current','true');
 if(dest?.matches('.item,.mix,.essay,.rv-entry')){
  if(dest.matches('.item')){if(dest.hidden)filters[sec.id]();$('details',dest).open=true;dest.classList.add('jump')}
  requestAnimationFrame(()=>dest.scrollIntoView({block:'start'}));
 }else window.scrollTo(0,0);
}
addEventListener('hashchange',route);
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a&&a.hash===location.hash){e.preventDefault();route()}});
function renderPick(){
 id('pick').hidden=!chosen.length;
 id('notice').textContent=chosen.length===1?$('h3',id(chosen[0])).textContent+' を選択中。あと一本。':'二本を選択中';
 id('showCompare').disabled=chosen.length!==2;
 all('[data-compare]').forEach(b=>{let on=chosen.includes(b.dataset.compare);b.textContent=on?'比較から外す':'比較に加える';b.setAttribute('aria-pressed',on);b.disabled=!on&&chosen.length===2});
 id('compare').hidden=true;
}
function compare(){
 if(chosen.length!==2)return;
 $('#compare .example').innerHTML=chosen.map(k=>{const t=id(k);return '<div><div class="mini">'+$('.row',t).textContent.replace(/回/,'回　')+'</div><h3>'+$('h3',t).textContent+'</h3>'+all('.record',t).map(x=>x.outerHTML).join('')+'</div>'}).join('');
 id('compare').hidden=false;
 requestAnimationFrame(()=>id('compare').scrollIntoView({block:'start'}));
}
all('[data-compare]').forEach(b=>b.onclick=()=>{const k=b.dataset.compare;chosen=chosen.includes(k)?chosen.filter(x=>x!==k):[...chosen,k];renderPick()});
id('unpick').onclick=()=>{chosen=[];renderPick()};id('showCompare').onclick=compare;
id('closeCompare').onclick=()=>{id('compare').hidden=true};
id('sample').onclick=()=>{chosen=['b95-74','b97-76'];filters.sake();renderPick();window.addEventListener('hashchange',compare,{once:true});location.hash='sake'};
const spell=all('.spelling button'),answers=['今の町名です。昭和30年に日詰町と八つの村が合併しました。','旧村名です。志和公民館の名にも残っています。','昭和37年の町の広報には、志波、斯波、斯和の字も登場します。'];
spell.forEach((b,i)=>b.onclick=()=>{spell.forEach(n=>n.setAttribute('aria-pressed',n===b));id('reply').textContent=answers[i]});
const bank=[["升酒に塩を添える話で、池田さんが塩によって引き立つと説明した味はどれ？", ["甘みとうま味", "酸味と苦味", "苦味と塩味", "酸味と塩味"], "升の角の塩が加わると、酒の甘みやうま味が際立つ。番組では、この働きを味の対比として紹介した。", 1], ["口に含んだ酒の香りが、口の奥から鼻へ抜けていく。このときに感じる香りを何と呼ぶ？", ["後香", "立ち香", "熟成香", "吟醸香"], "後香は、香りを感じる経路を表す言葉。飲む前に鼻を近づけて感じる立ち香と対になる。", 6], ["月の輪酒造店の「WANOTSUKI 純米吟醸」。須川さんは、青リンゴとブドウで何を表した？", ["軽やかな甘み", "後に残る苦み", "舌を刺激する酸味", "熟成による香ばしさ"], "青リンゴが登場したのは甘みの説明。あとから訪れる酸味と苦みには、オレンジを引き合いに出した。", 95], ["高橋酒造店の「山北 純米大吟醸 結の香」。須川さんが青リンゴにたとえたのは、どの部分？", ["甘みのあとに来る酸味", "最初に広がる甘み", "最後に残る苦み", "鼻を近づけたときの花の香り"], "桃や巨峰のような甘みに続く酸味が青リンゴ。最後のほろ苦さは、ライムにたとえている。", 97], ["米のでんぷんを、酵母が使える糖に変える働きを担うのは？", ["麹の酵素", "酵母がつくるアルコール", "仕込み水の炭酸ガス", "酒母に含まれる乳酸"], "米のでんぷんを糖に変えるのが麹の酵素。その糖を利用して、酵母がアルコールをつくる。", 14], ["三段仕込みで、米や麹、水を一度に加えないのはなぜ？", ["酵母や酸の濃度が急に下がるのを防ぐため", "米を三種類の精米歩合に分けるため", "酒を搾る順に三つの銘柄を造るため", "三種類の酒米を順番に発芽させるため"], "酒母に大量の水や米を一度に加えると、酵母や酸が薄まる。酵母が増える時間をとりながら仕込みを進める。", 16], ["玄米100キロを精米歩合60％まで磨いた。磨いたあとの白米の重さは？", ["60キロ", "40キロ", "50キロ", "80キロ"], "精米歩合が表すのは、磨いたあとに残った重さの割合。100キロの60％が残るので、削った分は40キロ。", 26], ["生貯蔵酒は、どのタイミングで火入れをする？", ["生のまま貯蔵し、出荷前に火入れする", "貯蔵前だけ火入れし、そのまま出荷する", "貯蔵の前と出荷前に一度ずつ火入れする", "貯蔵前も出荷前も火入れしない"], "生貯蔵酒は貯蔵中の状態に注目した呼び名。生のまま貯蔵し、出荷前に加熱する。", 29], ["平安京の回に登場する「造酒司」が担った仕事は？", ["宮中で使う酒を造る", "酒樽を江戸に送る", "港で船の通行料を集める", "大坂で米の先物を売買する"], "朝廷に納められた米は、宮中の酒の原料にもなった。番組では、造酒司の盛衰を米の集まる先から読み解く。", 61], ["大坂の商いに登場する「酒切手」。酒蔵は何を先に売って仕込み資金を得た？", ["将来、酒を受け取る権利", "田んぼの所有権", "酒樽を運ぶ船の乗船券", "蔵人の雇用契約"], "仕込みには、酒が売れるより先に米や道具の代金が要る。酒を受け取る権利を先に売ることで、その時差を埋めた。", 80], ["大阪の池田から紫波へ酒造りの技が伝わったのち、逆方向に池田の呉春へ渡ったのは？", ["南部杜氏", "越後杜氏", "丹波杜氏", "能登杜氏"], "かつて池田から技が渡った紫波で、南部杜氏が育った。後の時代には、その職人が池田へ赴いたと番組は伝える。", 81], ["江戸で酒の需要が増えた時代、酒樽の輸送を専門にするようになった船は？", ["樽廻船", "遣唐使船", "朱印船", "御座船"], "酒樽がほかの荷物から独立し、専門の廻船が活躍した。番組は紀州から船と船乗りが送り出された歴史をたどる。", 83], ["岩手の酒蔵でも使われる酒米「美山錦」。品種が生まれた県はどこ？", ["長野県", "岩手県", "新潟県", "兵庫県"], "美山錦の生まれは長野県。米粒の白い心白を北アルプスに残る雪に見立てたという命名の話も登場する。", 41], ["灘では、六甲山から海へ流れる川の水車を酒造りのどの仕事に使った？", ["米を磨く", "樽を船に積む", "瓶に栓をする", "麹を乾かす"], "川の流れを水車の動力にして精米した。さらに港が近く、江戸へ酒を送り出しやすい立地だった。", 70], ["兵庫の山陽盃酒造が、酒を寝かせる場所として活用したのは？", ["鉱山の坑道", "灯台の最上階", "漁港の防波堤", "山頂の展望台"], "坑道には、季節を通して涼しく、光や振動も少ないという特徴がある。その環境を酒の熟成に生かしている。", 74], ["滋賀の酒に厚みのある酸やうま味が求められた理由を考えるとき、池田さんが取り上げた郷土料理は？", ["鮒寿司", "柿の葉寿司", "ます寿司", "ばら寿司"], "池田さんは、鮒寿司の力強い風味と釣り合う酒が好まれたのでは、と考えた。番組で語られた食文化の仮説だ。", 88], ["第35回の比較試飲で、果物のデザートやチーズに合わせる案が出たのはどの一本？", ["甲子アップル", "ど辛", "五人娘 純米酒", "清酒 八海山"], "池田さんが挙げたのは、リンゴを思わせる甘酸っぱい甲子アップル。チーズにはワインのように合わせる案も出た。", 35], ["ゲストの甲斐さんが、おせち料理に合わせる候補として選んだカップ酒は？", ["菊正宗 樽酒 ネオカップ", "菊正宗 しぼりたてギン ネオカップ", "澪 スパークリング清酒", "八海山 特別本醸造"], "甲斐さんは、杉が香る樽酒のまろやかさと、いろいろな和食に合わせやすいことを評価した。", 50], ["池田さんが「日日 山田錦 第5醸造期」なら繊細なだしが引き立ちそうだと話した料理は？", ["湯豆腐", "ステーキ", "おせち料理", "鮒寿司"], "池田さんは、うま味に酸が続き、すっと引く酒の持ち味から、湯豆腐のだしが引き立つと考えた。", 66], ["吾妻嶺の蔵元が須川さんに勧めた、酒の温度と肴の組み合わせは？", ["ぬる燗と生ハム", "熱燗とステーキ", "冷酒とチーズ", "常温と焼き魚"], "冷酒が当たり前だった頃の須川さんに、蔵元が挙げたのがぬる燗と生ハム。温度と食べ物を一緒に提案した。", 94], ["紫波町の「はじまりの学校」で、醸造タンクが並んでいるのは、かつてどんな部屋だった？", ["職員室", "音楽室", "理科室", "保健室"], "昔の職員室にタンクが並んだ。お披露目の催しを文化祭と呼んだところにも、学校の記憶が残る。", 37], ["あずまねエリアの魅力を考えた宮崎直哉さんが、地元の人にとって身近なものの中で特に注目したのは？", ["水分神社の湧き水", "港の灯台", "鉱山の坑道", "海沿いの酒蔵"], "水分神社は、水を汲みに人が訪れる場所。東根山の麓で親しまれてきた水に、宮崎さんは地域の価値を見いだした。", 76], ["ブドウを思わせると紹介された「はじまりのお酒 #12 全麹」。番組が説明した原料の組み合わせは？", ["米麹と水", "米麹とブドウと水", "米麹とキウイと水", "米麹とライチと水"], "使った米をすべて麹にした一本。マスカットやライチは、原材料の名前ではなく、香りを伝えるために登場した。", 99], ["紫波町の旧長岡小学校を活用する際、卒業生が覚えていた美しい風景を生かすため、最初に整えた場所は？", ["校庭", "職員室", "図書室", "給食室"], "卒業生の記憶に残っていたのは夕焼けや周囲の景色。まず校庭を整え、その風景の中で働きたい人を迎えるという順序を選んだ。", 101]],subjects=['味','造り','歴史','地理','食卓','紫波'],exam=id('exam');
let test=[],mistakes=[],at=0;
function shuffle(xs){
 let a=xs.slice();for(let i=a.length-1;i>0;i--){const v=Math.floor(Math.random()*(i+1));[a[i],a[v]]=[a[v],a[i]]}return a
}
function startTest(pool){test=shuffle(pool);mistakes=[];at=0;question()}
function begin(){
 exam.innerHTML='<h3>どこから始めますか。</h3><div class="controls"><button class="primary" id="quick">一問ずつ、全6分野</button><button id="fulltest">全24問に挑戦</button></div><p class="mini">分野を選んで4問</p><div class="controls">'+subjects.map(v=>'<button class="partial">'+v+'</button>').join('')+'</div>';
 const group=i=>bank.slice(i*4,i*4+4);
 id('quick').onclick=()=>startTest(subjects.map((_,i)=>shuffle(group(i))[0]));
 id('fulltest').onclick=()=>startTest(bank);
 all('.partial').forEach((b,i)=>b.onclick=()=>startTest(group(i)));
}
function showExam(){exam.focus({preventScroll:true});exam.scrollIntoView({block:'start'})}
function question(){
 const row=test[at],[q,choices,why,n]=row,field=subjects[Math.floor(bank.indexOf(row)/4)];
 exam.innerHTML='<div class="bar"><span class="mini">'+field+'　／　第'+(at+1)+'問　全'+test.length+'問</span><button class="exit">最初に戻る</button></div><h3>'+q+'</h3><div class="opts">'+shuffle(choices).map(v=>'<button>'+v+'</button>').join('')+'</div><div class="feedback"></div>';
 $('.exit',exam).onclick=()=>{begin();showExam()};
 all('.opts button',exam).forEach(b=>b.onclick=()=>{
  const ok=b.textContent===choices[0];
  if(!ok){mistakes.push(row);b.classList.add('wrong')}
  all('.opts button',exam).forEach(n=>{n.disabled=true;if(n.textContent===choices[0])n.classList.add('right')});
  const fb=$('.feedback',exam);
  fb.innerHTML='<strong>'+(ok?'正解です。':'正解は「'+choices[0]+'」です。')+'</strong><p>'+why+'</p><div class="bar"><a href="#n'+n+'">第'+n+'回の学びへ</a><button class="primary" id="nextQ">'+(at+1===test.length?'結果を見る':'次の問題へ')+'</button></div>';
  id('nextQ').onclick=()=>{if(++at<test.length)question();else finish()};
  id('nextQ').focus({preventScroll:true});fb.scrollIntoView({block:'nearest'});
 });showExam();
}
function finish(){
 exam.innerHTML='<p class="mini">今回の成績</p><h3>'+test.length+'問中、'+(test.length-mistakes.length)+'問正解。</h3><div class="controls">'+(mistakes.length?'<button id="retry" class="primary">間違えた'+mistakes.length+'問を解き直す</button>':'')+'<button id="again">もう一度選ぶ</button></div><p class="mini">問題を振り返る</p>'+test.map(([q,c,d,n],i)=>'<div class="review"><b>'+(mistakes.includes(test[i])?'復習':'正解')+'　'+q+'</b><p>'+c[0]+'　／　'+d+'</p><a href="#n'+n+'">第'+n+'回を読む</a></div>').join('');
 id('again').onclick=()=>{begin();showExam()};if(id('retry'))id('retry').onclick=()=>startTest(mistakes);showExam()
}
begin();

pins();renderPick();route();
