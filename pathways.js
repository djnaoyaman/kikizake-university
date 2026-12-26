// 番組の章を、副読本の読み順でつなぐ。時刻はPodyの章頭。発話時刻・自動シークには使わない。
(() => {
  'use strict'
  // 記事ID → 放送回 → 関連章の開始。回の並び順は各記事のリンクに従う。
  const offsets = {
    m0: {"8":"09:22","95":"07:23","97":"06:25"},
    m1: {"23":"08:16","25":"05:04","96":"05:59"},
    m2: {"76":"04:01","71":"00:57","43":"05:54","91":"03:22"},
    m3: {"11":"10:59","98":"07:00","99":"10:16"},
    m4: {"35":"16:45","40":"06:28","50":"14:36"},
    m5: {"36":"06:16","37":"07:31","77":"02:40","99":"11:55"},
    m6: {"81":"09:13","93":"09:44","20":"07:29","85":"02:36"},
    m7: {"40":"08:44","41":"09:48","65":"07:29","94":"08:01"},
    m8: {"57":"04:01","59":"03:50","94":"00:45","97":"06:25"},
    t0: {"2":"07:50","34":"08:21","35":"24:24"},
    t1: {"4":"08:46","34":"10:00"},
    t2: {"3":"04:41","34":"10:00","35":"24:24"},
    t3: {"6":"02:13","7":"02:43"},
    t4: {"6":"02:13","8":"09:22"},
    t5: {"8":"02:10","26":"03:37"},
    t6: {"10":"00:18","33":"00:44","74":"05:13"},
    t7: {"10":"00:18"},
    t8: {"38":"00:10"},
    t9: {"39":"04:08","41":"05:57"},
    t10: {"26":"01:30","46":"04:50","92":"08:19"},
    t11: {"39":"00:54","64":"04:38","71":"00:57","91":"03:22"},
    t12: {"40":"00:55","64":"06:14"},
    t13: {"41":"05:57","94":"06:18"},
    t14: {"42":"06:37"},
    t15: {"46":"04:50","92":"08:19"},
    t16: {"13":"06:43","14":"00:17"},
    t17: {"13":"06:43","14":"07:44","16":"05:43"},
    t18: {"8":"02:10","15":"00:33","71":"00:57"},
    t19: {"15":"00:33","27":"00:10"},
    t20: {"9":"02:20","27":"03:24"},
    t21: {"13":"08:52","27":"03:24","72":"05:56"},
    t22: {"27":"07:53","89":"00:49"},
    t23: {"15":"10:39","27":"03:24"},
    t24: {"16":"12:04","28":"07:12"},
    t25: {"16":"08:35"},
    t26: {"13":"06:43","16":"05:43"},
    t27: {"17":"09:04","29":"00:18"},
    t28: {"6":"11:24","17":"03:16","25":"00:33"},
    t29: {"8":"02:10","26":"03:37"},
    t30: {"17":"09:04","29":"00:18"},
    t31: {"29":"08:20"},
    t32: {"17":"10:56","30":"00:44"},
    t33: {"17":"07:00"},
    t34: {"31":"01:57"},
    t35: {"28":"00:18","54":"02:08"},
    t36: {"31":"01:57"},
    t37: {"90":"05:46"},
    t38: {"18":"02:45","19":"05:33","20":"02:35","21":"03:35","22":"03:28"},
    t39: {"18":"02:45","20":"07:29","93":"09:44"},
    t40: {"20":"02:35","81":"09:13","93":"09:44"},
    t41: {"82":"00:13"},
    t42: {"70":"07:54","71":"00:57"},
    t43: {"43":"05:54","91":"03:22","94":"00:45"},
    t44: {"79":"01:42","83":"05:05"},
    t45: {"79":"01:42","83":"05:05"},
    t46: {"44":"00:44","45":"02:45","46":"04:50","47":"08:16","48":"06:14","49":"02:32"},
    t47: {"41":"09:48","65":"07:29","94":"10:42"},
    w1: {"76":"04:01","98":"02:04"},
    w2: {"88":"04:13","91":"03:22"},
    w3: {"70":"07:54","71":"00:57"},
    w4: {"62":"02:08","64":"00:26"},
    w5: {"35":"16:45","40":"06:28","50":"14:36"},
    w6: {"60":"07:19","43":"05:54"}
  }

  // 選集ごとに聴きどころを変える。同じ回でも、目当ての話は一つとは限らない。
  const cues = {
    m0: {
      8: '青リンゴを置くなら、パイナップルの隣か、メロンの隣か。',
      95: '「輪の月」の名の謎が解けたら、ひと口目に耳を澄ます。',
      97: '「山北」では、桃とライムのあいだを聴く。'
    },
    m1: {
      23: 'ラムネの絵から先に思い出すのは、泡か、甘酸っぱさか。',
      25: '秋鹿の細かな文字のうち、味まで言い当てられるのはどの行か。',
      96: '同じ「紫宙」。今度は、ひまわりの絵でどこまで味を想像できるか。'
    },
    m2: {
      76: '空になった大五郎のペットボトルが、もうひと働きする。',
      71: '灘の水を、飲む人より先に酵母が使う。',
      43: '米も杜氏も県境を越える。水はどうだろう。',
      91: '地図を拡大する。竜王町の中に、土の違う田が並んでいる。'
    },
    m3: {
      11: 'ラベルを読む前に、紫波で何を育てているかを聴く。',
      98: 'キウイを育てた人の勤め先までわかる。',
      99: '今度のブドウは須川さんのたとえ。品種まで出てくる。'
    },
    m4: {
      35: '五人娘のあと、月桂冠の前。六本中の四本目を聴く。',
      40: '同じ名の酒が青い瓶に。ドジャースと田んぼの話が続く。',
      50: 'コンビニの棚に並ぶまで、蔵はどんな選択をしたか。'
    },
    m5: {
      36: '駅前に人が集まり始めた頃、駅から遠い集落で何が起きたか。',
      37: '春に免許が下りた。さて、真夏の職員室で仕込めるだろうか。',
      77: '同じ「はじまりのお酒」。どれが学校で生まれたのか。',
      99: '醸造家と須川さんの、もう一つの関係がわかる。'
    },
    m6: {
      81: '地名を二つ書いて、技を運んだ人の向きに矢印を引く。',
      93: '紫波の冬の寒さは、田と蔵で別々の働きをする。',
      20: '次に、冬のあいだ家を離れた人の暦をたどる。',
      85: '蔵人を一年じゅう雇う名手酒造店。蔵に何を残したかったのか。'
    },
    m7: {
      40: '八海山を温めたときの甘みを覚えておく。',
      41: '次も香りの穏やかな酒。須川さんの予想は当たるか。',
      65: '玉川はぬる燗で止めずに、熱燗まで聴く。',
      94: '蔵元の返事で、温度とつまみが一度に決まる。'
    },
    m8: {
      57: '「みむろ」と「杉」を分けてみると、どちらにも神様がいる。',
      59: '春鹿の「春」を季節のつもりで聴いてみる。',
      94: '耳では同じ「しわ」。地図に書くと二通りある。',
      97: '最後の「山北」は、地図をどこまで広げれば見つかるか。'
    }
  }

  function make(tag, cls, label) {
    const el = document.createElement(tag)
    el.className = cls
    if (label) el.textContent = label
    return el
  }

  function stamp(target, key, number) {
    const at = offsets[key]?.[number]
    if (!at) return
    const time = make('span', 'path-time', '関連章　')
    time.append(make('b', '', at))
    target.append(time)
  }

  function episodeLink(a) {
    return /^#n\d+$/.test(KikiURL.hash(a)) && window.KIKI_EPISODES?.[Number(KikiURL.hash(a).slice(2))]
  }

  function duration(links) {
    const seconds = links.reduce((sum, a) => sum + episodeLink(a).sec, 0)
    const h = Math.floor(seconds / 3600)
    return links.length + '話　計' + (h ? h + '時間' : '') +
      Math.floor(seconds / 60) % 60 + '分' + seconds % 60 + '秒'
  }

  function episodes(el) {
    return Array.from(el.querySelectorAll('a:is([href^="#n"],[data-nav^="#n"])')).filter(episodeLink)
  }

  function addPlayer(row, number, castActions) {
    const area = make('div', 'path-actions')
    area.innerHTML = castActions(number)
    row.append(area)
  }

  function collectionIndex() {
    document.querySelectorAll('#mix .sets .tape').forEach(a => {
      if (a.querySelector('.path-total')) return
      const source = document.getElementById(KikiURL.hash(a).slice(1))
      if (source) a.append(make('span', 'path-total', duration(episodes(source))))
    })
  }

  function collection(key, castActions) {
    const list = document.querySelector('#detail .mixText ol')
    if (!list || list.classList.contains('path-list')) return
    const links = episodes(list)
    list.classList.add('path-list')
    list.setAttribute('aria-label', '大学が選んだ順に聴く')
    const intro = make('div', 'path-intro')
    intro.append(make('strong', '', '大学の選集'), make('span', '', duration(links)))
    list.before(intro, make('div', 'path-key', '関連章の時刻は、配信先で聴き始める位置の目安です。'))
    links.forEach((a, i) => {
      const { k } = episodeLink(a)
      const row = a.closest('li')
      const number = make('span', 'path-order', String(i + 1).padStart(2, '0'))
      number.setAttribute('aria-hidden', 'true')
      row.prepend(number)
      const line = make('div', 'path-line')
      line.append(a)
      stamp(line, key, k)
      row.append(line)
      if (cues[key]?.[k]) row.append(make('div', 'path-prompt', cues[key][k]))
      addPlayer(row, k, castActions)
    })
    const onward = {
      m0: ['#taste?pair=b95-74,b97-76', '「輪の月」と「山北」を味の譜面で比べる'],
      m2: ['#w2', '流域図で竜王町から水の行方を追う'],
      m4: ['#w5', '流域図で山の八海山を見る'],
      m6: ['#t40', '辞典で南部杜氏を引く'],
      m7: ['#t47', '辞典でぬる燗を引く']
    }[key]
    if (onward) {
      const a = make('a', 'ink path-cross', onward[1] + ' →')
      a.href = onward[0]
      list.parentElement.append(a)
    }
  }

  function references(container, castActions) {
    const key = container.closest('article').id
    if (container.classList.contains('path-links')) return
    const links = episodes(container)
    if (!links.length) return
    container.classList.add('path-links')
    container.append(make('div', 'path-key', '関連する回と章の開始時刻'))
    links.forEach(a => {
      const { k } = episodeLink(a)
      const row = make('div', 'path-track')
      const head = make('div', 'path-line')
      head.append(a)
      stamp(head, key, k)
      row.append(head)
      addPlayer(row, k, castActions)
      container.append(row)
    })
  }

  window.KikiPaths = {
    render(section, key, castActions) {
      if (!window.KIKI_EPISODES || typeof castActions !== 'function') return
      if (section === 'mix') collectionIndex()
      if (section === 'detail' && /^m\d+$/.test(key)) collection(key, castActions)
      if (section === 'basins' || section === 'terms') {
        const selector = section === 'basins' ? '#basins .riverStory .rv-jump' : '#terms .item .inside > .tags'
        document.querySelectorAll(selector).forEach(el => references(el, castActions))
      }
    }
  }
})()
