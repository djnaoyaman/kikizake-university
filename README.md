# 日本酒豆知識『ききざけラジオ』大学

『ききざけラジオ』の非公式副読本。番組の編集は番組制作者が担い、スポンサーは関与しません。

- [『ききざけラジオ』大学](https://djnaoyaman.github.io/kikizake-university/)
- [番組のエピソード一覧](https://pody.jp/player/1At8iQv7qftlaNpcNgAN)

放送回と番組での紹介酒を軸に、辞典、名鑑、流域と系譜、食卓、検定、選集、随筆を編集しています。本文は番組や出典へのリンクと一緒にお読みください。

## ポッドキャストを聴く

- [全話と各回の学び](https://djnaoyaman.github.io/kikizake-university/episodes/) は原題、回番号、大学の見出し、蔵名、銘柄などから検索できます。[15分以内](https://djnaoyaman.github.io/kikizake-university/episodes/?f=short) と [お酒の登場回](https://djnaoyaman.github.io/kikizake-university/episodes/?f=drink) は併用できます。
- 各回の原題と長さは[配信RSS](https://anchor.fm/s/fefd76dc/podcast/rss)、登場章はPodyの記事に基づきます。章の時刻は再生位置を合わせる目安です。Apple Podcasts、Spotify、Podyで該当回を開けます。Spotifyの埋め込みは「プレーヤー」を押すと読み込まれ、環境により試聴になる場合があります。
- [あとで聴く・記事のしおり](https://djnaoyaman.github.io/kikizake-university/saved/) はブラウザに保存します。配信先やプレーヤーを開いた回数、ラベルからの戻り、同じページを開いている間に複数の回を選んだ割合も端末内の記録です。再生履歴や完聴率は取得しません。

## 大学のノートを欄別に読む

[そこが気になる](https://djnaoyaman.github.io/kikizake-university/episodes/?piece=eye) ／ [いったん、並べてみる](https://djnaoyaman.github.io/kikizake-university/episodes/?piece=pair) ／ [放送のあとで調べた](https://djnaoyaman.github.io/kikizake-university/episodes/?piece=ref) ／ [勝手にB面](https://djnaoyaman.github.io/kikizake-university/episodes/?piece=B)

欄を選ぶと見出しから本文に進めます。第35回では[月桂冠の前の一本を替える](https://djnaoyaman.github.io/kikizake-university/episodes/035/?at=eye)ほか、[日本酒度の数直線に「澪」を加える](https://djnaoyaman.github.io/kikizake-university/episodes/035/?at=B)ことができます。

## 制作と検査

原稿、画面、ラベルを更新する前に [制作・再制作ルール](AGENTS.md) を読んでください。`python3 check_content.py` 、`python3 sync_episodes.py --check` と各JSの `node --check` を実行し、番組の公開記事および実物写真と照合します。

## 公開方法

GitHub Pages の main ブランチ直下に静的ファイルを配置します。原稿は `_source/index.html` にあります。公開用のHTMLと共有カードを再生成し、[公開手順と検査項目](LAUNCH.md) に従ってください。ローカル確認はリポジトリの親で `python3 -m http.server 8000` を実行し、`/kikizake-university/` を開きます。外部の解析タグは読み込みません。

旧版の巻頭写真 [GreenApple.png](https://commons.wikimedia.org/wiki/File:GreenApple.png) © PiccoloNamek / [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)。Web向けに縮小・形式変換。同写真には同じライセンスが適用されます。

## 今回の特集

- [味の譜面](https://djnaoyaman.github.io/kikizake-university/taste/)　香りからあと味まで、二本の言葉を並べる。図形は筆者による解釈で、音声や計測データに基づく波形ではありません。
- [ラベルを読む](https://djnaoyaman.github.io/kikizake-university/labels/)　79点のラベルを一枚ずつ拡大できます。図書館から各回の挿図まで、同じ酒には同じ描き起こしを使っています。各銘柄に資料の出典を添え、制作方法は[この大学について](https://djnaoyaman.github.io/kikizake-university/about/)に記しました。

## 表紙と書体

- A「三つ稲の正紋」が正式ロゴ、F「稲穂と電波」が幅800px以下のヘッダー、I「盃の丸印」がフッターの校印です。校印の中心の紋をブラウザのアイコンに使います。ロゴの文字は Zen Old Mincho と Kaisei Tokumin をもとに輪郭化しました。

- [国土地理院の地理院タイル一覧](https://maps.gsi.go.jp/development/ichiran.html) から標準地図（std、ズーム14、x 14612〜14617、y 6228〜6231）と1974年〜1978年の空中写真（gazo1、ズーム16、x 58453〜58457、y 24913〜24918）を使用。タイルを接合、変換、トリミングし、背景の標準地図には着色を施しました。
- 旧題字などに用いる書体は [Dela Gothic One](https://github.com/syakuzen/DelaGothic) の文字を抜粋。ライセンスは [SIL Open Font License 1.1](kiki-OFL.txt)。

## 日本酒流域図

国土地理院の標準地図（std）と全国最新写真または全国ランドサットモザイク画像（seamlessphoto）を同じ範囲で接合し、地名の目印を付けています。データソース：Landsat8画像（GSI,TSIC,GEO Grid/AIST）, Landsat8画像（courtesy of the U.S. Geological Survey）, 海底地形（GEBCO）

- 図1　日詰付近　空中写真と標準地図　ZL15　x 29231〜29235　y 12457〜12460
- 図2　竜王町付近　衛星写真と標準地図　ZL10　x 896〜900　y 403〜406
- 図3　住吉川付近　衛星写真と標準地図　ZL13　x 7172〜7176　y 3250〜3253
- 図4　伏見の町付近　空中写真と標準地図　ZL15　x 28740〜28744　y 12985〜12988
- 図5　八海醸造付近　衛星写真と標準地図　ZL13　x 7256〜7260　y 3183〜3186
- 図6　六田駅付近　空中写真と標準地図　ZL16　x 57493〜57497　y 26092〜26095
