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

;
const materials={"b2-0":{"img":"https://sakemuseum.com/upload/save_image/10061819_651fd13340c.jpg","src":"https://sakemuseum.com/products/37686-1/","cut":[50,75.3,32.6],"variant":false,"note":"蔵元の図案と照合した大辛口純米。月の輪の黒い筆文字、熊の絵と赤い縦書き。"},"b3-1":{"img":"https://azumamine.com/wp-content/uploads/2020/12/あづまみね-純米-ぎんおとめ-1.8.png","src":"https://azumamine.com/product/%e3%81%82%e3%81%a5%e3%81%be%e3%81%bf%e3%81%ad-%e7%b4%94%e7%b1%b3%e5%90%9f%e9%86%b8-%e3%81%8e%e3%82%93%e3%81%8a%e3%81%a8%e3%82%81-2/","cut":[50,50,100],"variant":false,"note":"第3回の氷温貯蔵の生酒「あづまみね 純米 ぎんおとめ」。蔵元が生・火入れを併記する商品ページで、雲を描いた緑の表ラベルを確認。"},"b4-2":{"img":"https://baseec-img-mng.akamaized.net/images/item/origin/56baaa6d1cb0d425b78fdbe63a248e22.jpg?imformat=generic","src":"https://shop.horinoi.jp/items/42004742","cut":[47.3,67.4,31],"variant":false,"note":"蔵元の「純米酒 堀米」。白地に青の筆文字、右側に赤い印。"},"b5-3":{"img":"https://kankiku.com/wp2020/wp-content/uploads/2023/01/matsuojiman.jpg","src":"https://kankiku.com/japanese/product/matsuojiman","cut":[50,74.6,32],"variant":true,"note":"第5回は千葉県内限定の「松尾自慢」。蔵元掲載の純米吟醸 Re:make を参照。生酒か火入れかは不明。"},"b6-4":{"img":"https://www.heiwashuzou.co.jp/heiwa-v2/wp-content/uploads/2026/10/prod_k.jpg","src":"https://www.heiwashuzou.co.jp/items/kid01-2/","cut":[50,74.3,25.1],"variant":false,"note":"平和酒造掲載の「紀土 純米酒」。大きな金の「紀土」に黒い「純米酒」。"},"b8-5":{"img":"https://dassai.com/files/dassai45.jpg","src":"https://dassai.com/product/main/45.html","cut":[50,79,23.2],"variant":false,"note":"蔵元の「獺祭 純米大吟醸45」。白地に黒の筆文字、右上に赤い縦書き。"},"b9-6":{"img":"https://cart.homare.biz/img/item/S0125/%E5%9C%9F%E7%94%B0%E7%94%9F%E9%85%9B_1800ml%E5%95%86%E5%93%81%E3%83%9A%E3%83%BC%E3%82%B8.jpg","src":"https://cart.homare.biz/i/S0125","cut":[50.1,72.6,33.3],"variant":false,"note":"土田酒造の「土田生もと」。白地に黒の墨書と小さな赤い印。"},"b10-7":{"img":"https://field-to-table.jp/cdn/shop/products/shinkameshuzo-shinkame-hikomago-jungin-bongu-1800_grande.jpg?v=1671423586","src":"https://field-to-table.jp/products/shinkame-jg-hikomago-bongu","cut":[50,80.8,38.2],"variant":false,"note":"「ひこ孫 凡愚 純米吟醸」の白ラベル。神亀酒造の掲載写真と照合。"},"b11-8":{"img":"https://img15.shop-pro.jp/PA01209/633/product/181627422.png?cmsp_timestamp=20240704133826","src":"https://jizake-ya.shop-pro.jp/?pid=181627422","cut":[50,76.6,31],"variant":false,"note":"平六醸造「layer ブドウ」。ブドウの果実を配した紺紫のラベル。"},"b12-9":{"img":"https://shop.r10s.jp/mizusato/cabinet/10230879/imgrc0110280021.jpg","src":"https://item.rakuten.co.jp/mizusato/5202028033/","cut":[49.6,79.5,25.5],"variant":false,"note":"第12回の「試」と道産の第4の酒米という手掛かりが、箱館醸蔵の「北冴」試験醸造と一致。2025年4月の写真でも黒地に金の「蝦夷純米」を確認。"},"b13-10":{"img":"https://image.raku-uru.jp/01/7464/5171/IMG_2451%281%29_1687500565108_1200.JPG","src":"https://sake-osonoe.raku-uru.jp/item-detail/1435039","cut":[58.9,52.7,79.7],"variant":false,"note":"月の井酒造店「和の月 生酛スパークリング」500ml。黒い縦書きと金の泡。"},"b14-11":{"img":"https://cart.homare.biz/img/item/S0239/Tsuchida%E9%BA%B999_720ml%E5%95%86%E5%93%81%E3%83%9A%E3%83%BC%E3%82%B8.jpg","src":"https://cart.homare.biz/i/S0239","cut":[50,72.7,36.3],"variant":false,"note":"土田酒造の「Tsuchida 麹99％」。白地に大小の黒い9が連なる。"},"b15-12":{"img":"https://www.aramasa.jp/collection/img/2022/r-type.png","src":"https://www.aramasa.jp/collection/no.6.html","cut":[50,82.3,30.2],"variant":true,"note":"第15回で協会6号酵母にちなむ大きな「6」に言及。タイプは不明のため、蔵元掲載の No.6 R-type を参照。"},"b16-13":{"img":"https://hanaizumi.ne.jp/wp/wp-content/uploads/2017/09/roman_itemsphoto001.jpg","src":"https://hanaizumi.ne.jp/products/roman","cut":[50,74.8,36.4],"variant":true,"note":"第16回のもち米四段仕込みはロ万に共通する製法。どの一本かは不明のため、蔵元掲載の「ロ万 純米吟醸 一回火入れ」を参照。"},"b17-14":{"img":"https://kankiku.com/wp2020/wp-content/uploads/2023/11/ocean_departure_large.jpg","src":"https://kankiku.com/japanese/product/ocean99","cut":[62.4,79.9,31],"variant":true,"note":"第17回は14度の無濾過生原酒。季節名は不明のため、「OCEAN99 銀海 Departure」の白いラベルをシリーズの一例として掲載。"},"b19-15":{"img":"https://img07.shop-pro.jp/PA01345/722/product/169757187.png?cmsp_timestamp=20231024133230","src":"https://okutamba.shop-pro.jp/?pid=169757187","cut":[50,77.5,29.8],"variant":false,"note":"山名酒造の「千歳 Hyogo Sake 85」。白地に黒の筆文字、下部にSENSAI。"},"b20-16":{"img":"https://azumamine.com/wp-content/uploads/2020/12/あづまみね純米吟醸ぎんおとめ.png","src":"https://azumamine.com/product/%e3%81%82%e3%81%a5%e3%81%be%e3%81%bf%e3%81%ad-%e7%b4%94%e7%b1%b3%e5%90%9f%e9%86%b8-%e3%81%8e%e3%82%93%e3%81%8a%e3%81%a8%e3%82%81/","cut":[43.9,62.1,15.1],"variant":true,"note":"第20回は「ぎんおとめ 純米吟醸 無濾過 生原酒 おり絡み」。蔵元掲載の純米吟醸を参照。おり絡みのラベルは未確認。"},"b21-17":{"img":"https://yoshi1548.jp/cms/wp-content/themes/yoshinogawa/assets/img/minamo/product_02@2x.png","src":"https://yoshi1548.jp/minamo/","cut":[50,72.3,27.8],"variant":false,"note":"吉乃川掲載の「みなも 爽彩純米」。淡い水色の背景に「みなも」の縦書き。"},"b22-18":{"img":"https://www.v-yamazaki.co.jp/cdn/shop/files/28311N.jpg?v=1725444644&width=1200","src":"https://www.v-yamazaki.co.jp/products/28318n","cut":[49.8,81.1,27.7],"variant":false,"note":"「農口尚彦研究所 純米無濾過生原酒 2023 Vintage」の掲載写真。紺地に白い紋。"},"b42-40":{"img":"https://toyobijin.jp/img/section-series-11.jpg","src":"https://toyobijin.jp/","cut":[50.9,64.5,22.5],"variant":true,"note":"蔵元の「限定純米吟醸 醇道一途 雄町」を参照。番組ではシリーズ名まで特定できません。"},"b43-41":{"img":"https://yoroshuzo.jp/img/top/kanogawa.png","src":"https://yoroshuzo.jp/","cut":[50,80.3,33.8],"variant":false,"note":"養老酒造の「特別純米 叶川」。銀地に川面を描いた正面を参照。"},"b46-42":{"img":"https://shop.inetoagave.com/cdn/shop/files/R6__b.jpg?v=1751850241","src":"https://shop.inetoagave.com/products/%E4%BA%A4%E9%85%92-%E8%8A%B1%E9%A2%A8","cut":[50,62.7,18.4],"variant":false,"note":"稲とアガベの「交酒 花風」。赤と青で波を描いた正面を参照。"},"b47-43":{"img":"https://haccoba.com/cdn/shop/files/CC7A8840-Edit2_sq_1024x.jpg?v=1749471026","src":"https://haccoba.com/products/zairai-forest-2025-spring","cut":[50.2,79.7,23.6],"variant":true,"note":"山椒の新芽を用いた「zairai 森 2025年春」を参照。番組では季節の表記まで特定できません。"},"b48-44":{"img":"https://field-to-table.jp/cdn/shop/files/pukupukujozo-pukupukuhop-sususu-hopped-nigori-sake-720_grande.jpg?v=1752057345","src":"https://field-to-table.jp/products/pukupuku-hop-sususu-hopped-nigori-sake","cut":[50.2,74.2,37.6],"variant":false,"note":"ぷくぷくホップ SuSuSu の白い泡形と水色のロゴを確認。製造季節は未特定です。"},"b49-45":{"img":"https://www.sakeweb.jp/data/sakeweb/product/20241111_312f31.jpg","src":"https://www.sakeweb.jp/product/2060","cut":[76.6,73.3,31.1],"variant":false,"note":"平六醸造 layer 洋ナシ。緑の地に「pear」と書いたラベルを参照。"},"b50-46":{"img":"https://www.takarashuzo.co.jp/tkr-shohin/images/22934al.jpg","src":"https://www.takarashuzo.co.jp/tkr-shohin/cmn_p_detail.php?p_prodid=3891","cut":[50,76.8,38.3],"variant":false,"note":"宝酒造の松竹梅白壁蔵「澪」。標準の青い750mL瓶を参照。"},"b50-47":{"img":"https://www.hakkaisan.co.jp/wp-content/uploads/2024/05/tokubetu-honjyozou_720ml_-347x800.jpg","src":"https://www.hakkaisan.co.jp/sake/honjyozo/","cut":[50.1,83.2,25.4],"variant":false,"note":"八海醸造の「特別本醸造 八海山」。720mL瓶の正面を参照。"},"b50-48":{"img":"https://imgix.cainz.com/4971650005799/product/4971650005799_01.jpg","src":"https://www.cainz.com/g/4971650005799.html","cut":[50,58.8,79.3],"variant":false,"note":"菊正宗の上撰 樽酒ネオカップ180mL。木目と緑のたがを確認。"},"b54-49":{"img":"https://www.shiwa-shuzoten.com/wp-content/uploads/2025/12/R7BY%E6%B0%B4%E7%8E%89%E3%83%A9%E3%83%99%E3%83%ABHP%E3%83%90%E3%83%8A%E3%83%BC.jpeg","src":"https://www.shiwa-shuzoten.com/%E3%80%9012%E6%9C%88-%E6%96%B0%E5%95%86%E5%93%81%E3%81%AE%E3%81%94%E6%A1%88%E5%86%85%E2%91%A0%E3%80%91%E4%BB%A4%E5%92%8C7%E5%B9%B4%E9%85%92%E9%80%A0%E5%B9%B4%E5%BA%A6%E9%86%B8%E9%80%A0%E9%85%92-2/","cut":[14.7,69.9,20.2],"variant":false,"note":"紫波酒造店の純米吟醸スパークリング。令和7酒造年度の水玉ラベルを参照。"},"b57-50":{"img":"https://imanishisyuzou.com/wp/wp-content/uploads/1.8L%E7%B4%94%E5%90%9F%E5%B1%B1%E7%94%B0.jpg","src":"https://imanishisyuzou.com/mimurosugi_roman/","cut":[49.9,72.1,36.5],"variant":false,"note":"今西酒造の「みむろ杉 純米吟醸 山田錦」。紺地に白い筆文字の正面を参照。"},"b58-51":{"img":"https://www.kakinuma-tokyo.co.jp/cdn/shop/files/IMG_1384.jpg?v=1781921036&width=1946","src":"https://www.kakinuma-tokyo.co.jp/products/%E9%A2%A8%E3%81%AE%E6%A3%AE-alpha1-%E8%8F%A9%E6%8F%90%E3%82%82%E3%81%A8-%E6%AC%A1%E7%AB%A0%E3%81%B8%E3%81%AE%E6%89%89","cut":[50.4,67.5,48.8],"variant":false,"note":"「風の森 ALPHA1 菩提もと 次章への扉」の赤い曲線と黒の筆文字を確認。"},"b59-52":{"img":"https://shop.r10s.jp/kikusui-sake-shop/cabinet/shohin/imgrc0099734213.jpg","src":"https://item.rakuten.co.jp/kikusui-sake-shop/4940209220020/","cut":[39.1,68.5,45.4],"variant":false,"note":"春鹿の「純米 超辛口」。黒地に金色の「超辛口」と朱書きの「純米酒」を確認。"},"b60-53":{"img":"https://www.hanatomoe.com/wp-content/uploads/2025/12/IMG_1124-840x1520.jpg","src":"https://www.hanatomoe.com/news/%E8%8A%B1%E5%B7%B4-%E6%B0%B4%E9%85%9Bx%E6%B0%B4%E9%85%9B%E3%81%AB%E3%81%94%E3%82%8A%E7%94%9F%E9%85%92-2025by%E8%B2%A9%E5%A3%B2%E9%96%8B%E5%A7%8B/","cut":[42.6,71.6,25.8],"variant":false,"note":"美吉野醸造の「花巴 水酛×水酛 にごり生酒」2025酒造年度の正面を参照。"},"b63-54":{"img":"https://img07.shop-pro.jp/PA01458/099/product/165496028.png?cmsp_timestamp=20211208142849","src":"https://matsuishuzo.com/?mode=f13","cut":[71.3,75.5,36.4],"variant":false,"note":"松井酒造の純米 神蔵 KAGURA 無濾過・無加水・生酒。「ルリ」の瓶と金色の題字を確認。"},"b64-55":{"img":"https://www.kakinuma-tokyo.co.jp/cdn/shop/files/products_2511170406_matsumoto2_02.jpg?v=1770888145&width=1445","src":"https://www.kakinuma-tokyo.co.jp/products/matsumoto-sake001","cut":[51.5,60.5,50.4],"variant":false,"note":"澤屋まつもと「守破離 五百万石」。生成り地に金と藍の文字・絵柄を確認。"},"b65-56":{"img":"https://image.raku-uru.jp/01/22524/5814/62_1770093398736_1200.jpg","src":"https://nishimurasaketen.raku-uru.jp/item-detail/1892978","cut":[49.6,77.1,35.2],"variant":true,"note":"「玉川 自然仕込 山廃純米 玉栄 無濾過生原酒」を参照。番組本文では山廃かどうかは未特定です。"},"b66-57":{"img":"https://shop.tenshudo.jp/cdn/shop/files/e91a1dd648fb6c6b1e9b61d65bf12ba8.jpg?v=1687688612","src":"https://shop.tenshudo.jp/products/%E6%97%A5%E6%97%A5-%E5%B1%B1%E7%94%B0%E9%8C%A6-%E7%AC%AC%E4%BA%94%E9%85%92%E9%80%A0%E6%9C%9F-720ml","cut":[49.6,75.8,24.4],"variant":false,"note":"日々醸造の「日日 山田錦」。第五酒造期の白地と円形の印を確認。"},"b67-58":{"img":"https://www.umenoyado.com/wp2024/wp-content/uploads/2024/10/%E3%83%97%E3%83%AD%E3%83%80%E3%82%AF%E3%83%88%E3%82%AB%E3%83%83%E3%83%88_%E8%B5%A4%E3%83%9D%E3%83%B3_0308_0222-.jpg","src":"https://www.umenoyado.com/products/aka-pon/","cut":[50,59,38.2],"variant":false,"note":"梅乃宿酒造の「赤ポン」。赤紫色のボトルの白い「ポ」を確認。"},"b68-59":{"img":"https://www.gekkeikan.co.jp/products/lib/images/product/main/al5_020255.jpg","src":"https://www.gekkeikan.co.jp/products/type07/al5/","cut":[50,65.2,46.5],"variant":false,"note":"月桂冠のアルゴスパークリング 日本酒5.0。白い250mL瓶を参照。"},"b23-19":{"img":"https://tshop.r10s.jp/yamasake/cabinet/seisyu/sisora/imgrc0143743236.jpg?fitin=720%3A720","src":"https://item.rakuten.co.jp/yamasake/8393/","cut":[61.2,51.4,77],"variant":false,"note":"ラムネ瓶はごく薄い水色。右上に小さく「紫宙」がある。青い生酒の丸印は紙の外。"},"b72-60":{"img":"https://kikumasamune.itembox.cloud/product/009/000000000935/000000000935-01.jpg?size=l&w=ODAw&t=20250127103628","src":"https://www.kikumasamune.shop/c/liquor/volume/180ml/nk541","cut":[50,60,72],"variant":false,"note":"銀色のカップ。桃色の蓋のすぐ下を見ると、白い「菊正宗」の文字が光で消えかける。"},"b73-61":{"img":"https://makeshop-multi-images.akamaized.net/izumisyuzou/itemimages/0010000000062_7Jg5Hl1.jpg","src":"https://izumisyuzou.shop21.makeshop.jp/shopdetail/001000000006/","cut":[50,73,40],"variant":false,"note":"泉酒造の特別純米。白地に金茶の一筆が大きく走る。"},"b74-62":{"img":"https://gigaplus.makeshop.jp/kagimoto/img/bansyuikkon_jg_aiyama_hiire_720_sl_01.jpg","src":"https://www.kagimoto.com/shopdetail/000000001172/","cut":[76,55,38],"variant":false,"note":"赤い紙に金の「播州一献」。愛山の火入れ版を参照。"},"b75-63":{"img":"https://junmai.net/wp-content/uploads/2016/04/sa0070.jpg","src":"https://junmai.net/item/%E5%A5%A5%E6%92%AD%E7%A3%A8%E3%80%80%E5%B1%B1%E5%BB%83%E7%B4%94%E7%B1%B3%E3%80%80%E3%82%B9%E3%82%BF%E3%83%B3%E3%83%80%E3%83%BC%E3%83%89/","cut":[43,54,55],"variant":false,"note":"右端の「山廃 純米」と、真ん中を太く占める「奥播磨」。スタンダードの正面。"},"b81-64":{"img":"https://makeshop-multi-images.akamaized.net/sakesen/itemimages/000000000196_CjvXVtb.png","src":"https://www.sakesen.com/view/item/000000000196","cut":[50,77,32],"variant":false,"note":"小さな花が黒い「呉春」を取り囲む。本丸の一升瓶。"},"b82-65":{"img":"https://makeshop-multi-images.akamaized.net/sakekagiya/itemimages/0000000002932_qTRX9rk.jpg","src":"https://www.sake-kagiya.com/view/item/000000000293","cut":[50,74,48],"variant":false,"note":"「霙もよう」の周囲まで細字がびっしり入る。白い肩札は活性にごりのしるし。"},"b84-66":{"img":"https://makeshop-multi-images.akamaized.net/kimijimaya/itemimages/000000001208_0C04DTD.jpg","src":"https://shopping.kimijimaya.co.jp/view/item/000000001208","cut":[50,75,35],"variant":false,"note":"深い紺に白く浮かぶのは紀土の名ではなく「無量山」の三文字。"},"b85-67":{"img":"https://www.af-1.jp/bottle/10059.jpg","src":"https://www.sake-kagiya.com/view/item/000000000461","cut":[50,71,43],"variant":false,"note":"濃紺の地を上下に使い切る「黒牛」の二文字。左下に朱印。"},"b86-68":{"img":"https://makeshop-multi-images.akamaized.net/kagimoto/itemimages/000000000563_wCEMqy1.jpg","src":"https://www.kagimoto.com/shopdetail/000000000563/","cut":[50,77,40],"variant":false,"note":"純米吟醸の文字は右側に赤く、喜楽里の三文字は藍色。純米版とは色が違う。"},"b89-69":{"img":"https://isobe-sake.com/cdn/shop/products/DSC00651.jpg?v=1662884108","src":"https://isobe-sake.com/en/products/furosen_yamahaitokujun_red-label","cut":[50,70,43],"variant":false,"note":"参年熟成の通称「赤ラベル」。胴と首、離れた二か所に赤がある。"},"b90-70":{"img":"https://imadeya.co.jp/cdn/shop/products/029126.webp?v=1684720650","src":"https://imadeya.co.jp/products/8181778579621","cut":[49,63,34],"variant":false,"note":"横顔の左に縦組みのMONSOON。山田錦の生酒、2025〜26年版を参照。"},"b91-71":{"img":"https://makeshop-multi-images.akamaized.net/kimijimaya/itemimages/000000002513_0HRrQII.jpg","src":"https://shopping.kimijimaya.co.jp/view/category/ct1467","cut":[50,72,45],"variant":false,"note":"AZOLLAと松の司。横文字を縦に積んで日本語の銘と並べてある。"},"b92-72":{"img":"https://makeshop-multi-images.akamaized.net/sakaeya/itemimages/000000000059_PZQOeDh.jpg","src":"https://www.jizake.biz/view/item/000000000059","cut":[51,71,45],"variant":false,"note":"八十の数字は右下。表の「七本鎗」の背後に淡い大きな印が重なる。"},"b94-73":{"img":"https://azumamine.com/wp-content/uploads/2020/12/あづまみね純米吟醸美山錦-1.png","src":"https://azumamine.com/product/%E3%81%82%E3%81%A5%E3%81%BE%E3%81%BF%E3%81%AD-%E7%B4%94%E7%B1%B3%E5%90%9F%E9%86%B8-%E7%BE%8E%E5%B1%B1%E9%8C%A6/","cut":[26,61,24],"variant":true,"note":"蔵元の美山錦は生と火入れの二種類を併載。放送と同じ無濾過生原酒の意匠かは未確認。"},"b95-74":{"img":"https://img07.shop-pro.jp/PA01356/393/product/192981514.jpg?cmsp_timestamp=20260810090934","src":"https://shop.sake-japan.jp/?pid=192981514","cut":[50,69,33],"variant":false,"note":"純米吟醸のグリーンラベル。緑の楕円の中に小さな丸と月が入る。酒蔵の名は下の小さな字に残った。"},"b96-75":{"img":"https://makeshop-multi-images.akamaized.net/mogura555/itemimages/0000000070192_LRo1KlJ.jpg","src":"https://sake-y.net/shopdetail/000000007019/","cut":[55,50,90],"variant":false,"note":"花を探すと、青い「紫宙」の筆の中に入っている。しそら、sisoraと読み方が二つ添えてある。"},"b97-76":{"img":"https://sakeroman.com/cdn/shop/files/sk_horinoi_yamakita_junmaidaiginjo_yuinoka-50_720_f.jpg?v=1778479116","src":"https://sakeroman.com/products/horinoi-junmaidaiginjo-yamakita-yuinoka-50-hiire","cut":[50,76,40],"variant":false,"note":"屋根に見える金の線と、その下の「北」。結の香50の火入れ版を参照。放送では火入れの有無は未特定。"},"b98-77":{"img":"https://static.wixstatic.com/media/b02a77_c834c4c8c7f34840b55734ef95862e24~mv2.png/v1/fill/w_150,h_588,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/%E5%B9%B3%E5%85%AD%E9%86%B8%E9%80%A0layer%E3%82%AD%E3%82%A6%E3%82%A4720ml.png","src":"https://www.hiraroku.com/collection","cut":[50,76,32],"variant":false,"note":"平六醸造の作品一覧から。果肉の断面をそのまま背景にして、金色の字を載せている。"},"b99-78":{"img":"https://assets.st-note.com/production/uploads/images/334758061/rectangle_large_type_2_76ae498be7bd5d9cf74a8055e231a422.jpeg?width=1200","src":"https://note.com/hajimarisakebrew/n/n0a86b96e2bb5","cut":[50,59,15],"variant":false,"note":"醸造所が紹介した2026年の全麹。首札に「#12」、胴の黄色い波に「はじまりのお酒」。"},"b24-20":{"img":"https://app.thesakecouncil.co.jp/images/sake/bottles/hajimarinoo-sake-02-2025-kizake-ver-720.jpeg","src":"https://thesakecouncil.co.jp/ja/our-sake/page/2/","cut":[50.3,71.8,29.7],"variant":false,"note":"第24回のピンクの波柄。2025年生酒版を参照。番組での火入れの有無は未確定。"},"b25-21":{"img":"https://makeshop-multi-images.akamaized.net/kimijimaya/itemimages/000000009681_fcAzhuI.jpg","src":"https://shopping.kimijimaya.co.jp/view/item/000000009681","cut":[50,72.8,42.5],"variant":false,"note":"第25回の無農薬循環農法自営田山田錦・山廃純米無濾過生原酒。資料は槽搾直汲、番組の仕込み年は未確認。"},"b26-22":{"img":"https://www.dewazakura.co.jp/item/img/oka-2-main.png","src":"https://www.dewazakura.co.jp/item/cat03/oka.html","cut":[73.5,73.8,39.7],"variant":false,"note":"蔵元の桜花吟醸酒。第26回の紹介にある大書の「吟醸酒」と蔵元の来歴に合致。"},"b27-23":{"img":"https://tedorigawa.com/wp/wp-content/themes/tedorigawa/yoshidagura_u/assets/img/lp/lineup/modal/img_product_b01.jpg","src":"https://tedorigawa.com/yoshidagura_u/","cut":[50,75.5,36.8],"variant":false,"note":"蔵元の「石川門」で、白地に二羽の鳥と赤い差し色を確認。"},"b28-24":{"img":"https://img07.shop-pro.jp/PA01393/769/product/143984159.jpg?cmsp_timestamp=20190706124601","src":"https://sake-akiyama.jp/?pid=143984159","cut":[49.8,76,36.8],"variant":true,"note":"生酛純米吟醸 愛山 活性にごりの資料。番組と同じ仕込み・年かは未確認。"},"b29-25":{"img":"https://azuma-toyokuni.com/wp-content/uploads/2023/10/ph_azumatoyokuni_04-1.jpg","src":"https://azuma-toyokuni.com/item/323/","cut":[48.2,78.4,14.6],"variant":false,"note":"蔵元の「生貯蔵酒 東豊國 生きな酒」。本醸造の表示を確認。"},"b30-26":{"img":"https://starfield-sake.com/cdn/shop/files/3D7752AA-27EE-4FFD-8D3E-9DEF564DA09B_800x.jpg?v=1718859044","src":"https://starfield-sake.com/products/%E7%89%B9%E7%B4%84%E5%BA%97%E9%99%90%E5%AE%9A-%E5%BB%A3%E5%96%9C-%E7%B4%94%E7%B1%B3%E5%8E%9F%E9%85%92-%E3%81%8A%E3%82%93%E3%81%96%E3%82%8D%E3%81%A3%E3%81%8F-720ml","cut":[51,75.7,34.1],"variant":false,"note":"廣喜 純米原酒 おんざろっく。白いラベルにグラスと氷の線画。"},"b31-27":{"img":"iwate-homare.png","src":"https://www.sakeno-kosuga.com/SHOP/im-024s.html","cut":[37.4,54.8,79],"variant":false,"note":"紺の「岩手」と「誉」のあいだを縫うように、黒で「特別純米酒」。いくら探しても「初しぼり」がない。写真全体に戻すと、右の瓶の肩に、斜めに白い札が掛かっている。季節の知らせは、そこだけ取り替えればいい。"},"b32-28":{"img":"https://akimotosaketen.jp/admin/wp-content/uploads/IMG_20261202_152956.jpg","src":"https://akimotosaketen.jp/admin/?p=33064","cut":[49.3,47,64.3],"variant":false,"note":"実瓶の黒地に金色の山本と英文、細いピンクの光線を確認。"},"b33-29":{"img":"https://kawata-saketen.com/wp-content/uploads/2025/03/IMG_1349.jpg","src":"https://kawata-saketen.com/2025/03/28/%E7%A5%9E%E4%BA%80%E3%80%80%E7%B4%94%E7%B1%B3%E9%85%92-%E9%98%BF%E6%B3%A2%E5%B1%B1%E7%94%B0%E9%8C%A6%E3%80%80%E3%82%AA%E3%83%AC%E3%83%B3%E3%82%B8%E3%83%A9%E3%83%99%E3%83%AB%EF%BC%88%E9%99%90%E5%AE%9A/","cut":[56,69.2,32.6],"variant":false,"note":"2020BYの実瓶。青い肩貼りに「阿波山田錦特等米100％使用」「限定四年熟成酒」を確認。"},"b35-30":{"img":"https://kanda-konishi.com/images/detailed/3/2166_kinoene-nama-apple-01.jpg","src":"https://kanda-konishi.com/sake/720ml-ja-7/","cut":[50,62.8,59],"variant":false,"note":"甲子林檎 純米吟醸生酒。透明瓶に赤いリンゴと白地の縦長ラベル。"},"b35-31":{"img":"https://makeshop-multi-images.akamaized.net/wakamatsuya/itemimages/000000000506_uGDcvqR.jpg","src":"https://eshop.wakamatsuyasaketen.com/view/item/000000000506","cut":[37.5,74.7,38.3],"variant":false,"note":"山本ど辛。白地に赤い大きな筆文字の版。"},"b35-32":{"img":"https://terada.itembox.cloud/product/000/000000000018/000000000018-01.jpg?size=l&w=ODAw&t=20261023103059","src":"https://www.teradahonke.co.jp/c/all/sake/gd18","cut":[50,81.4,25.8],"variant":false,"note":"寺田本家の純米酒五人娘。黒地に白の筆文字、赤い印。"},"b35-33":{"img":"https://ec-hakkaisan.com/cdn/shop/files/seisyu_2_1134x1134.jpg?v=1722313910","src":"https://ec-hakkaisan.com/products/1060","cut":[51.5,76.9,30.2],"variant":false,"note":"蔵元公式の清酒 八海山。白地に黒文字と金色の円の正面図。"},"b35-34":{"img":"https://www.gekkeikan.co.jp/products/lib/images/product/main/tokusen_005506.jpg","src":"https://www.gekkeikan.co.jp/products/type03/tokusen/","cut":[50,70,32.3],"variant":false,"note":"月桂冠公式の特撰。緑と金の枠、中央に縦書きの月桂冠。"},"b37-35":{"img":"https://assets.st-note.com/img/1757916591-XNZTP07BnUb16efc8gjGdros.jpg","src":"https://note.com/fuaa_ambient/n/n374369e47853","cut":[47,69,56],"variant":false,"note":"猩猩宴で撮影された裏面。#04 2025 Lot No.0 の印字と150本の記載を確認。市販版とは分けて読む。"},"b38-36":{"img":"https://isobe-sake.com/cdn/shop/files/DSC04797_ffe8b019-0f27-4602-bdba-56d4da4de24d.jpg?v=1721831221","src":"https://isobe-sake.com/products/hiran_nikomaru","cut":[50,75.1,38.5],"variant":false,"note":"飛鸞にこまる。白地に緑の丸い図柄とHIRANの文字。"},"b39-37":{"img":"https://item-shopping.c.yimg.jp/i/n/kyoto-fukushima_yukino-bisyu-hi-jg-720gift_1","src":"https://ji0vif.main.jp/brineman4945783.html","cut":[40.2,81.5,30.1],"variant":false,"note":"雪の茅舎 美酒の設計。白地に青い蛇の目、斜めの白い肩貼り。"},"b40-38":{"img":"https://www.sakayasake.com/cdn/shop/files/hakkaisan-tokubetsu-junmai-sake---720ml-33218367.png?v=1722285036&width=1080","src":"https://www.sakayasake.com/products/hakkaisan-tokubetsu-junmai-sake-720ml","cut":[50,76.2,37],"variant":false,"note":"第40回で紹介された濃い青瓶、白っぽいラベル、ローマ字のHAKKAISANに一致。"},"b41-39":{"img":"https://img11.shop-pro.jp/PA01060/083/product/10292815.jpg?cmsp_timestamp=20241206105518","src":"https://hamachidori.net/?pid=10292815","cut":[50,78.5,33],"variant":true,"note":"蔵元の「純米吟醸 美山錦」。番組記録は「美山錦 浜千鳥」まで。"}};
const insets={"0":"<p>町の関係人口を一人増やすには、ずいぶんお金がかかりそうだ。人を呼んで、案内して、交通費をどこから出すかという相談もある。</p><p>ところが、この番組には、向こうからお金を払って関係を持ちにくる、たいへん都合のいい人間がいる。</p><p>スポンサーの僕である。</p><p>厄介なのは、これで一人増えたと数えてしまうと、あとの話がまるっきり抜けてしまうことだ。番組を応援する。聞き覚えのある酒が増える。紫波の地名がひとつ気になる。挙げ句の果てに、頼まれもしない大学までこしらえる。ずっと一人である。</p><p>この勘定でいくと、大学が一つできたところで増加分は、ゼロだ。</p>","2":"<p>酒屋で辛口を一本選んでもらうのと、レコード屋で踊れるやつを一枚選んでもらうのは、たぶん同じくらい店の人を困らせる。</p><p>ここで気を利かせたつもりで「けっこう踊れるやつ」と付け足す。事態は悪化する。</p><p>僕なら、前に人が踊った曲を一曲と、どういうわけかその晩はさっぱりだった曲を一曲、教えてもらいたい。後者があると大変ありがたい。二曲のあいだに、その人がかけたい一曲の見当がつく。</p><p>酒屋で、こないだのあれはちょっと甘かった、と言えるようになるには、こないだのあれの名前を覚えておかなくてはならない。案外、それがいちばん難しい。</p>","11":"<p>「ブドウのような香りがします」</p><p>平六醸造のこの一本にそういう評がついたら、造った人はどんな顔をするだろう。そりゃ、入れましたからねえ、とも言えるし、せっかく米と一緒に仕込んだんだから、もうひと言ほしくもなるだろう。</p><p>少々ずるい聴き方を思いついた。第11回の次に、いきなり第99回をかける。そちらは米麹と水で造った酒の話で、説明にはマスカットが出てくる。</p><p>間の八十七回をすっ飛ばすと、ブドウを使った酒の隣に、ブドウの名を借りなければ説明のつかない酒が来る。こんな曲順にできるのも、番組が長く続いたおかげだ。</p>","16":"<p>今後「二号館」と書くたびに、二ロ万館が頭をよぎる。</p>","20":"<p>春、紫波へ戻る杜氏の荷物で、いちばんかさばるのは、よその蔵で仕入れた話だろう。誰が誰にしゃべったか。そこまで地図に描けたらいいのに。</p>","22":"<p>「もう一杯」にも二通りある。別のをもう一杯か、同じのをもう一杯か。造った人の前で、二杯目を注文するのはちょっと緊張しそうだ。</p>","23":"<p>ラムネと聞いて、先に口の中が甘酸っぱくなった人と、先にビー玉が瓶の首でカラカラいう音を思い出した人がいると思う。僕がこのラベルで得をしていると思うのは、音までついてくるところだ。</p><p>同じ紫波酒造店の紫宙に、ひまわりのラベルがある。どちらも夏の絵なのに、ひまわりのほうを見て、ひまわりの味がするだろうと身構える人は、そういない。</p><p>試しに、この二本の絵だけを取り替えてみる。グラスの中身はそのまま。さて、細かな泡に先に気づくのは、どちらを手にした人だろう。</p><p>ラベルのデザイン料を決める会議があるなら、僕はこの実験が終わってから出たい。</p>","25":"<p>デザインの打ち合わせに秋鹿を一本持って行ったら、面白いことになると思う。</p><p>伝えたいことを絞り込みましょう。文字を少し減らしましょう。余白があったほうが、ひとつひとつの情報が生きますよ。おおむね賛成である。そこで、あのびっしり書き込んだラベルを机の真ん中に置く。</p><p>いったい、どの一行から消せばいいのか。</p><p>買う前に全部読んでもらうつもりなら、少々欲張りかもしれない。けれど、瓶は買われたあとも、食卓の上に案外長くいる。相手が台所に立った。料理がまだ来ない。話が途切れた。そういうときに読むものが、手を伸ばせばそこにある。僕は三行くらい足したくなってきた。</p>","35":"<p>DJ KIYOの『Pillow Talk』に、DJ Cam Quartetの「Sweetest Pain」と「Come Running To Me」が続けて入っている。もとのLP『Stay』でこの二曲を続けて聴こうとしたら、A面の頭をかけたあと、盤をひっくり返して、B面のいちばん内側に針を落とさなければならない。</p><p>ずいぶん遠かった二曲が、隣り合う。</p><p>さて、第35回で僕が繰り返し眺めてしまうのは、四本目の八海山と、五本目の月桂冠の間だ。八海山のすぐあとだったから、月桂冠のふくらみがよくわかったという。</p><p>ここで三本目と四本目を入れ替える。五人娘のあとに月桂冠。こんどは、さっぱりした酒だと言う人が出てきやしないか。これは僕の勝手な予想だ。</p><p>同じ月桂冠を、二度かけたくなる。曲順を決める役は、やっぱり人に譲りたくない。</p>","37":"<p>廃校を改装した醸造所。これで建物の説明は済む。</p><p>須川さんが、小学生のころ、緊張して職員室の戸を叩いた話をする。すると急に、校舎の見取り図が要る。昇降口から入って何番目の教室か。廊下を歩いていくと、途中で先生に見つかるのか。戸に小さなガラス窓はあったか。</p><p>よその人間には、タンクが理科室に並んでいても、家庭科室に並んでいても、十分珍しい。けれど卒業生を案内するなら、きっと最初に言うだろう。あの職員室だよ、と。</p><p>見学に来る人の中に、案内する人よりも建物に詳しい人がまじっている。こんなに面白い工場見学は、そうそうない。</p>","43":"<p>仮に、県境をはさんで田んぼが二枚、隣り合っているとする。同じ川の水を引いている。片方の米を使えば県産米。あぜ道を一本またぐと、県外産になる。</p><p>さて、その隣の田んぼと、同じ県内で山を二つ越えた向こうの田んぼと、どちらを地元と呼ぶのがいいだろう。</p><p>県産米という表示には大いに助けられる。どこでできた米を使ったか、短い言葉でわかるからだ。ただ、川を一本、上流から下流まで指でなぞっていると、県境のところでいちいち指を止めるのも、妙な気がしてくる。</p><p>地酒の売り場に一度、川の名前で棚をつくってみたい。困るのは、どの棚にも顔を出しそうな南部杜氏である。</p>","47":"<p>自由にやってください、と言われて、目の前に大きなタンクが一つだけある。しかも、失敗すれば来月の売上に響く。</p><p>これは、たいへん不自由だ。</p><p>小さなタンクで、蔵人がそれぞれ自分の酒を造ってみる。haccobaの話で、僕が気になったのはタンクの大きさだった。ついやってみたくなることと、しくじったら困ることが、同じ大きさの器に入っている会社は、案外多いのかもしれない。</p><p>小さいほうを一つ買ってください、と頼むには、おそらく見積書と、置き場所を示す図面が要る。自由にやってください、なら朝礼で言える。しかも、ただである。</p>","52":"<p>困るなあ、池田さん。スーパーの冷蔵ケースの前に立って、卵と牛乳と、それから何だったっけ、と考えている人が、ここで十分間、この番組に付き合ってくれるだろうか。アイスを先にかごに入れた人など、ひどく不利である。</p><p>僕なら、売り場では一問だけにする。たとえば、八海山の瓶が二本並んでいたら、番組で熱燗にして甘くなったのはどっちでしょう、とやる。第40回の答えは特別純米。ところが店にあるのは清酒と特別本醸造かもしれない。</p><p>あ、そうか。銘柄をひとつ覚えたくらいで、同じ酒をもう一度買えると思っていた。この勘違いを一度やらせてくれるなら、僕は売り場に一票入れます。</p>","58":"<p>地元で愛される酒、という言い方を一度、意地悪く調べてみたい。まず地元をどこで切るか。奈良県にするか、御所市にするか、蔵の向かい三軒にするか。向かい三軒にした途端、途方もなく難しい調査になる。愛されていますかと聞きに行く本人の顔を、相手が知っている。</p><p>だから、こういう質問はどうだろう。遠くにいる親戚に、地元の酒を送るとしたら何にしますか。</p><p>これで名前が挙がった銘柄に、めでたく地元の支持があると書きたくなる。もう一問だけ。じゃあ、昨日の晩、お宅で開けたのは。</p><p>十二代目が知りたかったのは、こっちの数字だったんじゃないか。</p>","66":"<p>池田さんに一つだけ訊きたい。次に箸を動かしたのは、いつですか。</p>","67":"<p>番組に提供がついた。記念すべき一回目に、池田さんは、今日この二つのブランドの話はしない、と早々に断っている。須川さんによると、長くなるからだそうである。</p><p>スポンサーの側から申し上げますと、たいへん結構なことだと思う。紫波金魚とミネラリオン。この二つを続けて読み上げて、そのまま藤原氏の話に入ってくれる番組を、ほかで探すのはむずかしい。</p><p>ただし、一つ困った。ここまでくると、どちらの提供でお送りしているのかを知らせるよりも、藤原氏がいったい誰に、何のために金を出していたかのほうが気になってくる。</p><p>提供の話は、ずっと続いていたわけだ。</p>","71":"<p>時計を止めておけ、と家訓で言われてしまった広報の人は、うらやましくもあり、気の毒でもある。</p><p>新しくなりました、と言えるのは楽だ。古いものと新しいものを机の上に並べれば、カメラマンも、記事を書く人も、どこを見たらいいかすぐにわかる。で、去年と同じです、ときたらどこを撮るか。</p><p>ラベルを裏返して、去年の瓶を隣に置いて、同じ味にするために今年は何を変えたんですか、と訊くところから始めたい。米の出来も、冬の寒さも、去年とそっくり同じというわけにはいかないだろう。</p><p>その返事があんまり面白かったら、うっかり「今年の剣菱は違う」と見出しをつけて、叱られる。</p>","76":"<p>どんな水筒に入れて持ち帰るのか、というところまで考えて、こちらが勝手に水筒と決めたことに気がついた。大五郎か。なるほど。取っ手までちゃんとついている。</p><p>あずまねの水のことを説明しようとすると、どうしても水の湧いているほうを向いてしまう。ところがこの人は、帰り道にあのずっしり重くなった大五郎を提げて、どこかの台所まで運んでくれる。東根山の水が、家の中のどこまで行っているのか。台所から先は訊いてみないとわからない。</p><p>せっかく番組に名前を出してもらっているのに恐縮ですが、今回いちばんはっきり目に浮かんだ商品の名は、大五郎でした。</p>","81":"<p>大阪の酒を一本だけ岩手の棚に紛れ込ませるなら、僕は池田の呉春にする。</p><p>紫波まで技を運んだ人がいる。県別の棚を四十七も用意しておきながら、この二つの町を隣同士にできないのは、どうも具合が悪い。</p>","85":"<p>蔵人を一年中雇うと、技が蔵に残る。なるほどと思って、南部杜氏のところで鉛筆が止まる。あの人たちが冬ごとにほかの土地へ出かけたおかげで、技が各地に残った、という話もあった。</p><p>いったい、どこに残ったら、残ったことになるのだろう。</p><p>蔵の名前で調べれば、よその蔵に移った人は、名簿から消えたところでおしまいだ。人の名前で調べれば、その先に続きがある。さて、うちの図書館には酒の名前と蔵の名前があって、どちらを引いてもなかなかその続きにたどり着けない。</p><p>この大学、蔵人の足どりについては、まったく勉強が足りない。</p>","86":"<p>ラジオでかけるつもりだったレコードが、どこを探しても見つからない。しかたがないので同じ人の別の一枚をかけたら、翌日、問い合わせが来た。そんな話を想像した。</p><p>問い合わせた人には、代役だった事情なんかまるで関係がない。その人がどうしても曲名を知りたかったのは、昨日たまたまかかったほうだ。</p><p>この回を「龍神丸」で引けるようにしておくのは当然として、「喜楽里」のほうから来た人に、いつまで代役の話を読ませる気だろう。蜂蜜に似た濃い香り。アルコール分十八度。ここまでちゃんと主役の話が出ている。</p><p>この一件、目次をつけている僕の責任が大きい。</p>","95":"<p>僕が月の輪の担当だったら、社内で反対する役を引き受けたい。酒屋の電話口で「輪の月を一本」と言ったら、「月の輪ですね」と親切に直してくれるに決まっている。間違いが起こる名前を、どうしてわざわざつけるのか。</p><p>と、ここまでが会議で言うこと。</p><p>その電話の続きを考えたら、ちょっと具合が悪い。いえ、反対のほうです、と言ってもわからない。それで、ほら、ワイングラスで飲んでくださいっていう、あっちの、と続ける。</p><p>名前が似すぎる、という僕の指摘のおかげで、店の人とお客さんが、もう飲み方の話までしている。だいたい僕らは、そこまで話してもらうためにお金を払って広告を出すのである。</p>","97":"<p>二週前の「青リンゴ」に赤鉛筆で〈甘〉、今日のには〈酸〉。ついでに辞典の「青リンゴ」も直す羽目になる。</p>","98":"<p>紫波町産キウイ使用。せっかくここまで調べて、ラベルにこれだけしか書けなかったら、僕は相当くやしい。</p><p>須川さんと同じ役場で働く人が育てた、と知ったとたんに、いったい何時に起きて畑に出ているのかが気になった。そもそも畑なのか。庭先に棚があるのか。実がいくつ採れた年から、これでお酒をつくりませんか、という話が成立するのか。</p><p>おかしなもので、産地は紫波町、とかなり正確に教えてもらっても、町の大きさがさっぱりわからない。栽培した人とラジオで紹介した人が、同じ日に同じ職場へ出勤する。このくらいが僕にはちょうどいい縮尺だ。</p>","100":"<p>図書館には、本を借りに行く用事のほかに、借りた本を返しに行く用事がある。後者が気に入った。</p>","101":"<p>「酒のまち」を一日案内してくれと言われたら、運転を引き受けてくれた人に、帰りの車の中で今日いちばん面白かったところを訊いてみたい。</p><p>助手席と後部座席はもう結構。試飲をして、あれがおいしかった、これもよかったと言うに決まっている。問題は、一滴も飲まなかった運転席の人に、途中で車を止めてでも、誰かにもう一度見せたいものが残ったかどうかだ。</p><p>その人が、あの時間にもう一度来ようと言ったら。たとえば旧長岡小学校の校庭に、夕焼けを見に。</p><p>酒のまちの一日を夕方の四時に解散にしていいのかどうか、季節ごとに真面目に考えなきゃいけなくなる。</p>","102":"<p>番組も百回を越えたところで、池田さんが、これからの番組に何かご要望は、と聞いてくれた。待ってました。せっかくなので、出てきた単語を文字で残してもらえないか、とお願いした。</p><p>本棚の前で考えてみてほしい。何年も開いていない本が一冊ある。背表紙のたった五文字が目に入った拍子に、本文の、しかも大して重要でもないところを思い出す。あれがラジオにも欲しかった。ついでに、僕がいちいちメモを取らずに済む。</p><p>たとえば「大五郎」。</p><p>ここは日本酒の番組で、大五郎は焼酎である。しかもこのとき、中身はとっくに空になっている。なぜそれをわざわざ書き残す必要があるか。第76回で、須川さんがあずまねの湧き水を汲みに来る人の話をしているからだ。僕はあの土地のブランディングに関わった。名水、と書いても、この容器が出てくるまでの道のりは思い出せない。</p><p>なるほど。僕にとって必要な単語を、池田さんが選んでくれるはずはない。</p><p>で、僕がやることになった。頼まれてもいないのに。</p><p>追伸。番組の最後に、酒蔵に棲む妖怪を見つけて「近現代妖怪」に加えたい、とも話した。どうやら一匹、うちへ先に来たらしい。メモを取る手間を省いてくれと頼むと、百三回分、書かされる。</p>"};
const $=(s,r=document)=>r.querySelector(s),all=(s,r=document)=>Array.from(r.querySelectorAll(s)),id=i=>document.getElementById(i)
const plain=(r,s)=>$(s,r)?.textContent.trim()||'',pad=n=>('00'+n).slice(-3)
const esc=s=>String(s).replace(/[&<>"']/g,a=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[a])
const sheetKey={'b23-19':0,'b96-75':1,'b95-74':2,'b97-76':3}
const credits=k=>'<a class="attribution" href="'+esc(materials[k].src)+'" target="_blank" rel="noopener noreferrer">写真出典　'+esc(new URL(materials[k].src).hostname.replace(/^www\./,''))+' ↗</a>'
function art(k){
 const r=materials[k], [x,y,w]=r.cut,tx=(50-x)*100/w,ty=(50-y)*100/w
 return '<div class="scan" style="--z:'+100/w+';--x:'+tx+'%;--y:'+ty+'%"><div class="faint"><span>写真資料</span><strong>'+esc(shelf.get(k).title)+'</strong><small>写真出典は下記に掲載</small></div><img loading="lazy" alt="'+esc(shelf.get(k).title)+'の'+(r.variant?'参考版':'ラベル')+'" decoding="async" referrerpolicy="no-referrer" data-source-key="'+k+'" src="'+esc(r.img)+'">'+(k in sheetKey?'<div class="studyproof q'+sheetKey[k]+'"></div>':'')+'</div>'
}
function photoBox(k){
 const r=materials[k]
 return '<div class="bArt" data-look="zoom"><div class="poster">'+art(k)+'</div><div class="rackmode"><button data-look="zoom" aria-pressed="true">ラベル</button><button data-look="all" aria-pressed="false">写真全体</button>'+(k in sheetKey?'<button data-look="study" aria-pressed="false">AI再現図</button>':'')+'</div><p class="caption">'+(r.variant?'<b>参考版</b>　':'')+esc(r.note)+'</p><p class="diff">写真をもとにしたAI再現図です。文字や筆の形、寸法は実物と異なります。</p>'+credits(k)+'</div>'
}
document.addEventListener('load',e=>{if(e.target.matches?.('img[data-source-key]'))e.target.parentNode.classList.add('loaded')},true)
document.addEventListener('error',e=>{if(e.target.matches?.('img[data-source-key]')){e.target.parentNode.classList.add('unavailable');e.target.parentNode.querySelector('.faint span').textContent='画像を読み込めません'}},true)
document.addEventListener('click',e=>{
 let btn=e.target.closest('button')
 if(!btn)return
 if(btn.dataset.look||btn.dataset.rack){
  const group=btn.closest('.rackmode');group.querySelectorAll('button').forEach(t=>t.setAttribute('aria-pressed',String(t===btn)))
  if(btn.dataset.rack)id('sake').dataset.look=btn.dataset.rack
  else btn.closest('.bArt').dataset.look=btn.dataset.look
 }
 if(btn.dataset.track){
  const area=btn.closest('.djtest')
  area.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)))
  area.querySelector('.answerTrack').innerHTML=btn.dataset.track==='ban'?'<b>放送順　八海山 → 月桂冠</b>淡麗な八海山を先にしたら、月桂冠にふくらみを感じた。第35回の「中位」の一本が、ここでは濃い側に寄った。':'<b>僕の仮説　五人娘 → 月桂冠</b>濃醇な五人娘の後なら、逆に月桂冠がずいぶん軽く感じられるんじゃないか。番組ではこの順を試していない。'
 }
 if(btn.dataset.guess){
  const group=btn.closest('#compare'),test=$('.blindGame',group)
  const answer=$('.example>div:first-child .labelLink',group).hash==='#b23-19'?'甲':'乙'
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
const djtest='<div class="djtest"><strong>月桂冠のひとつ前を入れ替える</strong><div><button data-track="ban" aria-pressed="true">八海山</button><button data-track="try" aria-pressed="false">五人娘</button></div><div class="answerTrack" aria-live="polite"><b>放送順　八海山 → 月桂冠</b>淡麗な八海山を先にしたら、月桂冠にふくらみを感じた。第35回の「中位」の一本が、ここでは濃い側に寄った。</div><a href="#comparison?ids=b35-33,b35-34" class="ink">放送の二本を並べて読む →</a></div>'
function insertEditorial(o){
 if(!o)return
 let box=$('#reader .ep-reading')
 if(o.sec==='notes'){
 const num=o.el.dataset.i
 if(insets[num]){
  $('.ep-words',box).insertAdjacentHTML('beforebegin','<div class="myNote"><h2>欄外<span>宮崎直哉</span></h2>'+insets[num]+'</div>')
 }
 if(num==='35')box.insertAdjacentHTML('beforeend',djtest+'<a class="ink" target="_blank" rel="noopener" href="https://djnaoyaman.github.io/djkiyo/mixes/pillow-talk/">DJ KIYO『Pillow Talk』の曲順 ↗</a>')
 if(['23','96'].includes(num))box.insertAdjacentHTML('beforeend','<a class="ink readon" href="#comparison?ids=b23-19,b96-75">紫宙のラムネとひまわりを見比べる →</a>')
 if(['95','97'].includes(num))box.insertAdjacentHTML('beforeend','<a class="ink readon" href="#apple">青リンゴの位置を比べる →</a>')
 if(num==='102'){
   $('.myNote h2',box).insertAdjacentHTML('afterend','<div class="timeMemo">お願いをしたのは、放送の12分50秒から。</div>')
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
 let k=chosen[j]
 x.insertAdjacentHTML('afterbegin','<span class="blind">'+(j?'乙':'甲')+'</span>')
 $('.labelLink',x).insertAdjacentHTML('afterend','<div class="reference">'+credits(k)+'</div>')
 })
 if(focus&&params.get('blind')==='1')$('button[data-veil]',area).click()
}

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
 let content=(el.dataset.find||el.textContent)+' '+(materials[key]?.note||'')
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
 return '<a href="#'+k+'" class="labelLink"><div class="poster">'+art(k)+'</div><div class="micro">'+(materials[k].variant?'<b class="variant">参考版</b>　':'')+''+plain(d,'.row span')+'　'+$('summary .row',d).lastChild.textContent+'</div><strong>'+o.title+'</strong></a>'
}

id("homeRack").innerHTML=["b23-19","b96-75"].map(k=>'<div class="poster">'+art(k)+'</div>').join('')
$(".sourcePair").innerHTML=["b23-19","b96-75"].map(k=>credits(k)).join('')
const swatches=['#9dbb37','#ffa88d','#c7ce60','#81709a','#efd044','#a6be87','#f38479','#f89a27','#cee0e4','#a56837','#e0a738','#c6a176','#85bace','#d5d5cc','#839161','#7aaaad','#d7694d']
for(const [k,o] of shelf){
 const el=o.el
 if(o.sec==='notes'){
 if(insets[el.dataset.i])el.classList.add('opinion')
 const info=$('summary .row',el),cat=info.childNodes[1]?.textContent||''
 el.insertAdjacentHTML('afterbegin','<a class="entryLink" href="#'+k+'"><em>'+pad(el.dataset.i)+'</em><div class="textblock"><div class="micro">'+cat+'</div><strong>'+o.title+'</strong></div><time>'+plain(el,'time')+'</time>'+up+'</a>')
 }else if(o.sec==='sake'){
 el.insertAdjacentHTML('afterbegin',rack(k)+credits(k)+'<div class="toolsRow">'+cmpBtn(k)+pinBtn(k)+'</div>')
 }else if(el.matches('.item')){
 const ii=Number(k.slice(1))
 if(o.sec==='flavor'){
  el.style.setProperty('--taste',swatches[ii])
  $('summary',el).insertAdjacentHTML('afterbegin','<span class="noteShape taste'+ii%5+'" aria-hidden="true"><i></i></span>')
 }
 $('.inside',el).insertAdjacentHTML('beforeend','<div class="toolsRow"><a href="#'+k+'">この項目のリンク</a>'+pinBtn(k)+'</div>')
 }
}
for(const tab of all('.chapterview').filter(x=>$('.filters',x))){
 const q=$('input',tab),cat=$('select',tab),a=all('.item',tab),list=$('.catalog',tab)
 let desc=false,marginOnly=false
 const redraw=()=>{
 let nn=0,terms=tokens(q.value)
 for(let el of a){
 el.hidden=!(fits(shelf.get(el.id),terms)&&(!marginOnly||el.classList.contains("opinion"))&&(!cat.value||el.dataset.cat.split(' ').includes(cat.value)));if(!el.hidden)nn++
 }
 $('.number',tab).textContent=nn?nn+'件 ／ 全'+a.length+'件':'該当なし。言葉を変えるか、絞り込みをリセットしてください。'
 }
 if(tab.id==='notes')id('asidesOnly').onclick=()=>{marginOnly=!marginOnly;id('asidesOnly').setAttribute('aria-pressed',marginOnly);redraw()}
 const reset=()=>{q.value='';cat.value='';marginOnly=false;if(tab.id==='notes')id('asidesOnly').setAttribute('aria-pressed','false');redraw()}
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
 return trail(o)+'<div class="bottleDetail">'+photoBox(k)+'<div class="bCopy"><div class="micro">'+o.sub+'</div><h2>'+o.title+'</h2><div class="toolsRow">'+cmpBtn(k)+'<a href="#sake">別の一本を選ぶ '+next+'</a></div>'+i.outerHTML+'</div></div>'
 }
 const j=Number(k.slice(1))
 if(o.sec==='mix'){
 const vinyl=$('.sets .tape:nth-child('+(j+1)+') .cue').outerHTML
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
 if(sec.id==='comparison'){drawCompare(params);comparisonNotes(params)}
 insertEditorial(o)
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
 all('#mast a').forEach(a=>{if(a.hash==='#'+(o?.sec||sec.id))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')})
 document.title=(sec.id==='top'?'ききざけ大学｜宮崎直哉の私設ノート':(o?.title||sec.dataset.label)+' ｜ ききざけ大学')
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
