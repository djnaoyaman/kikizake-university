# 『ききざけラジオ』大学の公開手順と検査項目

2026年12月27日　ローンチパック第2版

原稿は `_source/index.html` に集約する。公開時は [URL台帳](routes.json) の path を `https://djnaoyaman.github.io/kikizake-university/` に続ける。台帳の name はページ見出し、index は検索掲載の対象かどうかを示す。実際の登録数は検索サービスで別に確認する。

## 公開範囲

- 377ページのうち357件が個別記事。第0回から第102回の103話とお酒の図書館79点を含む。各記事の本文、見出し、出典、共有情報は最初のHTMLで読めるようにする。操作が必要な画面はJavaScriptで補う。
- 検索対象は374件。しおりは端末内の記録、検索と二本の比較は入力に応じて変わるため noindex とする。一覧の絞り込み、閲覧位置、比較の組み合わせ、計測用パラメーターを別記事として登録しない。原稿、制作用の型、404も検索対象外。
- [サイトマップ](sitemap.xml)、[記事案内](llms.txt)、[本文と出典](llms-full.txt) を同じ台帳から出力する。実際のクローラー向け指定はホスト直下の robots.txt で確認する。日付を一律に書き換えない。
- 従来の `#n35` はブラウザで [第35回](episodes/035/) に移る。旧URLはサーバーに回番号が届かないため、SNSには移動後のURLを渡す。配信元の原題・公開日・再生時間は副読本の記事の書誌情報から分ける。
- 広告からの入口にも番組、銘柄、用語の正規URLを使う。広告は出稿しない。音楽サイト向けの有料サービス案内は対象外。

## 共有と操作

- 共有カードは1200×630。サイトの文字、校印、描き起こしを使い、資料用の原写真や番組の音源を配布しない。カードを小さく表示して、銘柄、回番号、文字の切れ、改行を確認する。ページごとに絶対URL、画像の形式、寸法、代替テキスト、重複を検査する。
- 標準の共有メニュー、URLコピー、手動選択の順に確かめる。共有先での表示、キャッシュ更新は、HTMLと画像の配信確認とは別に記録する。
- 校印の紋をブラウザ用、ホーム画面用、固定タブ用に出力。ページ末の案内、先頭へ戻るボタン、端末の安全領域、文字の読みやすさ、キーボードの移動順とフォーカス、動きの軽減を点検する。実機での追加や読み上げは模擬画面での試験と分ける。
- 表示に必要な素材は同じサイトに置く。番組プレーヤーは読者が操作したときに読み込む。CSP、参照元の扱い、別タブの保護を保つ。存在しないパスでHTTP 404と巻頭・検索への復帰を確認する。

## 計測の扱い

全サイト共通の計測ルールを優先する。単独のタグは追加しない。共通配信、対象URL、同意の確認が揃うまで送信しない。制作ブラウザを除外し、検索語、選択した組み合わせ、しおりを送らない。同じ記事内の操作と画面遷移を区別する。配信先のクリックと再生数も分ける。`tools/test_mina.js` は通信しない模擬試験。GA4での受信を証明するものではない。

## 番組紹介だけを更新するとき

原稿は `_source/index.html` の `#radio`、ジャケットは `listen.css` の `.airArt` 以下を更新する。共有カードは同じロゴ・組版から出力する。以下は大学全体を再生成せず、公開済みの随筆と計測設定をそのまま残す手順。

```sh
python3 tools/cards.py --only-cards radio
python3 tools/build.py --radio
python3 tools/check_radio.py
python3 tools/check_radio_design.py
```

表紙から第2回、語り手から第97・52・87・82回へ。聞き手の交代は「酒の余談」の「へえ」の跡継ぎと照合する。「月の輪 大辛口純米」と「WANOTSUKI 純米吟醸」は第2回と第95回の図書館の版を使用。検査は外部への通信を遮断して行う。実音声の再生とSNS側のキャッシュ更新は別途確認が必要。

## 更新のたびに行うこと

Python 3、lxml、Playwright と Chromium、WebKit、日本語の Noto Serif CJK JP と Noto Sans CJK JP、Node.js を用意する。Chromium を指定する場合は CHROMIUM_PATH を使う。

```sh
python3 tools/build.py --routes
python3 tools/cards.py
python3 tools/build.py
python3 check_content.py
python3 sync_episodes.py --check
for f in *.js; do node --check "$f" || exit 1; done
node tools/test_mina.js
python3 tools/verify_launch.py --report ../local.json
python3 tools/check_browser.py
python3 tools/check_layout.py
```

公開前に、回番号・章・原資料、ラベルの版、前後の操作を確認する。台帳から外れたURLを放置しない。本番反映後に再取得し、配信前のファイルとの一致、HTTPの応答、共有情報と重複数を確認する。保存先には毎回空のディレクトリを使う。

```sh
python3 tools/verify_launch.py --live --mirror ../delivered --report ../live.json
python3 tools/check_browser.py ../delivered
BOOK=../delivered python3 tools/check_layout.py
```

最後の試験は配信されたファイルを Chromium で開く。外部通信は遮断し、プレーヤーの呼び出し、記事移動中の維持、閉じる操作を確認する。音声の再生試験とは区別する。画面幅320・390・768・1366pxで全件、横長の844・1024pxも含めた6種類で代表操作を検査する。確認日、対象件数、重複、例外、未確認事項を公開ごとに記録する。
