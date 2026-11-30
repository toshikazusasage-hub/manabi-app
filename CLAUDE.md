# 学習アプリ（iPad 用 Web アプリ）

iPad の Safari で1人で使える学習用の練習アプリ。教科は「概数（四捨五入）」と「ひっ算（かけ算・わり算）」。
将来は漢字・英単語を同じアプリに追加する。設計は `docs/設計.md`。

## フォルダ
| パス | 内容 |
|---|---|
| `app/` | 公開するファイル一式（これをそのまま HTTPS で配信する） |
| `app/js/core/` | 教科共通：記録の保存・数字パッド・画面切り替え |
| `app/js/subjects/<教科>/` | 教科ごとの問題・出題ロジック・図解 |
| `docs/` | 設計メモ・元教材 |
| `scripts/` | テスト・ローカル確認用 |

## 手順
- Mac で確認：`scripts/ローカル確認.command` をダブルクリック → http://localhost:8000
- 問題ロジックのテスト：`node scripts/test_gaisu.js`（収録20問の正解と自動生成の整合を検証）
- ひっ算ロジックのテスト：`node scripts/test_hissan.js`（選べる全けた数の組み合わせで各3000問を解かせて検証。引数で問題数を変えられる）
- 漢字のデータ処理のテスト：`node scripts/test_kanji.js [ドリルの CSV]`（CSV を渡すと全行が読み込めるかも確認）
- ファイルを変えたら `app/sw.js` の `VERSION` を上げる（上げないと iPad に古いキャッシュが残る）
- 公開：コミット後に `scripts/公開.command` を実行（`app/` だけを gh-pages ブランチに push）
  - 公開URL：https://toshikazusasage-hub.github.io/manabi-app/
  - リポジトリ：https://github.com/toshikazusasage-hub/manabi-app （公開リポジトリ。個人情報・子どもの学年や名前を書かない）
  - コミットの作成者は GitHub の匿名アドレス（このリポジトリの git 設定済み）。実名・個人メールでコミットしない

## 教科・単元を追加するとき
画面は「コース（小学生／中学生）→ 教科 → 単元」。コースと準備中の教科・単元の一覧は `app/js/catalog.js`（目次）。
- 小学生の教科（タイルから直接開く）
  1. `app/js/subjects/<教科>/` を作り、`App.registerSubject({ id, title, icon, color, ready:true, open })` で登録する（`gaisu/screens.js` が見本）
  2. 記録は `Store.subject('<教科>')`、設定は `Store.prefs('<教科>', 既定値)`
- 中学生の単元（教科タイル → 単元一覧 → 単元）
  1. 教科がなければ `catalog.js` に `App.registerSubject({ course:'chu', id:'chu-<教科>', ... })` を追加（open は書かない。単元一覧は core が作る）
  2. `app/js/subjects/chu-<教科>/<単元>.js` を作り、`App.registerUnit('chu-<教科>', { id, title, icon, sub, ready:true, open })` で登録（同じ id の準備中は置きかわる）
  3. 記録キーは `Store.subject('chu-<単元>')` のように `chu-` を付け、小学生と混ざらないようにする
- どちらも `app/index.html` に script を追加（catalog.js より後）し、`app/sw.js` の `FILES` にも追加する
- 最後に選んだコースは `gakushu.v1.app.settings` に保存され、次回はそのホームから始まる

## 中学 漢字のデータ（ドリル）
- ドリルの例文は著作物なので**公開リポジトリ・`app/` に入れない**（`.gitignore` で `*.csv` を除外済み）
- データは `personal/子供学習用/中1/国語/教材/漢検◯級/漢検◯級_例文データ.csv`（列：番号,ページ,漢字,例文,答え,読み。例文の対象は【カナ】、読みが複数なら「・」区切り。ファイル名の「◯級」が級になる）
- ページを足すとき：ドリルの画像を同じ級のフォルダに置き、Claude に読み取らせて CSV に行を追加 → `node scripts/test_kanji.js <CSV>` → CSV を iPad に送り（AirDrop・iCloud Drive）、アプリの「漢字 → おうちの人用 → CSV ファイルを選ぶ」で読み込み直す（同じ級は置きかえ）。アプリの公開は不要
- iPad では**ホーム画面に追加したアプリの中で**読み込む（Safari のタブとは保存場所が別）

## 注意
- ビルドなし・外部ライブラリなし（オフラインで動かすため）
- ES Modules は使わず通常の script（読み込み順で依存を解決）
- 記録は端末内のみ。Safari の通常タブは7日未使用で消えることがあるので、ホーム画面に追加して使う
