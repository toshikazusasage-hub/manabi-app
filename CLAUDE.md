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
- ファイルを変えたら `app/sw.js` の `VERSION` を上げる（上げないと iPad に古いキャッシュが残る）
- 公開：コミット後に `scripts/公開.command` を実行（`app/` だけを gh-pages ブランチに push）
  - 公開URL：https://toshikazusasage-hub.github.io/manabi-app/
  - リポジトリ：https://github.com/toshikazusasage-hub/manabi-app （公開リポジトリ。個人情報・子どもの学年や名前を書かない）
  - コミットの作成者は GitHub の匿名アドレス（このリポジトリの git 設定済み）。実名・個人メールでコミットしない

## 教科を追加するとき
1. `app/js/subjects/<教科>/` を作り、`App.registerSubject({...})` で登録する（`gaisu/screens.js` が見本）
2. `app/index.html` に script を追加し、`app/sw.js` の `FILES` にも追加する
3. 記録は `Store.subject('<教科>')`、設定は `Store.prefs('<教科>', 既定値)` を使う（キーが教科ごとに分かれる）

## 注意
- ビルドなし・外部ライブラリなし（オフラインで動かすため）
- ES Modules は使わず通常の script（読み込み順で依存を解決）
- 記録は端末内のみ。Safari の通常タブは7日未使用で消えることがあるので、ホーム画面に追加して使う
