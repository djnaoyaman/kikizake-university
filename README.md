# ききざけ大学

『ききざけラジオ』の非公式副読本。番組の編集は番組制作者が担い、スポンサーは関与しません。

- [ききざけ大学](https://djnaoyaman.github.io/kikizake-university/)
- [番組のエピソード一覧](https://pody.jp/player/1At8iQv7qftlaNpcNgAN)

放送回と番組での紹介酒を軸に、辞典、名鑑、流域と系譜、食卓、検定、選集、随筆を編集しています。本文は番組や出典へのリンクと一緒にお読みください。

## 制作と検査

原稿、画面、ラベルを更新する前に [制作・再制作ルール](AGENTS.md) を読んでください。`python3 check_content.py` と `node --check notebook.js` を実行し、番組の公開記事および実物写真と照合します。

## 公開方法

GitHub Pages の main ブランチ直下に静的ファイルを配置します。ローカル確認はリポジトリ直下で `python3 -m http.server 8000` を実行してください。外部の解析タグは含めません。

旧版の巻頭写真 [GreenApple.png](https://commons.wikimedia.org/wiki/File:GreenApple.png) © PiccoloNamek / [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)。Web向けに縮小・形式変換。同写真には同じライセンスが適用されます。
## 今回の特集

- [味の譜面](https://djnaoyaman.github.io/kikizake-university/#taste)　香りからあと味まで、二本の言葉を並べる。図形は筆者による解釈で、音声や計測データに基づく波形ではありません。
- [ラベル比較](https://djnaoyaman.github.io/kikizake-university/#labels)　52点の実物写真とAI再現図。写真の出典は各項目にあります。

## 表紙と書体

- [国土地理院の地理院タイル一覧](https://maps.gsi.go.jp/development/ichiran.html) から標準地図（std、ズーム14、x 14612〜14617、y 6228〜6231）と1974年〜1978年の空中写真（gazo1、ズーム16、x 58453〜58457、y 24913〜24918）を使用。タイルを接合、変換、トリミングし、背景の標準地図には着色を施しました。
- 題字は [Dela Gothic One](https://github.com/syakuzen/DelaGothic) の文字を抜粋。ライセンスは [SIL Open Font License 1.1](kiki-OFL.txt)。
