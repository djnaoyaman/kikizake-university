const pict={"next": "<svg aria-hidden=\"true\" class=\"ic ic-next\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M3 12h18M13 4l8 8-8 8\"/></svg>", "out": "<svg aria-hidden=\"true\" class=\"ic ic-out\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M5 19 19 5M5 5h14v14\"/></svg>", "prev": "<svg aria-hidden=\"true\" class=\"ic ic-prev\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M21 12H3m8-8-8 8 8 8\"/></svg>", "find": "<svg aria-hidden=\"true\" class=\"ic ic-find\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M17.5 10.5a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM16 16l5.5 5.5\"/></svg>", "pin": "<svg aria-hidden=\"true\" class=\"ic ic-pin\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M5.5 3h13v18L12 16.5 5.5 21Z\"/></svg>", "plus": "<svg aria-hidden=\"true\" class=\"ic ic-plus\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M3.5 12h17M12 3.5v17\"/></svg>", "menu": "<svg aria-hidden=\"true\" class=\"ic ic-menu\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M1.5 8h21m-21 8h21\"/></svg>", "close": "<svg aria-hidden=\"true\" class=\"ic ic-close\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M4 4l16 16M20 4 4 20\"/></svg>", "wave": "<svg aria-hidden=\"true\" class=\"ic ic-wave\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M2 11v2m4-6v10m4-14v18m4-16v14m4-11v8m4-6v4\"/></svg>"};
(() => {
  const arrow = '<span class="ep-arrow" aria-hidden="true"></span>';
  const digits = value => String(value).padStart(3, '0');
  const escapeText = value => value.replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);

  function adjacent(number, direction) {
    const target = number + direction;
    if (target < 0 || target > 102) return { top: '', bottom: '' };

    const label = direction < 0 ? '前回' : '次回';
    const side = direction < 0 ? 'ep-prev' : 'ep-next';
    const title = document.getElementById(`n${target}`)?.querySelector('h3')?.textContent;

    return {
      top: `<a class="ep-step ${side}" href="#n${target}" aria-label="${label} 第${target}回" title="${label} 第${target}回">${arrow}</a>`,
      bottom: `<a class="ep-neighbor ${side}" href="#n${target}">
        ${arrow}<span class="ep-neighbor-copy">
          <span class="ep-neighbor-label">${label} <b>${digits(target)}</b></span>
          <span class="ep-neighbor-title">${title ? escapeText(title) : `第${target}回`}</span>
        </span>
      </a>`
    };
  }

  window.renderEpisode = function (el) {
    const number = Number(el.dataset.i);
    const summary = el.querySelector('summary');
    const row = summary.querySelector('.row');
    const category = Array.from(row.childNodes)
      .filter(node => node.nodeType === Node.TEXT_NODE)
      .map(node => node.textContent.trim()).join('');
    const title = summary.querySelector('h3');
    const date = row.querySelector('time').cloneNode(true);
    date.dateTime = date.textContent.trim().replaceAll('.', '-');

    const inside = el.querySelector('.inside');
    const lead = summary.querySelector('p').cloneNode(true);
    lead.classList.add('ep-lead');
    const words = inside.querySelector('.words').cloneNode(true);
    words.classList.add('ep-words');

    const footer = inside.querySelector('footer');
    const audio = footer.querySelector('a').cloneNode(true);
    audio.classList.add('ep-listen');
    audio.setAttribute('aria-label', `第${number}回をPodyで聴く（別タブで開く）`);
    audio.innerHTML = '<span class="ep-play" aria-hidden="true"></span><span>Podyで聴く</span><span class="ep-external-mark" aria-hidden="true">↗</span>';
    const pin = footer.querySelector('button').cloneNode(true);
    pin.type = 'button';
    pin.classList.add('ep-pin');

    const primary = [];
    const related = [];
    let nextRead = '';
    for (const node of inside.children) {
      if (node.matches('.words, footer')) continue;
      if (node.matches('.after')) {
        const next = node.cloneNode(true);
        next.classList.add('ep-recommend');
        const label = next.querySelector('b');
        const heading = document.createElement('h2');
        heading.className = 'ep-recommend-label';
        heading.append(...label.childNodes);
        label.replaceWith(heading);
        nextRead = next.outerHTML;
        continue;
      }
      if (node.matches('.mini')) {
        const following = node.nextElementSibling;
        if (following?.matches('.tags')) {
          related.push(`<div class="ep-related-row"><h2>${node.innerHTML}</h2><div class="ep-tags">${following.innerHTML}</div></div>`);
        } else {
          primary.push(`<h2 class="ep-tasting-title">${node.innerHTML}</h2>`);
        }
        continue;
      }
      if (node.matches('.tags') && node.previousElementSibling?.matches('.mini')) continue;
      const entry = node.cloneNode(true);
      entry.classList.add(node.matches('.mentions') ? 'ep-mentions' : 'ep-note-link');
      primary.push(entry.outerHTML);
    }

    const before = adjacent(number, -1);
    const after = adjacent(number, 1);

    return `<div class="ep-page" data-episode-cat="${escapeText(el.dataset.cat)}">
      <nav class="ep-toolbar" aria-label="各回の学びを移動">
        <a class="ep-back" href="#notes">${arrow}<span>各回の学び</span></a>
        <div class="ep-steps">${before.top}${after.top}</div>
      </nav>
      <article class="ep-article" aria-labelledby="episode-title">
        <header class="ep-mast">
          <div class="ep-plate">
            <span class="ep-sr">${row.querySelector('span').textContent}</span>
            <span class="ep-count" aria-hidden="true"><span>第</span><b class="ep-num">${digits(number)}</b><span>回</span></span>
            <span class="ep-grooves" aria-hidden="true"></span>
          </div>
          <div class="ep-head">
            <div class="ep-meta"><span class="ep-category">${escapeText(category)}</span>${date.outerHTML}</div>
            <h1 id="episode-title" class="ep-title" tabindex="-1">${title.innerHTML}</h1>
            <div class="ep-actions">${audio.outerHTML}${pin.outerHTML}</div>
          </div>
        </header>
        <div class="ep-body">
          <div class="ep-reading">
            ${lead.outerHTML}
            ${words.outerHTML}
            ${primary.length ? `<div class="ep-tasting">${primary.join('')}</div>` : ''}
          </div>
          <aside class="ep-context" aria-label="関連情報">
            ${nextRead}
            ${related.length ? `<div class="ep-related">${related.join('')}</div>` : ''}
          </aside>
        </div>
      </article>
      <nav class="ep-pagination" aria-label="前後の回">${before.bottom}${after.bottom}</nav>
    </div>`;
  };
})();

;/* 『ききざけラジオ』大学｜酒の版画帖
   紹介文の情景を一枚ずつ組んだ図案。商品ラベルの複製ではありません。
   記録ID、題字、版、紙・主墨・中間色・差し色・抜き色 */
