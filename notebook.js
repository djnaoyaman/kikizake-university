KikiURL.start();
const pict={"next": "<svg aria-hidden=\"true\" class=\"ic ic-next\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M3 12h18M13 4l8 8-8 8\"/></svg>", "out": "<svg aria-hidden=\"true\" class=\"ic ic-out\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M5 19 19 5M5 5h14v14\"/></svg>", "prev": "<svg aria-hidden=\"true\" class=\"ic ic-prev\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M21 12H3m8-8-8 8 8 8\"/></svg>", "find": "<svg aria-hidden=\"true\" class=\"ic ic-find\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M17.5 10.5a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM16 16l5.5 5.5\"/></svg>", "pin": "<svg aria-hidden=\"true\" class=\"ic ic-pin\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M5.5 3h13v18L12 16.5 5.5 21Z\"/></svg>", "plus": "<svg aria-hidden=\"true\" class=\"ic ic-plus\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M3.5 12h17M12 3.5v17\"/></svg>", "menu": "<svg aria-hidden=\"true\" class=\"ic ic-menu\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M1.5 8h21m-21 8h21\"/></svg>", "close": "<svg aria-hidden=\"true\" class=\"ic ic-close\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M4 4l16 16M20 4 4 20\"/></svg>", "wave": "<svg aria-hidden=\"true\" class=\"ic ic-wave\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M2 11v2m4-6v10m4-14v18m4-16v14m4-11v8m4-6v4\"/></svg>"};
(() => {
  const arrow = '<span class="ep-arrow" aria-hidden="true"></span>';
  const digits = value => String(value).padStart(3, '0');
  const escapeText = value => value.replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);

  function adjacent(number, direction) {
    const target = number + direction;
    if (target < 0 || !document.getElementById(`n${target}`)) return { top: '', bottom: '' };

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
    const plan = inside.querySelector('.ep-plan');
    const note = inside.querySelector('.myNote');


    const footer = inside.querySelector('footer');
    const pin = footer.querySelector('button').cloneNode(true);
    pin.type = 'button';
    pin.classList.add('ep-pin');

    const primary = [];
    const related = [];
    let nextRead = '';
    for (const node of inside.children) {
      if (node.matches('.ep-plan,.myNote,footer')) continue;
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
          // 静的な記事にもある随筆の案内は、読書画面では末尾の専用欄にまとめる。
          if (node.textContent.trim()==='酒の余談') {
            const links=Array.from(following.querySelectorAll('a'));
            if (links.length && links.every(a=>shelf.get(KikiURL.hash(a).slice(1))?.numbers.includes(number))) continue;
          }
          related.push(`<div class="ep-related-row"><h2>${node.innerHTML}</h2><div class="ep-tags">${following.innerHTML}</div></div>`);
        } else {
          primary.push(`<h2 class="ep-tasting-title">${node.innerHTML}</h2>`);
        }
        continue;
      }
      if (node.matches('.tags') && node.previousElementSibling?.matches('.mini')) continue;
      const entry = node.cloneNode(true);
      if (node.matches('.mentions')) {
        if (node.previousElementSibling?.textContent.trim()==='今宵の一本') entry.classList.add('tonight');
        for (const a of entry.querySelectorAll('a:is([href^="#b"],[data-nav^="#b"])')) {
          const k=KikiURL.hash(a).slice(1)
          if (!materials[k])continue
          const row=a.parentElement, text=row.querySelector('span')
          a.classList.add('bottleJump')
          const desc=document.createElement('span')
          desc.className='bottleInfo'
          const t=document.createElement('strong');t.textContent=a.textContent;desc.appendChild(t)
          if(text)desc.appendChild(text)
          a.innerHTML='<span class="poster">'+printBlock(k)+'</span>'
          a.appendChild(desc)
        }
      }
      entry.classList.add(node.matches('.mentions') ? 'ep-mentions' : 'ep-note-link');
      primary.push(entry.outerHTML);
    }

    const before = adjacent(number, -1);
    const after = adjacent(number, 1);

    return `<div class="ep-page" data-episode-cat="${escapeText(el.dataset.cat)}">
      <nav class="ep-toolbar" aria-label="各回の学びを移動">
        <a class="ep-back" href="${KikiCast.listLink()}">${arrow}<span>全話と各回の学び</span></a>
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
            ${KikiCast.reader(number, pin.outerHTML)}
          </div>
        </header>
        <div class="ep-body">
          <div class="ep-reading">
            <div class="studyTitle"><span>大学のノート</span><h2>${title.innerHTML}</h2></div>
            <section class="synopsis"><h2>概要</h2>${lead.outerHTML}</section>
            ${plan.outerHTML}
            ${primary.length ? `<div class="ep-tasting">${primary.join('')}</div>` : ''}
            ${note ? note.outerHTML : ''}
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

;
const materials={"b2-0":{"img":"https://sakemuseum.com/upload/save_image/10061819_651fd13340c.jpg","src":"https://sakemuseum.com/products/37686-1/","cut":[50,75.3,32.6],"variant":false,"note":"蔵元の図案と照合した大辛口純米。月の輪の黒い筆文字、熊の絵と赤い縦書き。","plate":[7,5],"pixels":326,"size":[1000,1000],"compare":"熊の立ち姿と赤の縦組を調整。瓶に回り込む熊の左側まで描き起こしている。","observation":"月の輪の熊は何を持っている？　前脚のあいだから、小さな瓶の口らしきものがのぞく。足元まで読むと、OH! KARAKUCHI。"},"b3-1":{"img":"https://azumamine.com/wp-content/uploads/2020/12/あづまみね-純米-ぎんおとめ-1.8.png","src":"https://azumamine.com/product/%e3%81%82%e3%81%a5%e3%81%be%e3%81%bf%e3%81%ad-%e7%b4%94%e7%b1%b3%e5%90%9f%e9%86%b8-%e3%81%8e%e3%82%93%e3%81%8a%e3%81%a8%e3%82%81-2/","cut":[50,50,100],"variant":false,"note":"第3回の氷温貯蔵の生酒「あづまみね 純米 ぎんおとめ」。蔵元が生・火入れを併記する商品ページで、雲を描いた緑の表ラベルを確認。","pixels":2245,"size":[2245,1690],"observation":"横にたなびく白い雲。ひらがなの「あづまみね」が、その雲を縦に通り抜ける。","plate":[9,0],"compare":"黄緑の地と二筋の雲、中央の縦書きは対応。左端の住所と外枠の細い罫を省き、地に紙の質感が加わった。"},"b4-2":{"img":"https://baseec-img-mng.akamaized.net/images/item/origin/56baaa6d1cb0d425b78fdbe63a248e22.jpg?imformat=generic","src":"https://shop.horinoi.jp/items/42004742","cut":[47.3,67.4,31],"variant":false,"note":"蔵元の「純米酒 堀米」。白地に青の筆文字、右側に赤い印。","pixels":703,"size":[2268,2268],"observation":"「米」の右の払いに、細い線が何本も残っている。青い字が右へ走り出す。赤い印は、じっとしている。","plate":[14,0],"compare":"「堀米」の青、純米酒と赤印の位置を照合。「自家製米使用」を修正。青の細線と箔の光沢に差。"},"b5-3":{"img":"https://kankiku.com/wp2020/wp-content/uploads/2023/01/matsuojiman.jpg","src":"https://kankiku.com/japanese/product/matsuojiman","cut":[50,74.6,32],"variant":true,"note":"第5回は千葉県内限定の「松尾自慢」。蔵元掲載の純米吟醸 Re:make を参照。生酒か火入れかは不明。","plate":[1,0],"pixels":75,"size":[144,235],"compare":"左の薄紫から右の金までを戻した。上段の判読できない一行は省略。","observation":"松と尾の列から自と慢の列へ、目は右から左に動く。色は逆だ。左端の薄紫から緑を通って、右端で金色になる。","motif":"金色"},"b6-4":{"img":"https://www.heiwashuzou.co.jp/heiwa-v2/wp-content/uploads/2026/10/prod_k.jpg","src":"https://www.heiwashuzou.co.jp/items/kid01-2/","cut":[50,74.3,25.1],"variant":false,"note":"平和酒造掲載の「紀土 純米酒」。大きな金の「紀土」に黒い「純米酒」。","pixels":385,"size":[1024,1535],"observation":"「紀土」は金で、「純米酒」は黒。先に目に入るのはどっちだろう。","plate":[9,2],"compare":"金の「紀土」、右下の黒い「純米酒」と落款は対応。光の帯の位置と箔の粒立ちが異なり、細い欧文は大きめ。","motif":"金色"},"b8-5":{"img":"https://dassai.com/files/dassai45.jpg","src":"https://dassai.com/product/main/45.html","cut":[50,79,23.2],"variant":false,"note":"蔵元の「獺祭 純米大吟醸45」。白地に黒の筆文字、右上に赤い縦書き。","plate":[4,0],"pixels":232,"size":[1000,1000],"compare":"左に銘と朱印を戻した。左右の細かな商品表示とバーコードは省略。","observation":"「獺」と「祭」のあいだに、横書きで小さく DASSAI 45。大きな字の途中に、小さな字で答えがある。","motif":"数字"},"b9-6":{"img":"https://cart.homare.biz/img/item/S0125/%E5%9C%9F%E7%94%B0%E7%94%9F%E9%85%9B_1800ml%E5%95%86%E5%93%81%E3%83%9A%E3%83%BC%E3%82%B8.jpg","src":"https://cart.homare.biz/i/S0125","cut":[50.1,72.6,33.3],"variant":false,"note":"土田酒造の「土田生もと」。白地に黒の墨書と小さな赤い印。","plate":[5,0],"pixels":249,"size":[750,750],"compare":"蔵名と英文を戻し、墨書を左下に寄せた。右側の縦組みの細字は省略。","observation":"左下に四文字。「土田」の上にもう一つ「土田」が入りそうだ。","motif":"余白"},"b10-7":{"img":"https://field-to-table.jp/cdn/shop/products/shinkameshuzo-shinkame-hikomago-jungin-bongu-1800_grande.jpg?v=1671423586","src":"https://field-to-table.jp/products/shinkame-jg-hikomago-bongu","cut":[50,80.8,38.2],"variant":false,"note":"「ひこ孫 凡愚 純米吟醸」の白ラベル。神亀酒造の掲載写真と照合。","plate":[3,4],"pixels":229,"size":[600,600],"compare":"「ひこ孫」を戻し、舟の線を薄くした。舟上の人物の姿と下部の細字は原図と異なる。","observation":"「凡」の下に、律儀に「ぼんぐ」と振ってある。そこからもう少し下を見ると、薄い線で舟が出ている。"},"b11-8":{"img":"https://img15.shop-pro.jp/PA01209/633/product/181627422.png?cmsp_timestamp=20240704133826","src":"https://jizake-ya.shop-pro.jp/?pid=181627422","cut":[50,76.6,31],"variant":false,"note":"平六醸造「layer ブドウ」。ブドウの果実を配した紺紫のラベル。","plate":[3,1],"pixels":217,"size":[500,700],"compare":"大粒のブドウと「平六醸造」を戻した。果皮の光と水滴の形は異なる。","observation":"ブドウが大きい。右上のひと粒だけで、ラベルの半分近くまで来る。皮についた水滴まで見える。"},"b12-9":{"img":"https://shop.r10s.jp/mizusato/cabinet/10230879/imgrc0110280021.jpg","src":"https://item.rakuten.co.jp/mizusato/5202028033/","cut":[49.6,79.5,25.5],"variant":false,"note":"第12回の「試」と道産の第4の酒米という手掛かりが、箱館醸蔵の「北冴」試験醸造と一致。2025年4月の写真でも黒地に金の「蝦夷純米」を確認。","plate":[5,1],"pixels":255,"size":[597,1000],"compare":"赤帯に金の穂を加えた。米粒の明暗、金の筆の太さと右端の細字に差がある。","observation":"金の「米」から少し左へ。暗がりに目が慣れてくると、一粒ずつ米が見えてくる。","motif":"金色"},"b13-10":{"img":"https://image.raku-uru.jp/01/7464/5171/IMG_2451%281%29_1687500565108_1200.JPG","src":"https://sake-osonoe.raku-uru.jp/item-detail/1435039","cut":[58.9,52.7,79.7],"variant":false,"note":"月の井酒造店「和の月 生酛スパークリング」500ml。黒い縦書きと金の泡。","pixels":903,"size":[850,1134],"observation":"右に「和の月」、左に SPARKLING。いちばん上に浮かんでいる金の丸は、月だろうか。いちばん大きな泡だろうか。","motif":"金色 余白","plate":[9,3],"compare":"金の月と泡、縦書きの和文と英文、中央の縦罫は対応。泡の数と重なり、紙の地色、下部の英文の大きさに差がある。"},"b14-11":{"img":"https://cart.homare.biz/img/item/S0239/Tsuchida%E9%BA%B999_720ml%E5%95%86%E5%93%81%E3%83%9A%E3%83%BC%E3%82%B8.jpg","src":"https://cart.homare.biz/i/S0239","cut":[50,72.7,36.3],"variant":false,"note":"土田酒造の「Tsuchida 麹99％」。白地に大小の黒い9が連なる。","plate":[5,5],"pixels":272,"size":[750,750],"compare":"縦長にし、数字を左から連ねた。下段の数字の重なりに差があり、小さな英文は省略。","observation":"左上の角ばった９と、右のずんぐりした９。活字の見本帳なら、９のページだけずいぶん賑やかだ。","motif":"数字"},"b15-12":{"img":"https://www.aramasa.jp/collection/img/2022/r-type.png","src":"https://www.aramasa.jp/collection/no.6.html","cut":[50,82.3,30.2],"variant":true,"note":"第15回で協会6号酵母にちなむ大きな「6」に言及。タイプは不明のため、蔵元掲載の No.6 R-type を参照。","plate":[2,1],"pixels":188,"size":[250,625],"compare":"縦長の6を大きく配した。網点は実物より濃く、背後に透ける文字は省いた。","observation":"大きな６の穴をのぞくと、もう一つ、小さな No.6 がいる。","motif":"数字"},"b16-13":{"img":"https://hanaizumi.ne.jp/wp/wp-content/uploads/2017/09/roman_itemsphoto001.jpg","src":"https://hanaizumi.ne.jp/products/roman","cut":[50,74.8,36.4],"variant":true,"note":"第16回のもち米四段仕込みはロ万に共通する製法。どの一本かは不明のため、蔵元掲載の「ロ万 純米吟醸 一回火入れ」を参照。","plate":[1,2],"pixels":138,"size":[109,380],"compare":"縦長の銀色の地に戻した。左端の細字と右肩の小字は省いた。","observation":"「万」の一画目。左端はあんなに丸いのに、右端は隣の「ま」をつつきそうに尖っている。"},"b17-14":{"img":"https://kankiku.com/wp2020/wp-content/uploads/2023/11/ocean_departure_large.jpg","src":"https://kankiku.com/japanese/product/ocean99","cut":[62.4,79.9,31],"variant":true,"note":"第17回は14度の無濾過生原酒。季節名は不明のため、「OCEAN99 銀海 Departure」の白いラベルを参照しました。","pixels":398,"size":[953,1285],"observation":"OCEAN NINETY NINE と行儀よく並んだすぐ横で、二つの９だけが、ずいぶんのびのびしている。","motif":"数字 余白","plate":[9,4],"compare":"上の英字と灰色の99、横罫の下の「銀海」は対応。白い紙の横幅を広く取り、下段の英文の字間と行分けが異なる。"},"b19-15":{"img":"https://img07.shop-pro.jp/PA01345/722/product/169757187.png?cmsp_timestamp=20231024133230","src":"https://okutamba.shop-pro.jp/?pid=169757187","cut":[50,77.5,29.8],"variant":false,"note":"山名酒造の「千歳 Hyogo Sake 85」。白地に黒の筆文字、下部にSENSAI。","plate":[6,5],"pixels":298,"size":[1000,1000],"compare":"縦長の白地と小さな欧文に調整。「千」の横画と「歳」の払いのかすれが異なる。","observation":"「千歳」を何と読んだだろう。答えは、いちばん下の六文字。","motif":"余白"},"b20-16":{"img":"https://azumamine.com/wp-content/uploads/2020/12/あづまみね純米吟醸ぎんおとめ.png","src":"https://azumamine.com/product/%e3%81%82%e3%81%a5%e3%81%be%e3%81%bf%e3%81%ad-%e7%b4%94%e7%b1%b3%e5%90%9f%e9%86%b8-%e3%81%8e%e3%82%93%e3%81%8a%e3%81%a8%e3%82%81/","cut":[43.9,62.1,15.1],"variant":true,"note":"第20回は「ぎんおとめ 純米吟醸 無濾過 生原酒 おり絡み」。蔵元掲載の純米吟醸を参照しました。おり絡みと同じ図柄かは未確認です。","pixels":531,"size":[3519,2639],"observation":"緑の升目を渡る「あづまみね」。右の列の「ま」から左の「み」へ移るところで、白い道を横切る。","plate":[14,1],"compare":"緑の升目と「あづまみね」の位置を照合。左端の蔵元表示は省略。"},"b21-17":{"img":"https://yoshi1548.jp/cms/wp-content/themes/yoshinogawa/assets/img/minamo/product_02@2x.png","src":"https://yoshi1548.jp/minamo/","cut":[50,72.3,27.8],"variant":false,"note":"吉乃川掲載の「みなも 爽彩純米」。淡い水色の背景に「みなも」の縦書き。","pixels":492,"size":[1770,1770],"observation":"「み」の輪のなかにも、水色と白の境目が通っている。","plate":[10,0],"compare":"「みなも」の運筆、左の「爽彩純米」、右の英字は対応。銀の反射を抑え、水色と灰色の境目が原資料より鮮明。小さな振り仮名は不鮮明。"},"b22-18":{"img":"https://www.v-yamazaki.co.jp/cdn/shop/files/28311N.jpg?v=1725444644&width=1200","src":"https://www.v-yamazaki.co.jp/products/28318n","cut":[49.8,81.1,27.7],"variant":false,"note":"「農口尚彦研究所 純米無濾過生原酒 2023 Vintage」の掲載写真。紺地に白い紋。","plate":[6,1],"pixels":277,"size":[1000,1000],"compare":"銀白の紋を小さくし、杜氏名を左に配した。右端の小さな縦書きは省略。","observation":"白い渦を指でたどる。途中から、農口の「の」に見えてくる。"},"b42-40":{"img":"https://toyobijin.jp/img/section-series-11.jpg","src":"https://toyobijin.jp/","cut":[50.9,64.5,22.5],"variant":true,"note":"蔵元の「限定純米吟醸 醇道一途 雄町」を参照。番組ではシリーズ名まで特定できません。","plate":[2,5],"pixels":206,"size":[917,611],"compare":"白地と細い金の字に戻した。金箔の反射と左端の微細な表記は再現していない。","observation":"金の「美人」が白地に溶けかかる。右下の「雄町」だけが、くっきりと水色だ。","motif":"金色"},"b43-41":{"img":"https://yoroshuzo.jp/img/top/kanogawa.png","src":"https://yoroshuzo.jp/","cut":[50,80.3,33.8],"variant":false,"note":"養老酒造の「特別純米 叶川」。銀地に川面を描いた正面を参照。","plate":[4,5],"pixels":243,"size":[188,720],"compare":"縦長の銀地に淡い川筋を配した。水紋の曲線と「川」の線の太さは異なる。","observation":"「川」の三画目だけが、ずいぶん深く水に浸かっている。"},"b46-42":{"img":"https://shop.inetoagave.com/cdn/shop/files/R6__b.jpg?v=1751850241","src":"https://shop.inetoagave.com/products/%E4%BA%A4%E9%85%92-%E8%8A%B1%E9%A2%A8","cut":[50,62.7,18.4],"variant":false,"note":"稲とアガベの「交酒 花風」。赤と青の二色に分かれた正面を参照。","pixels":1103,"size":[6000,4000],"observation":"上の赤と下の青を分ける線を、左から右へたどってみる。真ん中の「花風」のところだけ、線が途切れる。","plate":[14,3],"compare":"花風、ハナカゼ、交酒、赤と青の境を照合。中央左の細字は省略。","motif":"花"},"b47-43":{"img":"https://haccoba.com/cdn/shop/files/CC7A8840-Edit2_sq_1024x.jpg?v=1749471026","src":"https://haccoba.com/products/zairai-forest-2025-spring","cut":[50.2,79.7,23.6],"variant":true,"note":"山椒の新芽を用いた「zairai 森 2025年春」を参照。番組では季節の表記まで特定できません。","plate":[4,4],"pixels":241,"size":[1024,1024],"compare":"小さな白文字を朱色の帯に収めた。山の起伏と帯の赤みには差がある。","observation":"どこまでが山で、どこからが空か。朱色の帯の上辺をたどると、緑の瓶が空になる。","motif":"山"},"b48-44":{"img":"https://field-to-table.jp/cdn/shop/files/pukupukujozo-pukupukuhop-sususu-hopped-nigori-sake-720_grande.jpg?v=1752057345","src":"https://field-to-table.jp/products/pukupuku-hop-sususu-hopped-nigori-sake","cut":[50.2,74.2,37.6],"variant":true,"note":"参照したラベルと放送時の品が同じ季節のものかは未確認です。","plate":[3,3],"pixels":225,"size":[600,600],"compare":"泡の天辺を高くし、水色を薄くした。動物の顔や尻尾の細線は異なる。","observation":"水色の「す」が三つ。その下の小さな動物と、三段に積んだ PUKU PUKU HOP がほぼ同じ背丈だ。"},"b49-45":{"img":"https://www.sakeweb.jp/data/sakeweb/product/20241111_312f31.jpg","src":"https://www.sakeweb.jp/product/2060","cut":[76.6,73.3,31.1],"variant":false,"note":"平六醸造 layer 洋ナシ。緑の地に「pear」と書いたラベルを参照。","plate":[7,4],"pixels":323,"size":[1040,1040],"compare":"紋と蔵名、濃緑の陰を復元。欧文の細さ、印の角度、ごく小さい英字に差がある。","observation":"斜めにのぼっていく緑の pear。e と a のあいだに、赤茶の小さな印が引っかかっている。"},"b50-46":{"img":"https://www.takarashuzo.co.jp/tkr-shohin/images/22934al.jpg","src":"https://www.takarashuzo.co.jp/tkr-shohin/cmn_p_detail.php?p_prodid=3891","cut":[50,76.8,38.3],"variant":false,"note":"宝酒造の松竹梅白壁蔵「澪」。標準の青い750mL瓶を参照。","plate":[1,1],"pixels":122,"size":[81,320],"compare":"紺地を縦長にし、白い筆画を太くした。金線と小さな泡の数は異なる。","observation":"「澪」のさんずいは、どこまでが点で、どこからが泡だろう。"},"b50-47":{"img":"https://www.hakkaisan.co.jp/wp-content/uploads/2024/05/tokubetu-honjyozou_720ml_-347x800.jpg","src":"https://www.hakkaisan.co.jp/sake/honjyozo/","cut":[50.1,83.2,25.4],"variant":false,"note":"八海醸造の「特別本醸造 八海山」。720mL瓶の正面を参照。","plate":[2,4],"pixels":203,"size":[347,800],"compare":"上の赤い帯と金の山の間隔を整えた。金色の雲の斑点と落款の細部は異なる。","observation":"八海山の「山」よりずっと上に、もうひとつ、金色の山並みがある。","motif":"金色 山"},"b50-48":{"img":"https://imgix.cainz.com/4971650005799/product/4971650005799_01.jpg","src":"https://www.cainz.com/g/4971650005799.html","cut":[50,58.8,79.3],"variant":false,"note":"菊正宗の上撰 樽酒ネオカップ180mL。木目と緑のたがを確認。","pixels":793,"size":[1000,1000],"observation":"縦に走る木目を、上下の緑のたががきゅっと締めている。右下に小さく180ml。片手に収まる樽だ。","plate":[11,3],"compare":"上下の緑のたが、右の赤い「菊正宗」、中央の「樽酒」は対応。金色の蓋を省き、木目の間隔と左下の印の字形に差がある。","motif":"数字"},"b54-49":{"img":"https://www.shiwa-shuzoten.com/wp-content/uploads/2025/12/R7BY%E6%B0%B4%E7%8E%89%E3%83%A9%E3%83%99%E3%83%ABHP%E3%83%90%E3%83%8A%E3%83%BC.jpeg","src":"https://www.shiwa-shuzoten.com/%E3%80%9012%E6%9C%88-%E6%96%B0%E5%95%86%E5%93%81%E3%81%AE%E3%81%94%E6%A1%88%E5%86%85%E2%91%A0%E3%80%91%E4%BB%A4%E5%92%8C7%E5%B9%B4%E9%85%92%E9%80%A0%E5%B9%B4%E5%BA%A6%E9%86%B8%E9%80%A0%E9%85%92-2/","cut":[14.7,69.9,20.2],"variant":false,"note":"紫波酒造店の純米吟醸スパークリング。令和7酒造年度の水玉ラベルを参照。","plate":[1,3],"pixels":141,"size":[699,510],"compare":"縦の字間と左右の余白を詰めた。水玉の一つずつの重なりは異なる。","observation":"水玉を一つずつ目で拾っているうちは、なかなか「紫宙」が読めない。少し離してみる。"},"b57-50":{"img":"https://imanishisyuzou.com/wp/wp-content/uploads/1.8L%E7%B4%94%E5%90%9F%E5%B1%B1%E7%94%B0.jpg","src":"https://imanishisyuzou.com/mimurosugi_roman/","cut":[49.9,72.1,36.5],"variant":false,"note":"今西酒造の「みむろ杉 純米吟醸 山田錦」。紺地に白い筆文字の正面を参照。","pixels":547,"size":[800,1500],"observation":"「み」の字の横棒をこれだけ長く引くと、下の「むろ杉」は雨に濡れずに済みそうだ。","plate":[11,4],"compare":"紺の地と長く払う「み」、右の「純米吟醸 山田錦」は対応。銀のかすれと縦の地模様が異なり、右端の表示を省いた。"},"b58-51":{"img":"https://www.kakinuma-tokyo.co.jp/cdn/shop/files/IMG_1384.jpg?v=1781921036&width=1946","src":"https://www.kakinuma-tokyo.co.jp/products/%E9%A2%A8%E3%81%AE%E6%A3%AE-alpha1-%E8%8F%A9%E6%8F%90%E3%82%82%E3%81%A8-%E6%AC%A1%E7%AB%A0%E3%81%B8%E3%81%AE%E6%89%89","cut":[50.4,67.5,48.8],"variant":false,"note":"「風の森 ALPHA1 菩提もと 次章への扉」の赤い曲線と黒の筆文字を確認。","pixels":1266,"size":[1946,2595],"observation":"赤い線の束が左から弧を描き、風の字のすぐ上を通り過ぎていく。","plate":[11,5],"compare":"赤い曲線、右の黒い銘、左下の赤い「ALPHA 1」は対応。枝の濃さと曲線の間隔が異なり、最下段の製造者の英文を省いた。","motif":"数字 余白"},"b59-52":{"img":"https://shop.r10s.jp/kikusui-sake-shop/cabinet/shohin/imgrc0099734213.jpg","src":"https://item.rakuten.co.jp/kikusui-sake-shop/4940209220020/","cut":[39.1,68.5,45.4],"variant":false,"note":"春鹿の「純米 超辛口」。金の「超辛口」と朱の「春鹿」、白の「純米酒」。","pixels":968,"size":[2133,2133],"observation":"「超辛口」は金、「春鹿」は朱。銘柄よりも先に味を読んでしまった。","plate":[12,0],"compare":"金の「超辛口」、朱の「春鹿」、白の「純米酒」は対応。金の明暗は原資料より均一。左上の朱の小字と側面の表示を省略。","motif":"金色"},"b60-53":{"img":"https://www.hanatomoe.com/wp-content/uploads/2025/12/IMG_1124-840x1520.jpg","src":"https://www.hanatomoe.com/news/%E8%8A%B1%E5%B7%B4-%E6%B0%B4%E9%85%9Bx%E6%B0%B4%E9%85%9B%E3%81%AB%E3%81%94%E3%82%8A%E7%94%9F%E9%85%92-2025by%E8%B2%A9%E5%A3%B2%E9%96%8B%E5%A7%8B/","cut":[42.6,71.6,25.8],"variant":false,"note":"美吉野醸造の「花巴 水酛×水酛 にごり生酒」2025酒造年度の正面を参照。","pixels":392,"size":[840,1520],"observation":"右の赤い丸には黒で「花巴」。左の花びらを眺めてから上へ戻ると、「水酛」と「水酛」のあいだに小さな掛け算の記号がある。","plate":[12,1],"compare":"「水酛×水酛」、黒い「花巴」、左下の「生」は対応。赤い花の内側にある円の数と線が異なり、中の英文と下の製造者名を省略。","motif":"花"},"b63-54":{"img":"https://img07.shop-pro.jp/PA01458/099/product/165496028.png?cmsp_timestamp=20211208142849","src":"https://matsuishuzo.com/?mode=f13","cut":[71.3,75.5,36.4],"variant":false,"note":"松井酒造の純米 神蔵 KAGURA 無濾過・無加水・生酒。「ルリ」の瓶と金色の題字を確認。","plate":[2,3],"pixels":200,"size":[550,550],"compare":"青地を縦に伸ばし、金の題字を中央に寄せた。左下の微細な線は省略。","observation":"金の「神」の上に、小さな松。","motif":"金色"},"b64-55":{"img":"https://www.kakinuma-tokyo.co.jp/cdn/shop/files/products_2511170406_matsumoto2_02.jpg?v=1770888145&width=1445","src":"https://www.kakinuma-tokyo.co.jp/products/matsumoto-sake001","cut":[51.5,60.5,50.4],"variant":false,"note":"澤屋まつもと「守破離 五百万石」。生成り地に金と藍の文字・絵柄を確認。","pixels":568,"size":[1128,1128],"observation":"金の「まつもと」を読み終えたところに、藍の葉が三枚。右隣の Shuhari は、一息に書いたような筆記体だ。","plate":[12,2],"compare":"金の縦書きと藍の三枚の葉、右の筆記体は対応。左上の守破離の表記や最下段の創業年を省き、金の文字の明暗を均一にした。","motif":"金色"},"b65-56":{"img":"https://image.raku-uru.jp/01/22524/5814/62_1770093398736_1200.jpg","src":"https://nishimurasaketen.raku-uru.jp/item-detail/1892978","cut":[49.6,77.1,35.2],"variant":true,"note":"「玉川 自然仕込 山廃純米 玉栄 無濾過生原酒」を参照。番組本文では山廃かどうかは未特定です。","plate":[8,5],"pixels":352,"size":[700,1000],"compare":"上部を広く取り、円紋を下に配置。箔の反射と朱印の細部は実物と異なる。","observation":"金の丸の中に、赤い四角が一つ。ついそこから「玉」の字を読み始めてしまう。","motif":"金色"},"b66-57":{"img":"https://shop.tenshudo.jp/cdn/shop/files/e91a1dd648fb6c6b1e9b61d65bf12ba8.jpg?v=1687688612","src":"https://shop.tenshudo.jp/products/%E6%97%A5%E6%97%A5-%E5%B1%B1%E7%94%B0%E9%8C%A6-%E7%AC%AC%E4%BA%94%E9%85%92%E9%80%A0%E6%9C%9F-720ml","cut":[49.6,75.8,24.4],"variant":false,"note":"日々醸造の「日日 山田錦」。第五酒造期の白地と円形の印を確認。","plate":[5,3],"pixels":263,"size":[1080,1080],"compare":"円と欧文を小さくした。円のかすれと淡い藤色の濃さには差がある。","observation":"丸の中に「日」が一つ。下には律儀に Nichi nichi と二つ。","motif":"余白"},"b67-58":{"img":"https://www.umenoyado.com/wp2024/wp-content/uploads/2024/10/%E3%83%97%E3%83%AD%E3%83%80%E3%82%AF%E3%83%88%E3%82%AB%E3%83%83%E3%83%88_%E8%B5%A4%E3%83%9D%E3%83%B3_0308_0222-.jpg","src":"https://www.umenoyado.com/products/aka-pon/","cut":[50,59,38.2],"variant":false,"note":"梅乃宿酒造の「赤ポン」。赤紫色のボトルの白い「ポ」を確認。","plate":[4,2],"pixels":235,"size":[157,616],"compare":"濃い赤紫の縦長に戻した。半濁点の縦横比と下段の欧文の太さに差がある。","observation":"白い「ポ」には、左右の点がない。下の小さな「ポ」には、ちゃんとある。"},"b68-59":{"img":"https://www.gekkeikan.co.jp/products/lib/images/product/main/al5_020255.jpg","src":"https://www.gekkeikan.co.jp/products/type07/al5/","cut":[50,65.2,46.5],"variant":false,"note":"月桂冠のアルゴスパークリング 日本酒5.0。白い250mL瓶を参照。","plate":[7,1],"pixels":320,"size":[690,690],"compare":"地の「5」と青の月桂冠を復元。曲面への印刷を平面化し、右下の小印を省いた。","observation":"青い５のほかに、もうひとつ５がある。白い瓶から少し離れて、数字の後ろの薄い影を見る。","motif":"数字"},"b23-19":{"img":"https://tshop.r10s.jp/yamasake/cabinet/seisyu/sisora/imgrc0143743236.jpg?fitin=720%3A720","src":"https://item.rakuten.co.jp/yamasake/8393/","cut":[61.2,51.4,77],"variant":false,"note":"ラムネ瓶はごく薄い水色。右上に小さく「紫宙」がある。青い生酒の丸印は紙の外。","plate":[0,0],"pixels":554,"size":[540,720],"compare":"紙を生成りに寄せ、瓶の水色を薄くした。右上の筆画や水彩のにじみに差がある。","observation":"紙の上にお酒の名前を小さく書いて、真ん中に大きくラムネの瓶。さて、青い「生酒」の丸いシールは、どっちの瓶に貼ってある？","motif":"余白"},"b72-60":{"img":"https://kikumasamune.itembox.cloud/product/009/000000000935/000000000935-01.jpg?size=l&w=ODAw&t=20250127103628","src":"https://www.kikumasamune.shop/c/liquor/volume/180ml/nk541","cut":[50,60,72],"variant":false,"note":"菊正宗の銀のネオカップ。白の「菊正宗」と黒の「しぼりたて」。","pixels":540,"size":[750,750],"observation":"「しぼりたて」の上下に、白く大きな字が二つ。読めたら左の「菊正宗」と答え合わせ。","plate":[12,3],"compare":"中央の白い図柄、横書きの「しぼりたて」、右の「生貯蔵」は対応。桃色の蓋を省き、銀の光を均した。左下の印の字形に差がある。"},"b73-61":{"img":"https://makeshop-multi-images.akamaized.net/izumisyuzou/itemimages/0010000000062_7Jg5Hl1.jpg","src":"https://izumisyuzou.shop21.makeshop.jp/shopdetail/001000000006/","cut":[50,73,40],"variant":false,"note":"泉酒造の特別純米。白地に金茶の一筆が大きく走る。","plate":[7,2],"pixels":320,"size":[800,800],"compare":"金の線の太細と払いを調整。箔の明暗、左端の細字に差が残る。","observation":"「仙」の山の底が、舟のように丸い。その下に「特別純米」がすっぽり収まった。","motif":"金色 山"},"b74-62":{"img":"https://gigaplus.makeshop.jp/kagimoto/img/bansyuikkon_jg_aiyama_hiire_720_sl_01.jpg","src":"https://www.kagimoto.com/shopdetail/000000001172/","cut":[76,55,38],"variant":false,"note":"赤い紙に金の「播州一献」。愛山の火入れ版を参照。","plate":[7,0],"pixels":307,"size":[810,491],"compare":"濃い紅と黒に近い箔の反射を復元。「一」の太さと下の欧文の間隔に差がある。","observation":"赤い紙の上で四文字の明るさが違う。「一」のたった一本の横棒にも、黒から桃色まである。","motif":"金色"},"b75-63":{"img":"https://junmai.net/wp-content/uploads/2016/04/sa0070.jpg","src":"https://junmai.net/item/%E5%A5%A5%E6%92%AD%E7%A3%A8%E3%80%80%E5%B1%B1%E5%BB%83%E7%B4%94%E7%B1%B3%E3%80%80%E3%82%B9%E3%82%BF%E3%83%B3%E3%83%80%E3%83%BC%E3%83%89/","cut":[43,54,55],"variant":false,"note":"右端の「山廃 純米」と、真ん中を太く占める「奥播磨」。スタンダードの正面。","pixels":456,"size":[622,830],"observation":"「奥」の下で「播」が左に身を寄せる。最後の「磨」で、また少し右へ。","plate":[12,4],"compare":"「奥播磨」の字のずれと右の「山廃 純米」は対応。淡い黄の地に紙目が加わり、右下の読みや容量などの小字を省いた。"},"b81-64":{"img":"https://makeshop-multi-images.akamaized.net/sakesen/itemimages/000000000196_CjvXVtb.png","src":"https://www.sakesen.com/view/item/000000000196","cut":[50,77,32],"variant":false,"note":"小さな花が黒い「呉春」を取り囲む。本丸の一升瓶。","plate":[7,3],"pixels":320,"size":[1000,1000],"compare":"灰色の枠と見出しを復元。花びらの数と脇の細字は実物と異なる。","observation":"花に囲まれて、いかにも春らしい。と、下に赤いカタカナで「ゴシュン」。急に音がする。","motif":"花"},"b82-65":{"img":"https://makeshop-multi-images.akamaized.net/sakekagiya/itemimages/0000000002932_qTRX9rk.jpg","src":"https://www.sake-kagiya.com/view/item/000000000293","cut":[50,74,48],"variant":false,"note":"「霙もよう」の周囲まで細字がびっしり入る。白い肩札は活性にごりのしるし。","plate":[6,3],"pixels":288,"size":[600,600],"compare":"「山廃純米」「にごり生原酒」と朱印を配した。霙の筆跡に差があり、左右の細字の多くは省略。","observation":"両脇は細かい字でぎっしり。真ん中の「う」だけが、ずいぶんのびのびと終わる。"},"b84-66":{"img":"https://makeshop-multi-images.akamaized.net/kimijimaya/itemimages/000000001208_0C04DTD.jpg","src":"https://shopping.kimijimaya.co.jp/view/item/000000001208","cut":[50,75,35],"variant":false,"note":"深い紺に白く浮かぶのは紀土の名ではなく「無量山」の三文字。","plate":[6,2],"pixels":280,"size":[800,800],"compare":"濃い藍地に銀色の銘を配した。箔の光沢と右の紋の細線の形は異なる。","observation":"銀の「無量山」の後ろに、大きな「紀土」が紺に紛れている。"},"b85-67":{"img":"https://www.af-1.jp/bottle/10059.jpg","src":"https://www.sake-kagiya.com/view/item/000000000461","cut":[50,71,43],"variant":false,"note":"濃紺の地を上下に使い切る「黒牛」の二文字。左下に朱印。","plate":[5,2],"pixels":258,"size":[600,600],"compare":"濃紺の縦長にし「牛」の払いを仮名で挟んだ。左の細かな白文字は省略。","observation":"「くろ」と「うし」のあいだを、「牛」の最後のひと筆が通り抜ける。"},"b86-68":{"img":"https://makeshop-multi-images.akamaized.net/kagimoto/itemimages/000000000563_wCEMqy1.jpg","src":"https://www.kagimoto.com/shopdetail/000000000563/","cut":[50,77,40],"variant":false,"note":"純米吟醸の文字は右側に赤く、喜楽里の三文字は藍色。純米版とは色が違う。","plate":[4,3],"pixels":239,"size":[599,599],"compare":"左の縦書きと紫の筆文字を復元。左端の蔵名と小印の細部は省略。","observation":"「喜」の横棒が一本、左へぐっと伸びる。ちょうどその下から、細い字で「蔵出し生原酒」が始まる。"},"b89-69":{"img":"https://isobe-sake.com/cdn/shop/products/DSC00651.jpg?v=1662884108","src":"https://isobe-sake.com/en/products/furosen_yamahaitokujun_red-label","cut":[50,70,43],"variant":false,"note":"不老泉の通称「赤ラベル」。朱赤の胴のラベルを参照。","pixels":430,"size":[1000,1000],"observation":"「不老泉」の「老」から、黒い線が左へ長く突き出す。その先に、まだ赤い紙が余っている。","plate":[12,5],"compare":"朱赤の地に黒い「不老泉」と右端の「山廃仕込 純米酒」は対応。瓶の緑と肩の部分は含めず、右の読みや小印も省略。"},"b90-70":{"img":"https://imadeya.co.jp/cdn/shop/products/029126.webp?v=1684720650","src":"https://imadeya.co.jp/products/8181778579621","cut":[49,63,34],"variant":false,"note":"横顔の左に縦組みのMONSOON。山田錦の生酒、2025〜26年版を参照。","pixels":1088,"size":[3200,2400],"observation":"横顔の左に、七文字。上から読むと NOOSNOM。下から読むと、MONSOON。","plate":[13,0],"compare":"右を向いた人物、左下から読むMONSOONと赤い印は対応。輪郭、目元、髪の線の密度に差があり、左端の細い和文は省略。","motif":"余白"},"b91-71":{"img":"https://makeshop-multi-images.akamaized.net/kimijimaya/itemimages/000000002513_0HRrQII.jpg","src":"https://shopping.kimijimaya.co.jp/view/category/ct1467","cut":[50,72,45],"variant":false,"note":"AZOLLAと松の司。横文字を縦に積んで日本語の銘と並べてある。","pixels":360,"size":[800,800],"observation":"AZOLLA の下に朱色の50。右の「松の司」は、上の A よりずいぶん低いところから始まる。","plate":[13,1],"compare":"左のAZOLLAと50、右の松の司は対応。瓶の緑を省き、暗い茶色の地に紙目を加えた。数字と白の筆先は原資料より太め。","motif":"数字"},"b92-72":{"img":"https://makeshop-multi-images.akamaized.net/sakaeya/itemimages/000000000059_PZQOeDh.jpg","src":"https://www.jizake.biz/view/item/000000000059","cut":[51,71,45],"variant":false,"note":"八十の数字は右下。表の「七本鎗」の背後に淡い大きな印が重なる。","plate":[8,2],"pixels":342,"size":[760,760],"compare":"縦横比と淡い「80」、左の二つの朱印を調整。印文の細部と左の書き込みは実物と異なる。","observation":"右下の「八十％精米」より先に、精米歩合が読めただろうか。「七本鎗」の背後に、紙いっぱいの８０が透けている。","motif":"数字"},"b94-73":{"img":"https://azumamine.com/wp-content/uploads/2020/12/あづまみね純米吟醸美山錦-1.png","src":"https://azumamine.com/product/%E3%81%82%E3%81%A5%E3%81%BE%E3%81%BF%E3%81%AD-%E7%B4%94%E7%B1%B3%E5%90%9F%E9%86%B8-%E7%BE%8E%E5%B1%B1%E9%8C%A6/","cut":[26,61,24],"variant":true,"note":"蔵元の美山錦は生と火入れの二種類を併載。放送と同じ無濾過生原酒の意匠かは未確認。","pixels":832,"size":[3467,2599],"observation":"赤い地に、裾の広い銀色の形が一つ。上も下も内側に反っている。これは何に見えるだろう。","plate":[13,2],"compare":"赤地に銀の図と右上の印、下の「あづまみね」は対応。左端で一部しか見えない銀の点を広げ、右下の円形の文字を省いた。"},"b95-74":{"img":"https://img07.shop-pro.jp/PA01356/393/product/192981514.jpg?cmsp_timestamp=20260810090934","src":"https://shop.sake-japan.jp/?pid=192981514","cut":[50,76,36.3],"variant":false,"note":"純米吟醸のグリーンラベル。緑の楕円の中に小さな丸と月が入る。酒蔵の名は下の小さな字に残った。","plate":[0,2],"pixels":215,"size":[446,595],"compare":"楕円と小円の比率を調整し、最下段の英字も復元。緑の反射と字間は写真と異なる。","observation":"上から読むと WANOTSUKI。下まで行くと、横罫を一本隔てて「月の輪酒造店」。同じラベルの中で、月と輪が席を替えている。"},"b96-75":{"img":"https://makeshop-multi-images.akamaized.net/mogura555/itemimages/0000000070192_LRo1KlJ.jpg","src":"https://sake-y.net/shopdetail/000000007019/","cut":[55,50,90],"variant":false,"note":"花を探すと、青い「紫宙」の筆の中に入っている。しそら、sisoraと読み方が二つ添えてある。","plate":[0,1],"pixels":576,"size":[480,640],"compare":"青の濃淡と花の位置、字の幅を調整。花や葉の配置は一部異なる。","observation":"ひまわりはみんな、青い「紫宙」の筆の中に咲いている。白い余白には、一輪もない。","motif":"余白 花"},"b97-76":{"img":"https://sakeroman.com/cdn/shop/files/sk_horinoi_yamakita_junmaidaiginjo_yuinoka-50_720_f.jpg?v=1778479116","src":"https://sakeroman.com/products/horinoi-junmaidaiginjo-yamakita-yuinoka-50-hiire","cut":[50,76,40],"variant":true,"note":"結の香50の火入れを参照しました。放送では火入れの有無に触れていません。","plate":[0,3],"pixels":384,"size":[960,960],"compare":"屋根と「北」の位置、左右の余白を調整。金の光沢と朱印の細部に差が残る。","observation":"金色の屋根の下に、ずんぐりした「北」。屋根のてっぺんで二本の線が交差して、ほんの少し突き出ている。","motif":"金色"},"b98-77":{"img":"https://static.wixstatic.com/media/b02a77_c834c4c8c7f34840b55734ef95862e24~mv2.png/v1/fill/w_150,h_588,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/%E5%B9%B3%E5%85%AD%E9%86%B8%E9%80%A0layer%E3%82%AD%E3%82%A6%E3%82%A4720ml.png","src":"https://www.hiraroku.com/collection","cut":[50,76,32],"variant":false,"note":"平六醸造の作品一覧から。果肉の断面をそのまま背景にして、金色の字を載せている。","plate":[2,2],"pixels":188,"size":[150,588],"compare":"果肉を縁まで広げて金文字と欧文の蔵名を戻した。種の並びは異なる。","observation":"キウイの白い芯が見えるのは左下。黒い種がぐるりと囲んでいる。"},"b99-78":{"img":"https://assets.st-note.com/production/uploads/images/334758061/rectangle_large_type_2_76ae498be7bd5d9cf74a8055e231a422.jpeg?width=1200","src":"https://note.com/hajimarisakebrew/n/n0a86b96e2bb5","cut":[50,59,15],"variant":false,"note":"醸造所が紹介した2026年の全麹。首札に「#12」、胴の黄色い波に「はじまりのお酒」。","plate":[1,5],"pixels":180,"size":[1200,628],"compare":"上辺を弧に沿って切り込み、文字の段差を戻した。下端の多色の図形は一部推定。","observation":"「はじまり」と「お酒」のあいだで、「の」が一字、黄色い舟に乗っている。"},"b24-20":{"img":"https://app.thesakecouncil.co.jp/images/sake/bottles/hajimarinoo-sake-02-2025-kizake-ver-720.jpeg","src":"https://thesakecouncil.co.jp/ja/our-sake/page/2/","cut":[50.3,71.8,29.7],"variant":true,"note":"桃色の波が並ぶ「はじまりのお酒 #02」を参照しました。放送時と同じ仕込みか、火入れの有無も含めて確認できていません。","pixels":475,"size":[1200,1600],"observation":"「はじまり」と「お酒」のあいだで、「の」が一文字、桃色の波に乗っている。","plate":[10,1],"compare":"「はじまり」「の」「お酒」の三段と左下の「#02 2026」は対応。桃色の波を横に広げ、下端の幾何模様の繰り返し方が異なる。","motif":"数字"},"b25-21":{"img":"https://makeshop-multi-images.akamaized.net/kimijimaya/itemimages/000000009681_fcAzhuI.jpg","src":"https://shopping.kimijimaya.co.jp/view/item/000000009681","cut":[50,72.8,42.5],"variant":true,"note":"槽搾直汲のラベルを参照しました。放送と同じ仕込み年かは未確認です。","plate":[8,1],"pixels":340,"size":[800,800],"compare":"縦長の形と朱印を復元。瓶の緑が上下に残り、周囲の細字と年月は省略している。","observation":"「秋」の左払いも「鹿」の左払いも、針のように細い。とくに鹿は、紙の下のほうまで脚を伸ばしている。"},"b26-22":{"img":"https://www.dewazakura.co.jp/item/img/oka-2-main.png","src":"https://www.dewazakura.co.jp/item/cat03/oka.html","cut":[73.5,73.8,39.7],"variant":false,"note":"蔵元の桜花吟醸酒。第26回の紹介にある大書の「吟醸酒」と蔵元の来歴に合致。","plate":[8,4],"pixels":345,"size":[800,870],"compare":"縦長の版に「吟醸酒」を枠いっぱいに配置。花の数と墨の濃淡が異なる。","observation":"酒の名前を尋ねられて、つい「吟醸酒」と答えそうになる。出羽桜は右肩に小さく、桜花は左下に。","motif":"花"},"b27-23":{"img":"https://tedorigawa.com/wp/wp-content/themes/tedorigawa/yoshidagura_u/assets/img/lp/lineup/modal/img_product_b01.jpg","src":"https://tedorigawa.com/yoshidagura_u/","cut":[50,75.5,36.8],"variant":false,"note":"蔵元の「石川門」で、白地に二羽の鳥と赤い差し色を確認。","plate":[1,4],"pixels":176,"size":[240,480],"compare":"右上の文字を除き、上端まで翼を伸ばした。下の鳥の尾の交点には差がある。","observation":"上の一羽は翼が紙からはみ出し、下の一羽は尾がはみ出す。喉の赤はおそろいだ。","motif":"鳥"},"b28-24":{"img":"https://img07.shop-pro.jp/PA01393/769/product/143984159.jpg?cmsp_timestamp=20190706124601","src":"https://sake-akiyama.jp/?pid=143984159","cut":[49.8,76,36.8],"variant":true,"note":"生酛純米吟醸 愛山 活性にごりの資料。番組と同じ仕込み・年かは未確認。","plate":[2,0],"pixels":184,"size":[500,500],"compare":"縦長の組み方と右下の白文字を戻した。桃色はやや明るく、下の細字は省いた。","observation":"八文字もある。右の一列に「十六代」を小さく詰めても、左端の「門」の足は紙の下ぎりぎりだ。"},"b29-25":{"img":"https://azuma-toyokuni.com/wp-content/uploads/2023/10/ph_azumatoyokuni_04-1.jpg","src":"https://azuma-toyokuni.com/item/323/","cut":[48.2,78.4,14.6],"variant":false,"note":"蔵元の「生貯蔵酒 東豊國 生きな酒」。本醸造の表示を確認。","plate":[4,1],"pixels":233,"size":[1296,1600],"compare":"金地を暗くし、花を大きくした。花弁の線と箔の反射は実物と異なる。","observation":"「生」と「酒」だけ拾って読むと、生酒になってしまう。花の真ん中に「きな」がいる。","motif":"金色 花"},"b30-26":{"img":"https://starfield-sake.com/cdn/shop/files/3D7752AA-27EE-4FFD-8D3E-9DEF564DA09B_800x.jpg?v=1718859044","src":"https://starfield-sake.com/products/%E7%89%B9%E7%B4%84%E5%BA%97%E9%99%90%E5%AE%9A-%E5%BB%A3%E5%96%9C-%E7%B4%94%E7%B1%B3%E5%8E%9F%E9%85%92-%E3%81%8A%E3%82%93%E3%81%96%E3%82%8D%E3%81%A3%E3%81%8F-720ml","cut":[51,75.7,34.1],"variant":false,"note":"廣喜 純米原酒 おんざろっく。白いラベルにグラスと氷の線画。","plate":[6,0],"pixels":272,"size":[800,800],"compare":"銘と杜氏名を戻し、氷のグラスを下に収めた。氷の輪郭と朱印の細部は異なる。","observation":"「おんざろっく」のひらがなが一字ずつ、氷を入れたグラスに落ちていきそうだ。"},"b31-27":{"img":"iwate-homare.png","src":"https://www.sakeno-kosuga.com/SHOP/im-024s.html","cut":[37.4,54.8,79],"variant":false,"note":"「岩手誉 特別純米酒」の胴のラベル。紺の銘と黒い縦書きを参照。","pixels":404,"size":[512,512],"observation":"右から「岩手」、左へ移って「誉」。その途中、いちばん狭いところに「特別純米酒」の五文字がきちんと入っている。","plate":[10,2],"compare":"右の「岩手」、左の「誉」、中央の「特別純米酒」は対応。紺の筆画の幅に差があり、瓶の肩に掛かる札は含めていない。"},"b32-28":{"img":"https://akimotosaketen.jp/admin/wp-content/uploads/IMG_20261202_152956.jpg","src":"https://akimotosaketen.jp/admin/?p=33064","cut":[49.3,47,64.3],"variant":false,"note":"実瓶の黒地に金色の山本と英文、細いピンクの光線を確認。","pixels":831,"size":[1293,1258],"observation":"SPARKLING の三文字目と四文字目のあいだへ、桃色の光が落ちてくる。下の YAMAMOTO では、どこを通るだろう。","plate":[10,3],"compare":"桃色の光が上下の金の英字を分ける位置、右の「山本」は対応。星の先端の形が異なり、右端の細字を省いた。","motif":"金色"},"b33-29":{"img":"https://kawata-saketen.com/wp-content/uploads/2025/03/IMG_1349.jpg","src":"https://kawata-saketen.com/2025/03/28/%E7%A5%9E%E4%BA%80%E3%80%80%E7%B4%94%E7%B1%B3%E9%85%92-%E9%98%BF%E6%B3%A2%E5%B1%B1%E7%94%B0%E9%8C%A6%E3%80%80%E3%82%AA%E3%83%AC%E3%83%B3%E3%82%B8%E3%83%A9%E3%83%99%E3%83%AB%EF%BC%88%E9%99%90%E5%AE%9A/","cut":[56,69.2,32.6],"variant":false,"note":"神亀の純米酒。橙の縁取りの中に黒い銘と「シンカメ」の文字。","pixels":1862,"size":[5712,4284],"observation":"上の橙色の縁に、小さな亀が一匹。真ん中の大きな「神亀」を読んでいるうちは、なかなか目が合わない。","plate":[14,2],"compare":"右の「純米酒」を修正。亀、橙の縁とシンカメを照合。小さな文字と周囲の模様を一部省略。"},"b35-30":{"img":"https://kanda-konishi.com/images/detailed/3/2166_kinoene-nama-apple-01.jpg","src":"https://kanda-konishi.com/sake/720ml-ja-7/","cut":[50,62.8,59],"variant":false,"note":"甲子林檎 純米吟醸生酒。赤い林檎と縦長の白いラベル。","pixels":590,"size":[1000,1000],"observation":"赤い林檎と「甲子林檎」のあいだに、小さな水色の葉がある。紙のいちばん下にも、もう一枚。","plate":[10,5],"compare":"上の林檎と下の「甲子林檎」、水色の葉は対応。瓶の輪郭を省き、下段の英文と縦書きの説明を罫線に置き換えた。","motif":"余白"},"b35-31":{"img":"https://makeshop-multi-images.akamaized.net/wakamatsuya/itemimages/000000000506_uGDcvqR.jpg","src":"https://eshop.wakamatsuyasaketen.com/view/item/000000000506","cut":[37.5,74.7,38.3],"variant":false,"note":"山本ど辛。白地に赤い大きな筆文字の版。","plate":[3,5],"pixels":229,"size":[599,599],"compare":"赤い箔の縦の光を戻し、未確認の小書きを除いた。左下の印と筆先の形には差がある。","observation":"「ど」の懐に「辛」が入った。"},"b35-32":{"img":"https://terada.itembox.cloud/product/000/000000000018/000000000018-01.jpg?size=l&w=ODAw&t=20261023103059","src":"https://www.teradahonke.co.jp/c/all/sake/gd18","cut":[50,81.4,25.8],"variant":false,"note":"寺田本家の純米酒五人娘。黒地に白の筆文字、赤い印。","plate":[3,0],"pixels":206,"size":[800,800],"compare":"左の字と欧文を小さくした。朱印の輪郭と白い筆のかすれには差がある。","observation":"黒地に白い「五人娘」。左下の赤い印に「娘」の筆先がちょっとかかっている。"},"b35-33":{"img":"https://ec-hakkaisan.com/cdn/shop/files/seisyu_2_1134x1134.jpg?v=1722313910","src":"https://ec-hakkaisan.com/products/1060","cut":[51.5,76.9,30.2],"variant":false,"note":"蔵元公式の清酒 八海山。白地に黒文字と金色の円の正面図。","plate":[8,3],"pixels":342,"size":[1134,1134],"compare":"黄色の暈し、山の縁、筆先を調整。欄外の住所と細かな商標文字は省略。","observation":"雪の残った山は左上。では、黒い「山」の字はどこにあるだろう。「海」よりも低い。","motif":"金色 山"},"b35-34":{"img":"https://www.gekkeikan.co.jp/products/lib/images/product/main/tokusen_005506.jpg","src":"https://www.gekkeikan.co.jp/products/type03/tokusen/","cut":[50,70,32.3],"variant":false,"note":"月桂冠公式の特撰。緑と金の枠、中央に縦書きの月桂冠。","plate":[3,2],"pixels":222,"size":[690,690],"compare":"緑の枠を縦長にして中央の三文字を拡大した。左右の微細な表記とバーコードは省略。","observation":"赤い GEKKEIKAN の真下に、黒い「月桂冠」。真ん中の「桂」から水色の細い線が四方へ走る。"},"b37-35":{"img":"https://assets.st-note.com/img/1757916591-XNZTP07BnUb16efc8gjGdros.jpg","src":"https://note.com/fuaa_ambient/n/n374369e47853","cut":[47,69,56],"variant":false,"note":"猩猩宴で撮影された裏面。#04 2025 Lot No.0 の印字と150本の記載を確認。市販版とは分けて読む。","pixels":510,"size":[911,911],"observation":"こちらは裏側。何本造ったかまで書いてある。150本。","plate":[11,0],"compare":"裏面の「#04 2025」「Lot No.0」、黒地の品目と容量は対応。製造数の記載を上段に移し、二次元コードや説明文、住所を省略。校章の形にも差がある。","motif":"数字"},"b38-36":{"img":"https://isobe-sake.com/cdn/shop/files/DSC04797_ffe8b019-0f27-4602-bdba-56d4da4de24d.jpg?v=1721831221","src":"https://isobe-sake.com/products/hiran_nikomaru","cut":[50,75.1,38.5],"variant":false,"note":"飛鸞にこまる。白地に緑の丸い図柄とHIRANの文字。","pixels":385,"size":[1000,1000],"observation":"HIRAN の下に HIRADO。銘柄と地名は、四文字目まで同じだ。最後の N の右上から、穂が伸びている。","plate":[11,1],"compare":"緑の丸い印と穂、HIRAN、HIRADOの順は対応。丸の中の線の間隔が少し広く、下段の英文も大きい。","motif":"余白 数字"},"b39-37":{"img":"https://item-shopping.c.yimg.jp/i/n/kyoto-fukushima_yukino-bisyu-hi-jg-720gift_1","src":"https://ji0vif.main.jp/brineman4945783.html","cut":[40.2,81.5,30.1],"variant":false,"note":"雪の茅舎 美酒の設計。白地に青い蛇の目、斜めの白い肩貼り。","plate":[5,4],"pixels":270,"size":[900,900],"compare":"水色の輪と灰色の銘を配し直した。輪の幅と「美酒の設計」の運筆は異なる。","observation":"きき酒のお猪口をのぞくと、底に青い蛇の目がある。その真ん中に「美酒の設計」と書き込んだ格好だ。"},"b40-38":{"img":"https://www.sakayasake.com/cdn/shop/files/hakkaisan-tokubetsu-junmai-sake---720ml-33218367.png?v=1722285036&width=1080","src":"https://www.sakayasake.com/products/hakkaisan-tokubetsu-junmai-sake-720ml","cut":[50,76.2,37],"variant":false,"note":"第40回で紹介された濃い青瓶、白っぽいラベル、ローマ字のHAKKAISANに一致。","plate":[6,4],"pixels":296,"size":[800,800],"compare":"縦長の紺枠に赤い銘と山を収め直した。英語の説明文は省き、山の裾の形に差がある。","observation":"「八」を山頂にして、「海」と「山」が裾を広げる。ずっと下に、もう一つ青い山。","motif":"山"},"b41-39":{"img":"https://img11.shop-pro.jp/PA01060/083/product/10292815.jpg?cmsp_timestamp=20241206105518","src":"https://hamachidori.net/?pid=10292815","cut":[50,78.5,33],"variant":true,"note":"蔵元の「純米吟醸 美山錦」。番組記録は「美山錦 浜千鳥」まで。","plate":[8,0],"pixels":330,"size":[1000,1000],"compare":"左右の短冊と筆のかすれを復元。紙の光沢、両端の小さな説明は省略。","observation":"「浜」の下に「千」。最後の「鳥」は左へ寄って、長い尾のような一画を右へ払う。","motif":"鳥"}};
const $=(s,r=document)=>r.querySelector(s),all=(s,r=document)=>Array.from(r.querySelectorAll(s)),id=i=>document.getElementById(i)
const plain=(r,s)=>$(s,r)?.textContent.trim()||'',pad=n=>('00'+n).slice(-3)
const esc=s=>String(s).replace(/[&<>"']/g,a=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[a])
const hasStudy=k=>!!materials[k].plate
function credits(k){
 const src=materials[k].src,host=esc(new URL(src).hostname.replace(/^www\./,''))
 return '<a class="attribution" href="'+esc(src)+'" target="_blank" rel="noopener noreferrer" title="'+host+'" aria-label="'+esc(shelf.get(k).title)+'の資料元　'+host+'（別のタブで開く）">資料元 ↗</a>'
}
function labelArt(k){
 const zoom='#labels?b='+k
 return '<div class="bArt"><a class="poster" href="'+zoom+'" aria-label="'+esc(shelf.get(k).title)+'のラベルを拡大">'+printBlock(k)+'</a><p class="caption">'+esc(materials[k].observation)+'</p>'+edition(k)+'<div class="printFoot"><a class="toPrint" href="'+zoom+'">ラベルを拡大　→</a>'+credits(k)+'</div></div>'
}

document.addEventListener('click',e=>{
 let btn=e.target.closest('button')
 if(!btn)return
 if(btn.dataset.track){
  const area=btn.closest('.djtest')
  area.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)))
  area.querySelector('.answerTrack').innerHTML=btn.dataset.track==='ban'?'<b>放送順　八海山 → 月桂冠</b>須川さんによると、淡麗な八海山の直後には、ラベルの目盛りが「中位」の月桂冠にも味のふくらみを感じる。':'<b>仮説　五人娘 → 月桂冠</b>濃醇な五人娘の後なら、月桂冠はずいぶん軽く感じられるだろうか。この順番は番組では試していない。'
 }
 if(btn.dataset.guess){
  const group=btn.closest('#compare'),test=$('.blindGame',group)
  const answer=KikiURL.hash($('.example>div:first-child .labelLink',group))==='#b23-19'?'甲':'乙'
  $('.verdict',test).textContent=(answer===btn.dataset.guess?'当たり。':'惜しい。')+'ラムネの絵があるのは'+answer+'。須川さんは泡と甘酸っぱさに、絵のとおりの味を感じたそうだ。'
  $('.guessButtons',test).hidden=true
  group.classList.remove('covered')
  const btn2=$('button[data-veil]',group)
  btn2.textContent='もう一度、絵を隠す';btn2.setAttribute('aria-pressed','false')
  $('.preamble .pairInfo',group).hidden=true
  group.classList.add('revealed')
 }
 if(btn.dataset.veil){
  const group=btn.closest('#compare')
  const on=group.classList.toggle('covered')
  if(on)prepareTest(group)
  else if($('.blindGame',group))$('.blindGame',group).hidden=true
  btn.setAttribute('aria-pressed',on);btn.textContent=on?'銘柄と絵を戻す':'銘柄と絵を隠す'
 }
})
const djtest='<div class="djtest"><strong>月桂冠のひとつ前を入れ替える</strong><div><button data-track="ban" aria-pressed="true">八海山</button><button data-track="try" aria-pressed="false">五人娘</button></div><div class="answerTrack" aria-live="polite"><b>放送順　八海山 → 月桂冠</b>須川さんによると、淡麗な八海山の直後には、ラベルの目盛りが「中位」の月桂冠にも味のふくらみを感じる。</div><a href="#comparison?ids=b35-33,b35-34" class="ink">放送の二本を並べて読む →</a></div>'
function insertEditorial(o){
 if(!o)return
 let box=$('#reader .ep-reading')
 if(o.sec==='notes'){
 const num=o.el.dataset.i
 const score=scoreRows.find(row=>row[0].startsWith('b'+num+'-'))
 if(score)box.insertAdjacentHTML('beforeend',tasteLink(score[0]))
 if(num==='35')box.insertAdjacentHTML('beforeend','<a class="ink" target="_blank" rel="noopener" href="https://djnaoyaman.github.io/djkiyo/mixes/pillow-talk/">DJ KIYO『Pillow Talk』の曲順 ↗</a>')
 if(['23','96'].includes(num))box.insertAdjacentHTML('beforeend','<a class="ink readon" href="#comparison?ids=b23-19,b96-75">紫宙のラムネとひまわりを見比べる →</a>')
 if(['95','97'].includes(num))box.insertAdjacentHTML('beforeend','<a class="ink readon" href="#apple">青リンゴの位置を比べる →</a>')
 if(num==='102'){
   box.insertAdjacentHTML('beforeend','<div><a class="ink readon" href="#find?q=大五郎">試しに「大五郎」で引いてみる →</a></div><a class="ink readon" href="https://djnaoyaman.github.io/youkai/gendai-yokai.html" rel="noopener" target="_blank">一見坊の『日本妖怪学体系』で近現代妖怪を読む ↗</a>')
  }
 if(num==='37')box.insertAdjacentHTML('beforeend','<a class="ink readon" rel="noopener" target="_blank" href="https://note.com/hajimarisakebrew/n/na43462c4dbb6">旧水分小学校の記録　はじまりの学校 ↗</a>')
 }
 if(o.key==='e2')$('#detail .essay .tags').insertAdjacentHTML('beforebegin',djtest)
}
function prepareTest(area){
 const test=$('.blindGame',area)
 if(!test)return
 area.classList.remove('revealed')
 $('.preamble .pairInfo',area).hidden=false
 test.hidden=false
 $('.guessButtons',test).hidden=false
 $('.verdict',test).textContent=''
 const tray=$('.example',area)
 if(Math.random()<0.5)tray.append(tray.firstElementChild)
 all('.blind',tray).forEach((b,i)=>b.textContent=i?'乙':'甲')
}
function comparisonNotes(params){
 const area=id('compare')
 all('.preamble',area).forEach(i=>i.remove());area.classList.remove('covered','revealed')
 if(chosen.length!==2)return
 const focus=chosen.includes('b23-19')&&chosen.includes('b96-75')
 $('.example',area).insertAdjacentHTML('beforebegin','<div class="preamble">'+(focus?'<p class="pairInfo">紫波酒造店の夏の二本。ラムネの瓶の絵の右上に小さく「紫宙」。もう一方は、大きく書いた「紫宙」の字の中にひまわりが咲いている。</p><div class="blindGame" hidden><div class="guessButtons"><p>紫宙の「ラムネ」と「ひまわり」。味の話を読んで、ラムネの絵のほうを当ててください。</p><button data-guess="甲">甲がラムネ</button> <button data-guess="乙">乙がラムネ</button></div><p class="verdict" role="status"></p></div>':'')+'<button data-veil="yes" aria-pressed="false">銘柄と絵を隠す</button></div>')
 all('.example>div',area).forEach((x,j)=>{
 x.insertAdjacentHTML('afterbegin','<span class="blind">'+(j?'乙':'甲')+'</span>')
 })
 if(focus&&params.get('blind')==='1')$('button[data-veil]',area).click()
}

// 言葉と登場順を二つの譜面にする。音声・成分分析のデータは使わない。
const scoreRows=[
 ['b95-74',['若い桃','香り','peach'],['青リンゴ','軽い甘み','sweet'],['旨み','柑橘の苦みのあと','rich']],
 ['b97-76',['洋梨','香り','pear'],['青リンゴ','桃の甘みのあとの酸味','sour'],['ライム','あとに残る苦み','bitter']],
 ['b63-54',['りんごと桜桃','香り','peach'],['柑橘と洋梨','酸と甘み','sour'],['苦み','力強く、長く','bitter']],
 ['b72-60',['りんごからバナナ','移り変わる香り','pear'],['梨とレモン','甘みから酸へ','sweet'],['辛さ','大根のような渋みも','dry']],
 ['b74-62',['黄桃とプラム','香り','peach'],['いちご','甘み','sweet'],['苦み','旨みのあとにすっと消える','bitter']],
 ['b96-75',['すもも','香り','peach'],['洋梨','波のように寄せる甘み','sweet'],['ほろ苦さ','柑橘の酸が引いたあと','bitter']],
 ['b75-63',['みそとチーズ','熟成の香り','roast'],['酸と渋み','みりんの甘みのあと','sour'],['旨み','苦みとともに長く残る','rich']],
 ['b89-69',['烏龍茶','木の香りも','roast'],['酸','力強い','sour'],['旨み','カカオの甘苦さのあと','rich']],
 ['b91-71',['ヨーグルト','バナナも香る','pear'],['メロンとぶどう','甘み','sweet'],['苦み','クリームのコクからキレへ','bitter']],
 ['b73-61',['すいかとメロン','若い香り','pear'],['甘み','やわらかな口当たり','soft'],['辛さ','ほろ苦く、短く切れる','dry']]
]
const scoreSets=[
 ['青リンゴは、甘いか。酸っぱいか。','月の輪の青リンゴは、口に含んですぐの甘み。山北では桃と巨峰の甘みが過ぎてから、青リンゴの酸が来る。さて最後に残るのは、月の輪には旨み、山北にはライムの苦み。'],
 ['りんごで始まる二本の行き先。','片方は苦み、もう片方は辛さ。途中で梨の甘みが出てくるところまで、よく似ている。'],
 ['プラムとすもも。最後にまた出会う？','播州一献はいちごの甘みから旨みへ。紫宙は洋梨の甘みが引くと柑橘の酸が来る。二本の話にもう一度、同じ言葉が出てくる。苦みだ。'],
 ['山廃を二本。旨みまでの道のりは？','みそ、チーズ、みりんと台所をひと回りする奥播磨。烏龍茶からチョコレートへ向かう不老泉。舌に長く旨みが残るところで、ようやく話が合う。'],
 ['キレがいいと、余韻は短い？','松の司は力強く切れたあとも余韻が続く。仙介は、ほろ苦さと辛さを残して短く切れる。キレのよさと余韻の長さには、別々に丸をつけておきたい。']
]
// 花弁、角、重なりは副読本の図案。色と形を言葉に割り当てる。
const strokes={peach:['#ff967c',3,1.1,.2],pear:['#98ebe0',5,.73,.4],sweet:['#e8fb72',3,1.2,.3],sour:['#e8fb72',6,1.3,.7],bitter:['#ffb965',11,.62,.8],rich:['#d5afff',4,1.4,.6],roast:['#eab98f',7,.76,.6],soft:['#ffc0df',2,.78,.6],dry:['#80d3ff',9,.56,.5]}
function traceInk(canvas,mode,seed,phase=0,fraction=0,to=mode){
 const ctx=canvas.getContext('2d'),dims=canvas.getBoundingClientRect()
 if(!dims.width||!dims.height)return
 const size=Math.min(1080,Math.round(dims.width*Math.min(2.5,devicePixelRatio||1)))
 if(canvas.width!==size||canvas.height!==size){canvas.width=size;canvas.height=size}
 const TAU=Math.PI*2,a=strokes[mode],b=strokes[to],t=fraction
 const bend=(n,v)=>n+(v-n)*t
 const color='#'+[1,3,5].map(k=>Math.round(bend(parseInt(a[0].slice(k,k+2),16),parseInt(b[0].slice(k,k+2),16))).toString(16).padStart(2,'0')).join('')
 ctx.setTransform(size/500,0,0,size/500,0,0)
 ctx.clearRect(0,0,500,500)
 ctx.strokeStyle=color;ctx.globalAlpha=.91;ctx.lineWidth=size<400?1.7:1.12;ctx.lineJoin='round'
 const radius=(s,n,ang,u)=>{
  const theta=ang*s[1]+u*(.57+.06*(seed%4))+seed*1.31+phase*.17
  const wave=Math.cos(theta)
  const form=n==='sour'||n==='dry'?2*Math.asin(wave)/Math.PI:wave
  return 145+43*u+s[2]*(23*form+9*Math.cos((s[1]+1)*ang+u*2.8-phase*.28+seed))+7*Math.sin(ang*2+u*3.5+seed*.2+phase*.17)
 }
 const count=39
 for(let n=0;n<count;n++){
  const u=n/(count-1)*2-1,rot=u*.31+phase*.05+.2
  const tilt=1-.15*Math.sin(u*2.2+phase*.21+seed*.21)**2
  const dx=24*Math.sin(u*1.7+phase*.13),dy=25*Math.cos(u*2+seed+phase*.12)
  ctx.beginPath()
  for(let j=0;j<=224;j++){
   const q=TAU*j/224
   const r=bend(radius(a,mode,q,u),radius(b,to,q,u))
   const x=250+dx+Math.cos(q+rot)*r*.905,y=250+dy+Math.sin(q+rot)*r*.92*tilt
   if(!j)ctx.moveTo(x,y);else ctx.lineTo(x,y)
  }
  ctx.closePath();ctx.stroke()
 }
 return color
}
let flavorFrame=0, pair=[0,1],spot=0,showNames=false,running=false
function scorePermalink(){
 id('shareScore').hidden=true
 id('sameSet').textContent='この組のURLをコピー'

 const h='#taste?pair='+pair.map(i=>scoreRows[i][0]).join(',')+'&at='+Math.round(spot)
 id('sameSet').href=h
 if(KikiURL.current().startsWith('#taste'))KikiURL.replace(h)
}
function scorePaint(){
 const stage=spot<25?0:spot<75?1:2,a=spot<50?0:1,ratio=(spot-a*50)/50
 const t=ratio*ratio*(3-2*ratio)
 const faces=all('.twins .face')
 for(let i=0;i<2;i++){
  const row=scoreRows[pair[i]],face=faces[i],tag=row[stage+1]
  const color=traceInk($('canvas',face),row[a+1][2],pair[i]+1,spot*.057,t,row[a+2][2])
  if(color)face.style.setProperty('--signal',color)
  const heading=$('h3',face)
  if(heading.textContent!==tag[0]){heading.textContent=tag[0];heading.dataset.long=String(tag[0].length>5)}
  $('p',face).textContent=tag[1]
 }
 id('scrub').value=spot
 id('scrub').style.setProperty('--fill',spot+'%')
 id('scrub').setAttribute('aria-valuetext',['香り','口に含む','あと味'][stage]+'　'+faces.map(e=>$('h3',e).textContent+' '+$('p',e).textContent).join('、'))
 all('.ticks button').forEach((b,i)=>b.setAttribute('aria-pressed',String(stage===i)))
}
function pauseScore(){
 cancelAnimationFrame(flavorFrame);running=false
 id('autoScore').setAttribute('aria-pressed','false');id('autoScore').setAttribute('aria-label','譜面を自動で動かす')
}
function scoreRun(){
 if(running){pauseScore();scorePermalink();return}
 if(spot>=99)spot=0
 running=true;id('autoScore').setAttribute('aria-pressed','true');id('autoScore').setAttribute('aria-label','譜面を止める')
 const start=performance.now(),prior=spot
 let prev=0
 function move(now){
  if(activeSec!=='taste'||!running)return
  if(now-prev>=32){
   spot=Math.min(100,prior+(now-start)/135);prev=now;scorePaint()
   if(spot>=100){pauseScore();scorePermalink();return}
  }
  flavorFrame=requestAnimationFrame(move)
 }
 flavorFrame=requestAnimationFrame(move)
}
function renderScore(){
 const combo=pair[0]%2===0 && pair[1]===pair[0]+1 ? pair[0]/2:-1
 id('setNo').textContent=combo<0?'自由選択':'0'+(combo+1)+' / 05'
 id('listenTo').textContent=combo<0?'どこで二本の印象が分かれる？':scoreSets[combo][0]
 id('uncover').setAttribute('aria-pressed',String(showNames))
 id('uncover').textContent=showNames?'銘柄を伏せる':'銘柄を明かす'
 id('cueLine').textContent=showNames?'もう一度、銘柄を見ながら二本を比べてください。':'銘柄を伏せた二本。横に滑らせて、香りからあと味まで。'
 const panel=$('.afterScore')
 panel.hidden=!showNames
 $('p',panel).textContent=combo<0?'':scoreSets[combo][1]
 const sources=[]
 all('.twins .face').forEach((face,i)=>{
  const k=scoreRows[pair[i]][0],o=shelf.get(k),article=o.el,r=$('.record',article)
  const n=$('.known',face)
  n.hidden=!showNames
  n.innerHTML=!showNames?'':'<a href="#'+k+'">'+esc(o.title)+' ↗</a>'
  if(showNames){
   const picture=printBlock(k)
   sources.push('<article><a class="creditPicture" aria-label="'+esc(o.title)+'のラベルを見る" href="#'+k+'">'+picture+'</a><div><a href="#'+k+'"><strong>'+'AB'[i]+'　'+esc(o.title)+' ↗</strong></a><a href="#n'+article.dataset.i+'">'+esc(plain(r,'b'))+'の章</a><a class="listenLink" rel="noopener" target="_blank" href="'+esc($('.external',r).href)+'">Podyで聴く ↗</a></div></article>')
  }
  const choice=id('choose'+'AB'[i]);choice.value=pair[i]
  Array.from(choice.options).forEach((op,j)=>op.disabled=j===pair[1-i])
 })
 id('sourceScore').innerHTML=sources.join('')
 if(showNames)KikiCast.score()
 scorePaint()
}
function scoreChange(next){
 pauseScore();pair=next;showNames=false;spot=0
 id('tasteChoice').hidden=true;id('pickPair').setAttribute('aria-expanded','false')
 renderScore();scorePermalink()
}
function startTasting(params){
 pauseScore()
 id('sameSet').textContent='この組のURLをコピー';id('shareScore').hidden=true
 const found=(params.get('pair')||'').split(',').map(k=>scoreRows.findIndex(row=>row[0]===k))
 pair=found.length===2&&found[0]!==found[1]&&found.every(n=>n>=0)?found:[0,1]
 spot=Math.max(0,Math.min(100,Number(params.get('at'))||0));showNames=false
 id('tasteChoice').hidden=true;id('pickPair').setAttribute('aria-expanded','false')
 renderScore()
 id('sameSet').href='#taste?pair='+pair.map(i=>scoreRows[i][0]).join(',')+'&at='+Math.round(spot)
}
function mountTasting(){
 for(const idkey of ['chooseA','chooseB']){
  const box=id(idkey)
  scoreRows.forEach(([k],i)=>box.add(new Option(shelf.get(k).title,i)))
  box.onchange=()=>{
   pair[idkey==='chooseA'?0:1]=+box.value
   showNames=false;pauseScore();renderScore();scorePermalink()
  }
 }
 id('uncover').onclick=()=>{showNames=!showNames;renderScore()}
 id('autoScore').onclick=scoreRun
 id('sameSet').onclick=async()=>{
  pauseScore();scorePermalink()
  const url=KikiURL.full(id('sameSet').href)
  try{
   await navigator.clipboard.writeText(url);window.KikiMina?.event("share")
   id('sameSet').textContent='URLをコピーしました'
  }catch{
   const input=id("shareScore")
   input.value=url;input.hidden=false;input.focus();input.select()
   id('sameSet').textContent='URLを選択しました'
  }
 }
 id('pickPair').onclick=()=>{
  const chooser=id('tasteChoice')
  chooser.hidden=!chooser.hidden
  id('pickPair').setAttribute('aria-expanded',String(!chooser.hidden))
  if(!chooser.hidden)chooser.scrollIntoView({block:'nearest'})
 }
 id('mixScore').onclick=()=>{
  const choices=scoreRows.map((r,i)=>i).filter(i=>!pair.includes(i)), first=choices.splice(Math.floor(Math.random()*choices.length),1)[0]
  scoreChange([first,choices[Math.floor(Math.random()*choices.length)]])
 }
 const shift=dir=>{const i=(Math.floor(pair[0]/2)+dir+5)%5;scoreChange([i*2,i*2+1])}
 id('prevSet').onclick=()=>shift(-1);id('nextSet').onclick=()=>shift(1)
 const seek=x=>{pauseScore();spot=x;scorePaint()}
 id('scrub').oninput=e=>seek(+e.target.value)
 id('scrub').onchange=scorePermalink
 all('.ticks button').forEach(b=>b.onclick=()=>{seek(+b.dataset.point);scorePermalink()})
 const slider=$('.twins')
 const drag=e=>{const d=slider.getBoundingClientRect();seek(Math.min(100,Math.max(0,(e.clientX-d.left)*100/d.width)))}
 slider.onpointerdown=e=>{if(e.target.closest('a')||e.button!==0)return;slider.setPointerCapture(e.pointerId);drag(e)}
 slider.onpointermove=e=>{if(slider.hasPointerCapture(e.pointerId))drag(e)}
 slider.onpointerup=e=>{if(slider.hasPointerCapture(e.pointerId))scorePermalink()}
 const drawMini=()=>{all('.etch').forEach((el,i)=>traceInk(el,i%2?'sour':'sweet',i%2+1,.5))}
 new ResizeObserver(drawMini).observe($('.homeScore'))
 new ResizeObserver(drawMini).observe($('.c3 .booklet'))
 new ResizeObserver(()=>{if(!id('taste').hidden)scorePaint()}).observe(slider)
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)pauseScore()})
}
function tasteLink(key){
 const index=scoreRows.findIndex(row=>row[0]===key)
 if(index<0)return ''
 const start=index-index%2
 const duo=scoreRows.slice(start,start+2).map(s=>s[0]).join(',')
 return '<a class="scoreFrom" href="#taste?pair='+duo+'">味の譜面で二本を比べる　→</a>'
}

function edition(k){
 const r=materials[k]
 return r.variant?'<details class="edition"><summary>参考版について</summary><p>'+esc(r.note.replace(/^写真の品/,'参照した酒').replace(/^写真は/,'参照したのは'))+'</p></details>':''
}
function drawSheets(params){
 const ids=Object.keys(materials).filter(hasStudy).sort((a,b)=>+a.split('-')[1]-b.split('-')[1])
 const selected=params.get('b'), focus=ids.includes(selected), at=ids.indexOf(selected)
 const panel=id('paper'), q=id('proofSearch'),c=id('proofCount')
 $('.allproof').hidden=!focus;$('.labFind').hidden=focus;$('#labels .chapter').hidden=focus
 q.value=focus?'':params.get('q')||''
 const move=d=>ids[(at+d+ids.length)%ids.length]
 const toolbar=focus?'<nav class="proofSteps"><a href="#labels?b='+move(-1)+'">←　前のラベル</a><b>'+String(at+1).padStart(2,'0')+' / '+ids.length+'</b><a href="#labels?b='+move(1)+'">次のラベル　→</a></nav>':''
 panel.classList.toggle("solo",focus)
 const record=k=>{
  const o=shelf.get(k),r=materials[k],title=esc(o.title)
  const frame='<div class="frame">'+printBlock(k)+'</div>'
  const images=focus
   ? '<div class="matched" data-zoom="1" tabindex="0" role="group" aria-label="'+title+'のラベル。Enterキーで拡大、矢印キーで移動、Escキーで全体に戻ります">'+frame+'</div><div class="zoomBar"><span>ラベルを拡大</span><div role="group" aria-label="拡大率"><button data-mag="1" aria-pressed="true">全体</button><button data-mag="2" aria-pressed="false">2倍</button><button data-mag="3" aria-pressed="false">3倍</button></div></div>'
   : '<a class="matched" aria-label="'+title+'のラベルを拡大" href="#labels?b='+k+'">'+frame+'</a>'
  const meta=esc(plain(o.el,'.row span'))+'　'+esc($('summary .row',o.el).lastChild.textContent)
  return '<article class="proofRow" data-row="'+k+'"><div class="mini">'+meta+'</div><h3><a href="#'+k+'">'+title+'</a></h3>'+images+'<p class="marginal">'+esc(r.observation)+'</p>'+edition(k)+'<div class="proofFooter">'+(focus?credits(k):'<a href="#labels?b='+k+'">拡大する</a>')+'<a href="#'+k+'">この酒を読む　→</a></div></article>'
 }
 const filter=()=>{
  const a=tokens(q.value)
  const motif=all('[data-ink]').some(b=>b.dataset.ink===q.value)
  const list=focus?[selected]:ids.filter(k=>motif?(materials[k].motif||'').split(' ').includes(q.value):fits(shelf.get(k),a))
  c.textContent=list.length+' / '+ids.length
  panel.innerHTML=toolbar+list.map(record).join('')+(list.length?'':'<p>該当するラベルはありません。<button class="clearInk">すべてのラベルに戻る</button></p>')
  if(focus)mountZoom(panel)
  if(!list.length)$('.clearInk',panel).onclick=()=>{q.value='';q.oninput();q.focus()}
  all('[data-ink]').forEach(b=>b.setAttribute('aria-pressed',String(q.value===b.dataset.ink)))
 }
 q.oninput=()=>{filter();KikiURL.replace('#labels'+(q.value?'?q='+encodeURIComponent(q.value):''),{fromPod:history.state?.fromPod})}
 all('[data-ink]').forEach(b=>b.onclick=()=>{q.value=q.value===b.dataset.ink?'':b.dataset.ink;q.oninput()})
 filter()
}
function mountZoom(root){
 const view=$('.matched',root),hint=$('.zoomBar span',root)
 let scale=1,x=.5,y=.5,drag=null
 const bounds=n=>Math.min(1,Math.max(0,n))
 function update(){
  view.dataset.zoom=scale
  view.style.setProperty('--zoom',scale)
  view.style.setProperty('--zx',x*100+'%');view.style.setProperty('--zy',y*100+'%')
  all('[data-mag]',root).forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.mag===scale)))
  hint.textContent=scale>1?'ドラッグで移動':'ラベルを拡大'
 }
 all('[data-mag]',root).forEach(b=>b.onclick=()=>{scale=+b.dataset.mag;if(scale===1)x=y=.5;update()})
 view.onpointerdown=e=>{
  const frame=e.target.closest('.frame')
  if(!frame||e.button!==0||!e.isPrimary)return
  const box=frame.getBoundingClientRect()
  drag={id:e.pointerId,box,x,y,u:e.clientX,v:e.clientY}
  view.setPointerCapture(e.pointerId)
 }
 view.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId||scale===1)return
  const d=drag.box.width*(scale-1)
  x=bounds(drag.x-(e.clientX-drag.u)/d);y=bounds(drag.y-(e.clientY-drag.v)/d);update()
 }
 view.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return
  if(Math.hypot(e.clientX-drag.u,e.clientY-drag.v)<6){
   const box=drag.box
   if(scale===1){scale=2;x=bounds(2*(e.clientX-box.left)/box.width-.5);y=bounds(2*(e.clientY-box.top)/box.height-.5)}
   else{scale=1;x=y=.5}
   update()
  }
  drag=null
 }
 view.onpointercancel=()=>{drag=null}
 view.onkeydown=e=>{
  if(['Enter',' ','Escape'].includes(e.key)){scale=e.key==='Escape'||scale>1?1:2;x=y=.5}
  else if(scale>1&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
   x=bounds(x+(e.key==='ArrowLeft'?-.1:e.key==='ArrowRight'?.1:0))
   y=bounds(y+(e.key==='ArrowUp'?-.1:e.key==='ArrowDown'?.1:0))
  }else return
  e.preventDefault();update()
 }
}
function printBlock(k){
 if(!materials[k].plate)return ''
 const [idx,slot]=materials[k].plate
 const rows=(idx===0||idx===13||idx===14)?2:3
 const file=idx?'plate'+idx+'.webp':'proof.webp'
 const label=esc(shelf.get(k).title)+'のラベル'+(materials[k].variant?'（参考版）':'')
 const x=(slot%2)*100,y=Math.floor(slot/2)*100/(rows-1)
 return '<span class="repro" aria-label="'+label+'" role="img" style="background-image:url('+file+'?v=6);background-size:200% '+rows*100+'%;background-position:'+x+'% '+y+'%"></span>'
}
function mountPress(){
 const stable=['b74-62','b9-6','b42-40','b63-54','b49-45','b16-13','b5-3','b98-77','b12-9','b50-46','b41-39','b35-31','b11-8','b14-11','b68-59','b92-72','b35-32','b67-58','b35-34','b65-56','b26-22','b66-57','b84-66','b40-38','b15-12','b82-65','b22-18','b2-0','b38-36','b85-67','b29-25','b47-43','b19-15','b27-23','b28-24','b54-49']
 const wall=document.createElement('div');wall.className='wall'
 wall.innerHTML=stable.filter(hasStudy).slice(0,30).map(k=>'<a href="#labels?b='+k+'" aria-label="'+esc(shelf.get(k).title)+'　ラベルを読む">'+printBlock(k)+'</a>').join('')
 const ch=$('.chap-sake');ch.prepend(wall)
 const chapters=['notes','mix','terms','flavor','kura','basins','dinner','lineage','quiz','essays','saved']
 chapters.forEach(k=>{
  const chap=$('#'+k+' .chapter'),n=$('.edno span',chap)
  if(!n||!n.textContent)return
  const [num,unit]=n.textContent.match(/\d+|\D+/g)
  n.innerHTML='<strong>'+num.padStart(2,'0')+'</strong><small>'+unit+'</small>'
  chap.classList.add('indexTitle')
 })
}

const chapters=all('main>section')
const lists=all('.chapterview article')
const storeKey='shiwa.sake.notes.r1'
const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/青林檎/g,'青りんご').replace(/紫宙/g,'しそら').replace(/しわ町/g,'紫波町').replace(/麴/g,'麹').replace(/苦味/g,'苦み').replace(/甘味/g,'甘み')
const tokens=s=>norm(s.trim()).replace(/(^|\s)第\s*([0-9]+)\s*回?(?=\s|$)/g,' #$2').split(/\s+/).filter(Boolean)
const shelf=new Map()
for(const el of lists){
 const key=el.id,sec=el.closest('section'),label=sec.dataset.label,title=plain(el,'h3'),line=plain(el,'.row')||plain(el,'.rv-over')||plain(el,'.mini')
 let numbers=el.dataset.index?.split(',').map(Number)||[...new Set(all('a:is([href^="#n"],[data-nav^="#n"])',el).map(a=>Number(KikiURL.hash(a).slice(2))).filter(Number.isFinite))]
 if(sec.id==='notes')numbers=[Number(el.dataset.i)]
 const sub=sec.id==='notes'?'第'+el.dataset.i+'回':line
 let content=(el.dataset.find||Array.from(el.querySelectorAll('h3,summary p,.learn p,.readingPiece,dt,dd,.ep-words a,.myNote p,.mentions a,.mentions span,.tags a[href^="#f"],.tags a[href^="#t"],.tags a[href^="#k"]')).map(t=>t.textContent).join(' ')||el.textContent)+' '+(el.dataset.extra||'')+' '+(materials[key]?.note||'')+' '+(materials[key]?.observation||'')+' '+(materials[key]?.motif||'')
 if(sec.id==='essays')content+=' '+el.textContent
 if(sec.id==='notes')content+=' '+plain(el,'.row')+' '+(window.KIKI_EPISODES[Number(el.dataset.i)]?.orig||'')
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
 id('savedHelp').textContent=persist?'しおりはこのブラウザに保存されます。':'この画面を閉じるまで、しおりを使えます。'
 id('bookmarks').innerHTML=[...fav].reverse().map(k=>resultRow(shelf.get(k),true)).join('')||'<div class="emptyset">'+pict.pin+'<h3>しおりはまだありません</h3><p>放送回やお酒、随筆などの「しおり」を押すと、このページに残ります。</p><a href="#notes" class="see">各回の学びへ '+next+'</a></div>'
}
const pinBtn=k=>'<button data-pin="'+k+'">しおり</button>'
const cmpBtn=k=>'<button data-compare="'+k+'">比較に加える</button>'
const filters={}
const rack=(k,small=false)=>{
 const o=shelf.get(k),d=o.el
 return '<a href="#'+k+'" class="labelLink"><div class="poster">'+printBlock(k)+'</div><div class="micro">'+(materials[k].variant?'<span class="variant">参考版</span>　':'')+''+plain(d,'.row span')+'　'+$('summary .row',d).lastChild.textContent+'</div><strong>'+o.title+'</strong></a>'
}

id("homeRack").innerHTML=["b23-19","b96-75"].map(k=>'<div class="poster">'+printBlock(k)+'</div>').join('')
const swatches=['#9dbb37','#ffa88d','#c7ce60','#81709a','#efd044','#a6be87','#f38479','#f89a27','#cee0e4','#a56837','#e0a738','#c6a176','#85bace','#d5d5cc','#839161','#7aaaad','#d7694d']
for(const [k,o] of shelf){
 const el=o.el
 if(o.sec==='notes'){
 if($('.myNote',el))el.classList.add('opinion')
 }else if(o.sec==='sake'){
 el.insertAdjacentHTML('afterbegin',rack(k)+'<div class="toolsRow">'+cmpBtn(k)+pinBtn(k)+'</div>')
 }else if(el.matches('.item')){
 const ii=Number(k.slice(1))
 if(o.sec==='flavor'){
  el.style.setProperty('--taste',swatches[ii])
  $('summary',el).insertAdjacentHTML('afterbegin','<span class="noteShape taste'+ii%5+'" aria-hidden="true"><i></i></span>')
 }
 $('.inside',el).insertAdjacentHTML('beforeend','<div class="toolsRow"><button data-copy="'+k+'">この項目のURLをコピー</button>'+pinBtn(k)+'</div>')
 }
}
for(const tab of all('.chapterview').filter(x=>x.id!=='notes'&&$('.filters',x))){
 const q=$('input',tab),cat=$('select',tab),a=all('.item',tab),list=$('.catalog',tab)
 let desc=false,marginOnly=false
 const redraw=()=>{
 let nn=0,terms=tokens(q.value)
 for(let el of a){
 el.hidden=!(fits(shelf.get(el.id),terms)&&(!marginOnly||el.classList.contains("opinion"))&&(!cat.value||el.dataset.cat.split(' ').includes(cat.value)));if(!el.hidden)nn++
 }
 $('.number',tab).textContent=nn?nn+'件 ／ 全'+a.length+'件':'該当なし。言葉を変えるか、絞り込みをリセットしてください。'
 }
 const reset=()=>{q.value='';cat.value='';marginOnly=false;redraw()}
 filters[tab.id]=reset;q.oninput=redraw;cat.onchange=redraw;$('.reset',tab).onclick=()=>{reset();q.focus()}
 const sort=$('.order',tab)
 if(sort)sort.onclick=()=>{desc=!desc;sort.textContent=desc?'古い順へ':'新しい順へ';[...a].sort((x,y)=>(desc?-1:1)*(Number(x.dataset.i)-Number(y.dataset.i))).forEach(el=>list.append(el))}
 all('.searches button',tab).forEach(b=>b.onclick=()=>{q.value=b.textContent;cat.value='';redraw()})
 redraw()
}
mountPress();mountTasting();
let current=1
function turn(n){
 current=(n+3)%4+1;$('.press').dataset.issue=String(current)
 const active=document.activeElement
 all('.jackets .jacket').forEach((a,i)=>{a.hidden=i+1!==current;a.classList.toggle('turn',!a.hidden)})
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
const program=id('radio')
if(program)for(const slot of all('[data-air-label]',program)){
 slot.innerHTML=printBlock(slot.dataset.airLabel)
}
const programIndex=program&&{
 key:'radio',sec:'radio',title:program.dataset.label,label:'番組紹介',sub:'語り手と配信先',numbers:[],
 priority:norm('番組紹介 語り手 配信先 '+all('.airCast h4',program).map(e=>e.textContent.replace(/\s/g,'')).join(' ')),
 search:norm('番組紹介 ポッドキャスト '+program.textContent+' '+program.textContent.replace(/\s/g,''))
}
let scope=''
function search(){
 const q=id('seek').value,parts=tokens(q),pool=[...shelf.values()]
 // 「OFFICE SCENE 8」の数字は社名の一部。回番号だけの検索には番組紹介を混ぜない。
 if(programIndex&&parts.some(w=>!/^#?\d+$/.test(w))&&parts.every(w=>programIndex.search.includes(w)))pool.unshift(programIndex)
 const rank=o=>o.priority===norm(q)?4:parts.some(w=>o.priority.includes(w))?2:1
 const hits=parts.length?pool.filter(o=>o===programIndex||fits(o,parts)).sort((a,b)=>rank(b)-rank(a)):[]
 const cats=[...new Set(hits.map(o=>o.sec))]
 if(!cats.includes(scope))scope=''
 id('resultTabs').innerHTML=!parts.length||!hits.length?'':['',...cats].map(k=>'<button data-scope="'+k+'" aria-pressed="'+(scope===k)+'">'+(k?id(k).dataset.label:'すべて')+' <small>'+(k?hits.filter(o=>o.sec===k).length:hits.length)+'</small></button>').join('')
 const res=hits.filter(o=>scope===''||o.sec===scope)
 id('resultCount').textContent=!parts.length?'気になる一語を選ぶか、思い出した言葉を入れてください。':res.length?res.length+'件の記録':'「'+q.trim()+'」は見つかりませんでした。銘柄の一部や、食べ物の名前でも探せます。'
 id('result').innerHTML=res.map(o=>resultRow(o)).join('')
}
id('seek').oninput=()=>{scope='';search();KikiURL.replace('#find?q='+encodeURIComponent(id('seek').value),{fromPod:history.state?.fromPod})}
id('resetQ').onclick=()=>{id('seek').value='';id('seek').oninput();id('seek').focus()}
all('.termJump').forEach(a=>{let t=tokens(a.textContent);a.insertAdjacentHTML('beforeend','<sup>'+[...shelf.values()].filter(o=>fits(o,t)).length+'</sup>')})
function renderPick(){
 let pick=id('pick')
 pick.hidden=!chosen.length||(!['sake','detail','flavor','kura'].includes(activeSec)||activeSec==='detail'&&!shelf.get(activeKey)?.key.startsWith('b'))
 if(!pick.hidden)id(activeSec).append(pick)
 id('notice').textContent=chosen.length===1?shelf.get(chosen[0]).title+' を選択中。あと一本。':'二本を選択中'
 id('showCompare').disabled=chosen.length!==2
 all('[data-compare]').forEach(b=>{let on=chosen.includes(b.dataset.compare);b.textContent=on?'比較から外す':'比較に加える';b.setAttribute('aria-pressed',on);if(b.hasAttribute('aria-label'))b.setAttribute('aria-label',shelf.get(b.dataset.compare).title+'を'+b.textContent);b.disabled=!on&&chosen.length===2})
}
const compare=()=>{
 if(chosen.length!==2)return
 history.replaceState({...history.state,position:window.scrollY},'',location.href)
 KikiURL.visit('comparison?ids='+chosen.join(','))
 history.replaceState({...history.state,fromPick:true},'',location.href)
}
function drawCompare(params){
 let keys=(params.get('ids')||'').split(',').filter(k=>shelf.get(k)?.sec==='sake')
 if(keys.length===2&&keys[0]!==keys[1])chosen=keys
 $('#compare .example').innerHTML=chosen.length===2?chosen.map(k=>{const t=id(k);return '<div>'+rack(k)+all('.record',t).map(x=>x.outerHTML).join('')+'</div>'}).join(''):'<a href="#sake">図書館から二本を選ぶ</a>'
}
id('unpick').onclick=()=>{chosen=[];renderPick()};id('showCompare').onclick=compare
id('closeCompare').onclick=()=>history.state?.fromPick&&history.length>1?history.back():KikiURL.visit('sake')
id('sample').onclick=()=>{chosen=['b95-74','b97-76'];filters.sake();renderPick();compare()}
function trail(o){
 return '<div class="trail"><a href="#'+o.sec+'">'+prev+o.label+'</a>'+pinBtn(o.key)+'</div>'
}
function detail(o){
 const t=o.el,k=o.key
 if(o.sec==='sake'){
 let i=$('.inside',t).cloneNode(true)
 $('footer',i)?.remove()
 return trail(o)+'<div class="bottleDetail">'+labelArt(k)+'<div class="bCopy"><div class="micro">'+o.sub+'</div><h2>'+o.title+'</h2><div class="toolsRow">'+cmpBtn(k)+'<a href="#sake">別の一本を選ぶ '+next+'</a></div>'+tasteLink(k)+i.outerHTML+'</div></div>'
 }
 const j=Number(k.slice(1))
 if(o.sec==='mix'){
 const vinyl=$('.sets .tape:nth-child('+(j+1)+') .cue').outerHTML
 return trail(o)+'<div class="mixFeature">'+vinyl+'<div class="mixText">'+t.innerHTML+'</div></div>'
 }
 const door=all('#essays .essaydoor').find(a=>KikiURL.hash(a)==='#'+k)
 const clone=t.cloneNode(true),head=$('h3',clone),tag=$('.mini',clone)
 const art=$('.essayPrint',door).cloneNode(true)
 $('img',art).loading='eager';$('img',art).sizes='460px'
 const heading=$('h3',door)
 const before='<header class="essayOpening" data-number="'+j+'">'+art.outerHTML+'<div class="essayTitle">'+$('.folioLine',door).outerHTML+'<h2>'+heading.innerHTML+'</h2></div></header>'
 head.remove();tag.remove()
 const [to,lead]={"1":[6,"二つの「しわ」から、二つの土地で働く人へ。"],"2":[9,"順番を替えたら、今度は温度を替えてみる。"],"3":[11,"水を載せた車から、酒を載せた新幹線へ。"],"4":[12,"初心者にも、全員正解できそうな一問がある。"],"5":[7,"火曜日に開けた一本を、金曜日に話す人。"],"6":[3,"北海道へ渡る人と、峠を越えて帰る水。"],"7":[4,"紹介する人の席が空いた。では、驚く人の席は。"],"8":[13,"蔵の百年を聞いたあとで、自分の持ち時間を計算する。"],"9":[5,"武士の次は、平日に開けるのをためらうほどおめでたい一本。"],"10":[8,"何かが棲みつくには、百年もあれば足りるだろうか。"],"11":[2,"一杯の長さが決まったら、次は曲順だ。"],"12":[10,"目には見えない。さて、鼻でわかるか。"],"13":[14,"旅のついでに、町の産直へ寄っていこう。"],"14":[1,"袋の裏の名前を読んだら、次は住所を。"]}[j]
 const more=shelf.get('e'+to)
 return trail(o)+before+'<article class="essay">'+clone.innerHTML+'</article><a class="nextEssay" href="#'+more.key+'"><span>'+lead+'</span><strong>'+more.title+'</strong>'+next+'</a>'
}

const spell=all('.spelling button'),answers=['今の町名です。昭和30年に日詰町と八つの村が合併しました。','旧村名です。志和公民館の名にも残っています。','昭和37年の町の広報には、志波、斯波、斯和の字も登場します。'];
spell.forEach((b,i)=>b.onclick=()=>{spell.forEach(n=>n.setAttribute('aria-pressed',n===b));id('reply').textContent=answers[i]});
const bank=[["升酒に塩を添える話で、池田さんが塩によって引き立つと説明した味はどれ？", ["甘みとうま味", "酸味と苦味", "苦味と塩味", "酸味と塩味"], "升の角の塩が加わると、酒の甘みやうま味が際立つ。番組では、この働きを味の対比として紹介した。", 1], ["口に含んだ酒の香りが、口の奥から鼻へ抜けていく。このときに感じる香りを何と呼ぶ？", ["後香", "立ち香", "熟成香", "吟醸香"], "後香は、香りを感じる経路を表す言葉。飲む前に鼻を近づけて感じる立ち香と対になる。", 6], ["月の輪酒造店の「WANOTSUKI 純米吟醸」。須川さんは、青リンゴとブドウで何を表した？", ["軽やかな甘み", "後に残る苦み", "舌を刺激する酸味", "熟成による香ばしさ"], "青リンゴが登場したのは甘みの説明。あとから訪れる酸味と苦みには、オレンジを引き合いに出した。", 95], ["高橋酒造店の「山北 純米大吟醸 結の香」。須川さんが青リンゴにたとえたのは、どの部分？", ["甘みのあとに来る酸味", "最初に広がる甘み", "最後に残る苦み", "鼻を近づけたときの花の香り"], "桃や巨峰のような甘みに続く酸味が青リンゴ。最後のほろ苦さは、ライムにたとえている。", 97], ["米のでんぷんを、酵母が使える糖に変える働きを担うのは？", ["麹の酵素", "酵母がつくるアルコール", "仕込み水の炭酸ガス", "酒母に含まれる乳酸"], "米のでんぷんを糖に変えるのが麹の酵素。その糖を利用して、酵母がアルコールをつくる。", 14], ["三段仕込みで、米や麹、水を一度に加えないのはなぜ？", ["酵母や酸の濃度が急に下がるのを防ぐため", "米を三種類の精米歩合に分けるため", "酒を搾る順に三つの銘柄を造るため", "三種類の酒米を順番に発芽させるため"], "酒母に大量の水や米を一度に加えると、酵母や酸が薄まる。酵母が増える時間をとりながら仕込みを進める。", 16], ["玄米100キロを精米歩合60％まで磨いた。磨いたあとの白米の重さは？", ["60キロ", "40キロ", "50キロ", "80キロ"], "精米歩合が表すのは、磨いたあとに残った重さの割合。100キロの60％が残るので、削った分は40キロ。", 26], ["生貯蔵酒は、どのタイミングで火入れをする？", ["生のまま貯蔵し、出荷前に火入れする", "貯蔵前だけ火入れし、そのまま出荷する", "貯蔵の前と出荷前に一度ずつ火入れする", "貯蔵前も出荷前も火入れしない"], "生貯蔵酒は貯蔵中の状態に注目した呼び名。生のまま貯蔵し、出荷前に加熱する。", 29], ["平安京の回に登場する「造酒司」が担った仕事は？", ["宮中で使う酒を造る", "酒樽を江戸に送る", "港で船の通行料を集める", "大坂で米の先物を売買する"], "朝廷に納められた米は、宮中の酒の原料にもなった。番組では、造酒司の盛衰を米の集まる先から読み解く。", 61], ["大坂の商いに登場する「酒切手」。酒蔵は何を先に売って仕込み資金を得た？", ["将来、酒を受け取る権利", "田んぼの所有権", "酒樽を運ぶ船の乗船券", "蔵人の雇用契約"], "仕込みには、酒が売れるより先に米や道具の代金が要る。酒を受け取る権利を先に売ることで、その時差を埋めた。", 80], ["大阪の池田から紫波へ酒造りの技が伝わったのち、逆方向に池田の呉春へ渡ったのは？", ["南部杜氏", "越後杜氏", "丹波杜氏", "能登杜氏"], "かつて池田から技が渡った紫波で、南部杜氏が育った。後の時代には、その職人が池田へ赴いたと番組は伝える。", 81], ["江戸で酒の需要が増えた時代、酒樽の輸送を専門にするようになった船は？", ["樽廻船", "遣唐使船", "朱印船", "御座船"], "酒樽がほかの荷物から独立し、専門の廻船が活躍した。番組は紀州から船と船乗りが送り出された歴史をたどる。", 83], ["岩手の酒蔵でも使われる酒米「美山錦」。品種が生まれた県はどこ？", ["長野県", "岩手県", "新潟県", "兵庫県"], "美山錦の生まれは長野県。米粒の白い心白を北アルプスに残る雪に見立てたという命名の話も登場する。", 41], ["灘では、六甲山から海へ流れる川の水車を酒造りのどの仕事に使った？", ["米を磨く", "樽を船に積む", "瓶に栓をする", "麹を乾かす"], "川の流れを水車の動力にして精米した。さらに港が近く、江戸へ酒を送り出しやすい立地だった。", 70], ["兵庫の山陽盃酒造が、酒を寝かせる場所として活用したのは？", ["鉱山の坑道", "灯台の最上階", "漁港の防波堤", "山頂の展望台"], "坑道には、季節を通して涼しく、光や振動も少ないという特徴がある。その環境を酒の熟成に生かしている。", 74], ["滋賀の酒に厚みのある酸やうま味が求められた理由を考えるとき、池田さんが取り上げた郷土料理は？", ["鮒寿司", "柿の葉寿司", "ます寿司", "ばら寿司"], "池田さんは、鮒寿司の力強い風味と釣り合う酒が好まれたのでは、と考えた。番組で語られた食文化の仮説だ。", 88], ["第35回の比較試飲で、果物のデザートやチーズに合わせる案が出たのはどの一本？", ["甲子アップル", "ど辛", "五人娘 純米酒", "清酒 八海山"], "池田さんが挙げたのは、リンゴを思わせる甘酸っぱい甲子アップル。チーズにはワインのように合わせる案も出た。", 35], ["ゲストの甲斐さんが、おせち料理に合わせる候補として選んだカップ酒は？", ["菊正宗 樽酒 ネオカップ", "菊正宗 しぼりたてギン ネオカップ", "澪 スパークリング清酒", "八海山 特別本醸造"], "甲斐さんは、杉が香る樽酒のまろやかさと、いろいろな和食に合わせやすいことを評価した。", 50], ["池田さんが「日日 山田錦 第5醸造期」なら繊細なだしが引き立ちそうだと話した料理は？", ["湯豆腐", "ステーキ", "おせち料理", "鮒寿司"], "池田さんは、うま味に酸が続き、すっと引く酒の持ち味から、湯豆腐のだしが引き立つと考えた。", 66], ["吾妻嶺の蔵元が須川さんに勧めた、酒の温度と肴の組み合わせは？", ["ぬる燗と生ハム", "熱燗とステーキ", "冷酒とチーズ", "常温と焼き魚"], "冷酒が当たり前だった頃の須川さんに、蔵元が挙げたのがぬる燗と生ハム。温度と食べ物を一緒に提案した。", 94], ["紫波町の「はじまりの学校」で、醸造タンクが並んでいるのは、かつてどんな部屋だった？", ["職員室", "音楽室", "理科室", "保健室"], "昔の職員室にタンクが並んだ。お披露目の催しを文化祭と呼んだところにも、学校の記憶が残る。", 37], ["あずまねで、大きな空き瓶を持った人が水を汲みに来るのはどこ？", ["水分神社の湧き水", "港の灯台", "鉱山の坑道", "海沿いの酒蔵"], "水分神社は、水を汲みに人が訪れる場所。東根山の麓の湧き水は、町の水道の水源にもなっている。", 76], ["ブドウを思わせると紹介された「はじまりのお酒 #12 全麹」。番組が説明した原料の組み合わせは？", ["米麹と水", "米麹とブドウと水", "米麹とキウイと水", "米麹とライチと水"], "使った米をすべて麹にした一本。マスカットやライチは、原材料の名前ではなく、香りを伝えるために登場した。", 99], ["紫波町の旧長岡小学校を活用する際、卒業生が覚えていた美しい風景を生かすため、最初に整えた場所は？", ["校庭", "職員室", "図書室", "給食室"], "卒業生の記憶に残っていたのは夕焼けや周囲の景色。まず校庭を整え、その風景の中で働きたい人を迎えるという順序を選んだ。", 101]],subjects=['味','造り','歴史','地理','食卓','紫波'],exam=id('exam');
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
 exam.innerHTML='<div class="bar"><span class="mini">'+field+'　／　第'+(at+1)+'問　全'+test.length+'問</span><button class="exit">最初に戻る</button></div><div class="kyMeter" aria-hidden="true"><i style="--done:'+(at/test.length)+'"></i></div><h3>'+q+'</h3><div class="opts">'+shuffle(choices).map(v=>'<button>'+v+'</button>').join('')+'</div><div class="feedback"></div>';
 $('.exit',exam).onclick=()=>{begin();showExam()};
 all('.opts button',exam).forEach(b=>b.onclick=()=>{
  const ok=b.textContent===choices[0];
  $('.kyMeter i',exam).style.setProperty('--done',String((at+1)/test.length))
  if(ok)b.classList.add('kyCorrect')
  if(!ok){mistakes.push(row);b.classList.add('wrong')}
  all('.opts button',exam).forEach(n=>{n.disabled=true;if(n.textContent===choices[0])n.classList.add('right')});
  const fb=$('.feedback',exam);
  fb.innerHTML='<strong>'+(ok?'正解です。':'正解は「'+choices[0]+'」です。')+'</strong><p>'+why+'</p><div class="bar"><a href="#n'+n+'">第'+n+'回の学びへ</a><button class="primary" id="nextQ">'+(at+1===test.length?'結果を見る':'次の問題へ')+'</button></div>';
  id('nextQ').onclick=()=>{if(++at<test.length)question();else finish()};
  id('nextQ').focus({preventScroll:true});fb.scrollIntoView({block:'nearest'});
 });showExam();
}
function finish(){
 window.KikiMina?.event('game_complete')
 exam.innerHTML='<p class="mini">今回の成績</p><h3>'+test.length+'問中、'+(test.length-mistakes.length)+'問正解。</h3><div class="controls">'+(mistakes.length?'<button id="retry" class="primary">間違えた'+mistakes.length+'問を解き直す</button>':'')+'<button id="again">もう一度選ぶ</button></div><p class="mini">問題を振り返る</p>'+test.map(([q,c,d,n],i)=>'<div class="review"><b>'+(mistakes.includes(test[i])?'復習':'正解')+'　'+q+'</b><p>'+c[0]+'　／　'+d+'</p><a href="#n'+n+'">第'+n+'回を読む</a></div>').join('');
 id('again').onclick=()=>{begin();showExam()};if(id('retry'))id('retry').onclick=()=>startTest(mistakes);showExam()
}
begin();


let clickedAt=null,activeSec='top',activeKey='',memory=new Map()
history.scrollRestoration='manual'
function route(initial=false){
 if(id('kyRoom')?.open)id('kyRoom').close()
 if(id('geoZoom').open)id('geoZoom').close()
 const [hash,query]=KikiURL.current().slice(1).split('?'),o=shelf.get(hash),params=new URLSearchParams(query)
 let key=hash||'top',dest=id(key),sec=chapters.includes(dest)?dest:id('top')
 if(o)sec=id(o.sec)
 const reader=id('reader'),page=id('detail')
 if(o?.sec==='notes'){sec=reader;reader.innerHTML=window.renderEpisode(o.el);window.KikiReading.render(reader)}
 if(['sake','mix','essays'].includes(o?.sec))sec=page
 id('sake').append(id('pick'))
 page.innerHTML=sec===page?detail(o):''
 if(sec===page){page.dataset.kind=o.sec;if(o.sec==='essays')showKikiSleeve(key,page);if(o.sec==='mix')cueLinks(page);let dup=$('#reply',page);if(dup)dup.removeAttribute('id')}
 if(sec.id==='find'){scope=history.state?.category||'';id('seek').value=params.get('q')||'';search()}
 if(sec.id==='comparison'){drawCompare(params);comparisonNotes(params)}
 insertEditorial(o)
 if(sec===reader&&o)essayCrosslinks(reader,Number(key.slice(1)))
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
 if(sec.id==='apple')turn(3)
 if(sec.id==='labels')drawSheets(params)
 if(sec.id==='taste')startTasting(params)
 else cancelAnimationFrame(flavorFrame)
 all('#mast a').forEach(a=>{if(KikiURL.hash(a)==='#'+(o?.sec||sec.id))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')})
 pins();renderPick()
 KikiCast.route(sec.id,key,params,prior,initial)
 if(!initial)id('page').focus({preventScroll:true})
 const backToList=!o&&shelf.get(prior)?.sec===sec.id
 if(o&&o.sec===sec.id&&history.state?.position==null){o.el.scrollIntoView({block:'start'})}
 else window.scrollTo(0,history.state?.position??(backToList?memory.get(sec.id)||0:0))
 if(sec===reader&&params.get('at')==='sake'&&history.state?.position==null) $('.ep-tasting',reader)?.scrollIntoView({block:'start'})
 if(sec===reader&&params.get('at')==='note'&&history.state?.position==null){
  const note=$('.myNote',reader)||$('.readingPiece',reader)
  if(note){note.tabIndex=-1;note.focus({preventScroll:true});note.scrollIntoView({block:'start'})}
 }
 if(sec===reader&&['eye','ref','pair','B'].includes(params.get('at'))&&history.state?.position==null)
  $('.part-'+params.get('at'),reader)?.scrollIntoView({block:'start'})
 if(key==='about'&&params.get('at')==='maps')$('.mapSource').scrollIntoView({block:'start'})
 KikiURL.render(key)
 if(key==='find'&&!query)id('seek').focus({preventScroll:true})
}

document.addEventListener('click',e=>{
 let t=e.target.closest('button,a')
 if(!t)return
 if(t.closest('#detail .spelling')){
  let buttons=all('#detail .spelling button')
  buttons.forEach(b=>b.setAttribute('aria-pressed',b===t))
  $('#detail .spelling [role=status]').textContent=answers[buttons.indexOf(t)]
 }
 if(t.matches('[data-copy]')){
  const url=KikiURL.full('#'+t.dataset.copy)
  const fallback=()=>{
   let field=$('input',t.parentNode)
   if(!field){field=document.createElement('input');field.readOnly=true;field.setAttribute('aria-label','この項目のURL');t.parentNode.append(field)}
   field.value=url;field.focus();field.select()
  }
  if(navigator.clipboard?.writeText)navigator.clipboard.writeText(url).then(()=>{
   window.KikiMina?.event('share');t.textContent='コピーしました';setTimeout(()=>{t.textContent='この項目のURLをコピー'},2200)
  },fallback)
  else fallback()
  return
 }
 if(t.matches('[data-scope]')){scope=t.dataset.scope;search();return}
 if(t.matches('[data-pin],[data-remove]')){
  const k=t.dataset.pin||t.dataset.remove
  if(!shelf.has(k))return
  if(fav.has(k))fav.delete(k);else fav.add(k)
  try{localStorage.setItem(storeKey,JSON.stringify([...fav]));persist=true}catch{persist=false}
  pins();KikiCast.updateButtons();return
 }
 if(t.matches('[data-compare]')){
  const key=t.dataset.compare
  if(chosen.includes(key))chosen=chosen.filter(k=>k!==key)
  else if(chosen.length<2)chosen.push(key)
  renderPick();return
 }
 if(t.tagName!=='A'||!KikiURL.hash(t)||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.defaultPrevented||t.target==='_blank')return
 e.preventDefault()
 clickedAt=window.scrollY
 history.replaceState({...history.state,position:clickedAt,category:activeSec==='find'?scope:''},'')
 if(t.matches('.openMenu')&&activeSec==='contents'){
  e.preventDefault()
  KikiURL.visit(menuFrom||'#top')
  return
 }
 if(KikiURL.hash(t)==='#contents')menuFrom=KikiURL.current()
 KikiURL.visit(KikiURL.hash(t))
})
let menuFrom=''
document.addEventListener('keydown',e=>{
 if(['INPUT','BUTTON','SELECT','TEXTAREA'].includes(document.activeElement.tagName)&&e.key!=='Escape')return
 if(activeSec==='top'&&$('.press').getBoundingClientRect().top<innerHeight*.67&&$('.press').getBoundingClientRect().bottom>0&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();turn(current+(e.key==='ArrowRight'?1:-1))}
 if(e.key==='Escape'&&['contents','find'].includes(activeSec))KikiURL.visit((activeSec==='contents'?menuFrom:'')||'top')
})
function setCut(box,value){
 const pos=Math.min(100,Math.max(0,Math.round(value)))
 box.style.setProperty('--crop',pos+'%')
 const slide=$('input',box);slide.value=pos
 slide.setAttribute('aria-valuetext','写真 '+pos+'%、地図 '+(100-pos)+'%')
 box.classList.toggle('single',pos===100||pos===0)
 all('[data-part]',box).forEach(btn=>btn.setAttribute('aria-pressed',String(+btn.dataset.part===pos||(pos>0&&pos<100&&+btn.dataset.part===+box.dataset.slice))))
}
const enlargement=id('geoZoom')
function mountGeo(geo,large=false){
 const handle=$('input',geo)
 let endGlide
 const stopGlide=()=>{clearTimeout(endGlide);geo.classList.remove('kyGlide')}
 stopGlide()
 handle.oninput=()=>{stopGlide();setCut(geo,+handle.value)}
 all('[data-part]',geo).forEach(btn=>btn.onclick=()=>{
  clearTimeout(endGlide);geo.classList.add('kyGlide');setCut(geo,btn.dataset.part)
  endGlide=setTimeout(stopGlide,320)
 })
 setCut(geo,handle.value)
 const open=$('.expandGeo',geo)
 if(large){
  const frame=document.createElement('div'), field=$('.geoField',geo)
  frame.className='wideFrame'
  field.before(frame)
  frame.append(field)
  const grip=$('.divider i',geo)
  grip.onpointerdown=e=>{stopGlide();grip.setPointerCapture(e.pointerId);e.preventDefault()}
  grip.onpointermove=e=>{
   if(!grip.hasPointerCapture(e.pointerId))return
   const rect=field.getBoundingClientRect()
   setCut(geo,100*(e.clientX-rect.left)/rect.width)
  }
  open.textContent='目印を隠す'
  open.onclick=()=>{open.textContent=geo.classList.toggle('noMark')?'目印を表示':'目印を隠す'}
  return
 }
 open.onclick=()=>{
  const copy=geo.cloneNode(true)
  $('.wideHead strong',enlargement).textContent=plain(geo.closest('article'),'.rv-over').split('／')[0]
  $('.wideBody',enlargement).replaceChildren(copy)
  mountGeo(copy,true)
  enlargement.showModal()
  const frame=$('.wideFrame',copy), pins=all('.pin',copy)
  const center=prop=>pins.reduce((sum,p)=>sum+parseFloat(p.style[prop]),0)/(100*pins.length)
  frame.scrollLeft=frame.scrollWidth*center('left')-frame.clientWidth/2
  frame.scrollTop=frame.scrollHeight*center('top')-frame.clientHeight/2
  document.body.classList.add('zooming')
 }
}
all('.rv-water .geo').forEach(geo=>mountGeo(geo))
$('.backGeo',enlargement).onclick=()=>enlargement.close()
enlargement.onclose=()=>{document.body.classList.remove('zooming');$('.wideBody',enlargement).replaceChildren()}



// 酒の余談。盤を出すと、ジャケットごとに違う短いライナーが読める。

// 額縁の外に操作を置き、作品そのものは一枚ずつ原寸用の画像から読む。
function kikiPrintRoom(shelfView,filter){
 const prints=[...shelfView.querySelectorAll('.essaydoor')].map(a=>({
   a, key:KikiURL.hash(a).slice(1), imageElement:a.querySelector('.essayPrint img'), title:a.querySelector('h3').textContent
 }))
 const room=document.createElement('dialog')
 if(!room.showModal||!prints.length)return ()=>{}
 room.id='kyRoom'
 room.setAttribute('aria-label','酒の余談　ジャケット原画')
 room.innerHTML='<div class="kyFrame"><div class="kyMat"></div><div class="kyCaption" aria-live="polite" aria-atomic="true"><small></small><span></span></div><div class="kyBrowse"><button type="button">← 前の一枚</button><button type="button" autofocus>閉じる</button><button type="button">次の一枚 →</button></div></div>'
 document.body.append(room)
 const mat=room.querySelector('.kyMat'),cap=room.querySelector('.kyCaption')
 const [prev,exit,next]=room.querySelectorAll('button')
 let n=0, start
 function draw(at){
  n=(at+prints.length)%prints.length
  const p=prints[n]
  const img=new Image()
  img.alt=p.imageElement.alt
  img.decoding='async'
  img.onerror=()=>{
   if(p.imageElement.currentSrc&&p.imageElement.currentSrc!==img.src){img.onerror=null;img.src=p.imageElement.currentSrc}
  }
  img.src=p.imageElement.src
  mat.replaceChildren(img)
  cap.querySelector('small').textContent='KY–'+p.key.slice(1).padStart(3,'0')
  cap.querySelector('span').textContent=p.title
 }
 prev.onclick=()=>draw(n-1)
 next.onclick=()=>draw(n+1)
 exit.onclick=()=>room.close()
 room.onclick=e=>{if(e.target===room)room.close()}
 room.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight'].includes(e.key)||e.ctrlKey||e.metaKey||e.altKey)return
  e.preventDefault()
  draw(n+(e.key==='ArrowRight'?1:-1))
 }
 mat.ontouchstart=e=>{start=e.touches.length===1?e.touches[0]:null}
 mat.ontouchcancel=()=>{start=null}
 mat.ontouchend=e=>{
  if(!start||e.touches.length||window.visualViewport?.scale>1.01)return
  const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY
  start=null
  if(Math.abs(dx)>46&&Math.abs(dx)>1.6*Math.abs(dy))draw(n+(dx<0?1:-1))
 }
 function opener(host,k){
  const b=document.createElement('button')
  b.type='button'
  b.className='kyView'
  b.setAttribute('aria-haspopup','dialog')
  b.setAttribute('aria-controls','kyRoom')
  b.textContent='原画を見る'
  b.onclick=()=>{
   const first=k||prints.find(p=>!p.a.hidden)?.key
   draw(Math.max(0,prints.findIndex(p=>p.key===first)))
   room.showModal()
  }
  host.append(b)
 }
 opener(filter)
 return opener
}


// レコード棚はタッチ、トラックパッドともブラウザ標準の横スクロールを使う。
function recordBrowser(track,where){
 const home=where==='home'
 const links=[...track.querySelectorAll('.essaydoor')]
 if(!links.length)return ()=>{}
 const rail=document.createElement('div')
 rail.className='kyRail'
 track.before(rail)
 rail.append(track)
 rail.setAttribute('role','region')
 rail.setAttribute('aria-roledescription','カルーセル')
 rail.setAttribute('aria-label',home?'酒の余談　巻頭のおすすめから':'酒の余談　ジャケット一覧')
 track.id='kySlides-'+where
 track.tabIndex=0
 track.setAttribute('aria-label','左右の矢印キーでジャケットを送る')
 const nav=document.createElement('div')
 nav.className='kyTransport'
 const arrow='<svg width="26" height="14" viewBox="0 0 26 14" aria-hidden="true"><path d="M1 7h23m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.45"/></svg>'
 nav.innerHTML='<button type="button" aria-label="前のジャケット">'+arrow+'</button><div class="kyProgress" aria-hidden="true"><i></i></div><span role="status" aria-atomic="true"></span><button type="button" aria-label="次のジャケット">'+arrow+'</button>'
 rail.prepend(nav)
 const [back,forward]=nav.querySelectorAll('button')
 const counter=nav.querySelector('span'),line=nav.querySelector('i')
 for(const b of [back,forward])b.setAttribute('aria-controls',track.id)
 for(const a of links){
  a.draggable=false
  const img=a.querySelector('img')
  img.draggable=false
  img.sizes='(max-width:760px) 91vw, (max-width:1490px) 29vw, 430px'
 }
 let visible=[],index=0,cols=1,step=1,limit=0,frame=0,drag=null,blockClick=false
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 const clamp=n=>Math.max(0,Math.min(limit,n))
 const serial=n=>String(n).padStart(2,'0')
 function paint(){
  if(!track.clientWidth||!visible.length)return
  index=clamp(Math.round(track.scrollLeft/step))
  const last=Math.min(visible.length,index+cols)
  const label=serial(index+1)+(last===index+1?'':' – '+serial(last))+' / '+serial(visible.length)
  if(counter.textContent!==label)counter.textContent=label
  line.style.width=(last-index)*100/visible.length+'%'
  line.style.transform='translateX('+(100*index/(last-index))+'%)'
  back.disabled=index===0
  forward.disabled=index===limit
 }
 function refresh(reset=false){
  visible=links.filter(a=>!a.hidden)
  if(reset)index=0
  if(goal!==null)stop()
  if(!visible.length||!track.clientWidth)return
  const gap=parseFloat(getComputedStyle(track).columnGap)||0
  step=visible[0].getBoundingClientRect().width+gap
  cols=Math.max(1,Math.round((track.clientWidth+gap)/step))
  limit=Math.max(0,visible.length-cols)
  nav.hidden=limit===0
  index=clamp(index)
  if(!drag)track.scrollLeft=index*step
  paint()
 }
 let move=0,goal=null
 function stop(){
  cancelAnimationFrame(move)
  goal=null
  track.classList.remove('kyMoving')
 }
 function go(to){
  cancelAnimationFrame(move)
  goal=clamp(to)
  const from=track.scrollLeft,dx=goal*step-from,start=performance.now()
  const duration=motion.matches?0:Math.min(400,250+Math.abs(dx)*.15)
  track.classList.add('kyMoving')
  function slide(now){
   const progress=duration?Math.min(1,Math.max(0,(now-start)/duration)):1
   track.scrollLeft=from+dx*(1-(1-progress)**3)
   if(progress<1)move=requestAnimationFrame(slide)
   else{stop();paint()}
  }
  slide(start)
 }
 track.addEventListener('wheel',()=>{if(goal!==null)stop()},{passive:true})
 back.onclick=()=>go((goal??index)-1)
 forward.onclick=()=>go((goal??index)+1)
 rail.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return
  const target={ArrowLeft:(goal??index)-1,ArrowRight:(goal??index)+1,Home:0,End:limit}[e.key]
  if(target===undefined)return
  e.stopPropagation()
  e.preventDefault()
  if(e.target.closest('a')){
   const at=visible.indexOf(e.target.closest('a'))
   const next=e.key==='End'?visible.length-1:e.key==='Home'?0:at+(e.key==='ArrowRight'?1:-1)
   if(!visible[next])return
   visible[next].focus({preventScroll:true})
   if(next<index||next>=index+cols)go(next<index?next:next-cols+1)
  }else go(target)
 })
 track.addEventListener('scroll',()=>{
  if(!frame)frame=requestAnimationFrame(()=>{frame=0;paint()})
 },{passive:true})
 // マウスでつかんで動かしたときだけ、直後のリンク移動を抑える。
 track.addEventListener('pointerdown',e=>{
  if(goal!==null)stop()
  blockClick=false
  if(e.pointerType!=='mouse'||e.button!==0||!limit||e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,origin:track.scrollLeft,from:index,active:false}
 })
 track.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id)return
  if(!(e.buttons&1)){finish(e);return}
  const dx=drag.x-e.clientX
  if(!drag.active){
   if(Math.abs(dx)<7)return
   if(Math.abs(dx)<Math.abs(drag.y-e.clientY)){drag=null;return}
   drag.active=true
   track.setPointerCapture(e.pointerId)
   track.classList.add('kyDragging')
  }
  track.scrollLeft=drag.origin+dx
 })
 function finish(e){
  if(!drag||e.pointerId!==drag.id)return
  const last=drag
  drag=null
  if(!last.active)return
  blockClick=true
  const distance=track.scrollLeft-last.origin
  const delta=Math.abs(distance)>Math.min(step*.17,50)?Math.sign(distance)*Math.max(1,Math.round(Math.abs(distance)/step)):0
  track.classList.remove('kyDragging')
  go(last.from+delta)
 }
 for(const evt of ['pointerup','pointercancel','lostpointercapture'])track.addEventListener(evt,finish)
 track.addEventListener('pointerleave',()=>{if(!drag?.active)drag=null})
 track.addEventListener('click',e=>{
  if(blockClick&&e.detail){e.preventDefault();e.stopImmediatePropagation();blockClick=false}
 },true)
 if(window.ResizeObserver)new ResizeObserver(()=>refresh()).observe(track)
 else window.addEventListener('resize',()=>refresh(),{passive:true})
 refresh()
 return refresh
}

function kikiSleeveSetup(){
 const notes={
   e14:'ラジオで色の話をしたばかりに、茹でて、つぶして、マヨネーズであえるところまで、受信する側の仕事になった。',
   "e4":"初めて聞く人が一人いると、知っていた人まで、その話をもう一度、初めから聞ける。","e5":"一本目を開けるには、口実が要る。二日目からは、開けちゃったから、で済む。","e6":"贈り主の欄を切りとったら、同じ人の一年が、二つの土地の名産品に分かれた。","e7":"書き出しに困った晩は、原稿用紙の右上にコップを置く。丸が、ひとつ書けた。","e8":"創業百年のお祝いに、先輩の蔵から、これからが楽しみだ、と書いた葉書が来る。","e9":"席を立つとき、徳利の口を人のほうへ向けて、ちょっと頭を下げさせてみる。","e10":"聞き取り用紙に一欄、足しておきたい。出なくなって、困ったことはありますか。","e11":"空になった容器を重ね、テーブルを戻す。あと一駅ぶん、窓がこんなに近かったかと思う。","e12":"四つの猪口の前で、わかるぞ、と初めて思った。試験のほうでは、まだ例題であった。","e13":"地図をひろげすぎて、畳み方がわからなくなった。とりあえず、紫波のところを表にしておく。",
   e1:'封筒を一枚。宛先と差出人に、別々の「しわ」を書く。届いた返事は、ちょうどその裏返しになる。',
   e2:'曲順に悩むと、よく二枚を床に並べる。一枚目を決めたつもりで、たいてい二枚目を先に決めている。',
   e3:'急なカーブで、助手席から水の音がした。地図には載っていない川が、いま一つ、峠を越えた。'
 }
 const key='kiki.essay.records.v1'
 const library=Object.keys(notes)
 const owned=new Set()
 try{for(const k of JSON.parse(localStorage.getItem(key)||'[]'))if(library.includes(k))owned.add(k)}catch{}
 const badge=()=>owned.size===library.length?'全'+library.length+'枚、揃いました':'レコード棚　'+owned.size+' / '+library.length+'枚'

 const front=document.querySelector('.esshome .essaydoors')
 if(front){
  const selection=new Set([...front.querySelectorAll('.essaydoor')].map(a=>KikiURL.hash(a)))
  for(const a of document.querySelectorAll('#essays .essaydoor')){
   if(!selection.has(KikiURL.hash(a)))front.append(a.cloneNode(true))
  }
 }
 const entries=[...document.querySelectorAll('.essaydoor')]
 for(const a of entries){
  const art=a.querySelector('.essayPrint')
  if(!art)continue
  const stage=document.createElement('div')
  stage.className='kyDeck'
  art.replaceWith(stage)
  stage.append(art)
 }
 const shelfView=document.querySelector('#essays .essaydoors')
 const filter=document.createElement('div')
 filter.className='kyShelf'
 filter.innerHTML='<span role="status"></span><button type="button" aria-pressed="false">未収集のみ</button>'
 shelfView.before(filter)
 const filterButton=filter.querySelector('button')
 const openPrint=kikiPrintRoom(shelfView,filter)
 const refreshRack=recordBrowser(shelfView,'essays')
 if(front)recordBrowser(front,'home')
 let unseen=false
 filterButton.onclick=()=>{unseen=!unseen;update();refreshRack(true)}
 function update(){
  if(owned.size===library.length)unseen=false
  filterButton.disabled=owned.size===library.length
  filterButton.setAttribute('aria-pressed',String(unseen))
  filter.querySelector('span').textContent=unseen?'残り '+(library.length-owned.size)+'枚':badge()
  entries.forEach(a=>{
   const k=KikiURL.hash(a).slice(1)
   if(shelfView.contains(a))a.hidden=unseen&&owned.has(k)
   const line=a.querySelector('.folioLine')
   if(!line||!owned.has(k)||line.querySelector('.kyMark'))return
   const mark=document.createElement('small')
   mark.className='kyMark'
   mark.textContent='収集済'
   line.append(mark)
  })
  refreshRack()
 }
 update()
 return function(k,page){
  if(!Object.hasOwn(notes,k))return
  const cover=page.querySelector('.essayOpening .essayPrint')
  if(!cover)return
  const deck=document.createElement('div')
  deck.className='kyAlbum'
  cover.replaceWith(deck)
  deck.innerHTML='<button type="button" class="kyDeck" aria-label="レコードを取り出す" aria-expanded="false" aria-controls="kyLiner"></button><div class="kyHandles"><button type="button" class="kyPull" aria-expanded="false" aria-controls="kyLiner">盤を取り出す</button><span class="kyTally" role="status"></span></div><div id="kyLiner" hidden><b>ライナーノーツ</b><p></p></div>'
  deck.firstChild.append(cover)
  const tally=deck.querySelector('.kyTally'),liner=deck.querySelector('#kyLiner')
  tally.textContent=badge()
  liner.querySelector('p').textContent=notes[k]
  const controls=deck.querySelectorAll('button[aria-controls=kyLiner]')
  openPrint(deck.querySelector('.kyHandles'),k)
  for(const button of controls)button.onclick=()=>{
    const open=deck.classList.toggle('kyOut')
    liner.hidden=!open
    for(const btn of controls)btn.setAttribute('aria-expanded',String(open))
    controls[0].setAttribute('aria-label',open?'レコードを戻す':'レコードを取り出す')
    controls[1].textContent=open?'盤を戻す':'盤を取り出す'
    if(!open||owned.has(k))return
    owned.add(k)
    try{localStorage.setItem(key,JSON.stringify([...owned]))}catch{}
    tally.textContent=badge()
    update()
  }
 }
}

// 選集の曲順を一つずつ放送回と照らし合わせる。
function cueLinks(page){
 const numbers=$('.mixFeature .cue>span',page)
 if(!numbers)return
 const links=all('.mixText ol li a',page)
 for(const node of [...numbers.childNodes]){
  if(node.nodeType!==3||!/^\d+$/.test(node.textContent.trim()))continue
  const no=node.textContent.trim()
  const row=links.find(a=>KikiURL.hash(a).split('?')[0]==='#n'+no)
  if(!row)continue
  const link=document.createElement('a')
  link.href=row.getAttribute('href')
  link.textContent=no
  link.setAttribute('aria-label',row.textContent)
  node.replaceWith(link)
  for(const el of [row,link]){
   const set=on=>{link.classList.toggle('kyCue',on);row.classList.toggle('kyCue',on)}
   el.onfocus=el.onpointerenter=()=>set(true)
   el.onblur=el.onpointerleave=el.onpointercancel=()=>set(false)
  }
 }
}
// 同じ味・同じ蔵の中から、異なる二本を選べる場合に限る。
function addPairs(){
 for(const list of all('#flavor .mentions,#kura .mentions')){
  const candidates=new Map()
  for(const a of all('li a',list)){
   const k=KikiURL.hash(a).slice(1)
   if(shelf.get(k)?.sec==='sake')candidates.set(k,a.closest('li'))
  }
  if(candidates.size<2)continue
  list.classList.add('kyPairs')
  for(const [k,row] of candidates){
   row.insertAdjacentHTML('beforeend',cmpBtn(k))
   row.lastElementChild.setAttribute('aria-label',shelf.get(k).title+'を比較に加える')
  }
 }
}
// 番組と随筆の行き来
function essayCrosslinks(reader,episode){
 const matches=[...shelf.values()].filter(o=>o.sec==='essays'&&o.numbers.includes(episode))
 if(!matches.length)return
 const box=document.createElement('aside')
 box.className='kyAside'
 box.innerHTML='<small>この回から生まれた、酒の余談</small>'+matches.map(o=>'<a href="#'+o.key+'">'+o.title+next+'</a>').join('')
 const end=$('.ep-pagination',reader)
 if(end)end.before(box)
 else reader.append(box)
}
addPairs()

const showKikiSleeve=kikiSleeveSetup()

KikiCast.mount()
route(true)
KikiURL.ready()