(() => {
'use strict';
const plates = `
b2-0 月の輪 moon 14293d f4ead0 43798c e25f36 ffc860
b3-1 あづまみね peak c2e0e0 183652 417e9c e14d35 fdf4d8
b4-2 堀の井 rice f0e2b8 283b2f 7c8637 df5526 eebc38
b5-3 松尾自慢 pine 174a3a f5e4ba 87a860 f09255 052d27
b6-4 紀土 bloom f3e6cf 202b35 ca4039 f2aa38 f48465
b8-5 獺祭 fruit f6d77d 193934 46834f d7503b fcf6df
b9-6 土田生酛 fruit 173b35 f6eccf 9db938 e3b964 3b784b
b10-7 凡愚 aroma f0c495 4d241e aa4526 802718 fce4b2
b11-8 layer fruit e8d6e8 392345 6b4388 b74965 f4ca72
b12-9 試み peak 223254 f5eedb 5277b2 e88051 9bcae1
b13-10 和の月 moon f7ebcb 153955 458c97 d33b32 e5a843
b14-11 麹 type c43826 fbeece f49d47 261f1a 942e1e
b15-12 No. type e5e4da 242122 8d958e d8412c f6f1de
b16-13 ロ万 type 5b2041 f8ddbe ae4262 eb824c f4aa7c
b17-14 OCEAN wave 102f53 ece7c8 2e68ac ff7958 84cad7
b19-15 千歳 rice b83c24 f4e7c0 c8853f 2d3021 eab448
b20-16 ぎんおとめ rice 264235 f4e9cc 7bb095 d15a3d d4cc76
b21-17 みなも fruit 93d6ce 103849 456695 f66e51 ffeaaf
b22-18 熟成 type 241a20 f0d5ac b36843 fda955 6b3933
b23-19 紫宙 foam 97dbeb 252e61 458ec2 e94857 f5f2d5
b24-20 はじまり foam f6c5cf 70213c d55772 b83045 ffeaeb
b25-21 秋鹿 beast d06530 251e21 8b382c f2b34d f7e4c6
b26-22 出羽桜 bloom f2d5ca 3b2732 ca4451 9f3338 fff3dc
b27-23 吉田蔵u wave ebdab9 122b37 387481 e65529 f7ebd1
b28-24 播州愛山 rice 523766 f9e7dd b36d8d f6ac7a e6b5c2
b29-25 生きな酒 type f6dfb4 141f35 3f77a0 d64031 82bac1
b30-26 おんざろっく type 264091 fdf2d9 608aca eeb850 9ad7e9
b31-27 岩手誉 peak eae3cd 112d3c 316760 c84127 fbf6e5
b32-28 山本 foam 191d21 f3eee3 696e68 e6c240 c6cac3
b33-29 神亀 beast 154d50 f6e7c2 86bcb0 eb7741 c8b869
b35-30 甲子 fruit f4deae 222f28 48713c d53e23 f9ead2
b35-31 ど辛 type 171a18 fbeac6 892327 e34124 ff8d57
b35-32 五人娘 bloom efad77 3b2640 844769 b63743 fde0c1
b35-33 八海山 peak 77b7cc 112e48 327495 e3a141 f2efda
b35-34 月桂冠 moon eee2c8 253728 57714f d44929 eab546
b37-35 はじまり aroma 4a2325 fde3bb cc6b34 eba63e d14631
b38-36 飛鸞 bird fcda65 162b3e 286471 c8312c fff2c5
b39-37 雪の茅舎 peak e9f1dd 30434e 709eb1 82aa4e fffdeb
b40-38 八海山 peak 184134 eef0cb 65934a eec856 a6c489
b41-39 浜千鳥 bird 265484 fbf1d6 70abc5 e6643d 092c50
b42-40 東洋美人 bloom 552840 f2dfbc d47076 ecb450 fab6a7
b43-41 叶川 wave f0e6bd 243927 376c68 e8582f 84a365
b46-42 花風 aroma e5e39d 1a3c31 54803d e85539 f6ebc5
b47-43 zairai aroma 193c30 e4e6ae 749640 d14b30 c7ce61
b48-44 SuSuSu foam f1ecd9 123d43 77b295 e89938 c3dabd
b49-45 Layer fruit 342856 f7e3c6 9cbc6c efc44e 536d57
b50-46 澪 foam 163978 f2f1e0 3771be 94cfde 8ea4ce
b50-47 八海山 peak f2dcc5 24384b 577f8c d35330 ecae6a
b50-48 菊正宗 bloom 245144 f3ecc8 e2ba5a e55d34 94b18b
b54-49 紫宙 foam 392c63 f7eee5 8b79bc f4ae57 acbdde
b57-50 みむろ杉 pine e4e8ae 1b402e 55803e d4522c f6ebc8
b58-51 風の森 pine 37656b f2ebd5 9ec985 edb645 173e43
b59-52 春鹿 beast f0bcb0 432a3a 994258 e3a14a f7e6c3
b60-53 花巴 bloom 183952 f3e6ba 39a2ac f0843c 94d0bd
b63-54 神蔵 fruit 1e3c79 edeacd 69a3c1 e35345 f3bf66
b64-55 守破離 fruit edd3b9 242834 697d43 df755e f5a478
b65-56 玉川 wave 813826 f0d8b0 d88540 efb642 3b2524
b66-57 日日 moon eee7d6 163f39 659482 c64129 cac848
b67-58 赤ポン fruit a32e33 f5dfb8 52263b e48151 cc5062
b68-59 アルゴ moon 1b2738 f2ebd3 568898 f07f36 ebcb73
b72-60 菊正宗 bloom d6dbd7 142e3e 558598 e54629 fbf0ce
b73-61 仙介 fruit eabbad 132a29 408066 c94838 f3e5bb
b74-62 播州一献 fruit 562b40 f7dfbd ca4d39 f8a849 f18459
b75-63 奥播磨 pine 293829 f1dfb6 b4a651 d6773a 71834f
b81-64 呉春 bloom f9e4cd 331c25 b52638 e88e47 d57b74
b82-65 秋鹿 beast 2b3d5e f4e7c8 698ca9 eb8557 b7d3d3
b84-66 無量山 peak de914d 2e2e35 935243 f6d399 fbd78b
b85-67 黒牛 beast ebe3c9 191c1c 485d45 d33c2b c6ba7e
b86-68 喜楽里 aroma f2bc55 472523 b35823 d64824 ffe2a3
b89-69 不老泉 wave 342323 f4dcb6 986344 df8a42 a1a464
b90-70 笑四季 fruit e1dbb5 243e38 55794b ee7028 fcca57
b91-71 松の司 pine 173b47 eceacb 699f90 ecb63c 072533
b92-72 七本鎗 rice e7dbb2 291f20 8c7c37 c74328 e8ab43
b94-73 吾妻嶺 peak c8492e f9e5c5 e98947 352b31 f6b660
b95-74 WANOTSUKI moon 253450 ffdbc0 a47989 f09779 f8c36d
b96-75 紫宙 bloom 284454 fde9be eea52c ec6031 f9d455
b97-76 山北 peak d7e3be 1b493c 699767 ee884e f4efd9
b98-77 キウイ fruit efd661 183e2e 8bb93e d7592a f4ebbd
b99-78 全麹 rice 5f304b f5e4b8 c49190 ec7456 dab54b
`.trim().split('\n').map(line=>line.split(' '));
const deck = new Map(plates.map(([id,...values],i)=>[id,[i,...values]]));
let serial=0;
const serif="'YuMincho','Yu Mincho','Hiragino Mincho ProN','Noto Serif CJK JP','Noto Serif JP',serif",
      sans="'Helvetica Neue',Helvetica,Arial,'Hiragino Sans','Noto Sans CJK JP',sans-serif",
      roman="Georgia,'Times New Roman',serif";
const {PI,sin,cos,round,sqrt}=Math,rad=PI/180;
const rep=(count,draw)=>Array.from({length:count},(_,i)=>draw(i)).join('');
const P=(d,c,more='')=>`<path fill="${c}" d="${d}"${more}/>`;
const L=(d,c,w=3,more='')=>P(d,'none',` stroke="${c}" stroke-width="${w}"${more}`);
const C=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const E=(x,y,rx,ry,c)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"/>`;
const R=(x,y,w,h,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
const G=(x,y,content,a=0,s=1,t=s)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${s} ${t})">${content}</g>`;
const rotate=(angle,x,y)=>` transform="rotate(${angle} ${x} ${y})"`;
const point=(x,y)=>round(x)+' '+round(y);
const polar=(a,r,x=0,y=0)=>point(x+r*cos(a*rad),y+r*sin(a*rad));
const dot=(x,y,r)=>`M${point(x-r,y)}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0Z`;
const ring=(x,y,r,c,w=4)=>L(dot(x,y,r),c,w);
const spark=(x,y,a)=>`M${x} ${y-a}q0 ${a} ${a} ${a}q${-a} 0 ${-a} ${a}q0 ${-a} ${-a} ${-a}q${a} 0 ${a} ${-a}Z`;
const rays=(n,x,y,inner,outer,offset=0,width=.3)=>rep(n,j=>{
  let a=offset+360*j/n,b=width*360/n;
  return 'M'+polar(a,inner,x,y)+'L'+polar(a-b*.5,outer,x,y)+' '+polar(a+b*.5,outer,x,y)+'Z'
});
const text=(name,x,y,size,color,font=serif,weight=700,k=0)=>`<text x="${x}" y="${y}" fill="${color}" font-family="${font}" font-weight="${weight}" font-size="${size}" text-anchor="middle" letter-spacing="${k}">${name}</text>`;
const vertical=(name,x,y,size,color,gap=5,font=serif)=>rep(name.length,i=>text(name[i],x,y+i*(size+gap)+size*.82,size,color,font));
const cloud=(x,y,s,c)=>G(x,y,P('M0 0H240c12 1 13 9 0 10h-56c-8 0-9 10-1 10h94c14 1 12 10-1 10H63c-12 0-12-10 0-10h52c8 0 9-10 1-10H1C-8 9-11 1 0 0Z',c),0,s);
const leaf=(x,y,s,a,c,k)=>G(x,y,P('M0 0Q-51-49 0-125Q58-58 0 0Z',c)
  +P('M-3 2Q5-70-1-110Q11-63 3 0ZM1-46L-19-76L0-55L18-86ZM0-69L13-96L1-75ZM0-25L-20-52L1-32L21-60Z',k),a,s);
const vein=(x,y,s,a,c,k)=>G(x,y,P('M0 3Q-37-14-3-68Q33-37 0 3Z',c)+P('M-2 4L-4-57L2 3Z',k),a,s);
/* 印刷面の細い掠れ。すべての版に同じ小さな繊維を散らす。 */
function seed(n) {return max=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)*(max||1)}
const fibre=(()=>{let rand=seed(971);
  const dust=()=>rep(95,j=>`M${point(rand(109),rand(127))}l${1+round(rand(j%9?3:13))} ${j%2?1:-1}l-2 ${j%3?1:2}Z`);
  return P(dust(),'#fffff0',' opacity=".26"')+P(dust(),'#211709',' opacity=".15"')
})();
window.labelArt=function(bid){
 const plate=deck.get(bid);
 if(!plate) return '';
 const [i,name,scene,...colors]=plate, [b,k,m,a,w]=colors.map(c=>'#'+c);
 const id='kiz'+(++serial).toString(36)+'_',rand=seed(9137*(i+1));
 let defs='',count=0,art='';
 function clip(path,content){
   const cid=id+(++count);
   defs+=`<clipPath id="${cid}"><path d="${path}"/></clipPath>`;
   return `<g clip-path="url(#${cid})">${content}</g>`;
 }
 function title(x,y,size,c=k,gap=4,font=serif){return vertical(name,x,y,size,c,gap,font)}
 function head(x,y,size,c=k,space=5,font=serif){return text(name,x+space/2,y,size,c,font,700,space)}
 function stamp(x,y,s=1,c=a,cut=b){
   return G(x,y,P('M-19-17L16-18L18-14L19 17L-17 19L-19 14Z',c)+ring(0,0,12,cut,3)+C(0,0,5,cut),-4,s)
 }
 function snow(n,x,y,width,height,c,min=2,r=3){return P(rep(n,()=>dot(round(x+rand(width)),round(y+rand(height)),min+round(rand(r)))),c)}
 function glint(n,x,y,width,height,c){return P(rep(n,()=>spark(round(x+rand(width)),round(y+rand(height)),5+round(rand(9)))),c)}
 function lines(n,x,y,width,step,c,t=2){return L(rep(n,j=>'M'+point(x,y+step*j)+'h'+width),c,t)}
 if(scene==='moon'){
   const tide=(y,c,angle)=>L(rep(13,j=>`M-10 ${y+j*13}q52 ${angle} 104 0t104 0t104 0t104 0`),c,5);
   const glitter=(x,y,r,c)=>P(rep(18,j=>{let d=round((r-j*4)*(.5+rand(.6))),u=round(x+rand(24)-12);
    return `M${u-d} ${y+j*10}l${d*2} -2l-7 6l-${d*2} 1Z`}),c);
   if(i===0){
     art=C(121,217,159,w)+C(133,207,125,b)
       +P(rays(26,126,210,82,117,-6,.46),w)
       +C(125,210,61,a)+P(spark(124,210,35),w)
       +cloud(-92,297,.97,k)+cloud(-90,323,.81,k)
       +tide(381,m,13)+glitter(120,373,103,w)
       +title(337,42,76)+stamp(338,330,.96)+P(spark(249,45,14)+spark(217,80,6),k)
   }else if(i===10){
     art=C(299,196,160,a)+C(274,168,115,b)
       +P(rep(26,j=>dot(round(252+rand(117)),round(95+rand(190)),3+j%9)),w)
       +ring(203,172,31,k,5)+ring(294,99,17,k)+ring(315,224,41,m,7)+ring(167,317,27,m,6)
       +tide(369,m,-24)+title(81,43,86,k,10)+stamp(85,339,.92)
   }else if(i===34){
     art=C(200,196,136,w)+C(200,195,108,b)+C(200,193,84,a)
       +P(rays(24,200,196,113,132),b)
       +rep(2,j=>G(200,356,L('M15 16Q-206-26-163-245',k,5)
          +rep(9,u=>{let t=u/9,x=15-442*t+264*t*t,y=16-84*t-177*t*t,angle=Math.atan2(-84-354*t,-442+528*t)/rad+90;
             return vein(x,y,.92,angle+43,j%2?k:m,b)+vein(x,y,.96,angle-34,j%2?m:k,b)
          }),0,j?1:-1,1))
       +cloud(138,230,.74,b)+head(200,473,70)
   }else if(i===57){
     art=R(0,250,400,250,k)+C(199,136,100,a)+C(199,364,100,w)
       +clip(dot(199,364,101),lines(16,80,267,240,13,k,6))
       +text('日',199,169,96,b)+C(199,364,70,w)+text('日',199,396,96,k)
       +R(30,242,338,15,b)+R(30,247,338,5,k)
   }else if(i===59){
     art=C(280,193,166,a)+C(255,174,122,b)+glint(12,128,43,224,251,k)
       +C(231,139,38,w)+ring(313,225,29,m,8)+ring(175,254,15,a,6)
       +text('5.0',230,461,118,w,roman,700,3)+title(64,44,65,k,10)+stamp(67,308,1)
   }else {
     art=C(200,213,169,a)+clip(dot(200,213,170),lines(13,4,211,392,11,b,5))
       +R(0,213,400,170,b)+P('M43 213A157 157 0 0 0 357 213Q176 470 43 213Z',m)
       +C(155,169,75,w)+C(137,150,61,b)
       +P(spark(217,92,12)+spark(271,144,18)+spark(66,53,9),k)
       +lines(1,8,222,384,8,w,4)+glitter(210,232,134,a)
       +head(200,464,49,k,2,roman)
   }
 }
 if(scene==='peak'){
   // 左右の斜面は別版。峰の高さと稜線の向きを一枚ずつ調整する。
   const ridge=(x,y,scale,c,h,z,snowcap=1,reverse=false)=>{
     let flank='M0 0L36 38 46 41 78 86 87 84 116 132 151 151 173 179 189 185 213 210 309 255 472 344V710H-561V357L-314 271 -230 209 -210 204 -166 158 -132 141 -84 84 -68 79 -58 59 -37 49Z';
     const cut=rep(16,j=>{let X=-145+round(rand(264)),Y=round(Math.abs(X)*1.1+rand(105)+38),v=round(X*.55-7),h=round(rand(133)+31);
       return `M${X} ${Y}l${v} ${h}l7 -20Z`});
     const drawing=P(flank,c)+P('M0 0L36 38 46 41 78 86 87 84 116 132 151 151 173 179 189 185 213 210 309 255 472 344L481 484 143 334 105 286 86 271 31 158 43 219 -21 146 -8 97 -18 88Z',h)
       +clip(flank,P(cut,z,' opacity=".55"')+P('M-19 61L-120 190 -80 124 -174 208 -111 117ZM-210 292L-95 174 -142 240 -130 209ZM-22 91L-53 157 -45 143 -107 226ZM15 45L56 106 47 78 123 175 90 115 113 128Z',z))
       +(snowcap?G(0,0,P('M0 0L36 38 46 41 78 86 87 84 110 122 69 87 80 115 31 57 23 55 39 101 3 61 -5 90 -6 49 -29 97 -22 60 -82 140 -64 99 -111 129 -76 89 -98 100 -84 84 -68 79 -58 59 -37 49Z',z),0,snowcap):'');
     return G(x,y,drawing,0,reverse?-scale:scale,scale)
   };
   const pines=(x,y,dy,c,n=14)=>P(rep(n,j=>{
      let h=round(rand(63)+28),width=round(h*.13),X=x+j*26,Y=round(y+j*dy-h);
      return `M${X} ${Y}l${width} ${h}h${-2*width}Z`}),c);
   
   if(i===1){
     art=C(261,189,96,a)+cloud(198,201,1,b)
       +ridge(329,238,.97,m,k,w,.72)+ridge(125,145,1.3,k,m,w,1,true)
       +P('M-5 426Q214 475 405 315V510H-5Z',m)+pines(228,416,-11,m)
       +P('M-5 400Q133 462 414 452V510H-5Z',k)
       +head(198,78,58,k,6)+snow(46,0,325,400,168,w,1,2)
   }else if(i===9){
     art=P(spark(94,94,52)+spark(249,53,11)+spark(291,156,14),a)+snow(30,2,6,291,211,k,1,3)
       +ridge(104,185,1.2,m,w,k,1,true)+ridge(321,329,.89,b,m,w,.73)
       +P('M0 379L34 368 65 380 81 368 109 391 128 386 195 414 256 436 410 450V510H0Z',b)
       +pines(0,392,5,b)+title(342,39,73)+stamp(343,230,.9)
   }else if(i===27){
     art=C(115,124,91,a)+cloud(-120,138,.99,b)+cloud(-107,179,1.2,b)
       +ridge(92,216,1.19,m,k,w,0)+ridge(328,298,1.08,k,m,w,1,true)
       +P('M-2 448Q240 445 420 366V510H-2Z',k)
       +title(314,29,72,k,7)+L('M25 454Q186 453 409 381M-3 471Q235 453 345 421',m,4)
   }else if(i===33){
     art=clip(dot(200,172,142),R(0,0,400,370,w)+lines(28,0,30,400,11,b,3)
       +C(240,128,52,a)+ridge(161,97,1.02,k,m,w,1)+ridge(307,199,.71,m,b,w,.75))
       +P('M14 310H387L197 318Z',k)+head(200,449,101,k,10)
   }else if(i===37){
     art=snow(50,118,10,284,327,w,2,7)+C(290,123,72,a)+cloud(195,103,1,b)
       +ridge(258,202,1.2,m,k,w,1,true)+ridge(75,333,.88,k,m,w,1)
       +P('M0 428Q231 508 400 377V500H0Z',w)+title(60,28,57,k,7)+stamp(61,312,.8,a,k)
       +pines(266,441,-11,w,6)+snow(47,2,241,398,210,w,2,4)
   }else if(i===38){
     art=C(249,181,131,a)+cloud(177,135,.94,w)+cloud(210,160,.85,w)
       +ridge(252,174,1.13,m,b,w,0)+ridge(387,281,.78,b,m,w,0,true)
       +P('M0 307Q241 343 410 421V510H0Z',b)+P('M-8 362Q229 352 416 465L415 477Q201 355-4 384Z',w)
       +P(rep(8,j=>`M-6 ${392+j*17}Q${83+j*12} ${352+j*12} 400 ${486+j*5}Q125 ${365+j*12} -6 ${401+j*17}Z`),m)
       +title(56,28,65,k,13)
   }else if(i===47){
     art=C(200,196,91,a)+lines(7,0,194,400,12,b,3)+ridge(298,195,.83,m,k,b,1,true)
       +ridge(118,238,1.12,k,m,b,1)+P('M0 412Q280 464 410 389V509H0Z',k)
       +P(rep(8,j=>`M${23+round(rand(44))} ${421+j*11}l${round(rand(240)+103)} 3l-30 2Z`),w)
       +head(195,88,68,k,23)
   }else if(i===66){
     art=C(132,165,149,w)+P(rays(38,132,165,81,146,0,.21),b)
       +ridge(64,160,.93,m,b,w,0,true)+ridge(218,222,.83,k,m,b,0)
       +cloud(-45,320,1.16,w)+cloud(28,355,.83,w)
       +P('M-4 424Q221 431 419 308V510H-4Z',k)+pines(134,421,-8,k)
       +title(343,32,66,k,18)+stamp(49,460,.98,w,k)
   }else if(i===73){
     art=C(314,160,178,w)+P(rays(30,314,160,120,179,2,.28),b)
       +ridge(274,106,1.52,a,m,k,1)+ridge(30,364,1.02,m,a,b,0,true)
       +cloud(144,428,1.02,k)+cloud(223,462,.62,k)+title(66,35,74,k,6)
   }else {
     art=C(111,156,93,a)+cloud(-110,156,1.13,b)+P('M0 315L133 212 261 321 411 210V500H0Z',m)
       +ridge(258,215,1.39,k,m,w,1,true)+P('M0 354Q109 393 426 485V515H0Z',k)
       +pines(0,355,10,k)+L('M0 395Q204 413 372 500M0 419Q207 435 313 500M0 449Q157 453 265 500',m,6)
       +title(327,34,76,k,8)+P(spark(236,75,12)+spark(44,43,11),w)
   }
 }
 if(scene==='rice'){
   const ear=(x,y,s,t,c,z,v,f=1)=>{
     let grains='',cuts='';
     for(let j=0;j<10;j++){
       let u=j/10,X=-106*u*u,Y=158*u*u-180*u;
       for(let h of [-1,1]){
         let theta=(-24-100*u+38*h)*rad;
         let pt=(dx,dy)=>point(X+dx*cos(theta)-dy*sin(theta),Y+dy*cos(theta)+dx*sin(theta));
         if(j===0&&h<0)continue;
         grains+='M'+pt(0,0)+'Q'+pt(15,-11)+' '+pt(2,-42)+'Q'+pt(-16,-19)+' '+pt(0,0)+'Z';
         cuts+='M'+pt(-3,-5)+'Q'+pt(-7,-17)+' '+pt(1,-35)+'Q'+pt(-3,-15)+' '+pt(0,-7)+'Z';
       }
     }
     return G(x,y,L('M45 560Q31 194 0 0Q-30-149-122-5',c,5)
       +P('M13 192Q-10 81-116 56Q-10 99 16 240ZM14 256Q27 102 105 66Q45 113 16 294ZM19 410Q-3 164-168 110Q-32 182 23 433Z',v)
       +P(grains,c)+P(cuts,z),t,s*f,s)
   };
   if(i===2){
     art=C(239,188,141,w)+ear(283,143,1.38,11,k,b,k)+ear(351,281,1.3,-10,m,b,m)
       +P('M0 310Q262 331 405 497V510H0Z',k)
       +P(rep(8,j=>`M${j*35-88} 507Q${j*18-14} 353 -12 317Q${j*13+2} 349 ${j*35-116} 507Z`),m)
       +title(61,27,65,k,8)+stamp(40,258,.85)
   }else if(i===15){
     art=P(rays(45,200,257,54,239,0,.26),m)+C(200,249,154,b)
       +ear(27,174,.79,0,w,b,w,-1)+ear(373,174,.79,0,w,b,w)
       +R(0,442,400,58,b)+title(200,131,74,k,15)+stamp(202,389,.94,a,k)
   }else if(i===16){
     art=C(97,279,181,m)+C(97,279,150,b)+ear(177,133,1.27,-11,k,b,k)
       +ear(73,239,1.08,7,w,b,w,-1)+title(332,34,60,k,12)+stamp(332,447,1,a,k)
   }else if(i===24){
     art=C(199,267,148,w)+ear(269,238,1.37,11,k,b,b)+ear(145,299,1.3,8,a,b,b,-1)
       +P('M0 386Q122 446 400 323V501H0Z',m)+snow(34,0,346,400,150,k,1,5)
       +P('M-10 465Q253 467 411 396V502H-10Z',k)+head(200,80,65,k,12)
   }else if(i===72){
     art=C(122,244,173,a)+P(rep(7,j=>`M${-56+j*34} 558l${82+j*2} ${-281-j*21}l3 -36l22 -25l-1 37l-16 29l${-80-j*2} ${276+j*21}Z`),k)
       +title(344,44,73,k,13)+stamp(344,360,1.1)
       +ear(122,368,.83,-19,w,k,w,-1)
   }else{
     art=P(rays(45,55,273,78,349,2,.26),m)+C(69,273,195,b)+C(69,273,181,a)
       +G(87,273,P('M0-134C84-128 93 117 9 137C-89 143-77-129 0-134Z',k)
         +P('M4-115Q-62 13 5 119Q-35 0 4-115Z',w)
         +snow(22,-34,-75,79,152,m,2,3),27,1.12)
       +R(277,0,126,500,b)+title(332,44,84,k,24)+text('12',331,450,56,k,roman,700,2)
   }
 }
 if(scene==='pine'){
   const tuft=(x,y,s,angle,c,cut)=>G(x,y,
     P('M-120 0C-130-16-119-48-88-39Q-86-78-45-68C-24-116 29-113 40-74Q80-89 91-43Q135-52 121 0Z',c)
     +P(rep(26,j=>'M0 5L'+polar(-172+6.55*j,78-9*cos(j/4))+ ' '+polar(-170+6.55*j,70-9*cos(j/4))+'Z'),cut)
     +P('M-26 2Q0-38 26 2Z',c),angle,s);
   const cedar=(x,y,h,t,c,v)=>G(x,y,P('M0 0L29 98 10 88 53 159 29 151 64 222 45 216 91 292 61 282 110 372 15 349 12 480H-7L-11 348 -114 374 -61 281 -89 295 -47 216 -68 224 -31 151 -53 163 -9 86 -26 99Z',c)
      +P('M-4 350L-1 24 7 350Z'+rep(9,j=>{let y=92+j*32,s=16+j*8;return `M0 ${y-42}l-${s} 49l${s} -39l${s} 36Z`}),v),t,h);
   if(i===3){
     art=C(251,143,123,a)+P('M288 504Q161 411 228 317Q273 252 181 218L118 215Q374 205 284 332Q257 397 381 435L411 508Z',w)
       +L('M169 217L269 117M266 275L341 203M198 357L95 302',w,13)
       +tuft(265,119,.89,11,k,b)+tuft(172,224,.82,-6,m,b)
       +tuft(341,219,.88,2,k,b)+tuft(100,308,1.05,-8,k,b)
       +tuft(340,369,.94,7,m,b)+head(165,467,62,k,7)
   }else if(i===50){
     art=C(242,202,146,a)+cloud(177,165,.8,b)+cedar(290,56,1.01,0,k,b)
       +cedar(148,192,.82,0,m,b)+cedar(400,166,.89,0,m,b)
       +P('M0 437Q195 400 404 471V502H0Z',k)+title(60,26,63,k,12)+stamp(60,356,.92)
   }else if(i===51){
     art=C(168,227,116,a)+cedar(195,130,1,9,w,b)+cedar(308,177,.95,11,m,b)
       +cedar(64,223,.73,7,k,b)+cedar(422,288,.64,17,w,b)
       +L(rep(4,j=>`M-17 ${194+j*17}Q107 ${223+j*13} 242 ${163+j*12}T433 ${132+j*18}`),k,3)
       +head(222,92,75,k,20)
   }else if(i===63){
     art=C(105,106,77,a)+cedar(204,51,1.14,0,w,b)+cedar(49,179,1.06,-3,m,b)
       +cedar(358,304,.66,4,m,b)+cedar(123,316,.64,0,b,w)+title(336,32,65,k,7)
   }else {
     art=C(135,248,142,a)+P('M-10 483Q137 300 180 143L151 140Q107 288-15 366ZM81 346L257 259 110 313Z',w)
       +tuft(140,157,1.3,-13,m,b)+tuft(36,278,1.09,-6,k,b)
       +tuft(225,292,.97,4,k,b)+tuft(369,427,1.23,-8,m,b)
       +title(343,31,62,k,8)+stamp(103,427,1,a,b)
   }
 }
 if(scene==='bloom'){
   // 花弁は輪郭・芯・放射状の彫り跡を別々の色で刷る。
   const petal=(n,r,shape,angle=0)=>rep(n,j=>{
     let p=(x,y)=>polar(angle+360*j/n+x*180/n,r*y/100);
     let t='M'+p(0,6)+'Q'+p(-1.4,48)+' '+p(-.79,83);
     if(shape==='cherry') t+='Q'+p(-.71,101)+' '+p(-.22,101)+'L'+p(0,89)+' '+p(.22,101)+'Q'+p(.7,99)+' '+p(.79,83);
     else if(shape==='round') t+='C'+p(-.66,111)+' '+p(.66,111)+' '+p(.79,83);
     else t+='L'+p(0,109)+' '+p(.79,83);
     return t+'Q'+p(1.4,49)+' '+p(0,6)+'Z';
   });
   const flower=(x,y,s,n,c,t,core,shape='point',angle=0)=>{
     let disk=(n>13?32:20),filament=rep(n,j=>dot(round(35*cos(2*PI*j/n)),round(35*sin(2*PI*j/n)),3));
     return G(x,y,P(petal(n,98,shape),c)+P(rays(n,0,0,88,14,0,.32),t)
       +P(rays(n,0,0,67,20,210/n,.1),t)
       +C(0,0,disk,core)+C(0,0,9,t)
       +P(filament,core),angle,s)
   };
   if(i===4){
     art=leaf(195,348,1.57,124,k,b)+leaf(178,319,1.48,217,k,b)
       +flower(136,266,1.73,8,m,b,a,'round',-20)
       +flower(137,267,.98,8,w,b,k,'round',2)
       +flower(33,31,.67,8,w,b,m,'round')
       +title(333,34,80,k,8)+stamp(349,355,1,m,b)
   }else if(i===22){
     art=P('M-5 400Q139 311 168 121Q172 246 145 303Q187 275 277 274Q90 333 38 430L-5 468Z',k)
      +flower(107,161,1.27,5,m,b,k,'cherry',-14)
      +flower(236,322,1.04,5,w,m,m,'cherry',-45)
      +flower(43,440,.67,5,a,b,k,'cherry')
      +vein(282,434,.74,146,m,b)+vein(235,83,.54,19,w,b)
      +title(339,36,68,k,7)+stamp(357,449,.8)
   }else if(i===32){
     art=flower(201,228,1.79,5,m,b,a,'round',-18)
       +flower(201,228,1.36,5,w,m,k,'round',-18)
       +flower(201,228,.54,5,a,w,w,'round',-18)
       +head(200,474,70,k,15)
   }else if(i===40){
     art=flower(316,305,1.88,11,m,b,w,'round',11)+flower(317,307,1.43,9,w,b,m,'round')
       +flower(314,302,.91,7,m,b,a,'round',6)+flower(317,304,.55,6,a,b,k,'round',24)
       +flower(215,49,.62,7,w,b,a,'round',27)
       +title(68,42,70,k,11)+stamp(68,420,1)
   }else if(i===48){
     art=flower(200,193,1.71,22,m,b,k,'round',4)
       +flower(200,193,1.37,22,k,b,m,'round',13)
       +flower(200,193,.87,22,m,b,k,'round',4)
       +flower(200,193,.59,15,a,b,k,'round',9)
       +head(200,462,84,k,18)
   }else if(i===53){
     art=G(141,248,rep(3,j=>G(0,0,P('M0-177A177 177 0 0 1 174 32Q161-86 80-71Q15-62 29 18Q-69-65 0-177Z',[m,k,w][j])
       +P('M13-153Q-37-87 13-9Q-24-70 13-153ZM24-151Q3-121-1-64Q10-113 24-151Z',b),120*j)))
       +flower(148,237,.51,7,a,b,k)
       +title(343,31,71,k,12)+stamp(337,421,1.1)
   }else if(i===60){
     art=flower(124,253,1.92,20,k,b,w,'round')
       +flower(124,253,1.5,20,m,b,k,'round',9)+flower(124,253,.8,20,w,b,m,'round')
       +flower(124,253,.54,17,a,b,k,'round')
       +title(343,28,67,k,6)+stamp(344,424,.96)
   }else if(i===64){
     art=P('M0 20Q246 126 294 340Q257 201 84 119L139 244Q93 149 37 119L-5 121Z',k)
       +flower(86,219,1.12,5,m,b,k,'round',-18)+flower(208,115,.88,5,w,b,k,'round',7)
       +flower(304,293,.93,5,m,b,a,'round',-18)
       +head(200,470,84,k,25)
   }else{
     art=flower(91,227,1.91,26,m,b,k,'point',3)
       +flower(91,227,1.65,26,w,b,m,'point',9)
       +C(91,227,92,b)+C(91,227,79,a)
       +P(rep(76,j=>{let t=j*2.399963,r=8*sqrt(j);return dot(round(91+r*cos(t)),round(227+r*sin(t)),4)}),b)
       +title(338,35,72,k,16)+stamp(339,251,.89)
       +L(rep(5,j=>`M-10 ${432+j*16}q44 -40 107 -16t112 0t113 0t116 0`),k,4)
   }
 }
 if(scene==='fruit'){
   const apple=(x,y,s,t,c,u,v)=>G(x,y,
     P('M-1-70C-108-130-135-16-82 64Q-51 111-8 86C43 104 74 94 97 17C134-67 65-126-1-70Z',c)
     +P('M-20-62L-3-69Q-11-113 28-136L39-126Q0-118 1-66L30-76L6-55Z',u)
     +leaf(1,-102,.71,-65,u,c)
     +P('M-72-14Q-83-42-58-56C-39-70-34-54-56-36L-68-14ZM-69 2Q-64 14-70 22Q-84-1-69 2Z',v)
     +L(rep(6,j=>`M${67+j*5} ${26-j*10}Q71 65 ${31-j*9} ${72+j*2}`),u,2),t,s);
   const citrus=(x,y,s,t,n,c,u,v)=>G(x,y,C(0,0,112,c)+C(0,0,97,v)+P(rep(n,j=>{
     let step=360/n,off=step*j,p=(a,r)=>polar(off+step*a,r);
     return 'M'+p(.2,14)+'L'+p(.045,79)+'Q'+p(.03,91)+' '+p(.28,91)+'Q'+p(.65,94)+' '+p(.87,88)+'Q'+p(.97,86)+' '+p(.949,77)+'L'+p(.78,14)+'Q'+p(.48,2)+' '+p(.2,14)+'Z';
   }),c)+P(rays(n,0,0,22,79,160/n,.056),v)+P(rep(n,j=>{let theta=(j+.72)*2*PI/n;return dot(round(cos(theta)*63),round(sin(theta)*63),3)}),u),t,s);
   const bunch=(x,y,s,t,c,u,v)=>G(x,y,
     P('M-73-97Q-32-89 3-100Q46-128 88-107Q49-113 12-87L14-43H-2L-4-83Q-40-71-73-97Z',u)
     +leaf(1,-84,1.05,59,u,b)
     +rep(10,j=>{let [x,y]=[[-55,-48],[2,-53],[57,-39],[-70,2],[71,8],[-23,-2],[29,0],[-40,50],[21,48],[-7,97]][j];return C(x,y,33,b)+C(x,y,30,j%5?c:v)
       +P(`M${x-21} ${y-3}q3 -20 20 -18l-4 7q-10 -2 -16 11Z`,b)
       +P(`M${x+9} ${y+22}q14 -4 15 -20q-6 13 -15 20Z`,u)
     }),t,s);
   if(i===5){
     art=C(128,302,163,m)+clip(dot(128,302,163),
       L(rep(15,j=>`M${j*32-236} 110q80 163 326 366M${j*32+25} 105q-82 221-263 364`),w,3))
       +P('M110 147L120 88Q158 87 223 38L213 27Q119 78 38 66L36 81L103 90L95 153Z',k)
       +G(276,384,P('M-115-50Q8 205 128-47Q6 2-115-50Z',k)
         +P('M-99-43Q0 176 112-41Q6 1-99-43Z',w)
         +P('M-70-33Q4 102 89-35Q22-9-70-33Z',a),-26,1.19)
       +title(332,39,79,k,16)+stamp(331,256,1)
   }else if(i===6){
     art=C(112,266,163,w)+apple(113,272,1.37,-6,m,k,b)
       +title(340,27,63,k,8)+stamp(339,361,1,a,b)
       +ring(43,49,18,a,5)+ring(245,98,24,k,4)+C(257,447,15,a)+C(68,472,9,k)
   }else if(i===8){
     art=bunch(199,212,1.25,8,m,k,a)+head(203,463,92,k,3,roman)+stamp(58,75,1,a,b)
   }else if(i===17){
     art=C(83,151,101,m)+leaf(56,116,.97,88,k,b)+P('M86 84Q95 47 44 31L37 46Q72 56 77 84Z',k)
       +citrus(251,236,1.51,11,9,a,k,w)
       +P('M-3 355Q260 442 407 340V509H-3Z',b)
       +L('M-8 354Q191 419 414 337M-8 368Q191 433 414 351',k,3)
       +head(205,470,68,k,18)
   }else if(i===30){
     art=apple(193,233,1.45,9,a,k,b)+glint(3,328,39,54,106,m)+head(199,467,76,k,23)
   }else if(i===45){
     art=G(196,253,
       P('M-15-140Q-7-171 34-181L41-169Q3-162-8-126Z',k)
       +leaf(-4,-148,.94,-67,m,b)
       +P('M-47-108C-54-72-51-59-93-8C-163 82-86 130 1 126C124 126 141 39 90-18Q47-64 43-107C39-158-38-151-47-108Z',a)
       +P('M-20-140Q34-151 44-94Q54-45 87-23C142 30 136 110 29 124Q96 84 72 26Q62-7 36-54Q14-132-20-140Z',m)
       +P('M-76 12Q-42-30-46-9Q-77 30-69 63Q-101 49-76 12Z',k)
       +snow(31,-42,-21,102,118,b,1,2)
       +L(rep(9,j=>`M${66+j*5} ${-15+j*4}q43 87 -${66-j*5} ${120-j*5}`),b,2),12,1.19)
       +head(203,467,73,k,3,roman)+stamp(346,68,1,a,b)
   }else if(i===54){
     art=L('M119 243Q186 139 274 52Q213 222 264 322',k,9)
       +leaf(266,69,1.47,-83,m,k)+leaf(261,65,1.26,165,m,k)
       +rep(2,j=>G(j?256:125,j?350:267,P('M0-74C-81-112-132 23-35 81C73 134 165-82 34-85Z',j?a:w)
         +P('M-54-10Q-41-53-9-43Q-47-66-65-24ZM47 55Q78 24 83-23Q94 8 47 55Z',k)
         +L('M-19-77Q0-55 40-79',b,6),j?-13:26))
       +title(344,45,69,k,13)+stamp(46,438,.94)
   }else if(i===55){
     art=leaf(224,346,1.51,-87,m,b)+leaf(202,334,1.34,107,m,b)
       +G(197,206,P('M-4-117C-29-72-154-68-134 44C-128 91-62 137-1 109C47 142 130 113 139 39C144-40 33-85-4-117Z',a)
       +P('M-4-117C34-60 106-48 98 37C92 94 63 116 7 113Q137 146 141 29C138-59 25-78-4-117Z',w)
       +P('M-58 100C17 94-19-37 2-85C-6-18 53 127-58 100ZM-111 3Q-102-39-61-44Q-95-29-100 4Z',b),8,1.26)
       +head(200,466,75,k,10)
   }else if(i===58){
     art=bunch(152,213,1.31,-12,m,k,a)
       +R(285,0,115,500,b)+title(342,35,73,k,12)+stamp(346,315,1,k,b)
       +L(rep(4,j=>`M-13 ${459+j*14}q55 -22 112 0t104 0t103 0t104 0`),a,6)
   }else if(i===61){
     art=G(159,246,
       P('M-173 0A173 173 0 0 0 173 0Z',k)+P('M-157 0A157 157 0 0 0 157 0Z',w)+P('M-138 0A138 138 0 0 0 138 0Z',a)
       +rep(9,j=>G(0,0,P('M-4 99Q-3 120 6 109Q12 100 0 79Z',k),j*18-72))
       +rep(5,j=>G(0,0,P('M-4 41Q-3 63 6 52Q12 47 0 29Z',k),j*32-64)),25,1.27)
       +G(145,172,P('M-143 0A143 143 0 0 1 143 0Z',m)
       +P(rep(7,j=>`M${-121+j*37} 0Q${j*24-116} -92 0 -142Q${j*24-99} -100 ${j*37-108} 0Z`),k),25,.96)
       +title(342,32,68,k,13)+stamp(342,259,1)
   }else if(i===62){
     art=C(285,158,108,a)+C(165,339,83,w)+G(248,292,
       P('M-94-59C-86-126 73-113 96-65C114-2 42 131-3 129C-47 128-108 17-94-59Z',m)
       +P('M0-91Q62-128 95-101L45-85 64-52 6-72 -43-55 -30-84 -79-104 -14-97 -20-137 -1-143Z',k)
       +P(rep(6,j=>rep(6-Math.floor(j/2),u=>{let x=(u-2.5+.5*Math.floor(j/2))*(j>2?22:28),y=j*26-38;return `M${x} ${y}q10 -8 2 15Z`})),k),-24,1.14)
       +title(59,31,59,k,9)
   }else if(i===70){
     art=leaf(199,111,1.2,-66,k,b)+leaf(208,122,.87,41,m,b)+citrus(195,244,1.41,-3,10,a,k,w)
       +head(198,474,66,k,19)+stamp(347,69,.9)
   }else{
     art=G(155,215,C(0,0,171,k)+C(0,0,161,m)
       +P(rays(63,0,0,31,156,0,.35),w)+P(rays(56,0,0,142,42,1,.30),b)
       +E(0,0,43,63,w)
       +P(rep(35,j=>{let t=j*2*PI/35,r=j%2?80:99;let pointOn=(a,v)=>point(v*cos(a),1.19*v*sin(a));
         return 'M'+pointOn(t,r-18)+'Q'+pointOn(t+.14,r+5)+' '+pointOn(t,r+7)+'Q'+pointOn(t-.14,r+5)+' '+pointOn(t,r-18)+'Z'}),k)
       +P(rep(42,j=>dot(round(cos(j)*133),round(sin(j)*133),2)),k),37,.96,1.13)
       +head(200,475,77,k,18,sans)+stamp(346,56,1.1)
   }
 }
 if(scene==='foam'){
   const orb=(x,y,r,v,t)=>G(x,y,C(0,0,100,v)+P('M-77-6C-85-60-29-98 16-81Q-52-73-77-6ZM24 82Q62 63 79 10Q81 61 24 82Z',t)+C(-51,-40,8,t),0,r/100);
   const fizz=(x,y,s,c,z)=>G(x,y,
     P(dot(20,0,11)+dot(111,106,19)+dot(-70,197,26)+dot(-18,311,37)+dot(-32,48,28)+dot(51,400,21),c)
     +L(dot(23,122,43)+dot(108,235,51)+dot(-62,249,16)+dot(97,348,26)+dot(82,16,13),z,7)
     +P(spark(45,225,39)+spark(-82,119,11)+spark(71,67,20)+spark(22,362,18),z),0,s);
   if(i===19){
     art=fizz(92,33,.91,m,k)+orb(112,145,33,w,m)+orb(63,290,58,w,k)+orb(229,402,62,m,w)
       +orb(311,377,21,a,w)+orb(352,459,10,k,w)
       +title(326,41,87,k,19)+stamp(327,307,.97)
   }else if(i===20){
     art=ring(97,326,180,m,52)+ring(235,183,148,k,17)
       +C(232,325,57,w)+C(232,324,38,a)+C(65,77,29,m)+C(61,212,11,k)
       +R(270,0,130,500,b)+title(337,28,64,k,5)
       +text('02',332,450,72,k,roman,700)
   }else if(i===28){
     art=orb(188,200,140,m,k)+orb(158,192,104,b,w)+orb(127,179,61,a,k)
       +C(320,92,23,w)+ring(346,237,36,k,5)+C(57,48,9,a)
       +P(spark(62,113,39)+spark(344,41,12)+spark(283,326,39),k)
       +head(199,467,92,k,25)
   }else if(i===44){
     art=G(25,-19,fizz(96,51,.85,k,m),-19)
       +P('M-20 335Q-23 275 46 305Q124 221 167 277Q265 174 321 247Q385 216 432 169L436 485H-16Z',m)
       +P('M-20 367Q1 290 53 345Q117 277 184 322Q268 247 327 303Q395 273 423 254V501H-12Z',w)
       +orb(257,216,51,b,k)+orb(334,151,23,a,b)+orb(361,32,14,k,b)
       +head(198,446,81,k,1,sans)
   }else if(i===46){
     art=G(25,-20,L(rep(17,j=>`M${180+j*9} -35Q${237+j*18} 69 ${93+j*16} 244T${j*12-116} 570`),m,5))
       +fizz(121,19,1.01,a,k)+orb(62,278,49,k,b)+orb(262,182,36,w,k)
       +text(name,318,462,116,k)+stamp(35,41,.86,a,b)
   }else{
     art=orb(260,309,172,m,k)+orb(217,329,124,w,b)
       +P('M0 355Q94 339 186 419T421 397V506H-9Z',k)
       +P('M-5 422Q83 375 190 465Q300 520 414 447V507H-5Z',w)
       +orb(253,282,68,b,k)+orb(332,71,38,w,k)+orb(190,126,23,a,b)
       +P(spark(198,42,19)+spark(355,211,15)+spark(252,277,43),k)
       +title(70,36,80,k,8)+stamp(49,293,.9)
   }
 }
 if(scene==='wave'){
   const swell=(x,y,s,f,t,c)=>G(x,y,P('M-259 121C-151 132-129 11-50-31C15-68 90-43 100 0Q80-12 63 6Q82 9 86 28Q57 4 39 27Q47 31 46 42Q30 31 23 46Q6 71 45 90Q90 112 146 77L216 162H-273Z',t)
     +P('M-270 134Q-172 156-83 35Q-38-30 31-21C-91 16-22 146 138 94L217 179H-267Z',c)
     +P(rep(5,j=>`M${-206+j*33} 148Q${-160+j*37} ${115+j*8} ${-103+j*19} ${44+j*12}Q${-156+j*37} ${115+j*8} ${-195+j*33} 148Z`),b)
     +P(dot(83,-35,6)+dot(28,-63,5)+dot(59,-57,8)+dot(-66,-36,4)+dot(108,-15,9),t),0,s*f,s);
   const current=(x,y,h,s,c)=>G(x,y,P(rep(11,j=>`M${-90+j*23} -160Q${271+j*16} 24 ${94+j*21} 182T${10+j*18} 501Q${-76+j*18} 354 ${108+j*21} 176T${-98+j*23} -160Z`),c),h,s);
   if(i===14){
     art=C(271,232,97,a)+lines(6,141,251,306,13,b,4)
       +text('OCEAN',201,92,77,k,roman,700,2)+text('99',84,214,101,w,roman)
       +swell(182,321,1.83,1,k,m)+swell(341,424,1.11,-1,w,b)
       +L('M-3 473Q61 450 132 477T313 458T418 439',k,5)
   }else if(i===23){
     art=C(244,196,130,a)+current(-23,89,5,1,k)+current(68,71,-3,1,m)
       +R(0,375,400,131,b)+head(199,470,77,k,8)
       +P('M-1 374H410L345 386L0 377Z',k)
   }else if(i===41){
     art=C(95,132,84,a)+cloud(-50,145,.79,b)
       +P('M-3 242Q84 140 191 214L252 182 411 246V510H-2Z',w)
       +P('M-2 229Q165 276 218 223Q282 197 414 266V517H-3Z',m)
       +P('M38 506Q458 377 167 338Q-12 272 180 244Q85 276 204 304Q545 355 265 510Z',b)
       +L(rep(6,j=>`M${87+j*24} 511Q${460+j*19} ${369-j*5} ${162+j*6} ${333-j*4}Q${7+j*8} 273 184 244`),k,3)
       +title(337,34,71,k,10)
   }else if(i===56){
     art=C(45,200,156,w)+C(45,200,126,a)+ring(45,200,99,b,5)
       +swell(129,268,1.25,1,k,m)+swell(360,361,1.35,-1,k,w)
       +swell(143,405,1,1,a,b)+title(336,36,83,k,15)+stamp(336,256,.88,k,b)
   }else{
     art=C(137,181,126,m)+P(rays(39,137,181,39,127),b)
       +G(137,425,rep(2,j=>G(0,0,L(rep(7,u=>`M-12 ${104+u*9}C-8 ${-126-u*28} ${61+u*18} ${-187-u*24} ${93+u*11} ${-34+u*11}`),j?w:k,5),0,j?-1:1,1)))
       +P(dot(156,148,22)+dot(213,59,12)+dot(84,80,9)+dot(244,188,15),a)
       +title(340,36,69,k,13)+stamp(343,339,.9)
   }
 }
 if(scene==='beast'){
   const stag=(x,y,s,flip,c,v,z)=>G(x,y,
     // 枝角、耳、横顔
     P('M-23 7Q-72-35-80-79Q-132-79-149-136Q-121-87-85-93Q-118-151-69-210Q-91-157-82-130Q-51-140-46-177Q-42-139-78-116Q-70-58-29-42Q-38-81-23-106Q-31-41-8-26L-5 4Z',c)
     +P('M-23-17Q-26-59 16-87Q50-120 24-183Q58-151 36-100Q91-147 77-194Q99-152 74-119Q113-130 128-162Q114-113 68-105Q44-78 18-66Q43-56 69-74Q60-48 9-51Q-6-45-7-10Z',c)
     +P('M-25-6Q-35-62-105-52Q-75 7-35 6Q-55 51-105 79Q-148 106-134 203L89 212Q-6 127 1 61L32 54Q52 65 82 49L84 36L33 4Q23-29-25-6Z',c)
     +P('M-44-8L-85-43Q-42-34-44-8ZM-31 38Q-55 109-11 167Q-65 131-31 38ZM-62 82Q-79 107-70 150Q-98 119-62 82ZM10 13Q23 4 31 15Q23 27 10 13Z',v)
     +C(22,15,4,c)+P('M69 34L83 38L79 47L64 39Z',v)
     +P('M5 44Q52 50 62 46Q46 53 5 44Z',v)
     +P(dot(-91,104,5)+dot(-105,122,5)+dot(-91,146,6)+dot(-119,157,5)+dot(-106,184,5),z),0,flip*s,s);
   if(i===21){
     art=C(148,236,138,a)+stag(153,289,1.16,1,k,b,w)+title(334,41,81,k,16)+stamp(333,267,1,w,k)
       +P('M0 478Q195 453 400 395V509H0Z',k)+vein(314,437,1.53,23,m,b)
   }else if(i===52){
     art=C(302,233,168,w)+stag(278,279,1.15,-1,k,b,w)+title(66,33,72,k,10)+stamp(70,229,1,m,b)
       +P('M0 422Q187 485 403 450V504H-1Z',m)
       +vein(99,324,.64,-36,m,b)+vein(143,151,.43,29,m,b)
       +vein(23,364,.88,152,w,m)
   }else if(i===65){
     art=C(212,190,159,m)+stag(205,206,.93,1,k,b,m)
       +snow(44,-5,3,411,341,w,2,4)
       +P('M0 372Q183 349 404 341V505H0Z',b)
       +head(204,465,89,k,27)+stamp(48,74,.93)
   }else if(i===29){
     const hex=(x,y,s,c)=>P('M'+rep(6,j=>polar(60*j,s,x,y)+' ')+'Z',c);
     art=G(200,199,L('M0 110Q43 152 1 182Q7 166-12 134',k,9)
       +rep(2,j=>G(0,0,
         P('M69-87Q154-143 175-12Q153-68 83-43ZM70 67Q118 49 149 121Q108 92 62 113Z',k)
         +P('M96-92Q150-112 163-52Q132-100 96-92ZM95 82Q125 86 135 105Z',m),0,j?-1:1,1))
       +P('M-12-84Q-53-168-4-169Q50-173 15-80Z',k)+C(-16,-146,4,b)+C(15,-146,4,b)
       +E(0,0,117,136,b)+E(0,0,108,128,m)
       +clip('M0-122A103 122 0 1 1-.1-122Z',hex(0,0,57,a)+rep(6,j=>hex(round(cos((30+j*60)*rad)*107),round(sin((30+j*60)*rad)*107),57,k)))
       +hex(0,0,43,b)+hex(0,0,29,w)+hex(0,0,15,b),-17,.99)
       +head(200,463,84,k,23)
   }else{
     art=C(200,214,145,a)
       +G(200,239,rep(2,j=>G(0,0,P('M-53-78Q-172-83-163-167Q-224-77-92-35Q-162-73-186-38Q-158 12-82-9L-61 69L-42 85H0V-82L-21-97L-22-85L-51-104Z',k)
          +P('M-79-8L-33 9L-47 18ZM-135-71Q-187-77-169-139Q-172-98-135-71ZM-80-33L-160-43Q-114-22-80-33Z',b)
          +C(-48,10,4,k),0,j?-1:1,1))
         +P('M-56 54Q0 34 58 54L70 98L44 117H-40L-67 97Z',k)
         +P('M-45 67Q0 53 45 67L54 91Q0 109-55 91Z',b)
         +P('M-37 71L-13 89Q-50 86-37 71ZM37 71L13 89Q50 86 37 71Z',k)
         +P('M-2-31L6 53H-4Z',b))
       +head(200,465,86,k,21)
   }
 }
 if(scene==='bird'){
   const plover=(x,y,s,t,c,h)=>G(x,y,P('M-113-83Q-50-96-13-7Q45-104 113-74Q55-41 48 3Q36 27 13 27L-1 50L-28 27Q-47 24-56-14Q-64-56-113-83Z',c)
     +P('M-92-76Q-57-76-29-28Q-55-65-92-76ZM33-12Q55-62 93-68Q61-56 33-12Z',h)
     +P('M-9 7L14 8L-1 30Z',h)+C(-19,1,4,h)+C(16,1,4,h),t,s);
   if(i===36){
     art=C(118,185,138,a)+G(143,235,
       P('M-21 47Q-40-42-173-117Q-163-76-121-51L-157-59Q-146-33-90-8L-146-20Q-111 7-47 32L-118 21Q-92 43-17 65Z',m)
       +P('M-20 53C47-52 98 63 96-39L85-93L135-124L80-110Q57-117 51-96Q41-51 71-4Q16-61 6-194L-21-158Q-30-79-2-19Q-66-97-48-143Q-96-94-47-2L-100-74Q-115-30-20 53Z',k)
       +P('M-20 49Q-55 128-158 145Q-3 146 50 13Q0 140-66 179Q25 131 74 12Q43 129-4 225Q82 151 94-28Q72 36-20 49Z',k)
       +P('M65-88Q31-33 72-23L82-36ZM-26 19Q-82-43-67-97Q-63-32-26 19ZM-15 7Q-35-62-8-162Q-21-62-15 7Z',b)
       +C(72,-97,5,b)+P('M54-101L34-139 73-112Z',m),-7,1.1)
       +title(338,36,73,k,14)+stamp(346,248,.94)
       +cloud(137,419,.97,m)
   }else{
     art=C(251,154,124,a)+plover(268,151,.91,19,k,b)+plover(140,312,.61,-16,k,b)
       +plover(353,309,.44,8,k,b)
       +P('M-5 394Q98 348 192 391T406 381V501H-5Z',w)
       +L(rep(7,j=>`M-5 ${394+j*18}Q98 ${348+j*18} 192 ${391+j*18}T406 ${381+j*18}`),m,5)
       +title(59,29,61,k,7)
   }
 }
 if(scene==='aroma'){
   const steam=(x,y,s,c)=>G(x,y,P(rep(5,j=>`M${j*24} 0C${-174+j*36} -139 ${151+j*23} -172 ${65+j*16} -311Q${138+j*36} -262 ${24+j*31} -143Q${-53+j*22} -53 ${j*24} 0Z`),c),0,s);
   if(i===7){
     art=C(134,207,133,m)+steam(45,323,.92,w)
       +G(151,370,P('M-151-37Q-137 62-42 78V104H52V78Q143 55 151-37Z',k)
         +E(0,-37,151,24,w)+E(0,-28,132,14,a)
         +P('M-132-9Q-108 41-67 55Q-116 33-132-9ZM-99 10Q-44 19-14 12Q-29 28-99 10Z',b))
       +title(327,45,80,k,14)+stamp(333,259,.92)
   }else if(i===35){
     art=G(130,219,rep(8,j=>G(0,0,P('M-4 19Q-69-61 2-151Q58-44 6 19Z',m)
        +P('M0-19Q-33-44 3-134Q39-41 0-19Z',b)+E(0,-70,9,26,a),j*45+19))
        +C(0,0,22,k)+C(0,0,12,w),-4,1.15)
       +title(336,30,61,k,9)+text('04',331,458,70,a,roman,700)
       +leaf(148,409,.97,238,k,b)+leaf(134,414,.83,99,w,b)
   }else if(i===42){
     art=P('M142 122Q166 25 304 19Q201 41 163 118Z',k)+leaf(186,58,1.16,-81,m,b)
       +leaf(177,68,1.15,133,k,b)
       +G(154,223,rep(4,j=>rep(4-j,u=>G((u-(3-j)/2)*45,-j*44,
          P('M0 15Q-59 80 3 119Q65 74 0 15Z',j%2?m:k)+P('M-2 38L-12 79 0 70 15 78Z',b),10*(1-u),1.3)))
          +vein(0,102,1.21,180,k,b),-12,1.04)
       +title(336,72,83,k,12)+stamp(347,312,.97)
   }else if(i===43){
     art=G(215,380,L('M0 0Q13-210-34-296',k,6)
       +rep(4,j=>leaf(j*2,-56*j,.99,-63+j*10,m,b)
         +leaf(-j*4,-53*j-27,.86,52-j*10,w,b)),-9,1.08)
       +P(rep(12,j=>dot(round(251+40*cos(2.4*j)+j*1.2),round(115+j*7.7),13+round(rand(8)))),a)
       +P(dot(291,116,6)+dot(220,122,7)+dot(273,174,6)+dot(247,198,6),b)
       +head(200,467,87,k,3,roman)
   }else{
     const hex=(x,y,s,c)=>P('M'+rep(6,j=>polar(60*j,s,x,y)+' ')+'Z',c);
     art=G(129,200,rep(10,j=>{
       let x=j%3*88-96,y=Math.floor(j/3)*100-100+(j%3?0:50);
       return hex(x,y,56,j%3?m:k)+hex(x,y,43,j%2?w:a)
     }),0,1.00)
       +P('M-2 279L33 299L76 274L121 300L165 274L208 300L258 272L293 280V510H-2Z',b)
       +P('M170 318Q162 370 136 395C76 482 246 496 201 402Q177 368 170 318Z',a)
       +P('M143 407Q128 433 160 451Q141 431 143 407Z',w)
       +title(332,29,72,k,11)+stamp(336,333,.92)
   }
 }
 if(scene==='type'){
   if(i===11){
     art=P(rep(100,j=>dot(37+36*(j%10),35+36*Math.floor(j/10),13)),m)
       +C(361,359,13,a)+text('99',193,323,291,k,roman,700,-14)
       +text('麹',99,468,74,k)+text('％',308,466,65,k,sans)
   }else if(i===12){
     art=ring(200,273,157,m,3)+P(rays(60,200,273,151,180,6,.35),m)
       +text('6',191,404,390,k,roman,700)+text('No.',102,79,76,k,roman,700)
       +C(192,332,35,a)+C(305,68,24,a)
   }else if(i===13){
     art=P('M76 40H329L327 208H76ZM116 77V171H285V77Z',k,' fill-rule="evenodd"')
       +C(201,124,41,a)+P('M42 236H362V264H42Z',a)
       +text('万',200,444,174,k,serif,700)
       +stamp(69,461,.91)
   }else if(i===18){
     art=G(200,209,rep(12,j=>ring(round(sin(j)*6),round(cos(j)*2),160-j*10,j%4?m:a,j%4?3:6)),13,1.05)
       +R(0,178,400,97,b)+text('2023',198,256,103,k,roman,700,9)
       +head(200,466,67,k,22)
   }else if(i===25){
     art=G(175,249,R(-238,-137,479,274,m)+lines(15,-244,-123,488,17,b,4),-33)
       +R(71,34,258,432,b)+R(79,43,242,410,k)+R(85,49,230,398,b)
       +title(194,59,81,k,14)+stamp(271,397,.84)
   }else if(i===26){
     const cube=(x,y,s,t)=>G(x,y,
       P('M-105-58L6-106 107-63 9-13Z',k)+P('M-105-47L3 0 4 111 -104 61Z',w)
       +P('M15-1L106-51 105 52 16 111Z',m)+P('M-87-26L-45-9 -87 33ZM89-23L86 46 39 76Z',b)
       +P('M-12-46L15-79 48-59 12-35Z',w),t,s);
     art=cube(260,139,1.05,12)+cube(99,271,.98,-15)
       +P(spark(70,68,43)+spark(318,316,55)+spark(251,279,19),a)
       +head(200,462,53,k,4)
   }else{
     art=P('M0 33L400 474 400 338 0 15ZM400 39L0 383V499L400 71Z',a)
       +C(200,231,134,b)+C(200,231,123,a)+C(200,231,107,b)
       +title(204,128,91,k,14,sans)+text('+15',201,459,80,k,sans,800,2)
   }
 }
 return `<svg xmlns="http://www.w3.org/2000/svg" lang="ja" viewBox="0 0 400 500" width="100%" style="width:100%;height:auto;display:block;letter-spacing:0;font-style:normal;text-transform:none;overflow:hidden;pointer-events:none;user-select:none" aria-hidden="true" focusable="false"><defs>${defs}<pattern id="${id}f" patternUnits="userSpaceOnUse" width="109" height="127">${fibre}</pattern></defs>${R(0,0,400,500,b)}${art}${R(0,0,400,500,'url(#'+id+'f)')}</svg>`;
};
})();
;
const $=(s,r=document)=>r.querySelector(s),all=(s,r=document)=>Array.from(r.querySelectorAll(s)),id=i=>document.getElementById(i)
const plain=(r,s)=>$(s,r)?.textContent.trim()||'',pad=n=>('00'+n).slice(-3)
const art=k=>window.labelArt?.(k)||''
const chapters=all('main>section')
const lists=all('.chapterview article')
const storeKey='shiwa.sake.notes.r1'
const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/青林檎/g,'青りんご').replace(/紫宙/g,'しそら').replace(/しわ町/g,'紫波町').replace(/麴/g,'麹').replace(/苦味/g,'苦み').replace(/甘味/g,'甘み')
const tokens=s=>norm(s.trim()).replace(/(^|\s)第\s*([0-9]+)\s*回?(?=\s|$)/g,' #$2').split(/\s+/).filter(Boolean)
const shelf=new Map()
for(const el of lists){
 const key=el.id,sec=el.closest('section'),label=sec.dataset.label,title=plain(el,'h3'),line=plain(el,'.row')||plain(el,'.rv-over')||plain(el,'.mini')
 let numbers=el.dataset.index?.split(',').map(Number)||[...new Set(all('a[href^="#n"]',el).map(a=>Number(a.hash.slice(2))).filter(Number.isFinite))]
 if(sec.id==='notes')numbers=[Number(el.dataset.i)]
 const sub=sec.id==='notes'?'第'+el.dataset.i+'回':line
 let content=el.dataset.find||el.textContent
 if(sec.id==='notes')content+=' '+plain(el,'.row')
 shelf.set(key,{key,el,title,sec:sec.id,label,numbers,sub,priority:norm(title+' '+sub),search:norm(title+' '+content)})
}
const fits=(o,terms)=>terms.every(w=>/^#?\d+$/.test(w)?o.numbers.includes(Number(w.replace('#',''))):w==='しわ'?/しわ|紫波|志和/.test(o.search):o.search.includes(w))
let fav=new Set(),chosen=[],persist=true
try{fav=new Set(JSON.parse(localStorage.getItem(storeKey)||'[]').filter(k=>shelf.has(k)))}catch{persist=false}
const next=pict.next,up=pict.out,prev=pict.prev
const resultRow=(o,remove=false)=>'<div class="resultrow"><a href="#'+o.key+'"><div><span>'+o.label+'</span>　'+o.sub+'</div><strong>'+o.title+'</strong>'+up+'</a>'+(remove?'<button data-remove="'+o.key+'" aria-label="しおりを外す">'+pict.close+'</button>':'')+'</div>'
function pins(){
 all('[data-pin]').forEach(b=>{let on=fav.has(b.dataset.pin);b.textContent=on?'しおりを外す':'しおり';b.setAttribute('aria-pressed',on)})
 id('pinDot').hidden=!fav.size
 if(!persist)id('savedHelp').textContent='この画面を閉じるまで、しおりを使えます。'
 id('bookmarks').innerHTML=[...fav].reverse().map(k=>resultRow(shelf.get(k),true)).join('')||'<div class="emptyset">'+pict.pin+'<h3>もう一度、読みたいときに。</h3><p>放送回やお酒、随筆などの「しおり」を押すと、このページに残ります。</p><a href="#notes" class="see">各回の学びへ '+next+'</a></div>'
}
const pinBtn=k=>'<button data-pin="'+k+'">しおり</button>'
const cmpBtn=k=>'<button data-compare="'+k+'">比較に加える</button>'
const filters={}
const rack=(k,small=false)=>{
 const o=shelf.get(k),d=o.el
 return '<a href="#'+k+'" class="labelLink"><div class="poster">'+art(k)+'</div><div class="micro">'+plain(d,'.row span')+'　'+$('summary .row',d).lastChild.textContent+'</div><strong>'+o.title+'</strong></a>'
}
id('homeRack').innerHTML=['b95-74','b97-76','b35-33','b94-73','b98-77'].map(k=>rack(k)).join('')
const swatches=['#9dbb37','#ffa88d','#c7ce60','#81709a','#efd044','#a6be87','#f38479','#f89a27','#cee0e4','#a56837','#e0a738','#c6a176','#85bace','#d5d5cc','#839161','#7aaaad','#d7694d']
for(const [k,o] of shelf){
 const el=o.el
 if(o.sec==='notes'){
 const info=$('summary .row',el),cat=info.childNodes[1]?.textContent||''
 el.insertAdjacentHTML('afterbegin','<a class="entryLink" href="#'+k+'"><em>'+pad(el.dataset.i)+'</em><div class="textblock"><div class="micro">'+cat+'</div><strong>'+o.title+'</strong></div><time>'+plain(el,'time')+'</time>'+up+'</a>')
 }else if(o.sec==='sake'){
 el.insertAdjacentHTML('afterbegin',rack(k)+'<div class="toolsRow">'+cmpBtn(k)+pinBtn(k)+'</div>')
 }else if(el.matches('.item')){
 const ii=Number(k.slice(1))
 if(o.sec==='flavor'){
  el.style.setProperty('--taste',swatches[ii])
  $('summary',el).insertAdjacentHTML('afterbegin','<span class="noteShape taste'+ii%5+'" aria-hidden="true"><i></i></span>')
 }
 $('.inside',el).insertAdjacentHTML('beforeend','<div class="toolsRow"><a href="#'+k+'">この項目のリンク</a>'+pinBtn(k)+'</div>')
 }
}
for(const tab of all('.chapterview:has(.filters)')){
 const q=$('input',tab),cat=$('select',tab),a=all('.item',tab),list=$('.catalog',tab)
 let desc=false
 const redraw=()=>{
 let nn=0,terms=tokens(q.value)
 for(let el of a){
 el.hidden=!(fits(shelf.get(el.id),terms)&&(!cat.value||el.dataset.cat.split(' ').includes(cat.value)));if(!el.hidden)nn++
 }
 $('.number',tab).textContent=nn?nn+'件 ／ 全'+a.length+'件':'該当なし。言葉を変えるか、絞り込みをリセットしてください。'
 }
 const reset=()=>{q.value='';cat.value='';redraw()}
 filters[tab.id]=reset;q.oninput=redraw;cat.onchange=redraw;$('.reset',tab).onclick=()=>{reset();q.focus()}
 const sort=$('.order',tab)
 if(sort)sort.onclick=()=>{desc=!desc;sort.textContent=desc?'古い順へ':'新しい順へ';[...a].sort((x,y)=>(desc?-1:1)*(Number(x.dataset.i)-Number(y.dataset.i))).forEach(el=>list.append(el))}
 all('.searches button',tab).forEach(b=>b.onclick=()=>{q.value=b.textContent;cat.value='';redraw()})
 redraw()
}
let current=1
function turn(n){
 current=(n+2)%3+1
 const active=document.activeElement
 all('.jacket').forEach((a,i)=>{a.hidden=i+1!==current;a.classList.toggle('turn',!a.hidden)})
 all('.spine').forEach((a,i)=>a.hidden=i+1===current)
 id('activeNo').textContent='0'+current
 if(active?.classList.contains('spine')&&active.hidden)id('nextCover').focus({preventScroll:true})
}
all('.spine').forEach(b=>b.onclick=()=>turn(+b.dataset.goto))
id('backCover').onclick=()=>turn(current-1)
id('nextCover').onclick=()=>turn(current+1)
let tx,ty
$('.jackets').addEventListener('touchstart',e=>{tx=e.touches[0].clientX;ty=e.touches[0].clientY},{passive:true})
$('.jackets').addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-tx,dy=e.changedTouches[0].clientY-ty;if(Math.abs(dx)>65&&Math.abs(dx)>2*Math.abs(dy))turn(current+(dx<0?1:-1))},{passive:true})
let scope=''
function search(){
 const q=id('seek').value,parts=tokens(q),pool=[...shelf.values()]
 const rank=o=>o.priority===norm(q)?4:parts.some(w=>o.priority.includes(w))?2:1
 const hits=parts.length?pool.filter(o=>fits(o,parts)).sort((a,b)=>rank(b)-rank(a)):[]
 const cats=[...new Set(hits.map(o=>o.sec))]
 if(!cats.includes(scope))scope=''
 id('resultTabs').innerHTML=!parts.length||!hits.length?'':['',...cats].map(k=>'<button data-scope="'+k+'" aria-pressed="'+(scope===k)+'">'+(k?id(k).dataset.label:'すべて')+' <small>'+(k?hits.filter(o=>o.sec===k).length:hits.length)+'</small></button>').join('')
 const res=hits.filter(o=>scope===''||o.sec===scope)
 id('resultCount').textContent=!parts.length?'気になる一語を選ぶか、思い出した言葉を入れてください。':res.length?res.length+'件の記録':'該当する記録がありません。別の言葉でお試しください。'
 id('result').innerHTML=res.map(o=>resultRow(o)).join('')
}
id('seek').oninput=()=>{scope='';search();history.replaceState(null,'','#find?q='+encodeURIComponent(id('seek').value))}
id('resetQ').onclick=()=>{id('seek').value='';id('seek').oninput();id('seek').focus()}
all('.termJump').forEach(a=>{let t=tokens(a.textContent);a.insertAdjacentHTML('beforeend','<sup>'+[...shelf.values()].filter(o=>fits(o,t)).length+'</sup>')})
function renderPick(){
 let pick=id('pick')
 pick.hidden=!chosen.length||(!['sake','detail'].includes(activeSec)||activeSec==='detail'&&!shelf.get(activeKey)?.key.startsWith('b'))
 if(!pick.hidden)id(activeSec).append(pick)
 id('notice').textContent=chosen.length===1?shelf.get(chosen[0]).title+' を選択中。あと一本。':'二本を選択中'
 id('showCompare').disabled=chosen.length!==2
 all('[data-compare]').forEach(b=>{let on=chosen.includes(b.dataset.compare);b.textContent=on?'比較から外す':'比較に加える';b.setAttribute('aria-pressed',on);b.disabled=!on&&chosen.length===2})
}
const compare=()=>{if(chosen.length===2)location.hash='comparison?ids='+chosen.join(',')}
function drawCompare(params){
 let keys=(params.get('ids')||'').split(',').filter(k=>shelf.get(k)?.sec==='sake')
 if(keys.length===2&&keys[0]!==keys[1])chosen=keys
 $('#compare .example').innerHTML=chosen.length===2?chosen.map(k=>{const t=id(k);return '<div>'+rack(k)+all('.record',t).map(x=>x.outerHTML).join('')+'</div>'}).join(''):'<a href="#sake">図書館から二本を選ぶ</a>'
}
id('unpick').onclick=()=>{chosen=[];renderPick()};id('showCompare').onclick=compare
id('closeCompare').onclick=()=>location.hash='sake'
id('sample').onclick=()=>{chosen=['b95-74','b97-76'];filters.sake();renderPick();compare()}
function trail(o){
 return '<div class="trail"><a href="#'+o.sec+'">'+prev+o.label+'</a>'+pinBtn(o.key)+'</div>'
}
function detail(o){
 const t=o.el,k=o.key
 if(o.sec==='sake'){
 let i=$('.inside',t).cloneNode(true)
 $('footer',i)?.remove()
 return trail(o)+'<div class="bottleDetail"><div class="bArt"><div class="poster">'+art(k)+'</div><p class="caption">『ききざけラジオ』大学 オリジナル図案　／　実物のラベルとは異なります。</p></div><div class="bCopy"><div class="micro">'+o.sub+'</div><h2>'+o.title+'</h2><div class="toolsRow">'+cmpBtn(k)+'<a href="#sake">別の一本を選ぶ '+next+'</a></div>'+i.outerHTML+'</div></div>'
 }
 const j=Number(k.slice(1))
 if(o.sec==='mix'){
 const vinyl=$('.sets .tape:nth-child('+(j+1)+') .mixpic').outerHTML
 return trail(o)+'<div class="mixFeature">'+vinyl+'<div class="mixText">'+t.innerHTML+'</div></div>'
 }
 const visual=$('.essaydoors .essaydoor:nth-child('+j+') .evisual').outerHTML
 const clone=t.cloneNode(true),head=$('h3',clone),tag=$('.mini',clone)
 const before='<div class="eHead">'+visual+'<div>'+tag.outerHTML+'<h2>'+head.textContent+'</h2></div></div>'
 head.remove();tag.remove()
 return trail(o)+before+'<article class="essay">'+clone.innerHTML+'</article><a class="nextEssay" href="#e'+(j%3+1)+'">次の一篇　'+shelf.get('e'+(j%3+1)).title+next+'</a>'
}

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


let clickedAt=null,activeSec='top',activeKey='',memory=new Map()
history.scrollRestoration='manual'
function route(initial=false){
 const [hash,query]=location.hash.slice(1).split('?'),o=shelf.get(hash),params=new URLSearchParams(query)
 let key=hash||'top',dest=id(key),sec=chapters.includes(dest)?dest:id('top')
 if(o)sec=id(o.sec)
 const reader=id('reader'),page=id('detail')
 if(o?.sec==='notes'){sec=reader;reader.innerHTML=window.renderEpisode(o.el)}
 if(['sake','mix','essays'].includes(o?.sec))sec=page
 id('sake').append(id('pick'))
 page.innerHTML=sec===page?detail(o):''
 if(sec===page){page.dataset.kind=o.sec;let dup=$('#reply',page);if(dup)dup.removeAttribute('id')}
 if(sec.id==='find'){scope=history.state?.category||'';id('seek').value=params.get('q')||'';search()}
 if(sec.id==='comparison')drawCompare(params)
 if(sec.id==='contents')$('.openMenu').setAttribute('aria-label','目次を閉じる')
 else $('.openMenu').setAttribute('aria-label','総目次')
 const prior=activeKey
 if(!initial&&prior&&activeSec!==sec.id)memory.set(activeSec,clickedAt??window.scrollY)
 clickedAt=null
 activeSec=sec.id;activeKey=key
 chapters.forEach(e=>e.hidden=e!==sec)
 if(o&&o.sec===sec.id&&o.el.matches('.item')){
  if(o.el.hidden)filters[sec.id]()
  $('details',o.el).open=true
 }
 if(sec.id==='apple')turn(1)
 all('#mast a').forEach(a=>{if(a.hash==='#'+(o?.sec||sec.id))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')})
 document.title=(sec.id==='top'?'日本酒豆知識『ききざけラジオ』大学｜非公式副読本':(o?.title||sec.dataset.label)+' ｜ 『ききざけラジオ』大学')
 pins();renderPick()
 if(!initial)id('page').focus({preventScroll:true})
 const backToList=!o&&shelf.get(prior)?.sec===sec.id
 if(o&&o.sec===sec.id){o.el.scrollIntoView({block:'start'})}
 else window.scrollTo(0,history.state?.position??(backToList?memory.get(sec.id)||0:0))
 if(key==='find'&&!query)id('seek').focus({preventScroll:true})
}
window.addEventListener('hashchange',()=>route())
document.addEventListener('click',e=>{
 let t=e.target.closest('button,a')
 if(!t)return
 if(t.closest('#detail .spelling')){
  let buttons=all('#detail .spelling button')
  buttons.forEach(b=>b.setAttribute('aria-pressed',b===t))
  $('#detail .spelling [role=status]').textContent=answers[buttons.indexOf(t)]
 }
 if(t.matches('[data-scope]')){scope=t.dataset.scope;search();return}
 if(t.matches('[data-pin],[data-remove]')){
  const k=t.dataset.pin||t.dataset.remove
  if(!shelf.has(k))return
  if(fav.has(k))fav.delete(k);else fav.add(k)
  try{localStorage.setItem(storeKey,JSON.stringify([...fav]))}catch{persist=false}
  pins();return
 }
 if(t.matches('[data-compare]')){
  const key=t.dataset.compare
  if(chosen.includes(key))chosen=chosen.filter(k=>k!==key)
  else if(chosen.length<2)chosen.push(key)
  renderPick();return
 }
 if(!t.matches('a[href^="#"]')||e.metaKey||e.ctrlKey)return
 clickedAt=window.scrollY
 history.replaceState({position:clickedAt,category:activeSec==='find'?scope:''},'')
 if(t.matches('.openMenu')&&activeSec==='contents'){
  e.preventDefault()
  if(menuFrom)location.hash=menuFrom;else location.hash='top'
  return
 }
 if(t.hash==='#contents')menuFrom=location.hash
 if(t.hash===location.hash){e.preventDefault();route()}
})
let menuFrom=''
document.addEventListener('keydown',e=>{
 if(['INPUT','BUTTON','SELECT','TEXTAREA'].includes(document.activeElement.tagName)&&e.key!=='Escape')return
 if(activeSec==='top'&&scrollY<150&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();turn(current+(e.key==='ArrowRight'?1:-1))}
 if(e.key==='Escape'&&['contents','find'].includes(activeSec))location.hash=(activeSec==='contents'?menuFrom:'')||'top'
})
route(true)
